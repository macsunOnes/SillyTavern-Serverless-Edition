import { openingDigest, cleanRoles, choosePersona, optionsFor } from '../../src/worker/routes/story-persona';
import { storyMessages } from '../../src/worker/routes/story-format';
import pageSchema from '../../migrations/0016_aita_work_pages.sql?raw';
import objectiveSchema from '../../migrations/0015_aita_objectives.sql?raw';
import { applyD1Migrations, createExecutionContext, env } from 'cloudflare:test';
import { beforeAll, expect, it, vi } from 'vitest';
import schema from '../../migrations/0001_single_instance.sql?raw';
import storySchema from '../../migrations/0002_liveavatar_story.sql?raw';
import historySchema from '../../migrations/0003_liveavatar_story_history.sql?raw';
import characterSchema from '../../migrations/0004_liveavatar_story_characters.sql?raw';
import branchSchema from '../../migrations/0009_aita_story_branches.sql?raw';
import draftStories from '../../migrations/0010_aita_studio_draft_stories.sql?raw';
import achievementSchema from '../../migrations/0012_aita_story_achievements.sql?raw';
import publication from '../../migrations/0006_aita_character_publication.sql?raw';
import worker from '../../src/worker/index';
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

function send(path: string, body: object | undefined, method = 'POST', bindings: Env = actor) {
    return worker.fetch(new Request(root + '/api/aita-content' + path, {
        method, ...(body === undefined ? {} : {body:JSON.stringify(body)}), headers: { 'Content-Type': 'application/json' },
    }) as Parameters<typeof worker.fetch>[0], bindings, createExecutionContext());
}

function createStoryTestAccounts() {
    return env.DB.batch([
        env.DB.prepare('CREATE TABLE accounts (id TEXT PRIMARY KEY, issuer TEXT NOT NULL)'),
        env.DB.prepare('CREATE TABLE sessions (id TEXT PRIMARY KEY, account_id TEXT NOT NULL, expires_at INTEGER NOT NULL)'),
        env.DB.prepare('CREATE TABLE linked_identities (account_id TEXT NOT NULL)'),
        env.DB.prepare('CREATE TABLE contacts (account_id TEXT NOT NULL, channel TEXT NOT NULL)'),
    ]);
}

async function storyTestAccount() {
    const id = crypto.randomUUID();
    const token = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32))))
        .replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/u, '');
    const digestBytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token));
    const digest = btoa(String.fromCharCode(...new Uint8Array(digestBytes)))
        .replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/u, '');
    await env.DB.batch([
        env.DB.prepare('INSERT INTO accounts VALUES (?, ?)').bind(id, 'https://accounts.google.com'),
        env.DB.prepare('INSERT INTO sessions VALUES (?, ?, ?)').bind(digest, id, Math.floor(Date.now() / 1000) + 60),
    ]);
    return token;
}

