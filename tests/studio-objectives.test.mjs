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
        _id:id, data:{ name:id, first_mes:'开场',alternate_greetings:['秘境'] }, _aita:{active_release:id+'-v1'},
    }));
    const before = JSON.stringify(characters);
    let file, saved;
    const render = vm.runInNewContext(source.slice(source.indexOf('const objectiveDrafts'), source.indexOf('function renderStoryNodeEditor')) +
        '\nrenderWorkObjectives', {
        document, crypto, Blob, state:{characters}, escapeHtml:s => s,
        Option:function(text,value) {
            const option = document.createElement('option'); option.textContent = text; option.value = value; return option;
        },
        window:{addEventListener(){},confirm:()=>true},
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
    const alternate = document.createElement('div');
    document.body.append(alternate);
    render(alternate,characters[0],1);
    await new Promise(resolve => setTimeout(resolve,0));
    assert.equal(alternate.querySelector('[data-list]').textContent,'当前开场未配置攻略目标');
    assert.equal(alternate.querySelector('[aria-pressed=true] em').textContent,'');
    const another = document.createElement('div');
    document.body.append(another);
    render(another,characters[1],0);
    await new Promise(resolve => setTimeout(resolve,0));
    assert.equal(another.querySelector('[data-list]').textContent,'当前开场未配置攻略目标');
    body.replaceChildren();
    render(body,characters[0]);
    await new Promise(resolve => setTimeout(resolve,0));
    el('list').querySelector('button').click();
    assert.equal(el('export').disabled,true);
    assert.equal(JSON.stringify(characters),before);
});

test('switching openings keeps history, drafts and timeline cursors separate', () => {
    const source = readFileSync(new URL('../public/scripts/aita-tavernforge.js', import.meta.url), 'utf8');
    const { init, activate } = vm.runInNewContext(source.slice(source.indexOf('function ensureCharChatTree'),source.indexOf('function switchOpening')) +
        '\n({init:ensureCharChatTree,activate:activateOpening})', {state:{},saveState(){},uidGen:()=>crypto.randomUUID()});
    const tree = init({_id:'qing', data:{first_mes:'井边'}});
    const original = tree.branches[tree.activeBranchId];
    original.nodes.push({id:'reply',content:'瓷瓶', storyTurn:{status:{mood:'心疼'}}});
    original.draftStoryId = 'first';
    original.composer = '练引气';
    tree.activeNodeId = 'reply';
    activate(tree,1,'秘境');
    const camp = tree.branches[tree.activeBranchId];
    assert.equal(camp.openingId,1);
    assert.equal(camp.nodes.length,1);
    assert.equal(camp.composer,undefined);
    assert.equal(camp.draftStoryId,undefined);
    camp.nodes.push({id:'stone',content:'三道金纹'});
    camp.draftStoryId = 'second';
    activate(tree,0,'井边');
    assert.equal(tree.branches[tree.activeBranchId],original);
    assert.equal(tree.activeNodeId,'reply');
    assert.equal(original.nodes[0].content,'井边');
    assert.equal(original.composer,'练引气');
    activate(tree,1,'秘境');
    assert.equal(tree.branches[tree.activeBranchId],camp);
    assert.equal(tree.activeNodeId,camp.nodes[0].id);
    assert.equal(camp.draftStoryId,'second');
    assert.equal(camp.nodes[1].content,'三道金纹');
});

