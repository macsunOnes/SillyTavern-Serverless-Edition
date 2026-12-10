import { HttpError, json, readJson, requireString, safeName } from '../http';
import type { RouteContext, Router } from '../router';
import type { StoryContent } from './story-characters';
import { streamCompletion } from './story';
import { fields, openingTurn, parseTurn, selectStoryLore, storyCardInfo, storyMessages,
    type StoryCard, type StoryEntry, type StoryMessage } from './story-format';

declare global {
    interface Env {
        AITA_CONTENT_EDITORS?: string;
        AITA_CONTENT_PUBLISHERS?: string;
    }
}

type Input = Record<string, unknown>;
interface DraftRow { revision: number; content_json: string }
interface DraftContent extends StoryContent {
    source?: { name: string; sha256: string };
    provenance: { source: string; author: string; license: string };
    world: StoryContent['world'] & { name?: string };
}

const maxDraftBytes = 512_000;
const maxSourceBytes = 8_000_000;

function object(value: unknown, label: string): Input {
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw new HttpError(400, label + '格式无效。');
    return value as Input;
}

function allowed(context: RouteContext, publish = false) {
    const matches = (list?: string) => list?.split(',').some(subject => subject.trim() === context.identity.subject);
    const publisher = matches(context.env.AITA_CONTENT_PUBLISHERS) ?? false;
    if (!publisher && (publish || !matches(context.env.AITA_CONTENT_EDITORS))) throw new HttpError(403, '当前账号没有操作权限。');
    return publisher;
}

function characterId(context: RouteContext) {
    const id = context.params.id;
    if (!id || !/^[a-z0-9][a-z0-9-]{0,47}$/u.test(id)) throw new HttpError(400, '角色 ID 无效。');
    return id;
}

function parseDraft(input: Input): DraftContent {
    const card = object(input.card, '角色卡');
    if (card.spec !== 'chara_card_v2' && card.spec !== 'chara_card_v3') throw new HttpError(422, '角色卡需要 SillyTavern V2 或 V3 元数据。');
    const data = object(card.data, '角色资料');
    if (typeof data.name !== 'string' || !data.name.trim() || typeof data.first_mes !== 'string'
        || (data.alternate_greetings !== undefined && (!Array.isArray(data.alternate_greetings)
            || data.alternate_greetings.some(item => typeof item !== 'string')))) {
        throw new HttpError(422, '请填写角色名，并检查默认开场与备用开场。');
    }
    for (const field of ['description', 'personality', 'scenario', 'mes_example', 'system_prompt', 'post_history_instructions']) {
        if (data[field] !== undefined && typeof data[field] !== 'string') throw new HttpError(422, `${field} 需为文字。`);
    }

    const world = object(input.world, '世界书');
    const entries = Array.isArray(world.entries) ? world.entries : Object.values(object(world.entries, '世界书条目'));
    for (const item of entries) {
        const entry = object(item, '世界书条目');
        if (typeof entry.content !== 'string') throw new HttpError(422, '世界书条目缺少正文。');
        for (const key of ['key', 'keys', 'keysecondary', 'secondary_keys']) {
            const words = entry[key];
            if (words !== undefined && (!Array.isArray(words) || words.some(word => typeof word !== 'string'))) {
                throw new HttpError(422, '世界书触发词需为文字列表。');
            }
        }
        for (const flag of ['constant', 'enabled', 'disable', 'selective']) {
            if (entry[flag] !== undefined && typeof entry[flag] !== 'boolean') throw new HttpError(422, `世界书 ${flag} 设置无效。`);
        }
    }
    const scenePolicy = input.scenePolicy === 'inherit' ? 'inherit' : 'required';
    const optionLength = input.optionLength ?? 64;
    if (typeof optionLength !== 'number' || !Number.isInteger(optionLength) || optionLength < 1 || optionLength > 64) {
        throw new HttpError(400, '选项字数上限应为 1–64 的整数。');
    }
    const provenance = object(input.provenance ?? {}, '来源信息');
    let source: DraftContent['source'];
    if (input.source) {
        const original = object(input.source, '原始文件');
        const sha256 = requireString(original.sha256, '原始文件摘要', 64);
        if (!/^[a-f0-9]{64}$/u.test(sha256)) throw new HttpError(400, '原始文件摘要无效。');
        source = { sha256, name: safeName(original.name) };
    }
    return {
        card: card as unknown as { data: StoryCard },
        world: { ...world, entries: entries as StoryEntry[] },
        subtitle: typeof input.subtitle === 'string' ? input.subtitle.trim().slice(0, 120) : '',
        scenePolicy, optionLength, ...(source ? { source } : {}),
        provenance: Object.fromEntries(['source', 'author', 'license'].map(key => [
            key, typeof provenance[key] === 'string' ? provenance[key].trim().slice(0, 500) : '',
        ])) as DraftContent['provenance'],
    };
}

