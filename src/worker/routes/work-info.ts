import { openingDigest, cleanRoles, type Roles } from './story-persona';
import { HttpError, json, readJson } from '../http';
import type { RouteContext, Router } from '../router';
import { assetKey, readStoryMedia } from './story-media';

type Member = {id:string; release_id:string; public_bio:string; banner:string; previews:Record<string,string>};
type Page = Roles & {title:string; work_summary:string; description:string; tags:string[]; poster:string; trailer:string; members:Member[]};
type Row = {id:string; revision:number; published_revision:number; draft:string; published:string|null};
const invalid = () => new HttpError(422,'请检查作品文案、角色版本和素材。');
const conflict = () => new HttpError(409,'版本已变化，请刷新核对后重试。');
function field(value:unknown,limit:number) {
    if (typeof value !== 'string' || value.length > limit) throw invalid();
    return value.trim();
}
function asset(value:unknown) {
    if (value === '' || typeof value === 'string' && /^[a-f0-9]{64}$/u.test(value)) return value;
    throw invalid();
}
function clean(data:unknown):Page {
    if (!data || typeof data !== 'object') throw invalid();
    const p = data as Page;
    if (!Array.isArray(p.tags) || p.tags.length>16 || !Array.isArray(p.members) || p.members.length>48) throw invalid();
    const seen=new Set<string>();
    const members=p.members.map(m=>{
        if (!m || !m.id || field(m.id,128)!==m.id || seen.has(m.id) || !m.previews || typeof m.previews!=='object' || Array.isArray(m.previews)) throw invalid();
        seen.add(m.id);
        const previews:Record<string,string>={};
        for(const [k,v] of Object.entries(m.previews)){
            if (!/^(0|[1-9]\d{0,3})$/u.test(k)) throw invalid();
            previews[k]=field(v,300);
        }
        return {id:field(m.id,128),release_id:field(m.release_id,160),public_bio:field(m.public_bio,4000),banner:asset(m.banner),previews};
    });
    return {...cleanRoles(p),title:field(p.title,100),work_summary:field(p.work_summary,240),description:field(p.description,6000),
        tags:[...new Set(p.tags.map(t=>field(t,32)).filter(Boolean))],poster:asset(p.poster),trailer:asset(p.trailer),members};
}
const media = (id:string, kind:string, digest:string) => digest ? '/story/work-media/'+id+'/'+kind+'/'+digest : undefined;

export async function publicPages(db:D1Database) {
    const rows = await db.prepare('SELECT id,published FROM aita_work_pages WHERE published IS NOT NULL').all<Row>();
    return rows.results.map(row=>({id:row.id,page:JSON.parse(row.published!) as Page}));
}

export function pageFields(id:string,page:Page,m:Member) {
    return {work_id:id,work_lead:page.members[0]?.id===m.id,work_title:page.title,work_summary:page.work_summary || undefined,work_description:page.description || undefined,
        work_tags:page.tags,work_poster_path:media(id,'work_poster',page.poster),work_trailer_path:media(id,'work_trailer',page.trailer),
        public_bio:m.public_bio || undefined,banner_path:media(id,'character_banner',m.banner)};
}

export async function workMedia(ctx:RouteContext) {
    const {id,kind,digest}=ctx.params;
    const db=ctx.env.STORY_CATALOG ?? ctx.env.DB;
    const row=await db.prepare('SELECT published FROM aita_work_pages WHERE id=?').bind(id).first<Row>();
    if (row?.published && digest) {
        const page=JSON.parse(row.published) as Page;
        const active=await db.prepare('SELECT character_id FROM aita_character_directory').all<{character_id:string}>();
        const members=page.members.filter(m=>active.results.some(r=>r.character_id===m.id));
        if (members.length && ((kind==='work_poster' && page.poster===digest) || (kind==='work_trailer' && page.trailer===digest)
            || (kind==='character_banner' && members.some(m=>m.banner===digest)))) {
            return readStoryMedia(ctx.env.BUCKET,ctx.request,kind,digest);
        }
    }
    throw new HttpError(404,'作品素材未发布。');
}

