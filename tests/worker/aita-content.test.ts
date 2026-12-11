import { applyD1Migrations, createExecutionContext, env } from 'cloudflare:test';
import { beforeAll, expect, it } from 'vitest';
import schema from '../../migrations/0001_single_instance.sql?raw';
import publication from '../../migrations/0006_aita_character_publication.sql?raw';
import worker from '../../src/worker/index';
import preview from '../../src/worker/aita-content-preview';
import { storyCatalog } from '../../src/worker/routes/story-characters';

const opening = '<场景>院子|夜|安静</场景>\n角色：「请坐。」\n<状态>10|平静|来了。</状态>';
const draft = {
    revision: 0,
    card: { spec: 'chara_card_v2', data: { name: '测试角色', first_mes: opening, alternate_greetings: [opening] } },
    world: { entries: [{ keys: ['木门'], content: '门是松木做的。' }, { constant: true, content: '这里是一座旧宅。' }] },
};
const root = 'https://sillytavern.test';
const actor = { ...env, AITA_CONTENT_PUBLISHERS: 'test' };
const editor = { ...env, AITA_CONTENT_EDITORS: 'test' };

function send(path: string, body: object, method = 'POST', bindings: Env = actor) {
    return worker.fetch(new Request(root + '/api/aita-content' + path, {
        method, body: JSON.stringify(body), headers: { 'Content-Type': 'application/json' },
    }) as Parameters<typeof worker.fetch>[0], bindings, createExecutionContext());
}

beforeAll(async () => {
    await applyD1Migrations(env.DB, [['0001_single_instance.sql', schema], ['0006_aita_character_publication.sql', publication]]
        .map(([name, text]) => ({ name: name!, queries: text!.split(';').map(sql => sql.trim()).filter(Boolean) })));
});

it('keeps invalid openings out of the directory and reports both missing fields', async () => {
    const card = { ...draft.card, data: { ...draft.card.data, alternate_greetings: ['只有一段开场'] } };
    expect((await send('/invalid/draft', { ...draft, card }, 'PUT')).status).toBe(200);
    const failed = await send('/invalid/publish', { revision: 1, active_release: null });
    expect(failed.status).toBe(422);
    const result = await failed.json<{ openings: { id: string; errors: string[] }[] }>();
    expect(result.openings[1]?.errors).toHaveLength(2);
    expect(await storyCatalog(env)).toEqual([]);
});

it('stores the original file, previews lore, guards publication, and publishes and restores revisions', async () => {
    const uploaded = await worker.fetch(new Request(root + '/api/aita-content/source', {
        method: 'POST', body: JSON.stringify(draft.card),
        headers: { 'x-aita-source-name': 'sample.json' },
    }) as Parameters<typeof worker.fetch>[0], editor, createExecutionContext());
    const source = await uploaded.json<{ sha256: string }>();
    expect(uploaded.status).toBe(200);
    expect(await (await env.BUCKET.get('aita-card-source/' + source.sha256))?.text()).toBe(JSON.stringify(draft.card));

    expect((await send('/staged/draft', { ...draft, source }, 'PUT', editor)).status).toBe(200);
    const matched = await (await send('/preview', { ...draft, input: '推开木门。' }, 'POST', editor)).json<{ matched: unknown[] }>();
    expect(matched.matched).toHaveLength(2);
    expect((await send('/staged/publish', { revision: 1, active_release: null }, 'POST', editor)).status).toBe(403);
    expect(await storyCatalog(env)).toEqual([]);

    const first = await (await send('/staged/publish', { revision: 1, active_release: null })).json<{ release_id: string }>();
    expect(await storyCatalog(env)).toMatchObject([{ id: 'staged', release_id: first.release_id, name: '测试角色' }]);

    const changed = { ...draft, revision: 1, subtitle: '新副标题' };
    expect((await send('/staged/draft', changed, 'PUT')).status).toBe(200);
    expect((await send('/staged/draft', changed, 'PUT')).status).toBe(409);
    expect(await storyCatalog(env)).toMatchObject([{ release_id: first.release_id, subtitle: '' }]);
    const second = await (await send('/staged/publish', { revision: 2, active_release: first.release_id })).json<{ release_id: string }>();
    expect(await storyCatalog(env)).toMatchObject([{ release_id: second.release_id, subtitle: '新副标题' }]);
    expect((await send('/staged/publish', { revision: 2, active_release: first.release_id })).status).toBe(409);
    expect((await send('/staged/restore', { release_id: first.release_id, active_release: second.release_id })).status).toBe(200);
    expect(await storyCatalog(env)).toMatchObject([{ release_id: first.release_id, subtitle: '' }]);
});