test('work book selection keeps the work tree and header actions', () => {
    const source = readFileSync(new URL('../public/scripts/aita-tavernforge.js', import.meta.url), 'utf8');
    const { document } = new Window();
    document.body.innerHTML = readFileSync(new URL('../public/aita-tavernforge.html', import.meta.url), 'utf8');
    assert.equal(document.querySelectorAll('header #btn-create-new,header #btn-import-file').length, 2);
    assert.equal(document.querySelector('#sidebar-view-switch'),null);
    assert.equal(document.querySelector('#studio-system-link, #system-prompts'),null);
    assert.equal(document.querySelector('#studio-account-role').textContent,'创作者');
    const characters = ['a','b'].map(id=>({_id:id,data:{name:id,tags:[]}}));
    const state = {mode:'characters',characters,lorebooks:[{_id:'a'},{_id:'b'}],searchQuery:''};
    const context = vm.createContext({document,state,activeWork:null,activeWorkBook:null,escapeHtml:String,
        getSelectedCharacter:()=>characters[0], estimateTokens:()=>0, getCharacterTotalBookEntries:()=>({total:0}),
        getCharacterWorldGroup:c=>({key:c._id,name:c._id}), workKey:c=>c._id});
    vm.runInContext(source.slice(source.indexOf('function renderSidebar()'),source.indexOf('function renderMainEditor()')) +
        source.slice(source.indexOf('function workTree('),source.indexOf('async function renderWorkPage('))+';renderSidebar()',context);
    const trees = () => [...document.querySelectorAll('details.work-tree')];
    trees()[1].open=true;
    context.activeWorkBook='b';
    vm.runInContext('renderSidebar()',context);
    assert.deepEqual(trees().map(t=>t.open),[true,true]);
    assert.equal(document.querySelector('[data-work-book="b"][aria-pressed="true"]').textContent,'世界书');
    assert.equal(document.querySelectorAll('[data-select-char]').length,2);
});

test('plot design filters by opening, links an inline award and keeps objective edits independent', async () => {
    const source = readFileSync(new URL('../public/scripts/aita-tavernforge.js',import.meta.url),'utf8');
    const window = new Window();
    const {document} = window;
    const body = document.createElement('div');
    document.body.append(body);
    const media = {assets:[{kind:'reward_voice',id:'a'.repeat(64),name:'约定'}],openings:{},nodes:[
        {id:'a',name:'井边',opening_id:'0',trigger:{type:'enter_scene',scene:'井边'}},
        {id:'b',name:'共用',trigger:{type:'affinity_crosses',threshold:40}},
        {id:'c',name:'守夜',opening_id:'1',trigger:{type:'enter_scene',scene:'秘境'}},
    ]};
    const char = {_id:'qing',_aita:{active_release:'r1'},data:{name:'苏清漪',first_mes:'井边',alternate_greetings:['秘境'],extensions:{aita_media:media}}};
    let writes=0;
    const render = vm.runInNewContext(source.slice(source.indexOf('const characterMediaKinds'),source.indexOf('function renderOpeningMedia('))+
        '\nrenderPlotDesign',{window,document,crypto,state:{characters:[char]},escapeHtml:String,openingSceneName:String,
        getCharacterWorldGroup:()=>({key:'work'}),ApiService:{workObjectives:async()=>({plans:[],revision:0})},
        flushCharacterSave:async()=>{writes++;},saveState(){},
        Option:function(name,value){const o=document.createElement('option');o.textContent=name;o.value=value;return o;}});
    const tick = () => new Promise(resolve=>setTimeout(resolve,0));
    const get = selector => body.querySelector(selector);
    render(body,char,1);
    await tick();
    assert.equal(get('[data-edit-story-node="0"]'),null);
    assert.equal(get('[data-edit-story-node="1"]').textContent,'共用');
    assert.equal(get('[data-edit-story-node="2"]').textContent,'守夜');
    get('[data-new-step]').click();
    get('[data-title]').value='初获信任';
    get('[data-condition]').value='affinity_crosses';
    get('[data-condition]').onchange();
    get('[data-threshold]').value='101';
    await get('[data-add]').onclick();
    assert.match(get('[data-note]').textContent,/1 到 100/);
    get('[data-threshold]').value='40';
    await get('[data-add]').onclick();
    assert.match(get('[data-list]').textContent,/好感达到 40/);
    get('[data-new-step]').click();
    get('[data-title]').value='未提交的目标';
    get('[data-new-story-node]').click();
    assert.equal(get('[name=opening]').value,'1');
    get('[name=node_name]').value='重逢';
    get('[name=scene]').value='营地';
    get('[data-node-award]').click();
    assert.equal(writes,0);
    get('[name=achievement_name]').value='再见';
    get('[data-achievement-rewards] input').click();
    get('details form').dispatchEvent(new window.Event('submit',{cancelable:true}));
    await tick();
    assert.equal(writes,1);
    assert.equal(media.achievements[0].rewards[0].kind,'reward_voice');
    assert.equal(get('[name=achievement]').value,media.achievements[0].id);
    assert.equal(get('[name=node_name]').value,'重逢');
    get('[data-events] form').dispatchEvent(new window.Event('submit',{cancelable:true}));
    await tick();
    assert.equal(writes,2);
    assert.equal(media.nodes[3].opening_id,'1');
    assert.equal(media.nodes[3].achievement_id,media.achievements[0].id);
    assert.equal(get('[data-title]').value,'未提交的目标');
    render(body,char,0);
    await tick();
    assert.equal(get('[data-edit-story-node="3"]'),null);
    assert.equal(get('[data-edit-story-node="0"]').textContent,'井边');
    window.close();
});