export function registerWorkInfo(router:Router,path:string,allowed:(ctx:RouteContext,publish?:boolean)=>boolean) {
    function key(ctx:RouteContext,publish=false) {
        allowed(ctx,publish);
        const work=field(ctx.url.searchParams.get('work'),512);
        if (!work || work.startsWith('u:')) throw invalid();
        return (ctx.identity.studioScope ?? '') + work;
    }
    router.on('GET',path,async ctx=>{
        const row=await ctx.env.DB.prepare('SELECT revision,published_revision,draft FROM aita_work_pages WHERE work=?').bind(key(ctx)).first<Row>();
        return json({supports_casting:true,...(row ? {...row,draft:JSON.parse(row.draft)} : {revision:0,published_revision:0})},{headers:{'cache-control':'no-store'}});
    });
    router.on('PUT',path,async ctx=>{
        const work=key(ctx);
        const {revision,draft}=await readJson(ctx.request,256000);
        if(typeof revision!=='number'||!Number.isSafeInteger(revision)||revision<0) throw conflict();
        const body=JSON.stringify(clean(draft));
        const db=ctx.env.DB;
        const result=await (revision===0 ? db.prepare('INSERT OR IGNORE INTO aita_work_pages(id,work,draft,revision) VALUES(?,?,?,1)')
            .bind(crypto.randomUUID(),work,body) : db.prepare('UPDATE aita_work_pages SET draft=?,revision=revision+1 WHERE work=? AND revision=?')
            .bind(body,work,revision)).run();
        if(!result.meta.changes) throw conflict();
        return json({revision:revision+1});
    });
    router.on('POST',path+'/publish',async ctx=>{
        const work=key(ctx,true);
        const {revision}=await readJson(ctx.request,1024);
        const db=ctx.env.DB;
        const row=await db.prepare('SELECT draft,revision FROM aita_work_pages WHERE work=?').bind(work).first<Row>();
        if (!row || row.revision!==revision) throw conflict();
        const page=clean(JSON.parse(row.draft));
        if (!page.title || !page.work_summary || !page.members.length) throw new HttpError(422,'请填写作品名、一句话简介并选择已发布角色。');
        // Validate the exact released text before publishing a positional binding.
        for (const id of new Set(page.casting?.map(b=>b.character_id))) {
            const member=page.members.find(m=>m.id===id);
            if (!member) throw new HttpError(422,'请先添加有身份关联的已发布角色。');
            const release=await db.prepare('SELECT content_json FROM aita_character_releases WHERE character_id=? AND release_id=?')
                .bind(id,member.release_id).first<{content_json:string}>();
            if (!release) throw conflict();
            const card=JSON.parse(release.content_json).card.data;
            const openings=[card.first_mes,...(card.alternate_greetings??[])];
            for (const slot of page.casting!.filter(b=>b.character_id===id)) {
                const raw=openings[Number(slot.opening_id)];
                if (!raw || await openingDigest(raw)!==slot.sha256) throw new HttpError(409,'开场内容或顺序已变化，请重新核对身份。');
            }
        }
        const keys=[];
        if(page.poster) keys.push(assetKey('work_poster',page.poster));
        if(page.trailer) keys.push(assetKey('work_trailer',page.trailer));
        for(const m of page.members) if(m.banner) keys.push(assetKey('character_banner',m.banner));
        for(const persona of page.personas??[]) {
            for(const outfit of persona.extensions?.aita_media.outfits??[]) {
                if(outfit.image) keys.push(assetKey('avatar',outfit.image));
                if(outfit.expression) keys.push(assetKey('avatar',outfit.expression));
            }
        }
        for(const k of new Set(keys)) if(!(await ctx.env.BUCKET.head(k))?.size) throw invalid();
        // Check release bindings and exclusive membership in the same statement as publication.
        const result=await db.prepare(`UPDATE aita_work_pages SET published=draft,published_revision=revision
            WHERE work=? AND revision=? AND NOT EXISTS (
              SELECT 1 FROM json_each(aita_work_pages.draft,'$.members') m
              LEFT JOIN aita_character_directory d ON d.character_id=json_extract(m.value,'$.id')
              LEFT JOIN aita_character_releases r USING(character_id,release_id)
              WHERE d.release_id IS NOT json_extract(m.value,'$.release_id')
                OR EXISTS (SELECT 1 FROM json_each(m.value,'$.previews') p WHERE CAST(p.key AS INTEGER)>
                    coalesce(json_array_length(r.content_json,'$.card.data.alternate_greetings'),0))
                OR EXISTS (SELECT 1 FROM aita_work_pages other,json_each(other.published,'$.members') om
                    WHERE other.work<>? AND json_extract(om.value,'$.id')=d.character_id))`).bind(work,revision,work).run();
        if(!result.meta.changes) throw new HttpError(409,'请核对角色版本、开场序号及角色是否已在其他作品发布。');
        return json({published_revision:revision});
    });
}