beforeAll(async () => {
    await applyD1Migrations(env.DB, [['0001_single_instance.sql', schema], ['0002_liveavatar_story.sql', storySchema],
        ['0003_liveavatar_story_history.sql', historySchema], ['0004_liveavatar_story_characters.sql', characterSchema],
        ['0006_aita_character_publication.sql', publication], ['0009_aita_story_branches.sql', branchSchema],
        ['0010_aita_studio_draft_stories.sql', draftStories], ['0012_aita_story_achievements.sql', achievementSchema], ['0015_aita_objectives.sql',objectiveSchema],['0016_aita_work_pages.sql',pageSchema]]
        .map(([name, text]) => ({ name: name!, queries: text!.split(';').map(sql => sql.trim()).filter(Boolean) })));
    await createStoryTestAccounts();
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

it('allows deleting a test world book only after draft and active release links are removed', async () => {
    const name = 'test-linked-book';
    const bindings = { ...actor, AITA_CONTENT: env.DB };
    function world(action: string, payload: object) {
        return worker.fetch(new Request(root + '/api/worldinfo/' + action, {
            method: 'POST', body: JSON.stringify(payload), headers: { 'Content-Type': 'application/json' },
        }) as Parameters<typeof worker.fetch>[0], bindings, createExecutionContext());
    }
    expect((await world('edit', { name, data: { entries: {} } })).status).toBe(200);
    const path = '/test-book-link';
    const card = { ...draft.card, data: { ...draft.card.data, extensions: { world: name } } };
    expect((await send(path + '/draft', { ...draft, card }, 'PUT')).status).toBe(200);
    expect((await world('delete', { name })).status).toBe(409);
    const published = await send(path + '/publish', { revision: 1, active_release: null });
    expect(published.status).toBe(200);
    const { release_id } = await published.json<{ release_id: string }>();
    expect((await send(path + '/draft', { ...draft, revision: 1 }, 'PUT')).status).toBe(200);
    expect((await world('delete', { name })).status).toBe(409);
    const unlinked = await send(path + '/publish', { revision: 2, active_release: release_id });
    expect(unlinked.status).toBe(200);
    const latest = await unlinked.json<{ release_id: string }>();
    expect((await world('delete', { name })).status).toBe(200);
    expect(await (await world('list', {})).json()).not.toEqual(expect.arrayContaining([expect.objectContaining({ file_id: name })]));
    expect((await send(path + '/draft', { revision: 2, active_release: latest.release_id }, 'DELETE')).status).toBe(200);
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
    const history = await worker.fetch(new Request(root + '/api/aita-content/staged/draft') as Parameters<typeof worker.fetch>[0],
        actor, createExecutionContext());
    expect(await history.json()).toMatchObject({ releases: [
        { release_id: second.release_id, version: 2 }, { release_id: first.release_id, version: 1 },
    ] });
    const latest = await env.DB.prepare('SELECT content_json FROM aita_character_releases WHERE release_id = ?')
        .bind(second.release_id).first<{ content_json: string }>();
    expect(JSON.parse(latest!.content_json)).toMatchObject({ publication_version: 2, card: { data: { character_version: '2' } } });

    expect((await send('/staged/publish', { revision: 2, active_release: first.release_id })).status).toBe(409);
    expect((await send('/staged/restore', { release_id: first.release_id, active_release: second.release_id })).status).toBe(200);
    expect(await storyCatalog(env)).toMatchObject([{ release_id: first.release_id, subtitle: '' }]);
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

function fixtureVideo(marker: number, codec = 'V_VP8', audioCodec?: string) {
    const ebml = (id: number[], ...children: Uint8Array[]) => {
        const payload = children.flatMap(part => [...part]);
        if (payload.length >= 127) throw new Error('Fixture exceeds its one-byte EBML length');
        return new Uint8Array([...id, 128 + payload.length, ...payload]);
    };
    const string = (text: string) => new TextEncoder().encode(text);
    const track = (type: number, id: string) =>
        ebml([0xae], ebml([0x83], new Uint8Array([type])), ebml([0x86], string(id)));
    const tracks = ebml([0x16, 0x54, 0xae, 0x6b], track(1, codec), ...(audioCodec ? [track(2, audioCodec)] : []));
    const cluster = ebml([0x1f, 0x43, 0xb6, 0x75], ebml([0xa3], new Uint8Array([0x81, 0, 0, 0x80, marker])));
    return new Uint8Array([
        ...ebml([0x1a, 0x45, 0xdf, 0xa3], ebml([0x42, 0x82], string('webm'))),
        ...ebml([0x18, 0x53, 0x80, 0x67], tracks, cluster),
    ]);
}

it('accepts compatible video uploads without overwriting stored object metadata', async () => {
    const upload = (name: string, bytes: Uint8Array<ArrayBuffer>, bindings: Env = actor, kind = 'vlog') => worker.fetch(
        new Request(root + '/api/aita-content/media/' + kind, {
            method: 'POST', body: bytes, headers: { 'x-aita-media-name': name },
        }) as Parameters<typeof worker.fetch>[0], bindings, createExecutionContext(),
    );
    const clip = fixtureVideo(33, 'V_VP8', 'A_OPUS');
    expect((await upload('clip.webm', clip, { ...env, AITA_CONTENT_PUBLISHERS: '', AITA_CONTENT_EDITORS: '' })).status).toBe(403);
    expect((await upload('invalid.webm', new Uint8Array([0x1a, 0x45, 0xdf, 0xa3, ...new Uint8Array(20)]))).status).toBe(422);
    expect((await upload('vp9.webm', fixtureVideo(33, 'V_VP9'))).status).toBe(422);
    expect((await upload('vorbis.webm', fixtureVideo(33, 'V_VP8', 'A_VORBIS'))).status).toBe(422);
    expect((await upload('sound-idle.webm', clip, actor, 'scene_idle')).status).toBe(422);
    expect((await upload('truncated.webm', clip.slice(0, -1))).status).toBe(422);

    const original = await upload('vlog.webm', clip);
    expect(original.status).toBe(201);
    const { id } = await original.json<{ id: string }>();
    const duplicate = await upload('renamed.webm', clip);
    expect(duplicate.status).toBe(200);
    expect(await duplicate.json()).toMatchObject({ id });
    const object = await env.BUCKET.head('aita-character-media/vlog/' + id);
    expect(object?.httpMetadata?.contentType).toBe('video/webm');
    expect(object?.customMetadata?.name).toBe('vlog.webm');
});

it('publishes distinct opening and idle bindings, and retains them in the pinned story', async () => {
    const call = (path: string, init?: RequestInit) => worker.fetch(
        new Request(root + path, init) as Parameters<typeof worker.fetch>[0], actor, createExecutionContext(),
    );
    const account = await storyTestAccount();
    function app(path: string, init?: RequestInit) {
        const headers = new Headers(init?.headers);
        headers.set('Host', new URL(root).host);
        headers.set('Authorization', 'Bearer ' + account);
        return worker.fetch(new Request(root + '/v1' + path, { ...init, headers }) as Parameters<typeof worker.fetch>[0],
            { ...actor, AITA_ACCOUNTS: env.DB, AITA_STORY_ORIGIN: root }, createExecutionContext());
    }
    const openingAt = (name: string) => opening.replace('院子', name);
    const names = ['御书房', '汴州灾民营'];
    const assets: { id: string; kind: string; name: string }[] = [];
    for (const [index, kind] of ['opening_video', 'opening_video', 'scene_idle', 'scene_idle', 'scene_idle'].entries()) {
        const bytes = fixtureVideo(index);
        const reply = await call('/api/aita-content/media/' + kind, {
            method: 'POST', body: bytes, headers: { 'x-aita-media-name': 'isolated-' + index + '.webm' },
        });
        expect(reply.status).toBe(201);
        assets.push(await reply.json<{ id: string; kind: string; name: string }>());
    }
    for (const marker of [5, 6]) {
        const image = await call('/api/aita-content/media/opening_image', {
            method: 'POST',
            body: new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, marker, 0, 0, 0]),
            headers: { 'x-aita-media-name': 'scene-' + marker + '.png' },
        });
        expect(image.status).toBe(201);
        assets.push(await image.json<{ id: string; kind: string; name: string }>());
    }
    const media = {
        assets,
        openings: {
            '0': { asset: assets[0]!.id, autoplay: false, idle_asset: assets[3]!.id, image_asset: assets[5]!.id },
            '1': { asset: assets[1]!.id, autoplay: true },
            '2': { image_asset: assets[6]!.id, idle_asset: assets[4]!.id },
            '3': { image_asset: assets[5]!.id },
        },
        scenes: { [names[0]!]: assets[2]!.id, [names[1]!]: assets[3]!.id },
    };
    const card = { ...draft.card, data: { ...draft.card.data, first_mes: openingAt(names[0]!),
        alternate_greetings: [openingAt(names[1]!), openingAt(names[0]!), openingAt('画廊')], extensions: { aita_media: media } } };
    const { assets: library } = await (await call('/api/aita-content/media/scene_idle')).json<{ assets: unknown[] }>();
    expect(library).toEqual(expect.arrayContaining(assets.slice(2, 5)));
    const slice = await call('/api/aita-content/media/scene_idle/' + assets[3]!.id, { headers: { Range: 'bytes=-1' } });
    expect(slice.status).toBe(206);
    const length = fixtureVideo(3).byteLength;
    expect(slice.headers.get('Content-Range')).toBe(`bytes ${length - 1}-${length - 1}/${length}`);
    expect([...new Uint8Array(await slice.arrayBuffer())]).toEqual([3]);
    expect((await send('/opening-media/draft', { ...draft, card }, 'PUT')).status).toBe(200);
    const publish = await send('/opening-media/publish', { revision: 1, active_release: null });
    expect(publish.status).toBe(200);
    const { release_id } = await publish.json<{ release_id: string }>();
    const published = await env.DB.prepare('SELECT content_json FROM aita_character_releases WHERE release_id = ?')
        .bind(release_id).first<{ content_json: string }>();
    expect(JSON.parse(published!.content_json).card.data.extensions.aita_media.openings).toEqual(media.openings);
    const sceneVideos = Object.fromEntries(names.map((name, index) =>
        [name, '/story/scene-video/opening-media/' + release_id + '/' + assets[index + 2]!.id]));
    const cases = [
        { index: 0, name: names[0]!, idle: assets[3]!.id, imageMarker: 5 },
        { index: 1, name: names[1]! },
        { index: 2, name: names[0]!, idle: assets[4]!.id, imageMarker: 6 },
        { index: 3, name: '画廊', imageMarker: 5 },
    ];
    for (const { index, name, idle, imageMarker } of cases) {
        const video = index >= 2 ? undefined : {
            path: '/story/opening-video/opening-media/' + release_id + '/' + index, autoplay: true,
        };
        const image = imageMarker ? {
            path: '/story/opening-image/opening-media/' + release_id + '/' + index, location: name,
        } : null;
        const idlePath = idle && '/story/scene-video/opening-media/' + release_id + '/' + idle;
        const storyScenes = idlePath ? { ...sceneVideos, [name]: idlePath } : sceneVideos;
        const body = { character_id: 'opening-media', opening_id: String(index) };
        const start = await app('/story/start', { method: 'POST', body: JSON.stringify(body) });
        expect(start.status).toBe(200);
        const opened = await start.json<{ session: string; turn: { opening_video?: unknown } }>();
        expect(opened).toMatchObject({ character: { scene_videos: sceneVideos },
            turn: { scene: [name, '夜', '安静'] }, story_media: { scene_videos: storyScenes, opening_image: image } });
        expect(opened.turn.opening_video).toEqual(video);
        const imageResponse = await app('/story/opening-image/opening-media/' + release_id + '/' + index);
        expect(imageResponse.status).toBe(image ? 200 : 404);
        if (image) {
            expect(imageResponse.headers.get('Content-Type')).toBe('image/png');
            expect(new Uint8Array(await imageResponse.arrayBuffer())[8]).toBe(imageMarker);
        }
        for (const sync of [false, true]) {
            const resumed = await app('/story/resume', {
                method: 'POST', body: JSON.stringify({ session: opened.session, sync }),
            });
            const restored = await resumed.json<{ story_media: { opening_video?: unknown } }>();
            expect(restored).toMatchObject({ story_media: { scene_videos: storyScenes, opening_image: image } });
            expect(restored.story_media.opening_video).toEqual(video);
        }
        if (idlePath) {
            const ranged = await app(idlePath, { headers: { Range: 'bytes=-1' } });
            expect(ranged.status).toBe(206);
            const fork = await app('/story/fork', {
                method: 'POST', body: JSON.stringify({ session: opened.session, sequence: 0 }),
            });
            expect(fork.status).toBe(201);
            const { session } = await fork.json<{ session: string }>();
            const branched = await app('/story/resume', { method: 'POST', body: JSON.stringify({ session, sync: true }) });
            expect(await branched.json()).toMatchObject({ story_media: { scene_videos: storyScenes, opening_image: image } });
        }
    }
    expect((await app('/story/opening-video/opening-media/' + release_id + '/2')).status).toBe(404);
    expect((await send('/opening-media/draft', { revision: 1, active_release: release_id }, 'DELETE')).status).toBe(200);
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

it('serves TavernForge only to workbench staff and redirects the retired operations page', async () => {
    const assets = { fetch: async (request: Request) => new Response(new URL(request.url).pathname) } as Fetcher;
    async function page(path: string, bindings: Env) {
        return worker.fetch(new Request(root + path) as Parameters<typeof worker.fetch>[0],
            { ...bindings, ASSETS: assets }, createExecutionContext());
    }

    const forbid = { ...env, AITA_CONTENT_EDITORS: '', AITA_CONTENT_PUBLISHERS: '' };
    expect((await page('/aita/characters', forbid)).status).toBe(403);
    expect((await page('/aita-tavernforge.html', forbid)).status).toBe(403);
    const editorPage = await page('/aita/characters', editor);
    expect(await editorPage.text()).toBe('/aita-tavernforge.html');
    expect(editorPage.headers.get('content-security-policy')).toContain("script-src 'self'");
    expect(await (await page('/aita-characters.html', editor)).text()).toBe('/aita-tavernforge.html');
    const retiredOperations = await page('/aita/characters/operations', editor);
    expect(retiredOperations.status).toBe(308);
    expect(new URL(retiredOperations.headers.get('location')!).pathname).toBe('/aita/characters');
});

it('includes bounded preview history when evaluating world info', async () => {
    const response = await send('/preview', {
        ...draft,
        input: '接下来呢？',
        history: [{ role: 'user', content: '刚看到木门。' }],
    }, 'POST', editor);
    expect(response.status).toBe(200);
    expect((await response.json<{ matched: unknown[] }>()).matched).toHaveLength(2);
    expect((await send('/preview', {
        ...draft, history: [{ role: 'system', content: 'not chat history' }],
    }, 'POST', editor)).status).toBe(422);
});

it.each([
    { mode: 'impersonate', scene: ['存档庭院', '夜', '宁静'], hasOlderScene: true, expected: '存档庭院' },
    { mode: 'impersonate', scene: undefined, hasOlderScene: true, expected: '旧回合庭院' },
    { mode: 'impersonate', scene: ['无效'], hasOlderScene: false, expected: '院子' },
    { mode: 'suggestions', scene: ['存档庭院', '夜', '宁静'], hasOlderScene: true, expected: '存档庭院' },
])('generates draft $mode using $expected despite malformed history', async ({ mode, scene, hasOlderScene, expected }) => {
    await env.DB.prepare(`INSERT OR REPLACE INTO ai_capability_profiles
        (capability, model_id, enabled, declarations_json, updated_at) VALUES ('chat', 'test-model', 1, '{}', 0)`).run();
    const content = mode === 'impersonate' ? '我想请你再说一遍。'
        : '【询问缘由】能告诉我为什么吗？\n【查看来信】可否给我看看信？\n【邀请同行】我们一起走吧。\n【约定会面】明晚我来找你。';
    const run = vi.fn(async (_model: string, _payload: { messages: { content: string }[] }) => new Response(
        `data: ${JSON.stringify({ choices: [{ delta: { content } }] })}\n\ndata: [DONE]\n\n`,
        { headers: { 'Content-Type': 'text/event-stream' } },
    ));
    const response = await send('/preview', {
        ...draft, mode, scene,
        history: [
            ...(hasOlderScene ? [{ role: 'assistant', content: '<场景>旧回合庭院|夜|宁静</场景>\n请坐。' }] : []),
            { role: 'user', content: '门外有什么？' },
            { role: 'assistant', content: '<场景>残缺庭院|夜|宁静>\n我也没看清。' },
        ],
    }, 'POST', { ...editor, AI: { run } as unknown as Ai });
    expect(response.status).toBe(200);
    const result = await response.text();
    expect(result).toContain(mode === 'impersonate' ? content : '"type":"done"');
    const messages = run.mock.calls[0]?.[1].messages;
    expect(messages?.at(-1)?.content).toContain(mode === 'impersonate'
        ? `"当前地点":"${expected}"` : `【当前场景】${expected}｜夜｜宁静`);
});

it('republishes the active snapshot without changing a newer unpublished draft', async () => {
    const id = '/snapshot';
    expect((await send(id + '/draft', draft, 'PUT')).status).toBe(200);
    const first = await (await send(id + '/publish', { revision: 1, active_release: null })).json<{ release_id: string }>();
    expect((await send(id + '/draft', { ...draft, revision: 1, subtitle: '未发布改动' }, 'PUT')).status).toBe(200);
    const body = { revision: 2, active_release: first.release_id, republish_active: true };
    expect((await send(id + '/publish', body, 'POST', editor)).status).toBe(403);
    const result = await send(id + '/publish', body);
    expect(result.status).toBe(200);
    const copied = await result.json<{ release_id: string; revision: number }>();
    expect(copied.revision).toBe(1);
    expect(copied.release_id).not.toBe(first.release_id);
    expect(await storyCatalog(env)).toEqual(expect.arrayContaining([
        expect.objectContaining({ id: 'snapshot', release_id: copied.release_id, subtitle: '' }),
    ]));
    const saved = await env.DB.prepare('SELECT revision, content_json FROM aita_character_drafts WHERE character_id = ?')
        .bind('snapshot').first<{ revision: number; content_json: string }>();
    expect(saved?.revision).toBe(2);
    expect(JSON.parse(saved!.content_json).subtitle).toBe('未发布改动');
    expect((await send(id + '/publish', body)).status).toBe(409);
});

it('saves draft story branches through fresh requests without sharing histories', async () => {
    const route = '/suqingyi/draft-stories';
    const node = (id: string, role: 'char' | 'user', content: string) => ({ id, role, content });
    const history = [node('opening', 'char', '苏清漪在院中煮茶。'),
        node('ask', 'user', '师姐，茶叶是哪里来的？'), node('middle', 'char', '这是今天新采的茶。'),
        node('later', 'user', '我去取茶具。'), node('later_reply', 'char', '我在这里等你。')];
    const initial = { name: '苏清漪草稿', opening_id: 0, revision: 0, nodes: history };
    expect((await send(route + '/main', initial, 'PUT')).status).toBe(200);
    const response = await send(route + '/main/fork', { revision: 1, node_id: 'middle' });
    expect(response.status).toBe(201);
    const branch = await response.json<{ id: string; name: string; main_chat: string; nodes: typeof history }>();
    expect(branch.main_chat).toBe('main');
    expect(branch.nodes).toEqual(history.slice(0, 3));
    const branchNodes = [...branch.nodes, node('branch_follow', 'user', '我先学泡茶。')];
    const mainNodes = [...history, node('main_follow', 'user', '茶具取来了。')];
    expect((await send(route + '/' + branch.id, { ...initial, name: branch.name, nodes: branchNodes, revision: 1 }, 'PUT')).status).toBe(200);
    expect((await send(route + '/main', { ...initial, nodes: mainNodes, revision: 1 }, 'PUT')).status).toBe(200);
    expect((await send(route + '/main/fork', { revision: 1, node_id: 'middle' })).status).toBe(409);
    async function read(path: string) {
        return worker.fetch(new Request(root + '/api/aita-content' + route + path) as Parameters<typeof worker.fetch>[0], actor, createExecutionContext());
    }
    expect(await (await read('/main')).json()).toMatchObject({ nodes: mainNodes, main_chat: null });
    expect(await (await read('/' + branch.id)).json()).toMatchObject({ nodes: branchNodes, main_chat: 'main' });
    expect(await (await read('')).json()).toMatchObject({ stories: expect.arrayContaining([
        expect.objectContaining({ id: 'main' }), expect.objectContaining({ id: branch.id, main_chat: 'main' }),
    ]) });
});

it('commits and inherits story unlocks and grants a versioned achievement once per account', async () => {
    const origin = 'https://story.aita.test';
    const character_id = 'suwantang-unlock';
    const study = '御书房';
    const camp = '汴州灾民营';
    const clip = fixtureVideo(72);
    const upload = await worker.fetch(new Request(root + '/api/aita-content/media/node_video', {
        method: 'POST', body: clip, headers: { 'x-aita-media-name': 'camp.webm' },
    }) as Parameters<typeof worker.fetch>[0], actor, createExecutionContext());
    expect(upload.status).toBe(201);
    const asset = await upload.json<{ id: string; kind: string; name: string }>();
    const png = Uint8Array.of(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0);
    const mp3 = Uint8Array.of(0xff, 0xfb, 0x90, 0x64, 0, 0, 0, 0, 0, 0, 0, 0);
    async function uploadReward(kind: string, bytes: Uint8Array<ArrayBuffer>, expectedStatus = 201) {
        const response = await worker.fetch(new Request(root + '/api/aita-content/media/' + kind, {
            method: 'POST', body: bytes, headers: { 'x-aita-media-name': 'fixture' },
        }) as Parameters<typeof worker.fetch>[0], actor, createExecutionContext());
        expect(response.status).toBe(expectedStatus);
        return response.json<{ id: string; kind: string; name: string }>();
    }
    const badge = await uploadReward('achievement_badge', png);
    await uploadReward('reward_voice', png, 422);
    const rewards = [await uploadReward('reward_video', clip), await uploadReward('reward_voice', mp3), await uploadReward('reward_card', png)];
    const award = { id: 'camp-merit', name: '赈济之功', description: '初至灾民营或获得苏晚棠信任', badge: badge.id,
        rewards: rewards.map(reward => ({ kind: reward.kind, name: reward.kind, asset: reward.id })) };
    const greeting = (scene: string) => `<场景>${scene}|夜|安静</场景>
<状态>39|平静|等陛下答复。</状态>
苏晚棠：「陛下，请看这封折子。」`;
    const nodes = [
        { id: 'camp-arrival', name: '初至灾民营', trigger: { type: 'enter_scene', scene: camp },
            video: { asset: asset.id, autoplay: true }, achievement_id: award.id },
        { id: 'court-trust', name: '愿意托付', opening_id: '0', trigger: { type: 'affinity_crosses', threshold: 40 }, achievement_id: award.id },
    ];
    const configured = { ...draft, card: { ...draft.card, data: { name: '苏晚棠', first_mes: greeting(study),
        alternate_greetings: [greeting(camp)], extensions: { aita_media: { assets: [asset, badge, ...rewards], nodes, achievements: [award] } } } } };
    const invalid = structuredClone(configured);
    invalid.card.data.extensions.aita_media.nodes[0]!.achievement_id = 'unknown';
    expect((await send('/' + character_id + '/draft', invalid, 'PUT')).status).toBe(422);
    expect((await send('/' + character_id + '/draft', configured, 'PUT')).status).toBe(200);
    expect((await send('/' + character_id + '/publish', { revision: 1, active_release: null })).status).toBe(200);
    await env.DB.batch([
        env.DB.prepare(`INSERT OR REPLACE INTO ai_capability_profiles
            (capability, model_id, enabled, declarations_json, updated_at) VALUES ('chat', 'test-model', 1, '{}', 0)`),
    ]);
    const [owner, other] = await Promise.all([storyTestAccount(), storyTestAccount()]);
    let modelReply = '';
    const run = vi.fn(async () => new Response(
        `data: ${JSON.stringify({ choices: [{ delta: { content: modelReply } }] })}\n\ndata: [DONE]\n\n`,
        { headers: { 'Content-Type': 'text/event-stream' } },
    ));
    const bindings = { ...actor, AITA_ACCOUNTS: env.DB, AITA_STORY_ORIGIN: origin, AI: { run } as unknown as Ai };
    function app(path: string, body?: object, token = owner, range?: string) {
        const headers = new Headers({ Host: new URL(origin).host, Authorization: 'Bearer ' + token });
        if (body) headers.set('Content-Type', 'application/json');
        if (range) headers.set('Range', range);
        return worker.fetch(new Request(origin + '/v1/story/' + path, { headers,
            ...(body && { method: 'POST', body: JSON.stringify(body) }) }) as Parameters<typeof worker.fetch>[0],
        bindings, createExecutionContext());
    }
    async function open(opening_id = '0') {
        const response = await app('start', { character_id, opening_id });
        expect(response.status).toBe(200);
        const story = await response.json<{ session: string; turn: { node_unlocks?: unknown[] } }>();
        expect(story.turn.node_unlocks).toBeUndefined();
        return story.session;
    }
    async function finish(session: string, scene: string, affinity: number, dialogue: string, abbreviatedTags = false) {
        modelReply = `<场景>${scene}|夜|灯亮${abbreviatedTags ? '>' : '</场景>'}\n苏晚棠：「${dialogue}」\n<状态>${affinity}|平静|再看看。${abbreviatedTags ? '>' : '</状态>'}`;
        const response = await app('say', { session, text: '接着说。' });
        expect(response.status).toBe(200);
        const events = (await response.text()).trim().split('\n').map(line => JSON.parse(line));
        expect(events.at(-1)?.type).toBe('final');
        return events.at(-1);
    }
    const catalog = 'achievements/' + character_id;
    const achievement = catalog + '/' + award.id;
    expect(await (await app(catalog)).json()).toMatchObject({
        achievements: [{ name: award.name, status: 'locked', rewards: [], badge_path: '/story/' + achievement + '/badge' }],
    });
    expect((await app(achievement + '/badge')).status).toBe(200);
    expect((await app(achievement + '/claim', {})).status).toBe(404);
    expect((await app(achievement + '/reward/0')).status).toBe(404);
    const session = await open();
    const campStart = await open('1');
    const video = (id: string) => 'node-video/' + id + '/camp-arrival';
    expect((await app(video(session))).status).toBe(404);
    expect((await finish(campStart, camp, 40, '营里备了热粥。')).turn.node_unlocks).toBeUndefined();
    const mention = await finish(session, study, 39, '汴州灾民营的事还要禀明陛下。');
    expect(mention.turn.node_unlocks).toBeUndefined();
    const reached = await finish(session, camp, 40, '陛下，请看帐外排队的百姓。', true);
    expect(reached.turn.node_unlocks).toEqual([
        { id: 'camp-arrival', name: '初至灾民营', video: { autoplay: true }, achievement_id: award.id },
        { id: 'court-trust', name: '愿意托付', achievement_id: award.id },
    ]);
    expect(reached.achievement_unlocks).toEqual([award.id]);
    expect((await app(achievement + '/reward/0')).status).toBe(404);
    expect(await (await app(catalog)).json()).toMatchObject({
        achievements: [{ status: 'claimable', awarded_at: expect.any(Number), rewards: [] }],
    });
    // A fresh device uses a second session token issued for the same account.
    const secondToken = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32))))
        .replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/u, '');
    const digestOf = async (token: string) => btoa(String.fromCharCode(...new Uint8Array(
        await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token)))))
        .replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/u, '');
    await env.DB.prepare(`INSERT INTO sessions SELECT ?, account_id, expires_at FROM sessions WHERE id = ?`)
        .bind(await digestOf(secondToken), await digestOf(owner)).run();
    const firstClaim = await app(achievement + '/claim', {}, secondToken);
    expect(firstClaim.status).toBe(200);
    const claimed = await firstClaim.json<{ claimed_at: number; rewards: unknown[] }>();
    expect(claimed.rewards).toHaveLength(3);
    expect(await (await app(achievement + '/claim', {})).json()).toEqual(claimed);
    expect((await app(achievement + '/claim', {}, other)).status).toBe(404);
    for (const [index, [bytes, mime]] of ([[clip, 'video/webm'], [mp3, 'audio/mpeg'], [png, 'image/png']] as const).entries()) {
        const path = achievement + '/reward/' + index;
        expect((await app(path, undefined, other)).status).toBe(404);
        const fetched = await app(path, undefined, secondToken, 'bytes=-1');
        expect(fetched.status).toBe(206);
        expect(fetched.headers.get('Content-Type')).toBe(mime);
        expect(fetched.headers.get('Cache-Control')).toBe('private, no-store');
        expect(await fetched.arrayBuffer()).toEqual(bytes.slice(-1).buffer);
    }
    expect(await (await app('resume', { session, sync: true })).json()).toMatchObject({
        history: expect.arrayContaining([{ sequence: reached.sequence, choice: '接着说。', turn: reached.turn }]),
    });
    const received = await app(video(session), undefined, owner, 'bytes=-1');
    expect(received.status).toBe(206);
    expect(received.headers.get('Content-Type')).toBe('video/webm');
    expect(received.headers.get('Cache-Control')).toBe('private, no-store');
    expect(await received.arrayBuffer()).toEqual(clip.slice(-1).buffer);
    expect((await app(video(session), undefined, other)).status).toBe(404);
    await finish(session, study, 39, '奏折还留在桌上。');
    expect((await finish(session, camp, 41, '请随我去粮仓。')).turn.node_unlocks).toBeUndefined();

    const before = await (await app('fork', { session, sequence: 0 })).json<{ session: string }>();
    const after = await (await app('fork', { session, sequence: reached.sequence })).json<{ session: string }>();
    expect((await app(video(before.session))).status).toBe(404);
    expect((await app(video(after.session))).status).toBe(200);
    const branchArrival = await finish(before.session, camp, 40, '这里是安置伤员的帐篷。');
    expect(branchArrival.turn.node_unlocks).toHaveLength(2);
    expect(branchArrival.achievement_unlocks).toBeUndefined();
    expect((await finish(after.session, camp, 42, '名单已经送到了。')).turn.node_unlocks).toBeUndefined();

    const preview = await send('/preview', { ...configured, opening_id: '0', input: '带我去灾民营。', run: true,
        node_preview: { scene: [study, '夜', '安静'], affinity: 39, mood: '平静', thought: '静候。', seen_ids: ['court-trust'] },
    }, 'POST', bindings);
    expect(preview.status).toBe(200);
    expect(await preview.json()).toMatchObject({ reply: { node_unlocks: [reached.turn.node_unlocks[0]] } });
    const current = await env.DB.prepare('SELECT release_id FROM aita_character_directory WHERE character_id = ?')
        .bind(character_id).first<{ release_id: string }>();
    const changed = structuredClone(configured);
    changed.revision = 1;
    changed.card.data.extensions.aita_media.achievements[0]!.name = '新版荣誉';
    changed.card.data.extensions.aita_media.achievements[0]!.rewards = [];
    expect((await send('/' + character_id + '/draft', changed, 'PUT')).status).toBe(200);
    expect((await send('/' + character_id + '/publish', { revision: 2, active_release: current!.release_id })).status).toBe(200);
    expect(await (await app(catalog)).json()).toMatchObject({ achievements: [claimed] });
    expect(await (await app(catalog, undefined, other)).json()).toMatchObject({
        achievements: [{ name: '新版荣誉', status: 'locked', rewards: [] }],
    });
    const published = await env.DB.prepare('SELECT release_id FROM aita_character_directory WHERE character_id = ?')
        .bind(character_id).first<{ release_id: string }>();
    expect((await send('/' + character_id + '/draft', { revision: 2, active_release: published!.release_id }, 'DELETE')).status).toBe(200);
    expect(await (await app(catalog, undefined, secondToken)).json()).toMatchObject({ achievements: [claimed] });
    expect((await app(achievement + '/reward/0', undefined, secondToken)).status).toBe(200);
});

