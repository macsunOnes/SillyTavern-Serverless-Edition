import memorySchema from '../../migrations/0014_story_memory.sql?raw';
import { processMemory, backfillMemory, memoryEvidence, recentMemory, observerSnapshot } from '../../src/worker/routes/story-memory';
import vectorSchema from '../../migrations/0013_aita_camp_vectors.sql?raw';
import { processCampJobs, recallCampTurns } from '../../src/worker/routes/story-camp-vectors';
import { campHistory } from '../../src/worker/routes/story-camp';
import { applyD1Migrations, createExecutionContext, env, waitOnExecutionContext } from 'cloudflare:test';
import { beforeAll, expect, it, vi } from 'vitest';
import schema from '../../migrations/0001_single_instance.sql?raw';
import characterSchema from '../../migrations/0004_liveavatar_story_characters.sql?raw';
import historySchema from '../../migrations/0003_liveavatar_story_history.sql?raw';
import storySchema from '../../migrations/0002_liveavatar_story.sql?raw';
import worker from '../../src/worker/index';
import { HttpError, json } from '../../src/worker/http';
import { Router } from '../../src/worker/router';
import { resolveCharacter, storyCatalog } from '../../src/worker/routes/story-characters';
import { putState } from '../../src/worker/storage/state';
import { cleanStoryTranscript } from '../../src/worker/routes/story-fish';
import { normalizeStoryReplyTags, parseTurn, previewStoryBlocks, expandStoryTurn, withoutStoryPlayerDialogue } from '../../src/worker/routes/story-format';
import releaseSchema from '../../migrations/0006_aita_character_publication.sql?raw';
import { boundStoryPersona, registerStoryRoutes, renderPersonaPrompt } from '../../src/worker/routes/story';
import linkSchema from '../../migrations/0008_aita_story_st_chat.sql?raw';
import voiceSchema from '../../migrations/0011_aita_story_voice.sql?raw';
import { archiveStoryVoice } from '../../src/worker/routes/story-voice-archive';
import branchSchema from '../../migrations/0009_aita_story_branches.sql?raw';
import suggestionSchema from '../../migrations/0007_aita_story_suggestions.sql?raw';
import type { StoryCard, StoryEntry, StoryBlock } from '../../src/worker/routes/story-format';

const opening = '<场景>小院|夜|静</场景>\n苏清漪：「{{user}}，进来吧。」\n<状态>30|平静|来得正好</状态>\n<选项>进屋|留在门口|向她问好</选项>';
const reply = '<场景>小院|深夜|灯火暖</场景>\n苏清漪：「赵乾炼气圆满。」\n<状态>31|平静|他记得赵乾</状态>';

it.each([
    ['[背景音乐]我想请你看一看这封信。', '我想请你看一看这封信。'],
    ['师姐，我好像突破了。 [噪音]', '师姐，我好像突破了。'],
    ['<|speaker:0|>［回声］慢一点。【背景有其他人的说话声】', '慢一点。'],
    ['先等等。[吸气声]我有事想问。', '先等等。我有事想问。'],
    ['[困惑][苦恼]我该怎么跟财务解释？', '我该怎么跟财务解释？'],
    ['[关心]好[期待]吗[担忧][疑惑][疑问]？', '好吗？'],
    ['那张，[轻声]是我签的。', '那张，是我签的。'],
    ['[轻声耳语][ background music ]。', ''],
    ['[beep]', ''],
    ['【其他声学注记】。', ''],
    ['[beep]师姐，请等一下。', '师姐，请等一下。'],
    ['我想问一件事。[背景嘈杂声]', '我想问一件事。'],
    ['请查一下【灵根】和[旧名]。', '请查一下【灵根】和[旧名]。'],
])('keeps spoken words while removing known Fish Audio annotations (%#)', (input, expected) => {
    expect(cleanStoryTranscript(input)).toBe(expected);
});

it('preserves character dialogue and second-person narration while removing a leading player echo', () => {
    const input = '我想请你看一看这封信。';
    expect(withoutStoryPlayerDialogue('「我想请你看一看', '师姐', input)).toBe('');
    expect(withoutStoryPlayerDialogue([
        '「我想请你看一看这封信……有事相求。」',
        '你只觉得灯光暗了一些。',
        '师姐：「我想请你看一看这封信？你说的是这句？」',
        '玩家：「我决定立刻离开。」',
        '侍从：「请留步。」',
    ].join('\n'), '师姐', input)).toBe([
        '你只觉得灯光暗了一些。',
        '师姐：「我想请你看一看这封信？你说的是这句？」',
        '侍从：「请留步。」',
    ].join('\n'));
});

async function publishFixture(id: string, data: StoryCard, entries: StoryEntry[], scenePolicy = 'required') {
    const release = id + '-new';
    const content = JSON.stringify({ card: { data }, world: { entries }, subtitle: '', scenePolicy, optionLength: 28 });
    await env.DB.batch([
        env.DB.prepare(`INSERT INTO aita_character_releases VALUES (?, ?, 1, ?, 'test', 0)`).bind(id, release, content),
        env.DB.prepare('INSERT INTO aita_character_directory VALUES (?, ?)').bind(id, release),
    ]);
}

it('keeps the prior validated scene for inherited continuation with an incomplete new scene', () => {
    const previous = ['小院', '深夜', '平静'];
    const malformed = '<场景>只有一个值</场景>\n苏清漪：「请进。」\n<状态>30|平静|来了。</状态>';
    expect(parseTurn(malformed, '苏清漪', false, { scenePolicy: 'inherit' }, previous)).toMatchObject({ scene: previous });
    expect(() => parseTurn(malformed, '苏清漪', false, { scenePolicy: 'required' }, previous)).toThrow('回复缺少完整的场景');
    expect(() => parseTurn(malformed, '苏清漪', false, { scenePolicy: 'inherit' })).toThrow('回复缺少完整的场景');
});

it('uses the stored status only when continuing a story without a valid update', () => {
    const previous = { affinity: 29, mood: '平静', thought: '来了。' };
    const continuation = '<场景>院子|深夜|烛火</场景>\n苏清漪：「请进。」';
    expect(parseTurn(continuation, '苏清漪', false, { scenePolicy: 'required' }, undefined, previous).status).toEqual(previous);
    expect(() => parseTurn(continuation, '苏清漪', false, { scenePolicy: 'required' })).toThrow('回复缺少完整的状态');
});

beforeAll(async () => {
    await applyD1Migrations(env.DB, [['0001_single_instance.sql', schema], ['0002_liveavatar_story.sql', storySchema], ['0003_liveavatar_story_history.sql', historySchema], ['0004_liveavatar_story_characters.sql', characterSchema], ['0006_aita_character_publication.sql', releaseSchema], ['0007_aita_story_suggestions.sql', suggestionSchema], ['0008_aita_story_st_chat.sql', linkSchema], ['0009_aita_story_branches.sql', branchSchema], ['0011_aita_story_voice.sql', voiceSchema]].map(([name, sql]) => ({
        name: name!, queries: sql!.split(';').map(query => query.trim()).filter(Boolean),
    })));
    await applyD1Migrations(env.DB, [{ name: '0013_aita_camp_vectors.sql',
        queries: vectorSchema.trim().split(/;\n(?=CREATE |INSERT )/u),
    }]);
    await publishFixture('suqingyi', { name: '苏清漪', first_mes: opening, description: '{{char}}认得{{user}}。' },
        [{ keys: ['赵乾'], content: '赵乾的修为是炼气圆满。' }]);
    await env.DB.prepare(`INSERT INTO ai_capability_profiles
        (capability, model_id, enabled, declarations_json, updated_at) VALUES ('chat', 'test-model', 1, '{}', 0)`).run();
});

it('repairs complete model metadata only on the leading scene and trailing state lines', () => {
    const reply = '<场景>汴州灾民营｜深秋晨｜寒风卷尘>\r\n苏晚棠：「陛下，请看粮册。」\r\n<状态>32｜紧张｜账目对不上。>';
    const normalized = normalizeStoryReplyTags(reply);
    expect(parseTurn(normalized, '苏晚棠', false, { scenePolicy: 'required' })).toMatchObject({
        scene: ['汴州灾民营', '深秋晨', '寒风卷尘'], status: { affinity: 32, mood: '紧张', thought: '账目对不上。' },
    });
    for (const other of [
        '她对陛下一礼。\n<场景>汴州灾民营|清晨|寒风>',
        '<场景>汴州灾民营|清晨>',
        '<场景>汴州灾民营|清晨|寒风>她递过粮册。',
        '她对陛下一礼。\n<状态>32|紧张|账目对不上。>\n太监推开门。',
    ]) expect(normalizeStoryReplyTags(other)).toBe(other);
});

it('keeps existing QA stories on their pinned card while opening new stories with the published card', async () => {
    const world = { entries: [{ keys: ['井边'], content: '旧故事的世界书。' }] };
    const data = { name: '苏清漪', first_mes: opening, character_book: world };
    await putState(env, 'character', '苏清漪.png', { data });
    const bindings = { ...env, STORY_CATALOG: env.DB };
    expect((await resolveCharacter(bindings, 'suqingyi')).release).toBe('suqingyi-new');
    expect(await resolveCharacter(bindings, 'suqingyi', 'suqingyi-v1')).toMatchObject({
        release: 'suqingyi-v1', card: { data }, world,
    });
    await expect(resolveCharacter(bindings, 'suwantang', 'suqingyi-v1')).rejects.toMatchObject({ status: 404 });
});

it('removes a test character from the catalog while its existing story stays playable', async () => {
    const replyWithoutScene = reply.split('\n').slice(1).join('\n');
    const run = vi.fn(async () => new Response(
        `data: ${JSON.stringify({ choices: [{ delta: { content: replyWithoutScene } }] })}\n\ndata: [DONE]\n\n`,
        { headers: { 'Content-Type': 'text/event-stream' } },
    ));
    const bindings = { ...env, AITA_CONTENT_PUBLISHERS: 'test', AI: { run } as unknown as Ai };
    async function send(path: string, payload: object, method = 'POST', as: Env = bindings) {
        return worker.fetch(new Request('https://sillytavern.test' + path, {
            method, body: JSON.stringify(payload), headers: { 'Content-Type': 'application/json' },
        }) as Parameters<typeof worker.fetch>[0], as, createExecutionContext());
    }
    const character_id = 'test-removal';
    const base = '/api/aita-content/' + character_id;
    const story = '/api/liveavatar/story/';
    expect((await send(base + '/draft', {
        revision: 0, card: { spec: 'chara_card_v2', data: { name: '苏清漪', first_mes: opening } }, world: { entries: [] },
    }, 'PUT')).status).toBe(200);
    const released = await send(base + '/publish', { revision: 1, active_release: null });
    expect(released.status).toBe(200);
    const { release_id } = await released.json<{ release_id: string }>();
    const opened = await send(story + 'start', { character_id });
    expect(opened.status).toBe(200);
    const { session } = await opened.json<{ session: string }>();
    expect((await send(base + '/draft', { revision: 1, active_release: release_id }, 'DELETE',
        { ...bindings, AITA_CONTENT_PUBLISHERS: '', AITA_CONTENT_EDITORS: 'test' })).status).toBe(403);
    expect((await send(base + '/draft', { revision: 1, active_release: 'stale' }, 'DELETE')).status).toBe(409);
    expect((await send(base + '/draft', { revision: 1, active_release: release_id }, 'DELETE')).status).toBe(200);
    expect((await storyCatalog(env)).map(character => character.id)).not.toContain(character_id);
    expect((await send(story + 'start', { character_id })).status).toBe(404);
    expect(await (await send(story + 'list', { character_id })).json()).toMatchObject({ sessions: [{ session }] });
    expect(await (await send(story + 'list', { scope: 'account' })).json()).toMatchObject({
        sessions: expect.arrayContaining([{ session, character_id, release_id, character_name: '苏清漪',
            title: '', updatedAt: expect.any(Number), main_chat: null, fork_sequence: null }]),
    });
    const resumed = await send(story + 'resume', { session, character_id });
    expect(await resumed.json()).toMatchObject({ session, character: { release_id } });
    const continuation = await send(story + 'say', { session, text: '赵乾现在是什么修为？' });
    expect(await continuation.text()).toContain('"type":"final"');
    expect(run).toHaveBeenCalledTimes(2);
    expect(await (await send(story + 'resume', { session, sync: true })).json()).toMatchObject({
        latest_sequence: 1, history: [expect.objectContaining({ sequence: 0 }),
            expect.objectContaining({ sequence: 1, choice: '赵乾现在是什么修为？',
                turn: expect.objectContaining({ scene: ['小院', '夜', '静'] }) })],
    });
});

