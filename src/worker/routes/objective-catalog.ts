import { HttpError, json, readJson } from '../http';
import type { Router, RouteContext } from '../router';
import { resolveCharacter, type StoryCharacter } from './story-characters';
import { resolvePlan } from './story-objectives';
import { assetKey } from './story-media';

declare global {
    interface Env { AITA_OBJECTIVE_CATALOG?: string }
}

type Draft = {revision:number; published_revision:number; plans:string};
type Plan = {id:string; character_id:string; release_id:string; opening_id:string; active:boolean;
    steps:{ observers:string[] }[]; achievements?:unknown[]};

function workId(context: RouteContext) {
    const work = context.url.searchParams.get('work')?.trim();
    if (!work || work.length > 512 || /[\u0000-\u001f]/u.test(work)) throw new HttpError(400,'作品标识无效。');
    if (work.startsWith('u:')) throw new HttpError(400,'作品标识无效。');
    return (context.identity.studioScope ?? '') + work;
}

async function validate(env:Env, plans:Plan[], publishing:boolean) {
    if (!Array.isArray(plans) || plans.length > 32) throw new HttpError(422,'作品最多支持 32 个开场方案。');
    const config = {...env,AITA_STORY_OBJECTIVES:JSON.stringify(plans)};
    const assets = new Set<string>();
    for (const p of plans) {
        if (!p || p.active !== true || typeof p.character_id !== 'string') throw new HttpError(422,'入口无效。');
        const entry = await resolveCharacter(env,p.character_id);
        if (entry.release !== p.release_id) throw new HttpError(409,'角色已重新发布，请重新选择开场。');
        const plan = resolvePlan(config,entry,{opening:p.opening_id});
        if (!plan || Number(p.opening_id) > (entry.card.data.alternate_greetings?.length ?? 0)
            || p.steps.some(step => !step.observers.includes(entry.id))) throw new HttpError(422,'请检查开场、知情范围、里程碑和奖励。');
        for (const a of plan.achievements) for (const r of a.rewards) assets.add(assetKey(r.kind,r.asset));
    }
    if (assets.size > 32) throw new HttpError(422,'作品最多支持 32 份奖励素材。');
    if (publishing) for (const key of assets) {
        if (!(await env.BUCKET.head(key))?.size) throw new HttpError(422,'奖励素材缺失，无法发布。');
    }
}

const conflict = () => new HttpError(409,'目标已更新，请导出本地改动后刷新。');
export function registerObjectives(router:Router,path:string,allowed:(ctx:RouteContext,publish?:boolean)=>boolean) {
    router.on('GET',path,async ctx=>{
        allowed(ctx);
        const row = await ctx.env.DB.prepare('SELECT revision,published_revision,plans FROM aita_objective_drafts WHERE work=?')
            .bind(workId(ctx)).first<Draft>();
        return json(row ? {...row,plans:JSON.parse(row.plans)} : {revision:0,published_revision:0,plans:[]},
            {headers:{'cache-control':'no-store'}});
    });
    router.on('PUT',path,async ctx=>{
        allowed(ctx);
        const work = workId(ctx);
        const {revision,plans} = await readJson(ctx.request,128000);
        if (typeof revision !== 'number' || !Number.isSafeInteger(revision) || revision < 0) throw conflict();
        await validate(ctx.env,plans as Plan[],false);
        const db = ctx.env.DB;
        const args = [JSON.stringify(plans),ctx.identity.subject,Date.now(),work];
        const saved = revision === 0
            ? await db.prepare('INSERT OR IGNORE INTO aita_objective_drafts(plans,updated_by,updated_at,work,revision) VALUES(?,?,?,?,1)').bind(...args).run()
            : await db.prepare('UPDATE aita_objective_drafts SET plans=?,updated_by=?,updated_at=?,revision=revision+1 WHERE work=? AND revision=?').bind(...args,revision).run();
        if (!saved.meta.changes) throw conflict();
        return json({revision:revision+1});
    });
    router.on('POST',path+'/publish',async ctx=>{
        allowed(ctx,true);
        const work = workId(ctx);
        const {revision} = await readJson(ctx.request,1024);
        const db = ctx.env.DB;
        const row = await db.prepare('SELECT revision,published_revision,plans FROM aita_objective_drafts WHERE work=?').bind(work).first<Draft>();
        if (!row || revision !== row.revision) throw conflict();
        if (row.published_revision === revision) return json({published_revision:revision});
        const plans:Plan[] = JSON.parse(row.plans);
        await validate(ctx.env,plans,true);
        const publication = crypto.randomUUID();
        // Every statement is guarded by the same one-use publication nonce in one D1 transaction.
        const statements = [
            db.prepare(`UPDATE aita_objective_drafts SET published_revision=revision,publication=?
                WHERE work=? AND revision=? AND published_revision<revision AND NOT EXISTS (
                    SELECT 1 FROM json_each(plans) p LEFT JOIN aita_character_directory d
                    ON d.character_id=json_extract(p.value,'$.character_id')
                    WHERE d.release_id IS NOT json_extract(p.value,'$.release_id'))`).bind(publication,work,revision),
            db.prepare(`UPDATE aita_objective_releases SET active=0 WHERE work=? AND active=1 AND audience=''
                AND EXISTS(SELECT 1 FROM aita_objective_drafts WHERE work=? AND publication=?)`).bind(work,work,publication),
            ...plans.map(p=>{
                const id = crypto.randomUUID();
                return db.prepare(`INSERT INTO aita_objective_releases
                    (id,work,revision,character_id,release_id,opening_id,plan,published_by,published_at,active)
                    SELECT ?,work,revision,?,?,?,?,?,?,1 FROM aita_objective_drafts WHERE work=? AND publication=?`)
                    .bind(id,p.character_id,p.release_id,p.opening_id,JSON.stringify({...p,id}),ctx.identity.subject,Date.now(),work,publication);
            }),
        ];
        try {
            const result = await db.batch(statements);
            if (!result[0]?.meta.changes) throw conflict();
        } catch (error) {
            if (String(error).includes('UNIQUE constraint')) throw new HttpError(409,'该开场已有其他作品的生效方案。');
            throw error;
        }
        return json({published_revision:revision});
    });
}

// Never modify shared bindings. Old stories keep their immutable version after a republish.
export async function objectiveEnv(ctx:RouteContext, entry:StoryCharacter, selector:{opening:string}|{plan:string}) {
    const {env} = ctx;
    if (env.AITA_OBJECTIVE_CATALOG !== '1') return env;
    try {
        const db = env.STORY_CATALOG ?? env.DB;
        const audience = ctx.identity.subject;
        const query = 'opening' in selector
            ? db.prepare(`SELECT plan FROM aita_objective_releases WHERE active=1 AND character_id=? AND release_id=?
                AND opening_id=? AND audience IN ('',?) ORDER BY audience DESC LIMIT 1`).bind(entry.id,entry.release,selector.opening,audience)
            : db.prepare(`SELECT plan FROM aita_objective_releases WHERE id=? AND character_id=? AND release_id=?
                AND audience IN ('',?)`).bind(selector.plan,entry.id,entry.release,audience);
        const row = await query.first<{plan:string}>();
        if (row) return {...env,AITA_STORY_OBJECTIVES:'['+row.plan+']'};
    } catch {
        console.warn('story.objective.catalog_unavailable');
    }
    return env;
}
