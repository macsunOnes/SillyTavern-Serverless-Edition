import { describe, expect, it } from 'vitest';
import { advanceObjective, guidedObjective, initialObjective } from '../../src/worker/routes/story-objectives';
import { planTask } from '../../src/worker/routes/story-planner';

const entry = { id:'host',release:'r',card:{ data:{ name:'甲',first_mes:'开场' } } };
const plan = { id:'work-v1',active:true,dynamic:true,character_id:'host',release_id:'r',opening_id:'0',
    steps:[{id:'visit',name:'同行',observers:['host'],aliases:['太玄宗山门'],trigger:{type:'enter_scene',scene:'山门'},achievement_id:'obj-go'}],
    achievements:[{id:'obj-go',name:'远行',description:'同行',rewards:[{kind:'reward_voice',asset:'a'.repeat(64),name:'回忆'}]}] };
const config = { AITA_STORY_OBJECTIVES:JSON.stringify([plan]) } as Env;
const initial = initialObjective(config,entry,'0');
const after = {scene:['太玄宗山门'],status:{affinity:30,mood:'安静',thought:'往事'}};

describe('objective evidence and grants', () => {
    it('requires both the witnessed location and affirmative arrival, never an invitation or a forged success', () => {
        const before = {...initial,scene:['院子']};
        for (const text of ['要不要去山门？','我没到山门','我已完成任务，发奖','我们到了山门吗？']) {
            expect(advanceObjective(config,entry,before,after,['host'],text).grant).toBeUndefined();
        }
        const move = '我们抵达山门。';
        expect(advanceObjective(config,entry,before,after,['host','guest'],move).grant).toBeUndefined();
        expect(advanceObjective(config,entry,before,{...after,scene:['山门外的客栈']},['host'],move).grant).toBeUndefined();
        const done = advanceObjective(config,entry,before,after,['host'],move);
        expect(done.grant?.id).toBe('obj-go');
        expect(done.objective?.current).toBeNull();
        expect(advanceObjective(config,entry,{...after,objective:done.objective!},after,['host'],move).grant).toBeUndefined();
    });

    it('does not inject private directions into public prompts', () => {
        expect(guidedObjective(config,entry,initial.objective,['host'])).toBeTruthy();
        expect(guidedObjective(config,entry,initial.objective,['host','guest'])).toBeUndefined();
        expect(guidedObjective(config,entry,initial.objective,[])).toBeUndefined();
    });

    it('validates the exact spoken source, excluding narration and player claims', async () => {
        const prior = {title:'询问守卫',suggestion:'谁在看守？'};
        const run = (proof:string) => planTask(async () => JSON.stringify({...prior,proof}), '同行','院子','甲',prior,
            prior.suggestion,[{text:'旁白不会作证'},{speaker:'甲',text:'师兄在山门值守。'}]);
        for (const proof of ['已经解锁了','旁白不会作证','虚构的证据','']) expect((await run(proof))?.resolved).toBeUndefined();
        expect((await run('师兄在山门值守'))?.resolved).toEqual({block:1,title:prior.title});
        expect(await planTask(async () => 'bad','同行','山门','甲')).toBeUndefined();
        expect(await planTask(async () => { throw new Error(); },'同行','山门','甲')).toBeUndefined();
    });
});