it('applies the current player name to each new turn while preserving the saved opening and submitted text', async () => {
    const run = vi.fn().mockImplementation(() => Promise.resolve(new Response(
        `data: ${JSON.stringify({ choices: [{ delta: { content: reply } }] })}\n\ndata: [DONE]\n\n`,
        { headers: { 'Content-Type': 'text/event-stream' } },
    )));
    const bindings = { ...env, AI: { run } as unknown as Ai };
    const send = (action: string, payload: object) => {
        const task = createExecutionContext();
        const response = worker.fetch(new Request(`https://sillytavern.test/api/liveavatar/story/${action}`, {
            method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
        }) as Parameters<typeof worker.fetch>[0], bindings, task);
        return { response, task };
    };

    const firstName = '青禾$&｜「';
    const currentName = '新竹';
    const text = '赵乾现在是什么修为？请照样记下 {{user}}。';
    const start = send('start', { player_name: firstName });
    const startResponse = await start.response;
    expect(startResponse.status).toBe(200);
    const initial = await startResponse.json<{ session: string; turn: { blocks: unknown[] } }>();
    const { session } = initial;
    expect(initial.turn.blocks).toEqual([{ block_id: '0', kind: 'dialogue', speaker: '苏清漪', text: `${firstName}，进来吧。` }]);
    await waitOnExecutionContext(start.task);

    const say = send('say', { session, text, player_name: currentName });
    const sayResponse = await say.response;
    expect(sayResponse.headers.get('content-type')).toContain('application/x-ndjson');
    const events = (await sayResponse.text()).trim().split('\n').map(line => JSON.parse(line));
    await waitOnExecutionContext(say.task);
    expect(events.at(-1)).toMatchObject({ type: 'final', session, turn: { options: [] } });
    const messages = run.mock.calls[0]?.[1].messages;
    expect(messages[0].content).toContain('赵乾的修为是炼气圆满。');
    expect(messages[0].content).toContain('苏清漪认得新竹。');
    expect(messages[0].content).toContain(JSON.stringify(currentName));
    expect(messages.at(-1).content).toContain(text);

    const created = send('start', {});
    const second = await (await created.response).json<{ session: string; turn: { blocks: unknown[] } }>();
    expect(second.session).not.toBe(session);
    expect(second.turn.blocks).toMatchObject([{ speaker: '苏清漪', text: '你，进来吧。' }]);
    const list = send('list', {});
    const summary = await (await list.response).json<{ sessions: { session: string; title: string }[] }>();
    expect(summary.sessions).toEqual(expect.arrayContaining([expect.objectContaining({ session, title: text }),
        expect.objectContaining({ session: second.session, title: '' })]));
    const resume = send('resume', { session });
    const restored = await (await resume.response).json();
    expect(restored).toMatchObject({ session, history: [{ choice: null, turn: initial.turn }, { choice: text }],
        options: [] });

    const stale = send('choose', { session, choice: '进屋' });
    expect((await stale.response).status).toBe(404);
    expect((await send('options', { session }).response).status).toBe(404);
    expect(JSON.stringify(run.mock.calls[0]?.[1].messages)).not.toContain('<选项>');
});

it.each([null, { name: '青禾' }, '青禾\n新竹', '禾'.repeat(400)])('uses the default address for an invalid player name (%#)', async playerName => {
    const context = createExecutionContext();
    const response = await worker.fetch(new Request('https://sillytavern.test/api/liveavatar/story/start', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ player_name: playerName }),
    }) as Parameters<typeof worker.fetch>[0], env, context);
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ turn: { blocks: [{ speaker: '苏清漪', text: '你，进来吧。' }] } });
    await waitOnExecutionContext(context);
});

it('does not emit or save an extra player line as part of the story turn', async () => {
    const playerLine = '你看着师姐，声音有些沙哑：「我想请你看一看这封信……还有件事。」';
    const output = reply.replace('苏清漪：', `${playerLine}\n你感觉晚风凉了一点。\n苏清漪：`);
    const run = vi.fn().mockImplementation(() => Promise.resolve(new Response(
        `data: ${JSON.stringify({ choices: [{ delta: { content: output } }] })}\n\ndata: [DONE]\n\n`,
        { headers: { 'Content-Type': 'text/event-stream' } },
    )));
    const bindings = { ...env, AI: { run } as unknown as Ai };
    async function send(path: string, body: object) {
        const ctx = createExecutionContext();
        const response = await worker.fetch(new Request(`https://sillytavern.test/api/liveavatar/story/${path}`, {
            method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
        }) as Parameters<typeof worker.fetch>[0], bindings, ctx);
        const data = await response.text();
        await waitOnExecutionContext(ctx);
        return data;
    }
    const { session } = JSON.parse(await send('start', {}));
    const text = '我想请你看一看这封信。';
    const events = (await send('say', { session, text })).trim().split('\n').map(line => JSON.parse(line));
    expect(events.map(event => event.type)).toContain('preview');
    const blocks = [{ text: '你感觉晚风凉了一点。' }, { speaker: '苏清漪', text: '赵乾炼气圆满。' }];
    expect(events.at(-1)).toMatchObject({ type: 'final', turn: { blocks } });
    expect(JSON.stringify(events)).not.toContain('还有件事');

    const stored = await env.DB.prepare(`SELECT choice, raw, turn_json FROM liveavatar_story_transcript
        WHERE session_id = ? AND sequence = 1`).bind(session).first<{ choice: string; raw: string; turn_json: string }>();
    expect(stored?.choice).toBe(text);
    expect(stored?.raw).toContain(playerLine);
    expect(JSON.parse(stored!.turn_json)).toMatchObject({ blocks });
    const head = await env.DB.prepare('SELECT history_json FROM liveavatar_story_turns WHERE id = ?')
        .bind(session).first<{ history_json: string }>();
    expect(head?.history_json).not.toContain('还有件事');
});

it('keeps stories per character, and restores inherited scenes without action sets', async () => {
    const status = '\n<状态>28|平静|等他答复</状态>';
    const start = `<场景>御书房|夜|烛火微暖</场景>\n苏晚棠：「请看折子。」${status}\n<选项>接过折子|品尝蜜糕|询问近况</选项>`;
    const alternate = start.replace('御书房', '汴州灾民营');
    await publishFixture('suwantang', { name: '苏晚棠', first_mes: start, alternate_greetings: [alternate] },
        [{ enabled: true, keys: ['账册'], content: '账册在御书房。' }], 'inherit');
    const output = [
        `苏晚棠：「账册在这儿。」${status}\n<选项>翻看账册|继续询问|放下折子</选项>`,
        `<场景>御花园|深夜|雨声</场景>\n苏晚棠：「到了。」${status}\n<选项>找处避雨|撑开纸伞|沿路走走</选项>`,
    ];
    const run = vi.fn().mockImplementation(() => Promise.resolve(new Response(
        `data: ${JSON.stringify({ choices: [{ delta: { content: output.shift() } }] })}\n\ndata: [DONE]\n\n`,
        { headers: { 'Content-Type': 'text/event-stream' } },
    )));
    const bindings = { ...env, AI: { run } as unknown as Ai };
    async function send(path: string, body: object) {
        const ctx = createExecutionContext();
        const response = await worker.fetch(new Request(`https://sillytavern.test/api/liveavatar/story/${path}`, {
            method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
        }) as Parameters<typeof worker.fetch>[0], bindings, ctx);
        const data = await response.text();
        await waitOnExecutionContext(ctx);
        return { response, data };
    }
    const catalog = JSON.parse((await send('characters', {})).data);
    expect(catalog.characters.map((item: { id: string }) => item.id)).toEqual(['suqingyi', 'suwantang']);
    expect(catalog.characters[1].openings.map((item: { title: string }) => item.title)).toEqual(['御书房', '汴州灾民营']);
    const created = JSON.parse((await send('start', { character_id: 'suwantang', opening_id: '1' })).data);
    const { session } = created;
    expect(JSON.parse((await send('list', { character_id: 'suwantang' })).data).sessions)
        .toContainEqual(expect.objectContaining({ session, opening_id: '1' }));
    const say = await send('say', { session, text: '看一下账册。' });
    const sameScene = JSON.parse(say.data.trim().split('\n').at(-1)!);
    expect(sameScene).toMatchObject({ type: 'final', turn: { scene: ['汴州灾民营', '夜', '烛火微暖'],
        schema_version: 1, blocks: [{ kind: 'dialogue', speaker: '苏晚棠' }] } });
    expect(run.mock.calls[0]?.[1].messages[0].content).toContain('账册在御书房。');
    const next = await send('say', { session, text: '询问赈银' });
    expect(JSON.parse(next.data.trim().split('\n').at(-1)!))
        .toMatchObject({ type: 'final', turn: { scene: ['御花园', '深夜', '雨声'], options: [] } });
    const resumed = JSON.parse((await send('resume', { session, character_id: 'suwantang' })).data);
    expect(resumed.history.map((item: { turn: { scene: string[] } }) => item.turn.scene[0]))
        .toEqual(['汴州灾民营', '汴州灾民营', '御花园']);
    expect(resumed.history.at(-1).choice).toBe('询问赈银');
    expect((await send('resume', { session, character_id: 'suqingyi' })).response.status).toBe(404);
    expect(JSON.parse((await send('list', { character_id: 'suqingyi' })).data).sessions)
        .not.toEqual(expect.arrayContaining([expect.objectContaining({ session })]));
});