it('persists scoped objective drafts, publishes atomically and preserves old releases', async () => {
    await send('/lead/draft',draft,'PUT');
    const {release_id} = await (await send('/lead/publish',{revision:1,active_release:null})).json<{release_id:string}>();
    const path = '/objectives?work=novel';
    const publish = (revision:number,who=actor as Env) => send('/objectives/publish?work=novel',{revision},'POST',who);
    const asset = 'c'.repeat(64);
    const plans = [{id:'entry',character_id:'lead',release_id,opening_id:'0',active:true,dynamic:true,
        steps:[{id:'step',name:'相遇',observers:['lead'],trigger:{type:'enter_scene',scene:'桥头'},achievement_id:'obj-visit'}],
        achievements:[{id:'obj-visit',name:'赴约',description:'见面',rewards:[{kind:'reward_card',name:'约定',asset}]}]}];
    const save = (revision:number,items=plans) => send(path,{revision,plans:items},'PUT',editor);
    expect((await save(0)).status).toBe(200);
    expect((await save(0)).status).toBe(409);
    const get = await worker.fetch(new Request(root+'/api/aita-content'+path) as Parameters<typeof worker.fetch>[0],actor,createExecutionContext());
    expect(await get.json()).toMatchObject({plans,revision:1,published_revision:0});
    expect((await publish(1,editor)).status).toBe(403);
    expect((await publish(1)).status).toBe(422);
    await env.BUCKET.put('aita-character-media/reward_card/'+asset,'card');
    expect((await publish(1)).status).toBe(200);
    expect((await publish(1)).status).toBe(200);
    const rows = () => env.DB.prepare('SELECT id,active FROM aita_objective_releases ORDER BY revision').all();
    const first = (await rows()).results[0]!;
    expect(first.active).toBe(1);
    expect((await save(1)).status).toBe(200);
    expect((await publish(1)).status).toBe(409);
    expect((await publish(2)).status).toBe(200);
    expect((await rows()).results).toMatchObject([{id:first.id,active:0},{active:1}]);
    expect((await save(2,[])).status).toBe(200);
    expect((await publish(3)).status).toBe(200);
    expect((await rows()).results.map(r=>r.active)).toEqual([0,0]);
});

