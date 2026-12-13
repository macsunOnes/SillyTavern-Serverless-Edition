import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Window } from 'happy-dom';
import vm from 'node:vm';

test('Studio exports a scoped plan and reward without touching the card', async () => {
    const source = readFileSync(new URL('../public/scripts/aita-tavernforge.js', import.meta.url), 'utf8');
    const { document } = new Window();
    const body = document.createElement('div');
    document.body.append(body);
    const characters = ['first','second','other'].map(id => ({
        _id:id, data:{ name:id, first_mes:'开场' }, _aita:{active_release:id+'-v1'},
    }));
    const before = JSON.stringify(characters);
    let file, saved;
    const render = vm.runInNewContext(source.slice(source.indexOf('const objectiveDrafts'), source.indexOf('function renderStoryNodeEditor')) +
        '\nrenderWorkObjectives', {
        document, crypto, Blob, state:{characters}, escapeHtml:s => s,
        Option:function(text,value) {
            const option = document.createElement('option'); option.textContent = text; option.value = value; return option;
        },
        window:{confirm:()=>true},
        ApiService:{ canPublish:true, workObjectives:async (work,data,publish)=>{
            assert.equal(work,'work');
            if (!data) return saved ?? {revision:0,published_revision:0,plans:[]};
            if (publish) return {published_revision:data.revision};
            saved = {revision:data.revision+1,plans:structuredClone(data.plans)};
            return saved;
        }, uploadCharacterMedia: async kind => ({kind,id:'b'.repeat(64)}) },
        getCharacterWorldGroup:c => ({ key:c._id === 'other' ? 'other' : 'work',name:'示例' }),
        downloadBlob:blob => { file = blob; },
    });
    render(body, characters[0]);
    await new Promise(resolve => setTimeout(resolve,0));
    const el = name => body.querySelector('[data-' + name + ']');
    assert.equal(el('entry').options.length,2);
    el('title').value = '抵达山门';
    el('place').value = '山门';
    el('alias').value = '太玄宗山门';
    el('award').value = '同行';
    Object.defineProperty(el('asset'),'files',{value:[{}]});
    await el('add').onclick();
    assert.equal(el('note').textContent,'已添加，请保存目标草稿。');
    el('export').click();
    const [plan] = JSON.parse(await file.text());
    assert.equal(plan.character_id,'first');
    assert.equal(plan.release_id,'first-v1');
    assert.deepEqual(plan.steps[0].observers,['first']);
    assert.deepEqual(plan.steps[0].aliases,['太玄宗山门']);
    assert.equal(plan.steps[0].achievement_id,plan.achievements[0].id);
    assert.equal(plan.achievements[0].rewards[0].kind,'reward_card');
    assert.equal(el('publish').disabled,true);
    await el('save').onclick();
    assert.equal(saved.plans.length,1);
    assert.equal(el('publish').disabled,false);
    await el('publish').onclick();
    assert.match(el('version').textContent,/已发布 v1/);
    el('list').querySelector('button').click();
    assert.equal(el('export').disabled,true);
    assert.equal(JSON.stringify(characters),before);
});