it.each(['complete', 'short', 'interrupted', 'short then interrupted', 'global prompt'])('streams drafts without replacing actions (%s)', async (retry) => {
    let upstream!: ReadableStreamDefaultController<Uint8Array>;
    const encoder = new TextEncoder();
    const run = vi.fn().mockImplementation(() => Promise.resolve(new Response(
        new ReadableStream<Uint8Array>({ start(controller) { upstream = controller; } }),
        { headers: { 'Content-Type': 'text/event-stream' } },
    )));
    const bindings = { ...env, AI: { run } as unknown as Ai };
    async function send(action: string, payload: object) {
        const context = createExecutionContext();
        const response = await worker.fetch(new Request(`https://sillytavern.test/api/liveavatar/story/${action}`, {
            method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
        }) as Parameters<typeof worker.fetch>[0], bindings, context);
        return { response, context };
    }
    function delta(content: string) {
        upstream.enqueue(encoder.encode(`data: ${JSON.stringify({ choices: [{ delta: { content } }] })}\n\n`));
    }
    const { response: started } = await send('start', {});
    const opening = await started.json<{ session: string; turn: { actions: unknown } }>();
    const { session } = opening;
    if (retry === 'global prompt') {
        await env.DB.prepare("UPDATE ai_capability_profiles SET model_id = '@cf/qwen/qwen3.8-27b' WHERE capability = 'chat'").run();
        await env.DB.prepare("INSERT INTO settings (section, key, value_json, etag, created_at, updated_at) VALUES ('aita', 'choices_prompt', ?, 'test', 0, 0)")
            .bind(JSON.stringify({ prompt: '从玩家视角起草 {{suggestionNumber}} 条新线索。', temperature: 0, top_p: 0.75, top_k: 17, repetition_penalty: 1.2 })).run();
    }
    const { response, context } = await send('suggestions', { session, player_name: '新竹', previous: ['我先问候。'] });
    expect(response.headers.get('content-type')).toContain('application/x-ndjson');
    const reader = response.body!.pipeThrough(new TextDecoderStream()).getReader();
    await vi.waitFor(() => expect(run).toHaveBeenCalledTimes(1));
    const messages = run.mock.calls[0]?.[1].messages;
    expect(messages.map((m: { role: string }) => m.role)).toEqual(['system', 'user']);
    if (retry === 'global prompt') {
        expect(run.mock.calls[0]?.[1]).toMatchObject({ temperature: 0, top_p: 0.75, top_k: 17, repetition_penalty: 1.2 });
    }
    expect(messages[0].content).toContain(retry === 'global prompt' ? '起草 4 条新线索' : '只给出 4 条剧情建议');
    expect(messages[0].content).toContain('新竹');
    expect(messages[0].content).toContain('进来吧');
    expect(messages[0].content).not.toContain('我先问候。');
    expect(messages[1].content).toContain('你是玩家本人');
    expect(messages.map((m: { content: string }) => m.content).join('')).not.toMatch(/自称“|用“[^”]+”起句/u);
    expect(messages[0].content).not.toMatch(/从完整正文摘取|在完整句子中/u);
    delta('无法解析的说明。\n【师姐】师姐，听我说。\n【好】好，明晚我来。\n`【探听动静】我在门边停下，');
    delta('问她刚才听到了什么。`\n');
    expect(await reader.read()).toMatchObject({
        done: false, value: JSON.stringify({ type: 'suggestion', index: 0, label: '探听动静', text: '我在门边停下，问她刚才听到了什么。' }) + '\n',
    });
    const { response: snapshot } = await send('resume', { session });
    expect(await snapshot.json()).toMatchObject({ history: [{ choice: null }], actions: opening.turn.actions });
    const remaining = '1. 【确认来人】师姐，门外是谁？\n- 【打听赵乾】我请她坐下来谈，想问她赵乾去了哪里。\n【查看井台】我决定先去井边看看。';
    if (retry === 'short' || retry === 'interrupted' || retry === 'short then interrupted') {
        const ending = retry === 'interrupted' ? 'data: {"error":"upstream failure"}\n\n' : 'data: [DONE]\n\n';
        upstream.enqueue(encoder.encode(ending));
        upstream.close();
        await vi.waitFor(() => expect(run).toHaveBeenCalledTimes(2));
        expect(run.mock.calls[1]?.[1].messages[0].content).toContain('只给出 3 条剧情建议');
    }
    if (retry === 'short then interrupted') {
        delta('非标准输出，不加入本批。\n');
        upstream.enqueue(encoder.encode('data: {"error":"upstream failure"}\n\n'));
        upstream.close();
        await vi.waitFor(() => expect(run).toHaveBeenCalledTimes(3));
        expect(run.mock.calls[2]?.[1].messages[0].content).toContain('只给出 3 条剧情建议');
    }
    delta(remaining);
    upstream.enqueue(encoder.encode('data: [DONE]\n\n'));
    upstream.close();
    let tail = '';
    for (let next = await reader.read(); !next.done; next = await reader.read()) tail += next.value;
    expect(tail.trim().split('\n').map(line => JSON.parse(line))).toEqual([
        { type: 'suggestion', index: 1, label: '确认来人', text: '师姐，门外是谁？' },
        { type: 'suggestion', index: 2, label: '打听赵乾', text: '我请她坐下来谈，想问她赵乾去了哪里。' },
        { type: 'suggestion', index: 3, label: '查看井台', text: '我决定先去井边看看。' },
        { type: 'done' },
    ]);
    await waitOnExecutionContext(context);
    const modelCalls = run.mock.calls.length;
    const { response: remembered } = await send('suggestions', { session, player_name: '新竹' });
    expect(await remembered.text()).toContain(tail);
    expect(run).toHaveBeenCalledTimes(modelCalls);
    const refreshed = await send('suggestions', { session, player_name: '新竹', previous: ['刷新'] });
    await vi.waitFor(() => expect(run).toHaveBeenCalledTimes(modelCalls + 1));
    expect(run.mock.calls.at(-1)?.[1].messages[0].content).toContain('查看井台');
    delta('`【约定见面】` 新行动一\n[留意守卫] 新行动二\n【查明落款】我翻开手稿，问她落款是谁。\n【引开追兵】新行动四\n');
    upstream.enqueue(encoder.encode('data: [DONE]\n\n'));
    upstream.close();
    expect(await refreshed.response.text()).toContain('"done"');
    await waitOnExecutionContext(refreshed.context);
    const { response: restored } = await send('resume', { session });
    expect(await restored.json()).toMatchObject({ history: [{ choice: null }], actions: opening.turn.actions });
});

it.each([true, false])('refreshes cached opening artwork only for matching published openings (%s)', async (matches) => {
    const id = `zz-artwork-test-${matches}`;
    await publishFixture(id, { name: '苏清漪', first_mes: opening }, []);
    async function send(action: string, payload: object) {
        const context = createExecutionContext();
        const response = await worker.fetch(new Request(`https://sillytavern.test/api/liveavatar/story/${action}`, {
            method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
        }) as Parameters<typeof worker.fetch>[0], env, context);
        await waitOnExecutionContext(context);
        expect(response.status).toBe(200);
        return response;
    }

    const original = await (await send('start', { character_id: id })).json<{ session: string; revision: string }>();
    const artRelease = `${id}-images`;
    const firstMes = matches ? opening : opening.replace('来得正好', '来得太晚');
    const content = JSON.stringify({
        card: { data: { name: '苏清漪', first_mes: firstMes, extensions: {
            aita_media: { openings: { '0': { image_asset: 'a'.repeat(64) } } },
        } } },
        world: { entries: [] }, subtitle: '', scenePolicy: 'required', optionLength: 28,
    });
    await env.DB.batch([
        env.DB.prepare("INSERT INTO aita_character_releases VALUES (?, ?, 2, ?, 'test', 0)").bind(id, artRelease, content),
        env.DB.prepare('UPDATE aita_character_directory SET release_id = ? WHERE character_id = ?').bind(artRelease, id),
    ]);
    const payload = { session: original.session, sync: true, after_sequence: 0, known_revision: original.revision };
    const result = await (await send('resume', payload)).json();
    if (matches) {
        expect(result).toMatchObject({ mode: 'delta', history: [], story_media: {
            opening_image: { location: '小院', path: `/story/opening-image/${id}/${artRelease}/0` },
        } });
    } else {
        expect(result).toMatchObject({ mode: 'unchanged' });
    }
});

it('returns a bounded snapshot, unchanged confirmation, a delta and older pages', async () => {
    async function send(action: string, payload: object) {
        const context = createExecutionContext();
        const response = await worker.fetch(new Request(`https://sillytavern.test/api/liveavatar/story/${action}`, {
            method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
        }) as Parameters<typeof worker.fetch>[0], env, context);
        await waitOnExecutionContext(context);
        return response;
    }
    const started = await (await send('start', {})).json<{ session: string; revision: string; turn: unknown }>();
    const { session, revision, turn } = started;
    expect(started).toMatchObject({ sequence: 0, revision: expect.any(String) });
    const sync = (payload: object) => send('resume', { session, sync: true, ...payload });
    const alreadyCurrent = await sync({ known_revision: revision, after_sequence: 0 });
    expect(alreadyCurrent.headers.get('cache-control')).toBe('no-store');
    expect(await alreadyCurrent.json()).toEqual({ mode: 'unchanged', session, revision, latest_sequence: 0 });

    // Updating actions alone changes the revision while keeping the same transcript sequence.
    await env.DB.prepare('UPDATE liveavatar_story_turns SET action_set_id = ? WHERE id = ?')
        .bind('new-actions', session).run();
    const refreshed = await (await sync({ known_revision: revision, after_sequence: 0 })).json();
    expect(refreshed).toMatchObject({ mode: 'delta', revision: 'new-actions', history: [],
        actions: { action_set_id: 'new-actions' } });

    await env.DB.batch(Array.from({ length: 14 }, (_, index) => env.DB.prepare(
        'INSERT INTO liveavatar_story_transcript (session_id, sequence, raw, turn_json) VALUES (?, ?, ?, ?)',
    ).bind(session, index + 1, opening, JSON.stringify(turn))));
    const snapshot = await (await sync({ known_revision: revision, after_sequence: 0 })).json<{
        mode: string; latest_sequence: number; has_more: boolean; history: { sequence: number }[];
    }>();
    expect(snapshot).toMatchObject({ mode: 'snapshot', latest_sequence: 14, has_more: true });
    expect(snapshot.history.map(entry => entry.sequence)).toEqual(Array.from({ length: 12 }, (_, index) => index + 3));
    expect(await (await sync({ known_revision: 'new-actions', after_sequence: 13 })).json()).toMatchObject({
        mode: 'delta', history: [{ sequence: 14 }],
    });
    expect(await (await sync({ before_sequence: 3 })).json()).toMatchObject({
        mode: 'page', has_more: false, history: [{ sequence: 0 }, { sequence: 1 }, { sequence: 2 }],
    });
    expect((await sync({ before_sequence: 3, after_sequence: 2 })).status).toBe(400);
    expect((await sync({ character_id: 'suwantang' })).status).toBe(404);
});

