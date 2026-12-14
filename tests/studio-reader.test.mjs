import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const script = readFileSync(new URL('../public/scripts/aita-tavernforge.js', import.meta.url), 'utf8');
const source = script.slice(script.indexOf('function studioReplyText('), script.indexOf('function renderRightSidebar('));

async function mount(published = false) {
    const tree = { activeBranchId: 'here' };
    const branch = {id: 'here', ...(published && {publishedSession: 'saved',
        openingImage: {location:'井边', path:'/story/opening-image/x/y/0'}})};
    const char = {_id:'qing',data:{name:'师姐', first_mes:'井边', alternate_greetings:['营地'],
        extensions:{aita_media:{openings:[{image_asset:'first'},{image_asset:'second',idle_asset:'loop'}]}}}};
    let props;
    const win = { mountReader(value) { props = value; } };
    const frame = {isConnected:true, contentWindow:win, contentDocument:{
        body:{}, documentElement:{}, createElement:()=>({}), head:{append(client){ assert.equal(arguments.length, 1); assert.equal(client.src, '/scripts/aita-tavernforge-reader.js'); client.onload(); }},
    }};
    const load = vm.runInNewContext(source + '\nmountStudioReader', {
        TextEncoder, Response, ReadableStream, Blob, state:{userName:'你'}, activeReplies:new Set(),
        getSelectedCharacter:()=>char, workKey:()=> 'work', getCharacterWorldGroup:()=>({name:'问道'}),
        ApiService:{publicDirectory:async()=>({characters:[]}),characterMediaPath:(kind,id)=>'/api/aita-content/media/'+kind+'/'+id},
        sendChatMessage:async (_, text, reader)=>{
            reader.onEvent({type:'preview', blocks:[{text}]});
            reader.onEvent({type:'final',raw_reply:'hidden',turn:{blocks:[{speaker:'师姐',text}]}});
        },
    });
    await load(frame, char, tree, branch, 1,
        [{role:'char', storyTurn:{scene:['营地'],blocks:[{text:'{user}，夜深了。{{user}}请坐。',speaker:'{{char}}'}]}}], ()=>{});
    return {props, tree, bridge:win.readerBridge};
}

test('H5 draft uses selected opening media and forwards only display events', async () => {
    const {props, tree, bridge} = await mount();
    assert.equal(props.exit, undefined);
    assert.equal(props.rows[0].work_title, '问道');
    assert.equal(props.actorId, 'qing');
    assert.equal(props.story.story_media.opening_image.path, '/api/aita-content/media/opening_image/second');
    assert.equal(props.story.story_media.scene_videos['营地'], '/api/aita-content/media/scene_idle/loop');
    const send = () => bridge.post('say', {session:'here',text:'你好'}, new AbortController());
    const data = (await (await send()).text()).trim().split('\n').map(s=>JSON.parse(s));
    assert.deepEqual(data.map(e=>e.type), ['preview','final']);
    assert.equal(data[1].sequence,1);
    assert.equal(data[1].raw_reply,undefined);
    tree.activeBranchId = 'elsewhere';
    await assert.rejects(send, /切换/);
});

test('H5 published previews never use draft media or switch draft openings', async () => {
    const {props, bridge} = await mount(true);
    assert.equal(props.story.session,'saved');
    assert.equal(props.story.story_media.opening_image.path,'/story/opening-image/x/y/0');
    assert.equal(props.story.character.openings.length,0);
    assert.equal(bridge.assets.size,0);
});

test('Studio resolves earlier model replies before handing history to H5', async () => {
    const {props} = await mount(true);
    const line = props.story.history[0].turn.blocks[0];
    assert.equal(line.text, '你，夜深了。你请坐。');
    assert.equal(line.speaker, '师姐');
});