it('publishes only curated work fields and separates duplicate opening titles by release and index', async () => {
    const id='work-test';
    const raw='<场景>剑峰练剑台|午时|风</场景>\n不公开的开场原文\n<状态>30|期待|你好</状态>';
    const data={ name:'同行', first_mes:raw, alternate_greetings:[raw], description:'private',
        extensions:{aita_media:{openings:{1:{image_asset:'a'.repeat(64)}}}} };
    const body=JSON.stringify({card:{data},subtitle:'简介',scenePolicy:'required'});
    await env.DB.prepare("INSERT INTO aita_character_releases VALUES (?,?,1,?,'test',0)").bind(id,'r1',body).run();
    await env.DB.prepare('INSERT INTO aita_character_directory(character_id,release_id) VALUES (?,?)').bind(id,'r1').run();
    const route='/work-info?work=test';
    const publish='/work-info/publish?work=test';
    const member={id,release_id:'r1',previews:{0:'一',1:'二'},public_bio:'长文',banner:'',secret:'private'};
    const info={title:'作品',work_summary:'简介',description:'详情',tags:['剧情'],poster:'',trailer:'',members:[member]};
    const token = await storyTestAccount();
    const app = (path:string) => worker.fetch(new Request(root+'/v1'+path,{headers:{
        Host:new URL(root).host, Authorization:'Bearer '+token,
    }}) as Parameters<typeof worker.fetch>[0],{...actor,AITA_ACCOUNTS:env.DB,AITA_STORY_ORIGIN:root},createExecutionContext());
    for(const kind of ['work_poster','character_banner','work_trailer']) {
        const video=kind==='work_trailer';
        const reply=await worker.fetch(new Request(root+'/api/aita-content/media/'+kind,{
            method:'POST',body:video?fixtureVideo(8):new Uint8Array([137,80,78,71,13,10,26,10,13,0,0,0]),
            headers:{'x-aita-media-name':video?'preview.webm':'poster.png'},
        }) as Parameters<typeof worker.fetch>[0],actor,createExecutionContext());
        expect(reply.status).toBe(201);
        const uploaded=await reply.json<{id:string}>();
        if(video) info.trailer=uploaded.id;
        else if(kind==='work_poster') info.poster=uploaded.id;
        else member.banner=uploaded.id;
    }
    const save={revision:0,draft:info};
    expect((await send(route,save,'PUT',editor)).status).toBe(200);
    expect((await send(route,save,'PUT')).status).toBe(409);
    expect((await send(publish,{revision:1},'POST',editor)).status).toBe(403);
    const read=async()=> (await storyCatalog(env)).find(c=>c.id===id);
    expect(await read()).not.toHaveProperty('public_bio');
    expect((await send(publish,{revision:1})).status).toBe(200);
    const entry=await read();
    expect(entry).toMatchObject({work_lead:true,public_bio:'长文',work_summary:'简介',openings:[
        {id:'0',preview:'一'},{id:'1',preview:'二',image_path:'/story/opening-image/work-test/r1/1'}]});
    const fields=entry as unknown as Record<string,string>;
    for(const key of ['banner_path','work_poster_path','work_trailer_path']){
        expect((await app(fields[key]!)).status).toBe(200);
    }
    expect((await app(fields.work_poster_path!.replace('work_poster','opening_image'))).status).toBe(404);
    expect(entry?.openings[0]).not.toHaveProperty('image_path');
    expect(JSON.stringify(entry)).not.toMatch(/private|不公开的开场原文/u);
    await env.DB.prepare("INSERT INTO aita_character_releases VALUES (?,?,2,?,'test',0)").bind(id,'r2',body).run();
    await env.DB.prepare("UPDATE aita_character_directory SET release_id='r2' WHERE character_id=?").bind(id).run();
    expect((await read())?.openings[1]).not.toHaveProperty('preview');
    expect((await send(publish,{revision:1})).status).toBe(409);
    await env.DB.prepare('DELETE FROM aita_character_directory WHERE character_id=?').bind(id).run();
    expect((await app(fields.banner_path!)).status).toBe(404);
});