it('keeps fresh product stories scoped to their verified accounts', async () => {
    const accountA = crypto.randomUUID();
    const accountB = crypto.randomUUID();
    const storyRequest = (route: string, body: object, account?: string) =>
        new Request(`https://sillytavern.test/api/liveavatar/story/${route}`, {
            method: 'POST', body: JSON.stringify(body),
            headers: { 'Content-Type': 'application/json', ...(account ? { 'x-aita-account-id': account } : {}) },
        }) as Parameters<typeof worker.fetch>[0];
    const replies = [reply, reply.replace('赵乾炼气圆满。', '他的书信仍在案上。')];
    const run = vi.fn().mockImplementation(() => Promise.resolve(new Response(
        `data: ${JSON.stringify({ choices: [{ delta: { content: replies.shift() } }] })}\n\ndata: [DONE]\n\n`,
        { headers: { 'Content-Type': 'text/event-stream' } },
    )));
    const bindings = { ...env, AI: { run } as unknown as Ai };
    const router = new Router();
    registerStoryRoutes(router);
    async function call(route: string, body: object, account?: string, execution = createExecutionContext()) {
        if (!account) return json({ error: 'Sign in to aita' }, { status: 401 });
        const request = storyRequest(route, body);
        const identity = { subject: account, diagnosticId: `aita:${account}`, expiresAt: 0 };
        try {
            return await router.dispatch({ request, env: bindings, execution, url: new URL(request.url), identity })
                ?? json({ error: 'Not found' }, { status: 404 });
        } catch (error) {
            if (!(error instanceof HttpError)) throw error;
            return json({ error: error.message }, { status: error.status });
        }
    }
    const denied = await call('list', {});
    expect(denied.status).toBe(401);
    expect((await call('migrate', {}, accountA)).status).toBe(404);

    const legacy = await worker.fetch(storyRequest('start', {}, accountA), env, createExecutionContext());
    const original = await legacy.json<{ session: string; revision: string; turn: unknown }>();
    const resume = { session: original.session, sync: true };
    expect((await call('resume', resume, accountA)).status).toBe(404);
    expect(await (await call('list', {}, accountA)).json()).toEqual({ sessions: [] });
    expect((await call('say', { session: original.session, text: '继续。' }, accountA)).status).toBe(404);

    const started = await call('start', {}, accountA);
    const freshStory = await started.json<{ session: string; revision: string; turn: unknown }>();
    const freshResume = { session: freshStory.session, sync: true };
    const resumed = await call('resume', freshResume, accountA);
    expect(await resumed.json()).toMatchObject({ session: freshStory.session, mode: 'snapshot', history: [{ turn: freshStory.turn }] });
    const unchanged = await call('resume', { ...freshResume, known_revision: freshStory.revision, after_sequence: 0 }, accountA);
    expect(await unchanged.json()).toMatchObject({ session: freshStory.session, mode: 'unchanged' });
    expect((await call('resume', freshResume, accountB)).status).toBe(404);
    expect(await (await call('list', {}, accountB)).json()).toEqual({ sessions: [] });
    const inputs = ['想请教赵乾的修为。', '他留下了什么线索？'];
    for (const [index, text] of inputs.entries()) {
        const ctx = createExecutionContext();
        const response = await call('say', { session: freshStory.session, text }, accountA, ctx);
        const events = (await response.text()).trim().split('\n').map(line => JSON.parse(line));
        await waitOnExecutionContext(ctx);
        expect(events.at(-1)).toMatchObject({ type: 'final', sequence: index + 1 });
    }
    const delta = await call('resume', { ...freshResume, known_revision: freshStory.revision, after_sequence: 0 }, accountA);
    expect(await delta.json()).toMatchObject({ mode: 'delta', latest_sequence: 2,
        history: [{ sequence: 1, choice: inputs[0] }, { sequence: 2, choice: inputs[1] }] });
    expect((await call('say', { session: freshStory.session, text: '继续。' }, accountB)).status).toBe(404);
    const fresh = await (await call('start', {}, accountB)).json<{ session: string }>();
    expect((await call('resume', { session: fresh.session }, accountA)).status).toBe(404);
});

it('reads only the description locked to this story and account', async () => {
    await env.DB.prepare("INSERT INTO liveavatar_story_turns(id,owner,history_json,options_json,shown_json,expires_at) VALUES('p-session','owner','[]','[]','[]',0)").run();
    await env.DB.prepare("INSERT INTO chat_index(id,scope,owner_id,name,metadata_json,created_at,updated_at) VALUES('p-chat','character','card','qa',?,0,0)").bind(JSON.stringify({persona:'user.png'})).run();
    await env.DB.prepare("INSERT OR REPLACE INTO settings(section,key,value_json,etag,created_at,updated_at) VALUES('settings','current',?,'qa',0,0)").bind(JSON.stringify({power_user:{persona_descriptions:{'user.png':{description:'本局描述'}}}})).run();
    expect(await boundStoryPersona(env.DB,'p-session','owner')).toBe('');
    await env.DB.prepare("INSERT INTO aita_story_st_chat VALUES('p-session','owner','p-chat')").run();
    expect(await boundStoryPersona(env.DB,'p-session','owner')).toBe('本局描述');
    expect(await boundStoryPersona(env.DB,'p-session','other')).toBe('');
    await env.DB.prepare("UPDATE chat_index SET metadata_json='{}' WHERE id='p-chat'").run();
    expect(await boundStoryPersona(env.DB,'p-session','owner')).toBe('');
});

it('expands the global persona template once and leaves missing descriptions empty', () => {
    const text = '{{user}}/{{char}}/{{persona}}';
    expect(renderPersonaPrompt(text,'甲','乙','')).toBe('甲/乙/');
    expect(renderPersonaPrompt(text,'甲','乙','字面 {{user}}')).toBe('甲/乙/字面 {{user}}');
});

it('uses aita sessions on the shared Worker and keeps account stories isolated from admin routes', async () => {
    await env.DB.batch([
        env.DB.prepare('CREATE TABLE accounts (id TEXT PRIMARY KEY, issuer TEXT NOT NULL)'),
        env.DB.prepare('CREATE TABLE sessions (id TEXT PRIMARY KEY, account_id TEXT NOT NULL, expires_at INTEGER NOT NULL)'),
        env.DB.prepare('CREATE TABLE linked_identities (account_id TEXT NOT NULL)'),
        env.DB.prepare('CREATE TABLE contacts (account_id TEXT NOT NULL, channel TEXT NOT NULL)'),
    ]);
    async function createAccount(issuer: string, expires: number) {
        const id = crypto.randomUUID();
        const bytes = crypto.getRandomValues(new Uint8Array(32));
        const encode = (data: Uint8Array) => btoa(String.fromCharCode(...data)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/u, '');
        const token = encode(bytes);
        const digest = encode(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token))));
        await env.DB.batch([
            env.DB.prepare('INSERT INTO accounts VALUES (?, ?)').bind(id, issuer),
            env.DB.prepare('INSERT INTO sessions VALUES (?, ?, ?)').bind(digest, id, expires),
        ]);
        return { id, token };
    }
    const stores = env as Env & { TEST_AITA_STORY_DATA: D1Database; TEST_AITA_CONTENT: D1Database };
    await applyD1Migrations(stores.TEST_AITA_STORY_DATA,
        [schema, storySchema, historySchema, characterSchema, suggestionSchema, linkSchema, branchSchema].map((sql, index) => ({
            name: `story-${index}`, queries: sql.split(';').map(query => query.trim()).filter(Boolean),
        })));
    await applyD1Migrations(stores.TEST_AITA_CONTENT, [schema, releaseSchema].map((sql, index) => ({
        name: `content-${index}`, queries: sql.split(';').map(query => query.trim()).filter(Boolean),
    })));
    const published = await env.DB.prepare(`SELECT r.* FROM aita_character_releases r
        JOIN aita_character_directory d USING (character_id, release_id) WHERE r.character_id = 'suqingyi'`)
        .first<{ character_id: string; release_id: string; draft_revision: number; content_json: string; published_by: string; published_at: number }>();
    expect(published).toBeTruthy();
    await stores.TEST_AITA_CONTENT.batch([
        stores.TEST_AITA_CONTENT.prepare(`INSERT INTO aita_character_releases
            (character_id, release_id, draft_revision, content_json, published_by, published_at) VALUES (?, ?, ?, ?, ?, ?)`)
            .bind(published!.character_id, published!.release_id, published!.draft_revision, published!.content_json, published!.published_by, published!.published_at),
        stores.TEST_AITA_CONTENT.prepare('INSERT INTO aita_character_directory VALUES (?, ?)').bind(published!.character_id, published!.release_id),
        stores.TEST_AITA_CONTENT.prepare(`INSERT INTO ai_capability_profiles
            (capability, model_id, enabled, declarations_json, updated_at) VALUES ('chat', '@cf/qwen/shared-test', 1, '{}', 0)`),
    ]);
    const now = Math.floor(Date.now() / 1000);
    const owner = await createAccount('https://accounts.google.com', now + 60);
    const other = await createAccount('https://accounts.google.com', now + 60);
    const guest = await createAccount('liveavatar-installation', now + 60);
    const expired = await createAccount('https://accounts.google.com', now - 1);
    const origin = 'https://story.aita.life';
    const bindings = {
        ...env, AITA_ACCOUNTS: env.DB, AITA_STORY_ORIGIN: origin,
        AITA_STORY_DATA: stores.TEST_AITA_STORY_DATA,
        AITA_CONTENT: stores.TEST_AITA_CONTENT,
        AITA_CONTENT_PUBLISHERS: 'administrator-only',
    };
    function send(path: string, token?: string, body?: object, extra?: Record<string, string>, host = origin) {
        const headers = new Headers({ 'Host': new URL(host).host, ...extra });
        if (token) headers.set('Authorization', 'Bearer ' + token);
        if (body) headers.set('Content-Type', 'application/json');
        return worker.fetch(new Request(host + path, {
            method: body ? 'POST' : 'GET', headers, ...(body ? { body: JSON.stringify(body) } : {}),
        }) as Parameters<typeof worker.fetch>[0], bindings, createExecutionContext());
    }

    expect((await send('/v1/story/characters', undefined, {}, { 'X-Aita-Account-ID': owner.id })).status).toBe(401);
    expect((await send('/v1/story/characters', expired.token, {})).status).toBe(401);
    expect((await send('/v1/story/characters', guest.token, {})).status).toBe(403);
    expect((await send('/v1/story/characters', owner.token, {}, { Origin: 'https://different.test' })).status).toBe(403);
    expect((await send('/v1/story/characters', owner.token, {}, undefined, 'https://sillytavern.test')).status).toBe(404);
    const catalog = await send('/v1/story/characters', owner.token, {});
    expect(catalog.status).toBe(200);
    expect(await catalog.json()).toMatchObject({ characters: [expect.objectContaining({ id: 'suqingyi', release_id: published!.release_id })] });
    const start = await send('/v1/story/start', owner.token, { character_id: 'suqingyi' });
    expect(start.status).toBe(200);
    const { session } = await start.json<{ session: string }>();
    expect(await stores.TEST_AITA_STORY_DATA.prepare('SELECT owner FROM liveavatar_story_turns WHERE id = ?').bind(session).first())
        .toMatchObject({ owner: `aita:${owner.id}` });
    expect(await env.DB.prepare('SELECT owner FROM liveavatar_story_turns WHERE id = ?').bind(session).first()).toBeNull();
    expect((await send('/v1/story/resume', owner.token, { session })).status).toBe(200);
    expect((await send('/v1/story/resume', other.token, { session }, { 'X-Aita-Account-ID': owner.id })).status).toBe(404);
    const path = '/v1/story/history';
    const query = { character_id: 'suqingyi', session };
    expect((await send(path, undefined, query)).status).toBe(401);
    expect((await send(path, owner.token, { ...query, owner: other.id })).status).toBe(400);
    expect((await send(path, owner.token, { ...query, limit: 51 })).status).toBe(400);
    expect(await (await send(path, other.token, query, { 'X-Aita-Account-ID': owner.id })).json()).toMatchObject({ history: [] });
    expect(await (await send(path, owner.token, { ...query, character_id: 'other' })).json()).toMatchObject({ history: [] });
    await stores.TEST_AITA_STORY_DATA.prepare(`INSERT INTO liveavatar_story_transcript (session_id, sequence, choice, raw, turn_json)
        VALUES (?, 1, '你好', 'private', ?)`).bind(session, JSON.stringify({ blocks: [{ speaker: '她', text: '早', voice_cue: 'private' }, { text: '风起' }], status: 'private' })).run();
    const page = await send(path, owner.token, { character_id: query.character_id, limit: 1 });
    expect(page.headers.get('cache-control')).toContain('no-store');
    const data = await page.json<{next_cursor: unknown}>();
    expect(JSON.stringify(data)).not.toContain('private');
    expect(data).toMatchObject({ history: [{ session, sequence: 1, choice: '你好', blocks: [{ speaker: '她', text: '早' }, { text: '风起' }] }] });
    expect(await (await send(path, owner.token, { ...query, cursor: data.next_cursor })).json()).toMatchObject({ history: [{ sequence: 0 }], next_cursor: null });
    const ownerHistory = await send('/v1/story/list', owner.token, { scope: 'account' });
    expect(ownerHistory.headers.get('Cache-Control')).toBe('no-store');
    expect(await ownerHistory.json()).toMatchObject({ sessions: [{ session, character_name: '苏清漪' }] });
    const otherHistory = await send('/v1/story/list', other.token, { scope: 'account' }, { 'X-Aita-Account-ID': owner.id });
    expect(await otherHistory.json()).toEqual({ sessions: [] });
    expect((await send('/api/aita-content/choices', owner.token)).status).toBe(403);
    expect((await send('/aita-characters.html', owner.token)).status).toBe(403);
});