it('rejects an anonymous preview request and prevents story credentials from reading draft administration', async () => {
    const settings = { ...env, AITA_PREVIEW_ADMIN_PASSWORD: 'staging-only-test', AITA_PREVIEW_STORY_TOKEN: 'different-test-token' };
    const previewRequest = (path: string, init?: RequestInit) => preview.fetch(
        new Request(root + path, init) as Parameters<typeof preview.fetch>[0], settings, createExecutionContext());
    expect((await previewRequest('/aita/characters')).status).toBe(401);
    expect((await previewRequest('/api/aita-content', {
        headers: { authorization: 'Bearer different-test-token' },
    })).status).toBe(401);
    expect((await previewRequest('/api/aita-content/staged/draft', {
        method: 'PUT', headers: { authorization: 'Basic ' + btoa('operator:staging-only-test'), origin: 'https://unrelated.test' },
        body: '{}',
    })).status).toBe(403);
});

it('holds cover and preset in the published snapshot without exposing draft configuration', async () => {
    const invalid = await worker.fetch(new Request(root + '/api/aita-content/cover', {
        method: 'POST', body: 'not a jpeg', headers: { 'content-type': 'image/jpeg' },
    }) as Parameters<typeof worker.fetch>[0], actor, createExecutionContext());
    expect(invalid.status).toBe(400);
    const bytes = new Uint8Array(48).fill(4);
    bytes.set([255, 216], 0);
    bytes.set([255, 217], bytes.length - 2);
    const uploaded = await worker.fetch(new Request(root + '/api/aita-content/cover', {
        method: 'POST', body: bytes, headers: { 'content-type': 'image/jpeg' },
    }) as Parameters<typeof worker.fetch>[0], actor, createExecutionContext());
    expect(uploaded.status).toBe(200);
    const cover = (await uploaded.json<{ sha256: string }>()).sha256;
    const withPreset = { ...draft, cover,
        preset: { name: '短回复', max_tokens: 400, temperature: 0.2, api_key: 'must-not-persist' },
    };
    expect((await send('/with-cover/draft', withPreset, 'PUT')).status).toBe(200);
    const published = await (await send('/with-cover/publish', { revision: 1, active_release: null })).json<{ release_id: string }>();
    const release = (await storyCatalog(env)).find(character => character.id === 'with-cover');
    expect(release).toMatchObject({ portrait_path: '/story/portrait/with-cover/' + published.release_id });
    expect(release).not.toHaveProperty('preset');
    const persisted = await env.DB.prepare('SELECT content_json FROM aita_character_releases WHERE release_id = ?')
        .bind(published.release_id).first<{ content_json: string }>();
    expect(JSON.parse(persisted!.content_json).preset).toEqual({ name: '短回复', max_tokens: 400, temperature: 0.2 });
});

it('loads the default Choices prompt and version-checks global edits', async () => {
    const endpoint = root + '/api/aita-content/choices';
    const read = () => worker.fetch(new Request(endpoint) as Parameters<typeof worker.fetch>[0], actor, createExecutionContext());
    const initial = await (await read()).json<{ prompt: string; version: string | null }>();
    expect(initial.prompt).toContain('{{suggestionNumber}}');
    expect(initial.version).toBeNull();
    expect(initial).toMatchObject({personaPrompt: expect.stringContaining('{{persona}}')});
    expect((await send('/choices', { prompt: '测试全局候选', version: null }, 'PUT', editor)).status).toBe(403);
    const saved = await (await send('/choices', { prompt: '测试全局候选', version: null }, 'PUT')).json<{ prompt: string; version: string }>();
    expect(saved.prompt).toBe('测试全局候选');
    expect((await send('/choices', { prompt: '旧版本写入', version: null }, 'PUT')).status).toBe(409);
    expect(await (await read()).json()).toEqual(saved);
    const custom = '当前玩家 {{user}}，聊天设定 {{persona}}，角色 {{char}}';
    const result = await send('/choices', { prompt: saved.prompt, personaPrompt: custom, temperature:0, top_p:0.9, top_k:20, repetition_penalty:1.1, qwenPrompt:"保持剧情连贯", version: saved.version }, 'PUT');
    expect(result.status).toBe(200);
    const updated = await result.json<{version:string}>();
    const legacy = await send('/choices', {prompt:'仅更新建议',version:updated.version},'PUT');
    const settings = await legacy.json<{version:string}>();
    expect(settings).toMatchObject({prompt:'仅更新建议',personaPrompt:custom,temperature:0,top_p:0.9,top_k:20,repetition_penalty:1.1,qwenPrompt:'保持剧情连贯'});
    expect((await send('/choices',{prompt:'仅更新建议',version:settings.version,temperature:3},'PUT')).ok).toBe(false);
    expect((await send('/choices',{prompt:'仅更新建议',version:settings.version,top_k:1.5},'PUT')).status).toBe(422);
    const reset = await send('/choices',{prompt:'仅更新建议',version:settings.version,temperature:null,top_p:null,top_k:null,repetition_penalty:null,qwenPrompt:''},'PUT');
    expect(await reset.json()).toMatchObject({temperature:null,top_p:null,top_k:null,repetition_penalty:null,qwenPrompt:''});
});