it('isolates opening layouts and rejects stale writes without changing the role draft', async () => {
    expect((await send('/canvas/draft', draft, 'PUT')).status).toBe(200);
    const read = async (path: string) => worker.fetch(new Request(root + '/api/aita-content/canvas/' + path) as Parameters<typeof worker.fetch>[0], actor, createExecutionContext());
    const path = '/canvas/plot-layout/0';
    const layout = { x: -2, y: 10, zoom: 0.55, nodes: [{ key: 'slot.opening_image', x: 1, y: 5, prompt: '月夜井边' }] };
    const before = await (await read('draft')).json();
    const saved = await send(path, { layout, version: null }, 'PUT');
    expect(saved.status).toBe(200);
    const { version } = await saved.json<{ version: string }>();
    expect(await (await read('plot-layout/0')).json()).toEqual({ layout, version });
    expect(await (await read('plot-layout/1')).json()).toEqual({ layout: null, version: null });
    expect((await read('plot-layout/2')).status).toBe(404);
    expect((await send(path, { layout, version: null }, 'PUT')).status).toBe(409);
    expect((await send(path, { layout: { ...layout, zoom: 0 }, version }, 'PUT')).status).toBe(422);
    expect((await send(path, { layout: { ...layout, x: 6 }, version }, 'PUT')).status).toBe(200);
    expect((await send(path, { layout, version }, 'PUT')).status).toBe(409);
    expect(await (await read('draft')).json()).toEqual(before);
});