it('forks Su Qingyi from a committed turn and restores independently continued stories', async () => {
    const router = new Router();
    registerStoryRoutes(router, '/v1/story');
    let n = 0;
    const run = vi.fn(async () => new Response(
        `data: ${JSON.stringify({ choices: [{ delta: { content: reply.replace('赵乾炼气圆满。', '师弟，这是第 ' + ++n + ' 条续写。') } }] })}\n\ndata: [DONE]\n\n`,
        { headers: { 'Content-Type': 'text/event-stream' } },
    ));
    const voiceEnv = { ...env, AITA_STORY_VOICE: env.BUCKET };
    async function call(path: string, payload: object | null, owner = 'studio-test-owner', range?: string) {
        const url = new URL('https://studio.aita.test/v1/story/' + path);
        const request = new Request(url, { method: payload ? 'POST' : 'GET', headers: { 'content-type': 'application/json', ...(range && { range }) },
            body: payload ? JSON.stringify(payload) : null });
        const task = createExecutionContext();
        let response: Response;
        try {
            response = (await router.dispatch({ url, request, env: { ...voiceEnv, AI: { run } as unknown as Ai },
                execution: task, identity: { subject: owner, diagnosticId: owner, expiresAt: 0 } }))!;
        } catch (error) {
            if (!(error instanceof HttpError)) throw error;
            response = json({ error: error.message }, { status: error.status });
        }
        const data = await response.text();
        await waitOnExecutionContext(task);
        return { status: response.status, data };
    }

    const original = JSON.parse((await call('start', { character_id: 'suqingyi' })).data);
    expect((await call('say', { session: original.session, text: '师姐，我先请教赵乾的事。' })).data).toContain('"type":"final"');
    expect((await call('say', { session: original.session, text: '主线去问执法堂。' })).data).toContain('"type":"final"');
    expect((await call('fork', { session: original.session, sequence: 1 }, 'other-owner')).status).toBe(404);
    expect((await call('fork', { session: original.session, sequence: 22 })).status).toBe(404);
    const created = await call('fork', { session: original.session, sequence: 1 });
    expect(created.status).toBe(201);
    const fork = JSON.parse(created.data);
    expect(fork).toMatchObject({ main_chat: original.session, fork_sequence: 1 });
    expect(fork.session).not.toBe(original.session);

    expect(JSON.parse((await call('voice/manifest', { session: fork.session })).data)).toEqual({ segments: [] });
    const blocks = [{ speaker: '苏清漪', text: '历史语音' }];
    await archiveStoryVoice(voiceEnv, original.session, 1, 0, blocks, [new TextEncoder().encode('audio-fixture')]);
    await archiveStoryVoice(voiceEnv, original.session, 1, 0, blocks, [new TextEncoder().encode('different')]);
    const manifest = JSON.parse((await call('voice/manifest', { session: fork.session })).data);
    expect(manifest.segments).toEqual([{ sequence: 1, segment: 0, audio_id: expect.any(String), blocks }]);
    const audioPath = 'voice/' + fork.session + '/' + manifest.segments[0].audio_id;
    expect(await call(audioPath, null)).toEqual({ status: 200, data: 'audio-fixture' });
    expect(await call(audioPath, null, undefined, 'bytes=0-4')).toEqual({ status: 206, data: 'audio' });
    expect((await call(audioPath, null, undefined, 'bytes=90-')).status).toBe(416);
    expect((await call(audioPath, null, 'other-owner', 'bytes=0-4')).status).toBe(404);
    expect((await call('voice/manifest', { session: fork.session }, 'other-owner')).status).toBe(404);

    expect((await call('say', { session: fork.session, text: '分支留下请师姐教剑。' })).data).toContain('"type":"final"');
    expect((await call('say', { session: original.session, text: '主线继续查记录。' })).data).toContain('"type":"final"');

    const list = JSON.parse((await call('list', { character_id: 'suqingyi' })).data);
    expect(list.sessions).toEqual(expect.arrayContaining([
        expect.objectContaining({ session: original.session, main_chat: null }),
        expect.objectContaining({ session: fork.session, main_chat: original.session, fork_sequence: 1 }),
    ]));
    const main = JSON.parse((await call('resume', { session: original.session })).data);
    const restored = JSON.parse((await call('resume', { session: fork.session })).data);
    expect(main.history.map((item: {choice: string | null}) => item.choice)).toEqual([
        null, '师姐，我先请教赵乾的事。', '主线去问执法堂。', '主线继续查记录。',
    ]);
    expect(restored.history.map((item: {choice: string | null}) => item.choice)).toEqual([
        null, '师姐，我先请教赵乾的事。', '分支留下请师姐教剑。',
    ]);
});

it('keeps whispers out of both public prompts and restores the two camp perspectives from D1', async () => {
    const guest = 'char-1e27b65e-2885-4b6e-b69f-d5ca07a4ee1a';
    const night = '<场景>青冥秘境|秋夜营地|篝火与星河</场景>\n洛灵溪抱着灵宠睡熟了。\n苏清漪：「石台亮了，对吗？」\n<状态>30|担忧|隐藏心声</状态>';
    const fixture = { card: { data: { name: '苏清漪', first_mes: opening, alternate_greetings: [night] } },
        world: { entries: [] }, scenePolicy: 'required', optionLength: 28, subtitle: '' };
    await env.DB.prepare("UPDATE aita_character_releases SET content_json=? WHERE character_id='suqingyi'")
        .bind(JSON.stringify(fixture)).run();
    await publishFixture(guest, { name: '洛灵溪', first_mes: opening }, []);
    const prompts: string[] = [];
    const queue: string[] = [];
    const upsert = vi.fn(async (_items: VectorizeVector[]) => ({}));
    const query = vi.fn(async (_vector: number[], { namespace }: { namespace: string }) => ({
        matches: [43, 42].map(n => ({ id: namespace + '-' + n, score: 0.9 })),
    }));
    const run = vi.fn(async (_model: unknown, input: unknown) => {
        if (_model === '@cf/baai/bge-m3') return { data: (input as { text: string[] }).text.map(() => Array(1024).fill(0.01)) };
        prompts.push(JSON.stringify(input));
        return new Response('data: ' + JSON.stringify({ response: queue.shift() }) + '\n\ndata: [DONE]\n\n',
            { headers: { 'Content-Type': 'text/event-stream' } });
    });
    const enabled = { ...env, AI: { run },
            AITA_CAMP_VECTORS: '1', VECTOR_INDEX: { query, upsert } } as unknown as Env;
    async function request(route: string, payload: object, owner = 'camp-owner') {
        const router = new Router();
        registerStoryRoutes(router);
        const url = new URL('https://sillytavern.test/api/liveavatar/story/' + route);
        const execution = createExecutionContext();
        const response = await router.dispatch({ url, execution, env: enabled,
            identity: { subject: owner, diagnosticId: owner, expiresAt: 0 },
            request: new Request(url, { method: 'POST', body: JSON.stringify(payload),
                headers: { 'Content-Type': 'application/json' } }) });
        const body = await response!.text();
        await waitOnExecutionContext(execution);
        return JSON.parse(body.trim().split('\n').at(-1)!);
    }
    const start = await request('start', { character_id: 'suqingyi', opening_id: '1', camp: true });
    const session = start.session;
    expect(start.turn.camp.awake).toBe(false);
    const su = '苏清漪：「我替你保密。」\n<状态>32|安静|私下心声</状态>';
    const luo = '洛灵溪：「我才醒呢，没听见。」\n<状态>12|困倦|独立心声</状态>';
    const answer = '苏清漪：「看那边的符纹。」\n<状态>33|平静|自己的心声</状态>';
    queue.push(su);
    const rejected = await request('say', { session, audience: 'public', text: '错过同步' });
    expect(rejected.type).toBe('error');
    expect(prompts).toHaveLength(0);
    expect(upsert).not.toHaveBeenCalled();
    const first = await request('say', { session, audience: 'private', text: '私语暗号青玉718' });
    expect(first.type).toBe('final');
    expect(upsert).toHaveBeenCalledTimes(1);
    expect(upsert.mock.calls[0]![0][0]!.id.endsWith('-' + first.sequence)).toBe(true);
    upsert.mockRejectedValueOnce(new Error('write unavailable'));
    expect(first.turn.blocks.at(-1).text).toContain('洛灵溪');
    await expect(request('resume', { session }, 'other')).rejects.toThrow();
    const resumed = await request('resume', { session, sync: true });
    expect(resumed.history.at(-1).turn.camp.awake).toBe(true);
    queue.push(luo, answer);
    const second = await request('say', { session, audience: 'public', text: '灵溪，你听到什么？' });
    expect(upsert).toHaveBeenCalledTimes(2);
    expect(second.type).toBe('final');
    expect(second.turn.blocks.map((b: StoryBlock) => b.speaker)).toEqual(['洛灵溪', '苏清漪']);
    expect(prompts[1]).toContain('只写洛灵溪');
    expect(prompts[2]).toContain('我才醒呢');
    const restored = await request('resume', { session });
    expect(restored.history.at(-1).turn).toMatchObject({ status: { affinity: 33 }, camp: { guestStatus: { affinity: 12 } } });
    queue.push(answer, luo);
    await request('say', { session, audience: 'public', text: '师姐，你看到什么？' });
    expect(prompts[4]).toContain('灵溪，你听到什么');
    expect(prompts[4]).toContain('当前好感：12');
    for (const prompt of prompts.slice(1)) expect(prompt).not.toMatch(/青玉718|替你保密|私下心声|独立心声|隐藏心声|石台亮了，对吗/);
    queue.push(su);
    await request('say', { session, audience: 'private', text: '还记得暗号吗？' });
    expect(prompts[5]).toContain('青玉718');
    expect(prompts[5]).toContain('替你保密');
    expect(prompts[5]).not.toContain('独立心声');
    expect(prompts).toHaveLength(6);
    const fresh = await request('start', { character_id: 'suqingyi', opening_id: '1', camp: true });
    queue.push(su);
    await request('say', { session: fresh.session, audience: 'private', text: '新故事' });
    expect(prompts[6]).not.toMatch(/青玉718|替你保密|灵溪，你听到什么/);
    const fork = await request('fork', { session, sequence: 1 });
    queue.push(luo, answer);
    await request('say', { session: fork.session, audience: 'public', text: '灵溪，晚上好' });
    expect(prompts[7]).not.toMatch(/青玉718|替你保密|灵溪，你听到什么/);
    queue.push(su);
    await request('say', { session: fork.session, audience: 'private', text: '还记得暗号吗？' });
    expect(prompts[9]).toContain('青玉718');
    expect(prompts[9]).not.toContain('灵溪，你听到什么');
    const inherited = await env.DB.prepare('SELECT sequence FROM aita_camp_vector_jobs WHERE session_id=? ORDER BY sequence')
        .bind(fork.session).all<{ sequence: number }>();
    expect(inherited.results.map(row => row.sequence)).toEqual([1, 2, 3]);
    expect(query).not.toHaveBeenCalled();
    const priorCount = upsert.mock.calls.length;
    await processCampJobs(enabled);
    expect(upsert.mock.calls.length).toBeGreaterThan(priorCount);
    expect(upsert.mock.calls.slice(priorCount).some(([rows]) =>
        rows.some(row => row.id.endsWith('-1') && row.namespace !== upsert.mock.calls[0]![0][0]!.namespace))).toBe(true);

    // Move a private and a public clue outside both the recent window and first/last anchors.
    await env.DB.prepare(`WITH RECURSIVE nums(n) AS (SELECT 5 UNION ALL SELECT n+1 FROM nums WHERE n<500)
        INSERT INTO liveavatar_story_transcript(session_id,sequence,choice,raw,turn_json)
        SELECT ?1,n,CASE n WHEN 42 THEN '石台有七片银叶' WHEN 43 THEN '暗号改为玄冰九' ELSE '巡夜' END,'',
            (SELECT turn_json FROM liveavatar_story_transcript WHERE session_id=?1
                AND sequence=CASE WHEN n IN (43,80) THEN 1 ELSE 2 END) FROM nums`).bind(session).run();
    const baseline = JSON.stringify(await campHistory(env.DB, session, 'camp-owner', true));
    expect(baseline).not.toMatch(/七片银叶|玄冰九/);
    await request('resume', { session });
    queue.push(luo, answer, su);
    const shared = await request('say', { session, audience: 'public', text: '灵溪，石台有什么？' });
    expect(shared.sequence).toBe(501);
    expect(query).toHaveBeenCalledTimes(1);
    expect(prompts.at(-2)).toContain('相关对话摘录');
    expect(prompts.at(-1)).toContain('只说自己的反应');
    for (const prompt of prompts.slice(-2)) {
        expect(prompt).toContain('七片银叶');
        expect(prompt).toContain('已共同守夜多轮');
        expect(prompt).not.toContain('刚睡醒后加入守夜');
        expect(prompt).not.toMatch(/玄冰九|青玉718/);
    }
    await request('say', { session, audience: 'private', text: '改过的暗号是什么？' });
    expect(query).toHaveBeenCalledTimes(3);
    expect(prompts.at(-1)).toContain('玄冰九');
});