test('canvas restores only the selected opening and keeps objective rewards when editing a milestone', async () => {
    const source = readFileSync(new URL('../public/scripts/aita-tavernforge.js', import.meta.url), 'utf8');
    const window = new Window();
    const { document } = window;
    const body = document.body;
    const trigger = { type: 'affinity_crosses', threshold: 40 };
    const media = { assets: [], openings: { 0: { idle_asset: 'other' }, 1: { image_asset: 'camp', idle_asset: 'idle' } },
        nodes: [{ id: 'wrong', opening_id: '0', name: '井边', trigger },
            { id: 'right', opening_id: '1', name: '星火', trigger, video: { asset: 'clip', autoplay: true } }] };
    const char = { _id: 'a', _aita: { active_release: 'r' }, data: {
        name: '师姐', first_mes: '<场景>井边|夏夜|月光</场景>', alternate_greetings: ['<场景>营地|秋夜|篝火</场景>'], extensions: { aita_media: media },
    } };
    const rewards = ['reward_voice', 'reward_video', 'reward_card'].map(kind => ({ kind, name: kind, asset: kind }));
    const plans = [{ character_id: 'a', opening_id: '1', release_id: 'r',
        steps: [{ id: 'goal', trigger, name: '守夜', achievement_id: 'obj-a', observers: ['a'] }],
        achievements: [{ id: 'obj-a', name: '私语', rewards }] }];
    const before = JSON.stringify(char);
    let saved, layout;
    const requests = [];
    const canvas = readFileSync(new URL('../public/scripts/aita-tavernforge-canvas.js', import.meta.url), 'utf8');
    const option = function (name, value) { const o = document.createElement('option'); o.textContent = name; o.value = value; return o; };
    window.aitaPlotBoard = vm.runInNewContext(canvas + '\nglobalThis.aitaPlotBoard', {
        document, Option: option, getComputedStyle: el => window.getComputedStyle(el), clearTimeout, setTimeout,
    });
    const render = vm.runInNewContext(source.slice(source.indexOf('const characterMediaKinds'), source.indexOf('function renderOpeningMedia(')) +
        '\nrenderPlotDesign', { window, document, crypto, showToast: assert.fail, state: { characters: [char] }, escapeHtml: String, openingSceneName: String,
        getCharacterWorldGroup: () => ({ key: 'work' }), ApiService: { characterMediaPath: (kind, id) => { requests.push(kind + '/' + id); return '/' + kind + '/' + id; },
            plotLayout: async (role, index, body) => {
                assert.equal(role, char);
                assert.equal(index, 1);
                if (body) layout = body.layout;
                return { layout, version: null };
            },
            workObjectives: async (_, payload) => {
                if (payload) saved = structuredClone(payload.plans);
                return { revision: 1, plans: structuredClone(plans) };
            } },
        Option: function (name, value) { const o = document.createElement('option'); o.textContent = name; o.value = value; return o; } });
    render(body, char, 1);
    await new Promise(resolve => setTimeout(resolve, 0));
    const get = s => body.querySelector(s);
    const openings = body.querySelectorAll('.studio-openings button');
    assert.equal(openings.length, 2);
    assert.equal(openings[0].querySelector('.opening-art').textContent, '井');
    assert.equal(openings[0].getAttribute('aria-pressed'), 'false');
    assert.equal(openings[1].getAttribute('aria-pressed'), 'true');
    assert.equal(openings[1].querySelector('strong').textContent, '营地');
    assert.equal(openings[1].querySelector('small').textContent, '秋夜 · 篝火');
    assert.equal(openings[1].querySelector('em').textContent, '私语');
    assert.equal(get('[data-rule="wrong"]'), null);
    assert.equal(get('[data-graph] [data-kind="scene_idle"]').dataset.asset, 'idle');
    assert.equal(get('[data-graph] [data-kind="node_video"]').dataset.asset, 'clip');
    assert.equal(body.querySelectorAll('[data-graph] [data-asset]').length, 6);
    assert.ok(get('[data-kind="opening_video"].pc-empty'));
    assert.equal(body.querySelectorAll('.flow-asset').length, 7);
    assert.ok(get('.flow-start .flow-poster'));
    assert.ok(requests.filter(key => key === 'opening_image/camp').length >= 2);
    assert.equal(get('.flow-panel').parentElement, get('.flow-view'));
    assert.equal(get('.flow-menu').hidden, true);
    const query = get('.flow-library input');
    query.value = '营地 私语';
    query.oninput();
    assert.ok(get('.flow-result').textContent.includes('营地'));
    assert.equal(get('.flow-results').textContent.includes('井边'), false);
    query.value = '不会存在的测试名称';
    query.oninput();
    assert.equal(get('.flow-result'), null);
    query.value = '营地';
    query.oninput();
    const type = get('.flow-library select:last-of-type');
    type.value = '素材空位';
    type.onchange();
    assert.equal(body.querySelectorAll('.flow-result').length, 1);
    get('.flow-result').click();
    assert.ok(get('.flow-selected .pc-empty'));
    assert.ok(get('.flow-excluded'));
    assert.equal(layout, undefined);
    get('.flow-library button:last-child').click();
    assert.equal(get('.flow-excluded'), null);
    get('.flow-asset .pc-tile').click();
    const input = get('.flow-panel textarea');
    input.value = '篝火旁的营地';
    input.oninput();
    [...body.querySelectorAll('.flow-tools button')].find(b => b.textContent === '保存布局').click();
    assert.equal(layout.nodes.find(n => n.key === 'slot.opening_image').prompt, input.value);
    get('[data-kind="scene_idle"]').click();
    assert.equal(get('.flow-panel textarea').value, '');
    get('[data-graph] [data-award]').click();
    get('.flow-panel .flow-head button').click();
    assert.equal(get('[data-goals] [data-award]').value, '私语');
    get('[data-title]').value = '更名';
    await get('[data-add]').onclick();
    await get('[data-save]').onclick();
    assert.equal(saved[0].steps[0].name, '更名');
    assert.deepEqual(saved[0].achievements, plans[0].achievements);
    assert.equal(JSON.stringify(char), before);
    window.close();
});