it('expands ST names in draft context and streamed actions without rewriting player input', async () => {
    await env.DB.prepare(`INSERT OR REPLACE INTO ai_capability_profiles
        (capability, model_id, enabled, declarations_json, updated_at) VALUES ('chat', 'test-model', 1, '{}', 0)`).run();
    const content = '<场景>听涛阁|夜|海风</场景>\n{{char}}：「{user}，听我说。」\n（她反手扣住{{user}}的手指。）\n<状态>10|警惕|{{user}}在想什么？</状态>';
    const run = vi.fn(async (_model: string, _payload: { messages: { content: string }[] }) => new Response(
        `data: ${JSON.stringify({ choices: [{ delta: { content } }] })}\n\ndata: [DONE]\n\n`,
        { headers: { 'Content-Type': 'text/event-stream' } },
    ));
    const response = await send('/preview', {
        ...draft, card: { ...draft.card, data: { name: '澹台霜', first_mes: opening.replace('请坐', '{{user}}请坐') } },
        player_name: '小林', input: '我写下{{user}}。', run: true, stream: true,
    }, 'POST', { ...editor, AI: { run } as unknown as Ai });
    const events = (await response.text()).trim().split('\n').map(line => JSON.parse(line));
    const final = events.find(e => e.type === 'final');
    expect(final?.turn?.blocks).toMatchObject([{ speaker:'澹台霜', text:'小林，听我说。' }, { text:'（她反手扣住小林的手指。）' }]);
    expect(final.turn.status.thought).toBe('小林在想什么？');
    expect(events.find(e => e.type === 'preview')?.blocks).toEqual(final.turn.blocks);
    expect(final.raw_reply).toBe(content);
    const prompt = run.mock.calls[0]?.[1].messages.map(m => m.content).join('\n');
    expect(prompt).toContain('小林请坐');
    expect(prompt).toContain('我写下{{user}}。');
});