it('rechecks vector hits against D1 visibility after 500 turns and fails closed on stale hits', async () => {
    const scope = { session: 'camp-long', owner: 'camp-test-owner' };
    await env.DB.prepare(`INSERT INTO liveavatar_story_turns(id,owner,history_json,options_json,shown_json,expires_at)
        VALUES (?,?,'[]','[]','[]',9999999999999)`).bind(scope.session, scope.owner).run();
    await env.DB.prepare(`WITH RECURSIVE numbers(n) AS (SELECT 1 UNION ALL SELECT n+1 FROM numbers WHERE n<500)
        INSERT INTO liveavatar_story_transcript(session_id,sequence,choice,raw,turn_json)
        SELECT ?,n,CASE n WHEN 42 THEN '七片银叶' WHEN 43 THEN '青玉718' ELSE '第'||n||'轮' END,
        '隐藏心声',json_object('camp',json_object('audience',CASE WHEN n IN (1,43,80) THEN 'private' ELSE 'public' END),
        'blocks',json_array(json_object('speaker','苏清漪','text','我听到了'),json_object('text','未说出口'))) FROM numbers`).bind(scope.session).run();
    const run = vi.fn(async () => ({ data: [Array(1024).fill(0.01)] }));
    const upsert = vi.fn(async (_rows: VectorizeVector[]) => ({}));
    const query = vi.fn(async (_values: number[], opts: { namespace: string }) => ({
        matches: [43, 500, 42, 42, 501, 44, 45, 46, 47].map(n =>
            ({ id: opts.namespace + '-' + n, score: n === 44 ? 0.1 : 0.9 })).concat({ id: 'foreign-12', score: 1 }),
    }));
    const enabled = { ...env, AITA_CAMP_VECTORS: '1', AI: { run }, VECTOR_INDEX: { query, upsert } } as unknown as Env;
    await processCampJobs(env, { session: scope.session, sequence: 42 });
    expect(await recallCampTurns(env, scope, false, '线索')).toEqual([]);
    await processCampJobs(enabled, { session: scope.session, sequence: 42 });
    await processCampJobs(enabled, { session: scope.session, sequence: 43 });
    expect(upsert).toHaveBeenCalledTimes(2);
    expect(JSON.stringify(run.mock.calls)).toContain('七片银叶');
    expect(JSON.stringify(run.mock.calls)).not.toMatch(/未说出口|隐藏心声/);
    expect(JSON.stringify(upsert.mock.calls)).not.toMatch(/七片银叶|青玉718|camp-test-owner|camp-long/);
    const [pub, priv] = upsert.mock.calls.map(([rows]) => rows[0]!.namespace);
    expect(pub).not.toEqual(priv);
    const read = async (alone: boolean, hits: number[], owner = scope.owner) =>
        (await campHistory(env.DB, scope.session, owner, alone, hits)).map(m => m.content);
    expect(await read(true, [])).not.toContain('七片银叶');
    expect(await read(true, [])).not.toContain('青玉718');
    const hits = await recallCampTurns(enabled, scope, false, '石台的线索');
    expect(query).toHaveBeenCalledTimes(1);
    expect(query.mock.calls[0]![1].namespace).toBe(pub);
    const shared = await read(false, hits);
    expect(shared.filter(text => text === '七片银叶')).toHaveLength(1);
    expect(shared).toContain('第45轮');
    expect(shared).toContain('第46轮');
    expect(shared).not.toContain('第47轮');
    expect(shared).not.toContain('第44轮');
    expect(shared).not.toContain('第12轮');
    expect(shared).not.toContain('青玉718');
    expect(await read(true, hits, 'other')).toEqual([]);
    const aside = await read(true, await recallCampTurns(enabled, scope, true, '暗号'));
    expect(query.mock.calls.slice(1).map(call => call[1].namespace).sort()).toEqual([pub, priv].sort());
    expect(aside).toContain('青玉718');
    expect(aside).toContain('七片银叶');
    expect(aside).not.toContain('隐藏心声');
    query.mockRejectedValueOnce(new Error('one namespace unavailable'));
    expect(await recallCampTurns(enabled, scope, true, '暗号')).toContain(42);
    await recallCampTurns(enabled, { ...scope, session: 'fork' }, false, '线索');
    expect(query.mock.calls.at(-1)![1].namespace).not.toBe(pub);
    run.mockRejectedValueOnce(new Error('offline'));
    expect(await recallCampTurns(enabled, scope, false, '线索')).toEqual([]);
});

it('backfills committed camp turns, retries a failure and removes deleted and expired vectors', async () => {
    const run = vi.fn(async () => ({ data: [Array(1024).fill(0.01)] }));
    const upsert = vi.fn(async (_items: VectorizeVector[]) => ({}));
    const deleteByIds = vi.fn(async (_ids: string[]) => ({}));
    const enabled = { ...env, AITA_CAMP_VECTORS: '1', AI: { run },
        VECTOR_INDEX: { upsert, deleteByIds } } as unknown as Env;
    await env.DB.prepare(`INSERT INTO liveavatar_story_turns(id,owner,history_json,options_json,shown_json,expires_at)
        VALUES ('old','owner','[]','[]','[]',0)`).run();
    await env.DB.prepare(`INSERT INTO liveavatar_story_transcript(session_id,sequence,choice,raw,turn_json)
        VALUES ('old',0,NULL,'','{}'),('old',1,'叶子','','{"camp":{"audience":"public"},"blocks":[]}'),
        ('old',2,'暗号','','{"camp":{"audience":"private"},"blocks":[]}')`).run();
    await env.DB.prepare("DELETE FROM aita_camp_vector_jobs WHERE session_id='old'").run();
    await env.DB.prepare(vectorSchema.slice(vectorSchema.lastIndexOf('INSERT OR IGNORE'))).run();
    const count = () => env.DB.prepare("SELECT COUNT(*) n FROM aita_camp_vector_jobs WHERE session_id='old'").first('n');
    expect(await count()).toBe(2);
    const target = { session: 'old', sequence: 1 };
    upsert.mockRejectedValueOnce(new Error('busy'));
    await processCampJobs(enabled, target);
    await processCampJobs(enabled, target);
    expect(upsert).toHaveBeenCalledTimes(1);
    await env.DB.prepare("UPDATE aita_camp_vector_jobs SET due=0 WHERE session_id='old'").run();
    await Promise.all([processCampJobs(enabled, target), processCampJobs(enabled, target)]);
    const other = { ...target, sequence: 2 };
    await processCampJobs(enabled, other);
    expect(upsert).toHaveBeenCalledTimes(3);
    const ids = upsert.mock.calls.map(([rows]) => rows[0]!.id);
    expect(new Set(ids).size).toBe(2);
    await env.DB.prepare("DELETE FROM liveavatar_story_transcript WHERE session_id='old' AND sequence=1").run();
    await processCampJobs(enabled, target);
    expect(deleteByIds).toHaveBeenCalledWith([ids[0]]);
    expect(await count()).toBe(1);
    await env.DB.prepare("UPDATE liveavatar_story_turns SET expires_at=1 WHERE id='old'").run();
    expect(await campHistory(env.DB, 'old', 'owner', true, [2])).toEqual([]);
    deleteByIds.mockRejectedValueOnce(new Error('busy'));
    await processCampJobs(enabled, other);
    expect(await count()).toBe(1);
    await env.DB.prepare("UPDATE aita_camp_vector_jobs SET due=0 WHERE session_id='old'").run();
    await processCampJobs(enabled, other);
    expect(await count()).toBe(0);
    expect(deleteByIds).toHaveBeenCalledWith([ids.find(id => id !== ids[0])]);
});

