import worlds from '../../migrations/0018_studio_worlds.sql?raw';
import drafts from '../../migrations/0006_aita_character_publication.sql?raw';
import pages from '../../migrations/0016_aita_work_pages.sql?raw';
import { applyD1Migrations, env, createExecutionContext } from 'cloudflare:test';
import { expect, it } from 'vitest';
import schema from '../../migrations/0017_studio_permissions.sql?raw';
import { aitaSessionDigest } from '../../src/worker/security/aita-account';
import worker from '../../src/worker/index';
import { permits } from '../../src/worker/security/studio-permissions';

const none = {studio_login:false, skill_upload:false, skill_update:false};
const upload = {...none, skill_upload:true};
const update = {...none, skill_update:true};
const login = {...none, studio_login:true};
const origin = 'https://studio.aita.life';

it('keeps file uploads, draft changes, and Studio access independent', () => {
    for (const g of [none, login, upload, update]) {
        expect(permits('POST','/api/aita-content/source',g,true)).toBe(g.skill_upload);
        expect(permits('PUT','/api/aita-content/hero/draft',g,true)).toBe(g.skill_update);
        expect(permits('POST','/api/worldinfo/edit',g,true)).toBe(g.skill_update);
        expect(permits('GET','/',g,false)).toBe(g.studio_login);
        for (const skill of [true,false]) {
            expect(permits('DELETE','/api/aita-content/hero/draft',g,skill)).toBe(false);
            expect(permits('POST','/api/aita-content/hero/publish',g,skill)).toBe(false);
            expect(permits('PUT','/api/aita-content/choices',g,skill)).toBe(false);
        }
    }
});

it('checks grants on every request, including previously authenticated sessions', async () => {
    const db = (env as unknown as {TEST_AITA_CONTENT:D1Database}).TEST_AITA_CONTENT;
    await applyD1Migrations(db,[schema,worlds,drafts,pages].map((sql,i)=>({name:String(i),queries:sql.split(';').map(x=>x.trim()).filter(Boolean)})));
    let account = 'alice';
    const accounts = {prepare:()=>({bind:()=>({first:async()=>({id:account,issuer:'google'})})})} as unknown as D1Database;
    const settings = {...env,AITA_CONTENT:db,AITA_ACCOUNTS:accounts,AITA_WORKBENCH_ORIGIN:origin};
    const token = 'a'.repeat(43);
    function send(path:string,method='GET',skill=false,body?:unknown) {
        return worker.fetch(new Request(origin+path,{method,headers:{host:'studio.aita.life',origin,
            'content-type':'application/json',...(skill?{authorization:'Bearer '+token}:{cookie:'__Host-aita-studio-session='+token})},
            body:JSON.stringify(body)}) as Parameters<typeof worker.fetch>[0],settings,createExecutionContext());
    }
    const api='/api/aita-content/';
    async function set(g:typeof none, role='creator', legacy=0) {
        await db.prepare("INSERT OR REPLACE INTO studio_permissions VALUES (?,?,?,?,?,?,'test','ops',1)")
            .bind(account,role,+g.studio_login,+g.skill_upload,+g.skill_update,legacy).run();
    }
    expect((await send(api+'session')).status).toBe(403);
    await set(upload);
    const useKey = () => worker.fetch(new Request(origin+api+'session',{headers:{host:'studio.aita.life',
        authorization:'Bearer ask_'+token}}) as Parameters<typeof worker.fetch>[0],settings,createExecutionContext());
    expect((await useKey()).status).toBe(401);
    await db.prepare("INSERT INTO studio_skill_keys VALUES(?, ?, unixepoch()+60)").bind(await aitaSessionDigest(token),account).run();
    expect((await useKey()).status).toBe(200);
    await db.prepare("UPDATE studio_skill_keys SET expires_at=0").run();
    expect((await useKey()).status).toBe(401);
    expect((await send(api+'session','GET',true)).status).toBe(200);
    expect((await send('/aita/auth/session','POST',true)).status).toBe(403);
    await set(login);
    expect((await send('/aita/auth/session','POST',true)).status).toBe(204);
    expect((await send(api+'session')).status).toBe(200);
    expect((await send(api+'permissions?account_id=editor','PUT',false,update)).status).toBe(403);
    expect((await send(api+'session','GET',true)).status).toBe(403);
    for (const role of ['user','management']) {
        await set(login,role);
        expect((await send(api+'session')).status).toBe(403);
    }
    const work=api+'work-info?work=world-test';
    const item=api+'same/draft';
    for (account of ['alice','bob','original']) {
        await set({...login,skill_update:true},'creator',+(account==='original'));
        expect((await send(item)).status).toBe(404);
        await expect((await send(api.slice(0,-1))).json()).resolves.toMatchObject({characters:[]});
        expect((await send(work)).status).toBe(200);
        expect(await (await send(work)).json()).toMatchObject({revision:0});
        expect((await send(item,'PUT',true,{revision:0,world:{entries:[]},card:{spec:'chara_card_v2',data:{
            name:account,first_mes:'<场景>院子|夜|安静</场景>\n「请坐。」\n<状态>10|平静|来了。</状态>'}}})).status).toBe(200);
        expect((await send(work,'PUT',true,{revision:0,draft:{title:account,work_summary:'',description:'',tags:[],poster:'',trailer:'',members:[]}})).status).toBe(200);
        if (account!=='original') {
            expect((await send('/api/worldinfo/get','POST',true,{name:'test'})).status).toBe(404);
            expect((await send('/api/worldinfo/edit','POST',true,{name:'test',data:{name:account,entries:[]}})).status).toBe(200);
        }
        expect((await send(api+'same/publish','POST')).status).toBe(403);
    }
    for (account of ['alice','bob','original']) {
        expect(await (await send(api.slice(0,-1))).json()).toMatchObject({can_publish:false,characters:[{character_id:'same',name:account}]});
        expect(await (await send(item)).json()).toMatchObject({draft:{card:{data:{name:account}}}});
        expect(await (await send(work)).json()).toMatchObject({draft:{title:account}});
        if (account!=='original')
            expect(await (await send('/api/worldinfo/list','POST',false,{})).json()).toEqual([{name:account,file_id:'test'}]);
        await set(none);
        expect((await send(api+'session')).status).toBe(403);
    }
});