function message(error: unknown): string {
    if (error instanceof HttpError) return error.message;
    throw error;
}

function inspectDraft(draft: DraftContent) {
    const card = draft.card.data;
    const openings = [card.first_mes, ...(card.alternate_greetings ?? [])].map((raw, index) => {
        const errors: string[] = [];
        for (const tag of ['场景', '状态'] as const) {
            try { fields(raw, tag); } catch (error) { errors.push(message(error)); }
        }
        if (errors.length) return { id: String(index), errors, raw };
        try {
            const preview = openingTurn(raw, card.name, draft);
            return { id: String(index), errors, raw, preview };
        } catch (error) { return { id: String(index), errors: [message(error)], raw }; }
    });
    const diagnostics = draft.world.entries.flatMap((value, index) => {
        const entry = value as StoryEntry & { keysecondary?: string[]; secondary_keys?: string[]; selective?: boolean };
        if (entry.disable || entry.enabled === false || entry.constant) return [];
        const secondary = entry.keysecondary ?? entry.secondary_keys ?? [];
        return entry.selective && secondary.length ? [`第 ${index + 1} 条世界书使用次级触发词，当前预览仅按主触发词匹配。`] : [];
    });
    return { openings, diagnostics };
}

async function draftRow(env: Env, id: string) {
    const row = await env.DB.prepare('SELECT revision, content_json FROM aita_character_drafts WHERE character_id = ?')
        .bind(id).first<DraftRow>();
    if (!row) throw new HttpError(404, '找不到角色草稿。');
    return row;
}

async function activeRelease(env: Env, id: string) {
    const row = await env.DB.prepare('SELECT release_id FROM aita_character_directory WHERE character_id = ?')
        .bind(id).first<{ release_id: string }>();
    return row?.release_id ?? null;
}

async function saveDraft(context: RouteContext) {
    allowed(context);
    const id = characterId(context);
    const body = await readJson(context.request, maxDraftBytes);
    if (!Number.isSafeInteger(body.revision) || Number(body.revision) < 0) throw new HttpError(400, '缺少草稿修订号。');
    const draft = parseDraft(body);
    if (draft.source && !await context.env.BUCKET.head(`aita-card-source/${draft.source.sha256}`)) {
        throw new HttpError(422, '未找到导入原卡。');
    }
    const result = await context.env.DB.prepare(`INSERT INTO aita_character_drafts
        (character_id, revision, content_json, updated_at)
        SELECT ?, ?, ?, ? WHERE ? = 0 OR EXISTS (SELECT 1 FROM aita_character_drafts WHERE character_id = ?)
        ON CONFLICT(character_id) DO UPDATE SET revision = excluded.revision, content_json = excluded.content_json,
            updated_at = excluded.updated_at WHERE aita_character_drafts.revision = ? RETURNING revision`)
        .bind(id, Number(body.revision) + 1, JSON.stringify(draft), Date.now(), body.revision, id, body.revision)
        .first<{ revision: number }>();
    if (!result) throw new HttpError(409, '草稿已更新，请刷新后核对。');
    return json({ revision: result.revision, ...inspectDraft(draft) });
}

async function publishDraft(context: RouteContext) {
    allowed(context, true);
    const id = characterId(context);
    const body = await readJson(context.request, 4096);
    const row = await draftRow(context.env, id);
    if (body.revision !== row.revision) throw new HttpError(409, '请先保存并核对最新草稿。');
    if (body.active_release !== null && typeof body.active_release !== 'string') throw new HttpError(400, '缺少当前发布版本。');
    const draft = JSON.parse(row.content_json) as DraftContent;
    const validation = inspectDraft(draft);
    if (validation.openings.some(opening => opening.errors.length)) {
        return json({ error: '请修正开场后再发布。', ...validation }, { status: 422 });
    }
    if (validation.diagnostics.length) return json({ error: '请先处理世界书兼容问题。', ...validation }, { status: 422 });
    const release = crypto.randomUUID();
    const [stored] = await context.env.DB.batch([
        context.env.DB.prepare(`INSERT INTO aita_character_releases
            (character_id, release_id, draft_revision, content_json, published_by, published_at)
            SELECT character_id, ?, revision, content_json, ?, ? FROM aita_character_drafts
            WHERE character_id = ? AND revision = ?
            AND (SELECT release_id FROM aita_character_directory WHERE character_id = ?) IS ?`)
            .bind(release, context.identity.diagnosticId, Date.now(), id, row.revision, id, body.active_release),
        context.env.DB.prepare(`INSERT INTO aita_character_directory (character_id, release_id)
            SELECT character_id, release_id FROM aita_character_releases WHERE character_id = ? AND release_id = ?
            ON CONFLICT(character_id) DO UPDATE SET release_id = excluded.release_id`).bind(id, release),
    ]);
    if (!stored?.meta.changes) throw new HttpError(409, '草稿或发布目录已更新，请重新核对。');
    return json({ character_id: id, release_id: release, revision: row.revision });
}