it('batches scheduled embeddings without mixing the private and public vectors', async () => {
    const db = (env as Env & { TEST_CAMP_JOBS: D1Database }).TEST_CAMP_JOBS;
    const ids = ['qa-private', 'qa-public'];
    // Use an isolated database so no previously inserted jobs can occupy the batch.
    await db.prepare('CREATE TABLE IF NOT EXISTS liveavatar_story_turns(id TEXT PRIMARY KEY, owner TEXT, expires_at INTEGER)').run();
    await db.prepare('CREATE TABLE IF NOT EXISTS liveavatar_story_transcript(session_id TEXT, sequence INTEGER, choice TEXT, turn_json TEXT)').run();
    await applyD1Migrations(db, [{ name: '0013_aita_camp_vectors.sql',
        queries: vectorSchema.trim().split(/;\n(?=CREATE |INSERT )/u),
    }]);
    for (const id of ids) {
        await db.prepare('INSERT INTO liveavatar_story_turns(id,owner,expires_at) VALUES (?,?,0)').bind(id, id).run();
        await db.prepare('INSERT INTO liveavatar_story_transcript(session_id,sequence,choice,turn_json) VALUES (?,1,?,?)')
            .bind(id, id, JSON.stringify({ camp: { audience: id.slice(3) }, blocks: [] })).run();
    }
    const run = vi.fn(async (_model: string, { text }: { text: string[] }) => ({
        data: text.map(line => Array(1024).fill(line === ids[0] ? 1 : 2)),
    }));
    const upsert = vi.fn(async (_rows: VectorizeVector[]) => ({}));
    const deleteByIds = vi.fn(async (_ids: string[]) => ({}));
    const query = vi.fn(async (_values: number[], opts: { namespace: string }) => ({
        matches: upsert.mock.calls[0]![0].filter(item => item.namespace === opts.namespace)
            .map(item => ({ id: item.id, score: 1 })),
    }));
    const enabled = { ...env, AITA_STORY_DATA: db, AITA_CAMP_VECTORS: '1', AI: { run },
        VECTOR_INDEX: { upsert, deleteByIds, query } } as unknown as Env;
    const tick = () => worker.scheduled({} as ScheduledController, enabled);
    await tick();
    expect(run).toHaveBeenCalledTimes(1);
    expect(upsert).toHaveBeenCalledTimes(1);
    const batch = upsert.mock.calls[0]![0];
    expect(batch).toHaveLength(2);
    expect(batch[0]!.namespace).not.toEqual(batch[1]!.namespace);
    const scope = { session: ids[0]!, owner: ids[0]! };
    expect(await recallCampTurns(enabled, scope, false, '暗号')).toEqual([]);
    expect(await recallCampTurns(enabled, scope, true, '暗号')).toEqual([1]);
    const privateScope = query.mock.calls.slice(1).find(call => call[1].namespace !== query.mock.calls[0]![1].namespace);
    expect(batch.find(row => row.namespace === privateScope?.[1].namespace)?.values[0]).toBe(1);
    await db.prepare('UPDATE liveavatar_story_turns SET expires_at=1 WHERE id IN (?,?)').bind(...ids).run();
    await tick();
    expect(deleteByIds).toHaveBeenCalledTimes(1);
    expect(deleteByIds.mock.calls[0]![0].sort()).toEqual(batch.map(item => item.id).sort());
});

it('backfills speech only and rechecks every recalled segment after entry, exit, edit and deletion', async () => {
    const session = crypto.randomUUID();
    const scope = { session, owner: 'reader' };
    const db = env.DB;
    await db.prepare(`INSERT INTO liveavatar_story_turns(id,owner,history_json,options_json,shown_json,expires_at)
        VALUES (?,'reader','[]','[]','[]',0)`).bind(session).run();
    const insert = db.prepare(`INSERT INTO liveavatar_story_transcript(session_id,sequence,choice,raw,turn_json) VALUES (?,?,?,'',?)`);
    await insert.bind(session, 0, null, '{"blocks":[]}').run();
    await insert.bind(session, 1, '井边', JSON.stringify({ blocks: [{ text:'旁白' }, { speaker:'师姐', text:'约好了' }],
        status: { thought: '不公开' } })).run();
    await installMemory();
    const cursor = await db.prepare('SELECT scanned,stop FROM aita_memory_cursor').first<{ scanned:number; stop:number }>();
    for (let n=0; n<=Math.ceil(cursor!.stop / 32); n++) await backfillMemory(db);
    const count = () => db.prepare('SELECT count(*) n FROM aita_memory_events WHERE session_id=? AND revoked=0').bind(session).first('n');
    expect(await count()).toBe(2);
    const guests = ['suqingyi', 'guest'];
    const lead = ['suqingyi'];
    const permissions = observerSnapshot({ player: lead, blocks: [lead, guests] });
    await db.prepare(`INSERT INTO liveavatar_story_transcript(session_id,sequence,choice,raw,turn_json,memory_observers)
        VALUES (?,2,?,'',?,?)`).bind(session, '私语', JSON.stringify({ blocks: [
        { speaker:'师姐', text:'青玉' }, { speaker:'师妹', text:'七片' },
    ] }), permissions).run();
    expect(await count()).toBe(5);
    expect(JSON.stringify(await recentMemory(db, scope, guests))).not.toMatch(/私语|青玉|井边/);
    expect(JSON.stringify(await recentMemory(db, scope, guests))).toContain('七片');
    expect(JSON.stringify(await recentMemory(db, scope, lead))).toContain('私语');
    const { enabled, vectors, inputs, remove, query } = memoryFixture();
    for (const sequence of [1,2]) await processMemory(enabled, { session, sequence });
    expect(inputs.join()).not.toMatch(/旁白|不公开/);
    expect(vectors).toHaveLength(5);
    const recall = (members: string[], as = enabled) => memoryEvidence(as, scope, members, '约定', 500);
    expect(await recall(lead)).toContain('青玉');
    expect(await recall(guests)).toContain('七片');
    expect(await recall(guests)).not.toMatch(/私语|青玉|井边/);
    expect(await recall([...guests, 'late'])).toBe('');
    expect(await recall(lead)).toContain('青玉');
    expect(await memoryEvidence(enabled, { ...scope, owner:'studio' }, lead, '约定', 500)).toBe('');
    expect(await memoryEvidence(enabled, { ...scope, session:'fork' }, lead, '约定', 500)).toBe('');
    expect(await recall(lead, { ...enabled, AITA_STORY_MEMORY:'shadow' })).toBe('');
    expect(await recall(lead, { ...enabled, AITA_MEMORY_PERCENT:'0' })).toBe('');
    query.mockRejectedValueOnce(new Error('offline'));
    expect(await recall(guests)).toBe('');
    await db.prepare('UPDATE liveavatar_story_transcript SET choice=? WHERE session_id=? AND sequence=2').bind('改约明天', session).run();
    expect(await recall(lead)).not.toContain('青玉');
    await processMemory(enabled, { session, sequence:2 });
    expect(remove).toHaveBeenCalled();
    expect(await recall(lead)).toContain('改约明天');
    await db.prepare(`INSERT INTO liveavatar_story_turns(id,owner,history_json,options_json,shown_json,expires_at)
        VALUES ('other-memory','other-player','[]','[]','[]',0)`).run();
    await insert.bind('other-memory', 0, null, '{"blocks":[]}').run();
    await insert.bind('other-memory', 80, '另一个账号的秘密', '{"blocks":[]}').run();
    await processMemory(enabled,{session:'other-memory',sequence:80});
    expect(await recall(lead)).not.toContain('另一个账号的秘密');
    const other = await memoryEvidence(enabled,{session:'other-memory',owner:'other-player'},lead,'约定',500);
    expect(other).toContain('另一个账号的秘密');
    expect(other).not.toMatch(/青玉|改约明天/);
    await db.prepare('DELETE FROM liveavatar_story_transcript WHERE session_id=? AND sequence=2').bind(session).run();
    expect(await recall(lead)).not.toContain('改约明天');
    await db.prepare('UPDATE liveavatar_story_turns SET expires_at=1 WHERE id=?').bind(session).run();
    expect(await recall(lead)).toBe('');
});

async function installMemory() {
    await applyD1Migrations(env.DB, [{ name:'0014_story_memory.sql',
        queries: memorySchema.trim().split(/;\n(?=CREATE |INSERT )/u),
    }]);
}

function memoryFixture() {
    const replies: string[] = [];
    const inputs: string[] = [];
    const vectors: VectorizeVector[] = [];
    const prompts: string[] = [];
    const run = async (model: string, input: {text: string[]}) => {
        if (model === '@cf/baai/bge-m3') {
            inputs.push(...input.text);
            return { data: input.text.map(() => Array(1024).fill(0.01)) };
        }
        prompts.push(JSON.stringify(input));
        return new Response('data: ' + JSON.stringify({response:replies.shift() ?? reply}) + '\n\ndata: [DONE]\n\n',
            { headers: { 'Content-Type':'text/event-stream' } });
    };
    // Deliberately return other namespaces and deleted IDs. Only D1 may grant access.
    const query = vi.fn(async () => ({ matches: vectors.map(v => ({id:v.id, score:0.91})) }));
    const remove = vi.fn(async () => ({}));
    const enabled = { ...env, AITA_STORY_MEMORY:'live', AITA_MEMORY_PERCENT:'100', AI:{run}, VECTOR_INDEX:{
        upsert: async (batch: VectorizeVector[]) => vectors.push(...batch), query, deleteByIds: remove,
    } } as unknown as Env;
    return { enabled, vectors, inputs, prompts, remove, query, replies };
}

it('recalls a distant agreement through the standard story route after cold resume', async () => {
    await installMemory();
    const { enabled, prompts, vectors } = memoryFixture();
    const call = memoryRoutes(enabled);
    const {session} = await call('start', {character_id:'suqingyi'});
    const first = await call('say', { session, text:'旧井边练引气{{char}}' });
    expect(first.sequence).toBe(1);
    expect(vectors.length).toBeGreaterThan(0);
    await env.DB.prepare(`WITH RECURSIVE n(i) AS (SELECT 2 UNION ALL SELECT i+1 FROM n WHERE i<500)
        INSERT INTO liveavatar_story_transcript(session_id,sequence,choice,raw,turn_json)
        SELECT ?1,i,'巡夜','',turn_json FROM n,liveavatar_story_transcript WHERE session_id=?1 AND sequence=1`).bind(session).run();
    await env.DB.prepare("UPDATE liveavatar_story_turns SET history_json='[]' WHERE id=?").bind(session).run();
    await call('resume',{session});
    expect((await call('say',{session,text:'今晚去哪里练？'})).sequence).toBe(501);
    expect(prompts.at(-1)).toContain('旧井边练引气{{char}}');
    expect(prompts.at(-1)).toContain('全部数字');
});