it('locks a published work persona across resume and forks and rejects incompatible identities', async () => {
    const id='persona-test';
    const raw='<场景>门口|午后|微风</场景>\n「{{user}}，回来了？」\n<状态>30|期待|你好</状态>';
    const data={name:'白洁',first_mes:raw,alternate_greetings:[raw],scenario:'{{persona}}'};
    const body=JSON.stringify({card:{data},world:{entries:[]},subtitle:'简介',scenePolicy:'required'});
    await env.DB.prepare("INSERT INTO aita_character_releases VALUES (?,?,1,?,'test',0)").bind(id,'cast1',body).run();
    await env.DB.prepare('INSERT INTO aita_character_directory(character_id,release_id) VALUES (?,?)').bind(id,'cast1').run();
    const personas=[{id:'wang',name:'王申',description:'白洁的丈夫'},{id:'gao',name:'高义',description:'校长'}];
    const slot={character_id:id,opening_id:'0',sha256:await openingDigest(raw),persona_ids:['wang']};
    const draft={title:'作品',work_summary:'简介',description:'',tags:[],poster:'',trailer:'',
        members:[{id,release_id:'cast1',previews:{},public_bio:'',banner:''}],personas,
        casting:[slot,{...slot,opening_id:'1',persona_ids:['wang','gao']}]};
    expect(()=>cleanRoles({...draft,casting:[slot,slot]})).toThrow();
    expect(()=>choosePersona([],undefined)).toThrow();
    expect((await send('/work-info?work=cast',{revision:0,draft},'PUT')).status).toBe(200);
    const legacy={...draft,personas:personas.map(p=>({...p,extensions:{aita_media:{outfits:[{image:'a'.repeat(64)}]}}}))};
    await env.DB.prepare("UPDATE aita_work_pages SET draft=? WHERE work='cast'").bind(JSON.stringify(legacy)).run();
    expect((await send('/work-info/publish?work=cast',{revision:1})).status).toBe(200);
    const published=await env.DB.prepare("SELECT published FROM aita_work_pages WHERE work='cast'").first<string>('published');
    expect(JSON.parse(published!).personas).toEqual(personas);
    expect((await storyCatalog(env)).find(c=>c.id===id)?.openings[0]).toMatchObject({personas:[personas[0]]});
    const token=await storyTestAccount();
    const post=(path:string,payload:object)=>worker.fetch(new Request(root+'/v1/story/'+path,{method:'POST',
        body:JSON.stringify(payload),headers:{Host:new URL(root).host,Authorization:'Bearer '+token}}) as Parameters<typeof worker.fetch>[0],{...actor,AITA_ACCOUNTS:env.DB,AITA_STORY_ORIGIN:root},createExecutionContext());
    const req={character_id:id,player_name:'冒名',opening_id:'0'};
    expect((await post('start',{...req,persona_id:'gao'})).status).toBe(422);
    expect((await post('start',{...req,opening_id:'1'})).status).toBe(422);
    const second=await (await post('start',{...req,opening_id:'1',persona_id:'gao'})).json();
    expect(second).toMatchObject({turn:{player_persona:personas[1]}});
    const result=await (await post('start',req)).json<{session:string;turn:unknown}>();
    expect(JSON.stringify(result.turn)).toContain('王申，回来了');
    expect(JSON.stringify(result.turn)).not.toContain('冒名');
    const child=await (await post('fork',{session:result.session,sequence:0,player_name:'其他'})).json<{session:string}>();
    for(const session of [result.session,child.session]){
        expect(await (await post('resume',{session,sync:true})).json()).toMatchObject({player_persona:personas[0]});
    }
    const prompt=storyMessages(data,[],[],'',false,'王申',undefined,'','白洁的丈夫');
    expect(prompt[0]?.content).toContain('白洁的丈夫');
    expect(prompt[0]?.content).not.toContain('{{persona}}');
});