async function restoreRelease(context: RouteContext) {
    allowed(context, true);
    const id = characterId(context);
    const body = await readJson(context.request, 4096);
    const release = requireString(body.release_id, '目标版本', 80);
    const expected = requireString(body.active_release, '当前版本', 80);
    const result = await context.env.DB.prepare(`UPDATE aita_character_directory SET release_id = ?
        WHERE character_id = ? AND release_id = ? AND EXISTS (
            SELECT 1 FROM aita_character_releases WHERE character_id = ? AND release_id = ?)
        RETURNING release_id`).bind(release, id, expected, id, release).first<{ release_id: string }>();
    if (!result) throw new HttpError(409, '无法回退，请核对目录和目标版本。');
    return json(result);
}

async function previewDraft(context: RouteContext) {
    allowed(context);
    const body = await readJson(context.request, maxDraftBytes);
    const draft = parseDraft(body);
    const { data: card } = draft.card;
    const input = typeof body.input === 'string' ? body.input.trim().slice(0, 1600) : '';
    const openingId = Number(body.opening_id ?? 0);
    const preview = inspectDraft(draft);
    const opening = preview.openings[openingId];
    if (!opening) throw new HttpError(400, '请选择有效开场。');
    const history: StoryMessage[] = [{ role: 'assistant', content: opening.raw }];
    if (input) history.push({ role: 'user', content: input });
    const matched = selectStoryLore(draft.world.entries, history, storyCardInfo(card).length)
        .map(entry => ({ index: draft.world.entries.indexOf(entry), keys: entry.key ?? entry.keys ?? [], constant: entry.constant ?? false }));
    if (body.run !== true) return json({ ...preview, matched });
    if (!input || opening.errors.length) throw new HttpError(422, '请选用有效开场并输入测试内容。');
    const instruction = '按资料续写角色对话。输出 <场景>场景名|时间|氛围</场景>，角色台词，以及 <状态>好感数字|心情|心声</状态>。';
    const raw = await streamCompletion(context, storyMessages(card, draft.world.entries, history, instruction), 1200,
        AbortSignal.any([context.request.signal, AbortSignal.timeout(28_000)]), () => {});
    return json({ ...preview, matched, reply: parseTurn(raw, card.name, false, draft, opening.preview?.scene) });
}

export function registerAitaContentRoutes(router: Router) {
    const root = '/api/aita-content';
    router.on('GET', '/aita/characters', context => {
        allowed(context);
        return context.env.ASSETS.fetch(new Request(new URL('/aita-characters.html', context.url)));
    });
    router.on('GET', root, async context => {
        const canPublish = allowed(context);
        const rows = await context.env.DB.prepare(`SELECT d.character_id, d.revision, a.release_id AS active_release,
            json_extract(d.content_json, '$.card.data.name') AS name
            FROM aita_character_drafts d LEFT JOIN aita_character_directory a USING (character_id)
            ORDER BY d.character_id`).all();
        return json({ characters: rows.results, can_publish: canPublish });
    });
    router.on('POST', root + '/source', async context => {
        allowed(context);
        let filename: string;
        try { filename = decodeURIComponent(context.request.headers.get('x-aita-source-name') ?? ''); }
        catch { throw new HttpError(400, '原始文件名无效。'); }
        const name = safeName(filename, '原始文件名');
        if (!/\.(png|json)$/iu.test(name) || Number(context.request.headers.get('content-length')) > maxSourceBytes) {
            throw new HttpError(400, '请选择不超过 8 MB 的 JSON 或 PNG 角色卡。');
        }
        const bytes = await context.request.arrayBuffer();
        if (!bytes.byteLength || bytes.byteLength > maxSourceBytes) throw new HttpError(400, '原始文件大小不符合要求。');
        const digest = await crypto.subtle.digest('SHA-256', bytes);
        const sha256 = [...new Uint8Array(digest)].map(value => value.toString(16).padStart(2, '0')).join('');
        await context.env.BUCKET.put(`aita-card-source/${sha256}`, bytes, { httpMetadata: { cacheControl: 'private, no-store' } });
        return json({ name, sha256 });
    });
    router.on('GET', root + '/:id/draft', async context => {
        allowed(context);
        const id = characterId(context);
        const [row, active, releases] = await Promise.all([
            draftRow(context.env, id), activeRelease(context.env, id),
            context.env.DB.prepare(`SELECT release_id, draft_revision, published_at FROM aita_character_releases
                WHERE character_id = ? ORDER BY published_at DESC`).bind(id).all(),
        ]);
        return json({ revision: row.revision, draft: JSON.parse(row.content_json), active_release: active, releases: releases.results });
    });
    router.on('PUT', root + '/:id/draft', saveDraft);
    router.on('POST', root + '/:id/publish', publishDraft);
    router.on('POST', root + '/:id/restore', restoreRelease);
    router.on('POST', root + '/preview', previewDraft);
}