function memoryRoutes(enabled: Env) {
    const router = new Router();
    registerStoryRoutes(router);
    const call = async (action: string, body: object) => {
        const url = new URL('https://sillytavern.test/api/liveavatar/story/' + action);
        const execution = createExecutionContext();
        const res = await router.dispatch({ url, execution, env:enabled,
            identity:{ subject:'actor', diagnosticId:'actor', expiresAt:0 },
            request:new Request(url, { method:'POST', body:JSON.stringify(body), headers:{ 'Content-Type':'application/json' } }) });
        const text = await res!.text();
        await waitOnExecutionContext(execution);
        return JSON.parse(text.trim().split('\n').at(-1)!);
    };
    return call;
}

it('switches historical camp sessions to scoped recall, forks and rolls back without exposing a whisper', async () => {
    await installMemory();
    const guest = 'char-1e27b65e-2885-4b6e-b69f-d5ca07a4ee1a';
    const night = '<场景>青冥秘境|秋夜营地|篝火与星河</场景>\n洛灵溪睡熟了。\n苏清漪：「师弟。」\n<状态>30|担忧|心声</状态>';
    const fixture = { card: { data: { name: '苏清漪', first_mes: opening, alternate_greetings: [night] } },
        world: { entries: [] }, scenePolicy: 'required', optionLength: 28, subtitle: '' };
    await env.DB.prepare("UPDATE aita_character_releases SET content_json=? WHERE character_id='suqingyi'")
        .bind(JSON.stringify(fixture)).run();
    if (!await env.DB.prepare('SELECT 1 FROM aita_character_directory WHERE character_id=?').bind(guest).first()) {
        await publishFixture(guest, { name: '洛灵溪', first_mes: opening }, []);
    }
    const { enabled, prompts, replies } = memoryFixture();
    const old = memoryRoutes({ ...enabled, AITA_STORY_MEMORY:'' });
    const call = memoryRoutes(enabled);
    const { session } = await old('start',{character_id:'suqingyi',opening_id:'1',camp:true});
    const su = '苏清漪：「我记得。」\n<状态>32|安静|内心独白</状态>';
    const luo = '洛灵溪：「夜深了。」\n<状态>12|困倦|内心独白</状态>';
    replies.push(su,su,luo);
    await old('say',{ session, audience:'private', text:'口令银杏五' });
    await old('say',{ session, audience:'public', text:'石台七片叶子' });
    const db = env.DB;
    await db.prepare(`WITH RECURSIVE n(i) AS (SELECT 3 UNION ALL SELECT i+1 FROM n WHERE i<15)
        INSERT INTO liveavatar_story_transcript(session_id,sequence,choice,raw,turn_json)
        SELECT ?1,i,'巡夜','',turn_json FROM n,liveavatar_story_transcript WHERE session_id=?1 AND sequence=2`).bind(session).run();
    for (const sequence of [1,2]) await processMemory(enabled, {session,sequence});
    await call('resume',{session});
    replies.push(luo,su,su,luo,su);
    expect((await call('say',{session,audience:'public',text:'灵溪，石台呢？'})).sequence).toBe(16);
    for (const prompt of prompts.slice(-2)) {
        expect(prompt).toContain('石台七片叶子');
        expect(prompt).not.toMatch(/银杏五|内心独白/);
    }
    await call('say',{session,audience:'private',text:'口令是什么？'});
    expect(prompts.at(-1)).toContain('银杏五');
    const fork = await call('fork',{session,sequence:16});
    const snapshot = await db.prepare('SELECT memory_observers FROM liveavatar_story_transcript WHERE session_id=? AND sequence=16')
        .bind(fork.session).first<string>('memory_observers');
    expect(snapshot).toContain(guest);
    expect(await recentMemory(db,{session:fork.session,owner:'actor'},['suqingyi',guest])).not.toContainEqual(
        expect.objectContaining({content:'口令是什么？'}));
    const rollback = memoryRoutes({ ...enabled, AITA_STORY_MEMORY:'paused' });
    expect((await rollback('say',{session,audience:'public',text:'灵溪，天亮了吗？'})).sequence).toBe(18);
    for (const prompt of prompts.slice(-2)) expect(prompt).not.toContain('银杏五');
});

it('commits one owner objective per turn and restores the fork point without exporting the plan', async () => {
    await installMemory();
    const { enabled, prompts, replies } = memoryFixture();
    const entry = await resolveCharacter(enabled, 'suqingyi');
    const plan = { id:'night-v1', character_id:entry.id, release_id:entry.release, opening_id:'0', active:true,
        steps:[
            { id:'trust', name:'建立信任', observers:[entry.id], trigger:{type:'affinity_crosses',threshold:31} },
            { id:'lake', name:'调查旧湖', observers:[entry.id], trigger:{type:'enter_scene',scene:'旧湖'} },
        ] };
    const call = memoryRoutes({ ...enabled, AITA_STORY_OBJECTIVES:JSON.stringify([plan]) });
    const start = await call('start',{character_id:entry.id,objective:{completed:2}});
    const {session} = start;
    expect(start.turn.objective).toEqual({plan:plan.id,completed:0,total:2,current:{id:'trust',title:'建立信任'}});
    expect(JSON.stringify(start)).not.toContain('调查旧湖');
    replies.push(reply,reply.replace('小院','旧湖').replace('赵乾炼气圆满','这里水深'));
    const first = await call('say',{session,text:'师姐，慢一点。'});
    expect(first.turn.objective.completed).toBe(1);
    const second = await call('say',{session,text:'去湖边看看。'});
    expect(second.turn.objective).toEqual({plan:plan.id,completed:2,total:2,current:null});
    expect(prompts.join('')).not.toContain('调查旧湖');
    const delta = await call('resume',{session,sync:true,after_sequence:1,known_revision:first.revision});
    expect(delta.history.at(-1).turn.objective).toEqual(second.turn.objective);
    const fork = await call('fork',{session,sequence:1});
    const cold = memoryRoutes(enabled);
    expect((await cold('resume',{session:fork.session})).history.at(-1).turn.objective).toEqual(first.turn.objective);
    expect((await cold('resume',{session})).history.at(-1).turn.objective).toEqual(second.turn.objective);
    expect((await cold('start',{character_id:entry.id})).turn.objective).toBeUndefined();
});

it('uses actual witnesses for objectives, including the private turn that wakes a guest', async () => {
    await installMemory();
    const guest = 'char-1e27b65e-2885-4b6e-b69f-d5ca07a4ee1a';
    const night = '<场景>青冥秘境|秋夜营地|篝火与星河</场景>\n洛灵溪睡熟了。\n苏清漪：「师弟。」\n<状态>30|担忧|心声</状态>';
    const fixture = { card: { data: { name: '苏清漪', first_mes: opening, alternate_greetings: [night] } },
        world: { entries: [] }, scenePolicy: 'required', optionLength: 28, subtitle: '' };
    await env.DB.prepare("UPDATE aita_character_releases SET content_json=? WHERE character_id='suqingyi'")
        .bind(JSON.stringify(fixture)).run();
    if (!await env.DB.prepare('SELECT 1 FROM aita_character_directory WHERE character_id=?').bind(guest).first()) {
        await publishFixture(guest, { name: '洛灵溪', first_mes: opening }, []);
    }
    const { enabled, prompts, replies } = memoryFixture();
    const entry = await resolveCharacter(enabled, 'suqingyi');
    const plan = { id:'watch-v1', character_id:entry.id, release_id:entry.release, active:true, opening_id:'1',
        steps:[{id:'team',name:'秘密目标标题',observers:[guest,entry.id],trigger:{type:'affinity_crosses',threshold:31}}] };
    const call = memoryRoutes({...enabled,AITA_STORY_OBJECTIVES:JSON.stringify([plan])});
    const { session } = await call('start',{character_id:entry.id,opening_id:'1',camp:true});
    const su = (n:number) => '苏清漪：「师弟，风凉。」\n<状态>'+n+'|安静|心声</状态>';
    const luo = '洛灵溪：「夜深了。」\n<状态>12|困倦|心声</状态>';
    replies.push(su(32),su(29),luo,su(33),luo);
    const privateTurn = await call('say',{session,audience:'private',text:'青玉718',observers:[entry.id,guest]});
    expect(privateTurn.turn.camp.awake).toBe(true);
    expect(privateTurn.turn.objective.completed).toBe(0);
    expect((await call('say',{session,audience:'public',text:'晚安'})).turn.objective.completed).toBe(0);
    expect((await call('say',{session,audience:'public',text:'一起守夜'})).turn.objective.completed).toBe(1);
    expect(prompts.join('')).not.toContain('秘密目标标题');
    expect(prompts.slice(1).join('')).not.toContain('青玉718');
});

it('ignores invalid, ambiguous or unrelated objective plans and never attaches a plan retroactively', async () => {
    const { enabled } = memoryFixture();
    const entry = await resolveCharacter(enabled, 'suqingyi');
    const plan = { id:'walk-v1', character_id:entry.id, release_id:entry.release, active:true, opening_id:'0',
        steps:[{id:'lake',name:'去湖边',observers:[entry.id],trigger:{type:'enter_scene',scene:'旧湖'}}] };
    for (const value of ['{', JSON.stringify([plan,plan]),JSON.stringify([{...plan,opening_id:'1'}]),
        JSON.stringify([{...plan,release_id:'other'}]),JSON.stringify([{...plan,steps:[]}])]) {
        const call = memoryRoutes({...enabled,AITA_STORY_OBJECTIVES:value});
        expect((await call('start',{character_id:entry.id})).turn.objective).toBeUndefined();
    }
    const {session} = await memoryRoutes(enabled)('start',{character_id:entry.id});
    const call = memoryRoutes({...enabled,AITA_STORY_OBJECTIVES:JSON.stringify([plan])});
    expect((await call('say',{session,text:'你好',objective:plan})).turn.objective).toBeUndefined();
});

it('keeps incomplete name macros out of voice previews and preserves role boundaries', () => {
    const card = { name: '澹台霜', first_mes: '' };
    const prefix = '{{char}}：「[轻声]等我，';
    const macro = '{{ User }}';
    for (let i = 1; i < macro.length; i++) {
        expect(previewStoryBlocks(prefix + macro.slice(0, i), card, '', true)).toEqual([
            { speaker: card.name, voice_cue: '轻声', text: '等我，' },
        ]);
    }
    const raw = prefix + macro + '。」\n（她扣住{{user}}的手指。）\n<状态>10|平静|等{{user}}回来。</状态>';
    const parsed = parseTurn(raw, card.name, true, { scenePolicy:'inherit' }, ['阁楼','夜','海风']);
    const name = '林|「风」';
    const named = expandStoryTurn(parsed, card.name, name);
    expect(named.blocks).toEqual(previewStoryBlocks(raw, card, '', true, name));
    expect(named.blocks[0]).toEqual({ speaker: card.name, voice_cue: '轻声', text: '等我，林|「风」。' });
    expect(named.status.thought).toBe('等林|「风」回来。');
    expect(expandStoryTurn(parsed, card.name).blocks[1]?.text).toBe('（她扣住你的手指。）');
});