test('players are peers of character entries, edit independently and share the work revision', async () => {
    const source = readFileSync(new URL('../public/scripts/aita-tavernforge.js', import.meta.url), 'utf8');
    const { document } = new Window();
    document.body.innerHTML='<div id="sidebar-list"></div><main></main>';
    const char={_id:'hero',data:{name:'白洁',first_mes:'卧室',alternate_greetings:['门口'],description:'保密'}};
    const state={characters:[char],lorebooks:[],searchQuery:''};
    const draft={title:'北城',members:[{id:'hero',release_id:'v1',public_bio:'老师'}],tags:[],
        personas:[{id:'wang',name:'王申',description:'丈夫'},{id:'dong',name:'东子',description:'表弟'}],casting:[]};
    let writes=0;
    const api={workInfo:async (work,body)=>{
        assert.equal(work,'work');
        if(body){assert.equal(body.revision,3);writes++;return {revision:4};}
        return {draft,revision:3};
    },publicDirectory:async()=>({characters:[{id:'hero',release_id:'v1'}]})};
    const main=document.querySelector('main');
    const context=vm.createContext({document,state,activeWork:'work',activeWorkBook:null,activePersona:'wang',pageEdits:new Map(),
        escapeHtml:String,crypto,TextEncoder,openingSceneName:String,workKey:()=> 'work',getCharacterWorldGroup:()=>({key:'work'}),
        ApiService:api,renderAll(){},confirm:()=>true});
    vm.runInContext(source.slice(source.indexOf('function workTree(')),context);
    const sidebar=document.querySelector('#sidebar-list');
    sidebar.innerHTML=context.workTree('北城',[char],()=>'<div data-select-char>白洁</div>');
    await context.loadPersonaList(sidebar.firstChild);
    assert.equal(sidebar.querySelectorAll('.work-tree>div>small').length,2);
    assert.equal(sidebar.querySelector('[data-count]').textContent,'2');
    assert.equal(sidebar.querySelector('[data-persona="wang"]').getAttribute('aria-pressed'),'true');
    assert.equal(sidebar.querySelector('[data-work-page]:not([data-persona])').getAttribute('aria-pressed'),'false');
    const render=async()=>{
        await context.renderWorkPage(main);
        for(let i=0; i<50 && !main.querySelector('.persona-actions'); i++)await new Promise(r=>setTimeout(r,2));
    };
    await render();
    assert.equal(main.querySelector('iframe'),null);
    assert.equal(main.querySelectorAll('.persona-opening').length,2);
    const name=main.querySelector('.persona-profiles section label input');
    name.value='王先生';name.oninput();
    assert.equal(sidebar.querySelector('[data-persona="wang"] strong').textContent,'王先生');
    const check=main.querySelector('.persona-opening input');
    check.checked=true;check.onchange();
    assert.deepEqual([...draft.casting[0].persona_ids],['wang']);
    assert.equal(draft.casting[0].sha256,await context.greetingHash('卧室'));
    assert.equal(main.querySelector('[data-outfit]'),null);
    api.characterMediaPath=(kind,id)=>'/'+kind+'/'+id;
    api.uploadCharacterMedia=async kind=>{assert.equal(kind,'avatar');return {id:'a'.repeat(64)};};
    const file=main.querySelector('.persona-avatar input');
    Object.defineProperty(file,'files',{value:[{}]});
    await file.onchange();
    assert.equal(draft.personas[0].avatar,'a'.repeat(64));
    assert.equal(sidebar.querySelector('[data-persona="wang"] img').getAttribute('src'),'/avatar/'+draft.personas[0].avatar);
    main.querySelector('[data-remove-avatar]').click();
    assert.equal(draft.personas[0].avatar,undefined);
    assert.equal(sidebar.querySelector('[data-persona="wang"] span').textContent,'王');
    await file.onchange();
    context.activePersona='dong';
    await render();
    assert.equal(main.querySelector('.persona-profiles section label input').value,'东子');
    assert.equal(main.querySelector('.persona-opening input').checked,false);
    assert.equal(writes,0);
    await main.querySelector('[data-save]').onclick();
    assert.equal(writes,1);
    const pick=main.querySelector('.persona-actions select');
    pick.value='hero';pick.onchange();
    assert.equal(draft.personas[2].description,'老师');
    assert.equal(draft.personas[2].name,'白洁');
    assert.equal(char.data.description,'保密');
    assert.equal(draft.casting.length,1);
    assert.equal(writes,1);
});