it('round trips optional Studio Persona avatar without exposing it in player options', async () => {
    const image='a'.repeat(64);
    const raw='开场';
    const role={id:'wang',name:'王申',description:'丈夫'};
    const draft={title:'作品',work_summary:'简介',description:'',tags:[],poster:'',trailer:'',members:[],
        personas:[{...role,title:'丈夫',avatar:image}],
        casting:[{character_id:'hero',opening_id:'0',sha256:await openingDigest(raw),persona_ids:['wang']}]};
    const route='/work-info?work=persona-images';
    expect((await send(route,{revision:0,draft},'PUT',editor)).status).toBe(200);
    const res=await send(route,undefined,'GET',editor);
    const saved=await res.json<{draft:typeof draft}>();
    expect(saved.draft).toEqual(draft);
    expect(await optionsFor(saved.draft,'hero','0',raw)).toEqual([role]);
    expect(()=>cleanRoles({...draft,personas:[{...role,title:'长'.repeat(81)}]})).toThrow();
    const legacy={...role,extensions:{aita_media:{outfits:[{image}]}}};
    expect(cleanRoles({...draft,personas:[legacy]})).toEqual({personas:[role],casting:draft.casting});
    draft.personas[0]!.avatar='../outside';
    expect((await send(route,{revision:1,draft},'PUT',editor)).status).toBe(422);
});
