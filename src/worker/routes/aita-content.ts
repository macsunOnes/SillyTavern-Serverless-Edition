import { registerWorkInfo } from './work-info';
import { registerObjectives } from './objective-catalog';
import { getCapabilityProfile, qwenSamplingFields, qwenSamplingLimits } from './ai';
import { HttpError, json, readJson, requireString, safeName } from '../http';
import type { RouteContext, Router } from '../router';
import { storyCover, type StoryContent } from './story-characters';
import { readStorySuggestionSettings, storyReplyInstruction, streamCompletion, suggestDraftReplies, transcribeStoryRecording } from './story';
import { parseStoryPreset } from './story-preset';
import { StorySpeech, storyVoiceSample } from './story-fish';
import { listStoryMedia, parseStoryMedia, readStoryMedia, uploadStoryMedia, verifyStoryMedia } from './story-media';
import { storyNodeId, storyNodeUnlocks } from './story-nodes';
import { expandStoryNames, expandStoryTurn, previewStoryBlocks, storyPlayerName, fields, normalizeStoryReplyTags, openingTurn, parseTurn, storyLore, storyMessages, storyNarrative, storyDisplayBlocks, withoutStoryPlayerDialogue,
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
    if (context.env.AITA_WORKBENCH_ORIGIN === context.url.origin
        && context.identity.subject.startsWith('aita-workbench:')) {
        if (publish) throw new HttpError(403, '发布由运营平台管理。');
        return false;
    }
    const matches = (list?: string) => list?.split(',').some(subject => subject.trim() === context.identity.subject);
    const publisher = matches(context.env.AITA_CONTENT_PUBLISHERS) ?? false;
    if (!publisher && (publish || !matches(context.env.AITA_CONTENT_EDITORS))) throw new HttpError(403, '当前账号没有操作权限。');
    return publisher;
}

function characterId(context: RouteContext) {
    const id = context.params.id;
    if (!id || !/^[a-z0-9][a-z0-9-]{0,47}$/u.test(id)) throw new HttpError(400, '角色 ID 无效。');
    return (context.identity.studioScope ?? '') + id;
}

function draftStoryScope(context: RouteContext) {
    allowed(context);
    return [context.identity.subject, characterId(context)] as const;
}

function draftStoryId(value: unknown) {
    const id = requireString(value, '草稿故事编号', 80);
    if (!/^[a-zA-Z0-9_-]+$/u.test(id)) throw new HttpError(400, '草稿故事编号无效。');
    return id;
}

function draftStoryNodes(input: unknown): Input[] {
    if (!Array.isArray(input) || !input.length) throw new HttpError(422, '草稿故事缺少开场。');
    return input.map(value => {
        const node = object(value, '试玩消息');
        if (node.role !== 'user' && node.role !== 'char') throw new HttpError(422, '试玩消息角色无效。');
        return {
            id: draftStoryId(node.id), role: node.role,
            content: requireString(node.content, '试玩消息', 32_000),
            ...(typeof node.source === 'string' && { source: node.source.slice(0, 32_000) }),
            ...(node.persona == null ? {} : {persona:object(node.persona,'玩家身份')}),
            ...(node.storyTurn == null ? {} : { storyTurn: object(node.storyTurn, '试玩回复') }),
        };
    });
}

function registerDraftStoryRoutes(router: Router, root: string) {
    const route = root + '/:id/draft-stories';
    const columns = 'id, name, opening_id, revision, main_chat, updated_at';
    router.on('GET', route, async context => {
        const { results } = await context.env.DB.prepare(`SELECT ${columns} FROM aita_studio_draft_stories
            WHERE owner = ? AND character_id = ? ORDER BY updated_at DESC, id`).bind(...draftStoryScope(context)).all();
        return json({ stories: results });
    });
    router.on('GET', route + '/:story', async context => {
        const row = await context.env.DB.prepare(`SELECT ${columns}, nodes_json FROM aita_studio_draft_stories
            WHERE owner = ? AND character_id = ? AND id = ?`)
            .bind(...draftStoryScope(context), draftStoryId(context.params.story)).first<{ nodes_json: string }>();
        if (!row) throw new HttpError(404, '没有找到这个草稿故事。');
        const { nodes_json, ...story } = row;
        return json({ ...story, nodes: JSON.parse(nodes_json) });
    });
    router.on('PUT', route + '/:story', async context => {
        const scope = draftStoryScope(context);
        const id = draftStoryId(context.params.story);
        const { name, nodes, opening_id, revision } = await readJson(context.request, maxDraftBytes);
        if (!Number.isSafeInteger(opening_id) || Number(opening_id) < 0 ||
            !Number.isSafeInteger(revision) || Number(revision) < 0) throw new HttpError(422, '故事版本或开场无效。');
        const values = [requireString(name, '故事名称', 160), Number(opening_id), JSON.stringify(draftStoryNodes(nodes)), Date.now()];
        const query = revision === 0
            ? context.env.DB.prepare(`INSERT INTO aita_studio_draft_stories
                (owner, character_id, id, name, opening_id, nodes_json, updated_at, revision)
                VALUES (?, ?, ?, ?, ?, ?, ?, 1) ON CONFLICT DO NOTHING RETURNING revision`).bind(...scope, id, ...values)
            : context.env.DB.prepare(`UPDATE aita_studio_draft_stories
                SET name = ?, opening_id = ?, nodes_json = ?, updated_at = ?, revision = revision + 1
                WHERE owner = ? AND character_id = ? AND id = ? AND revision = ? RETURNING revision`)
                .bind(...values, ...scope, id, Number(revision));
        const saved = await query.first<{ revision: number }>();
        if (!saved) throw new HttpError(409, '故事已在其他页面更新，请重新打开该故事。');
        return json(saved);
    });
    router.on('POST', route + '/:story/fork', async context => {
        const scope = draftStoryScope(context);
        const parent = draftStoryId(context.params.story);
        const { node_id, revision } = await readJson(context.request, 4096);
        const nodeId = draftStoryId(node_id);
        const source = await context.env.DB.prepare(`SELECT name, opening_id, nodes_json, revision FROM aita_studio_draft_stories
            WHERE owner = ? AND character_id = ? AND id = ?`).bind(...scope, parent)
            .first<{ name: string; opening_id: number; nodes_json: string; revision: number }>();
        if (!source) throw new HttpError(404, '没有找到这个草稿故事。');
        if (revision !== source.revision) throw new HttpError(409, '故事已更新，请重新打开后再建分支。');
        const nodes = draftStoryNodes(JSON.parse(source.nodes_json));
        const cut = nodes.findIndex(node => node.id === nodeId);
        if (cut < 0) throw new HttpError(404, '没有找到这个分支起点。');
        const id = crypto.randomUUID();
        const name = source.name.slice(0, 120) + ` · 分支（第 ${cut + 1} 条）`;
        const cloned = nodes.slice(0, cut + 1);
        const inserted = await context.env.DB.prepare(`INSERT INTO aita_studio_draft_stories
            (owner, character_id, id, name, opening_id, nodes_json, revision, main_chat, updated_at)
            SELECT owner, character_id, ?, ?, opening_id, ?, 1, id, ? FROM aita_studio_draft_stories
            WHERE owner = ? AND character_id = ? AND id = ? AND revision = ? RETURNING id`)
            .bind(id, name, JSON.stringify(cloned), Date.now(), ...scope, parent, source.revision).first();
        if (!inserted) throw new HttpError(409, '故事已更新，请重新打开后再建分支。');
        return json({ id, name, opening_id: source.opening_id, revision: 1, nodes: cloned, main_chat: parent }, { status: 201 });
    });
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
    for (const field of ['description', 'personality', 'scenario', 'mes_example', 'system_prompt', 'post_history_instructions', 'nickname', 'creator', 'creator_notes', 'character_version']) {
        if (data[field] !== undefined && typeof data[field] !== 'string') throw new HttpError(422, `${field} 需为文字。`);
    }

    const extensions = data.extensions === undefined ? {} : object(data.extensions, '角色卡扩展');
    const media = parseStoryMedia(extensions.aita_media, 1 + ((data.alternate_greetings as string[] | undefined)?.length ?? 0));
    if (media) extensions.aita_media = media;
    if (extensions.regex_scripts !== undefined && (!Array.isArray(extensions.regex_scripts)
        || extensions.regex_scripts.length > 160 || extensions.regex_scripts.some(item => {
            const rule = object(item, '正则规则');
            return typeof rule.findRegex !== 'string' || typeof rule.replaceString !== 'string'
                || typeof rule.scriptName !== 'string';
        }))) throw new HttpError(422, '角色卡正则规则格式无效。');

    const world = object(input.world, '世界书');
    for (const [key, min, max] of [['scan_depth', 0, 64], ['token_budget', 0, 8192], ['recursion_depth', 1, 8]] as const) {
        const value = world[key];
        if (value != null && (!Number.isInteger(value) || Number(value) < min || Number(value) > max)) {
            throw new HttpError(422, '世界书数值设置超出范围：' + key);
        }
    }
    if (world.recursive_scanning != null && typeof world.recursive_scanning !== 'boolean') {
        throw new HttpError(422, '世界书递归开关无效。');
    }

    const entries = Array.isArray(world.entries) ? world.entries : Object.values(object(world.entries, '世界书条目'));
    if (entries.length > 512) throw new HttpError(422, '世界书最多支持 512 条。');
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
    const preset = parseStoryPreset(input.preset);
    const cover = imageDigest(input.cover);
    const voice = voiceReference(input.voice);
    return {
        ...(preset ? { preset } : {}), ...(cover ? { cover } : {}), ...(voice ? { voice } : {}),
        card: card as unknown as { data: StoryCard },
        world: { ...world, entries: entries as StoryEntry[] },
        subtitle: typeof input.subtitle === 'string' ? input.subtitle.trim().slice(0, 120) : '',
        scenePolicy, optionLength, ...(source ? { source } : {}),
        provenance: Object.fromEntries(['source', 'author', 'license'].map(key => [
            key, typeof provenance[key] === 'string' ? provenance[key].trim().slice(0, 500) : '',
        ])) as DraftContent['provenance'],
    };
}

function imageDigest(value: unknown) {
    if (value === undefined) return undefined;
    if (typeof value !== 'string' || !/^[a-f\d]{64}$/u.test(value)) throw new HttpError(422, '封面标识无效。');
    return value;
}

function voiceReference(value: unknown) {
    if (value === undefined || value === '') return undefined;
    if (typeof value !== 'string' || !/^[a-f\d]{32}$/u.test(value)) throw new HttpError(422, 'Fish Audio 音色 ID 无效。');
    return value;
}

function message(error: unknown): string {
    if (error instanceof HttpError) return error.message;
    throw error;
}

function inspectDraft(draft: DraftContent, playerName?: string) {
    const card = draft.card.data;
    const openings = [card.first_mes, ...(card.alternate_greetings ?? [])].map((raw, index) => {
        const errors: string[] = [];
        for (const tag of ['场景', '状态'] as const) {
            try { fields(raw, tag); } catch (error) { errors.push(message(error)); }
        }
        if (errors.length) return { id: String(index), errors, raw };
        try {
            const turn = openingTurn(raw, card.name, draft, playerName, card.nickname);
            const preview = { ...turn, blocks: storyDisplayBlocks(turn.blocks, card) };
            return { id: String(index), errors, raw, preview };
        } catch (error) { return { id: String(index), errors: [message(error)], raw }; }
    });
    const diagnostics = draft.world.entries.flatMap((entry, index) => {
        const ext = entry.extensions ?? {};
        const preserved = ['sticky', 'cooldown', 'delay', 'automation_id', 'automationId', 'vectorized']
            .some(key => !!(entry[key] ?? ext[key]));
        return preserved ? ['第 ' + (index + 1) + ' 条含已保留的 ST 定时、向量或自动化设置。'] : [];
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
    if (draft.cover && !await context.env.BUCKET.head('aita-card-cover/' + draft.cover)) {
        throw new HttpError(422, '未找到已上传的角色封面。');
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
    if (body.republish_active !== undefined && typeof body.republish_active !== 'boolean') {
        throw new HttpError(400, '重新发布选项无效。');
    }
    let source = row;
    if (body.republish_active === true) {
        if (!body.active_release) throw new HttpError(400, '没有可重新发布的版本。');
        const active = await context.env.DB.prepare(`SELECT r.draft_revision AS revision, r.content_json
            FROM aita_character_releases r JOIN aita_character_directory d USING (character_id, release_id)
            WHERE r.character_id = ? AND r.release_id = ?`)
            .bind(id, body.active_release).first<DraftRow>();
        if (!active) throw new HttpError(409, '发布目录已更新，请重新核对。');
        source = active;
    }
    const draft = JSON.parse(source.content_json) as DraftContent;
    await verifyStoryMedia(context.env.BUCKET, draft.card.data.extensions?.aita_media);
    const validation = inspectDraft(draft);
    if (validation.openings.some(opening => opening.errors.length)) {
        return json({ error: '请修正开场后再发布。', ...validation }, { status: 422 });
    }
    const release = crypto.randomUUID();
    const [stored] = await context.env.DB.batch([
        context.env.DB.prepare(`INSERT INTO aita_character_releases
            (character_id, release_id, draft_revision, content_json, published_by, published_at)
            SELECT d.character_id, ?, ?,
                json_set(?, '$.publication_version', versions.next_version,
                    '$.card.data.character_version', CAST(versions.next_version AS TEXT)), ?, ?
            FROM aita_character_drafts d
            JOIN (SELECT COUNT(*) + 1 AS next_version FROM aita_character_releases WHERE character_id = ?) versions
            WHERE d.character_id = ? AND d.revision = ?
            AND (SELECT release_id FROM aita_character_directory WHERE character_id = ?) IS ?`)
            .bind(release, source.revision, source.content_json, context.identity.diagnosticId, Date.now(), id, id, row.revision, id, body.active_release),
        context.env.DB.prepare(`INSERT INTO aita_character_directory (character_id, release_id)
            SELECT character_id, release_id FROM aita_character_releases WHERE character_id = ? AND release_id = ?
            ON CONFLICT(character_id) DO UPDATE SET release_id = excluded.release_id`).bind(id, release),
    ]);
    if (!stored?.meta.changes) throw new HttpError(409, '草稿或发布目录已更新，请重新核对。');
    return json({ character_id: id, release_id: release, revision: source.revision });
}

async function deleteDraft(context: RouteContext) {
    allowed(context, true);
    const id = characterId(context);
    const { revision, active_release: release } = await readJson(context.request, 4096);
    if (!Number.isSafeInteger(revision) || Number(revision) < 1 || (release !== null && typeof release !== 'string')) {
        throw new HttpError(400, '请提供当前草稿修订号和发布版本。');
    }
    const db = context.env.DB;
    const [removed] = await db.batch([
        db.prepare(`DELETE FROM aita_character_drafts WHERE character_id = ? AND revision = ?
            AND (SELECT release_id FROM aita_character_directory WHERE character_id = ?) IS ?`)
            .bind(id, revision, id, release),
        db.prepare(`DELETE FROM aita_character_directory WHERE character_id = ? AND release_id = ?
            AND NOT EXISTS (SELECT 1 FROM aita_character_drafts WHERE character_id = ?)`)
            .bind(id, release, id),
    ]);
    if (!removed?.meta.changes) throw new HttpError(409, '角色草稿或发布版本已变更，请刷新后重试。');
    return json({ ok: true });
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
    const playerName = storyPlayerName(body.player_name);
    const character = card.nickname?.trim() || card.name;
    const preview = inspectDraft(draft, playerName);
    const opening = preview.openings[openingId];
    if (!opening) throw new HttpError(400, '请选择有效开场。');
    const promptOpening = expandStoryNames(body.prompt_opening === undefined
        ? opening.raw : requireString(body.prompt_opening, '试玩开场', 12_000), character, playerName);
    const history: StoryMessage[] = [{ role: 'assistant', content: storyNarrative(promptOpening) || promptOpening }];
    if (body.history !== undefined) {
        if (!Array.isArray(body.history) || body.history.length > 24) throw new HttpError(422, '试玩历史最多 24 条。');
        for (const entry of body.history) {
            const item = object(entry, '试玩历史');
            if (item.role !== 'user' && item.role !== 'assistant') throw new HttpError(422, '试玩历史角色无效。');
            history.push({ role: item.role, content: requireString(item.content, '试玩消息', 4000) });
        }
    }
    if (body.mode === 'suggestions' || body.mode === 'impersonate') {
        if (opening.errors.length) throw new HttpError(422, '请选择有效的试玩开场。');
        const stored = body.scene;
        let lastScene: string[] | undefined;
        if (Array.isArray(stored) && stored.length === 3
            && stored.every(value => typeof value === 'string' && value.trim() && value.length <= 4000)) {
            lastScene = stored.map(value => value.trim());
        }
        for (let i = history.length - 1; !lastScene && i > 0; i--) {
            const message = history[i]!;
            if (message.role !== 'assistant') continue;
            try { lastScene = fields(message.content, '场景'); }
            catch (error) { if (!(error instanceof HttpError)) throw error; }
        }
        return suggestDraftReplies(context, draft, history, promptOpening, lastScene ?? opening.preview?.scene, body);
    }
    if (input) history.push({ role: 'user', content: input });
    const lore = storyLore(draft.world, history, card);
    const matched = lore.entries.map(entry => ({ index: draft.world.entries.indexOf(entry),
        keys: entry.key ?? entry.keys ?? [], constant: entry.constant ?? false }));
    const result = { ...preview, matched, lore_details: lore.details };
    if (body.run !== true) return json(result);
    if (!input || opening.errors.length) throw new HttpError(422, '请选用有效开场并输入测试内容。');
    const rules = card.extensions?.aita_media?.nodes;
    const prior = rules?.length && body.node_preview !== undefined ? object(body.node_preview, '剧情节点试玩') : {};
    const scene = Array.isArray(prior.scene) && prior.scene.length === 3
        && prior.scene.every(value => typeof value === 'string' && value.length > 0 && value.length <= 4000)
        ? prior.scene as string[] : opening.preview?.scene;
    const status = typeof prior.affinity === 'number' && Number.isInteger(prior.affinity)
        && prior.affinity >= 0 && prior.affinity <= 100
        && typeof prior.mood === 'string' && prior.mood.length <= 4000
        && typeof prior.thought === 'string' && prior.thought.length <= 4000
        ? { affinity: prior.affinity, mood: prior.mood, thought: prior.thought } : opening.preview?.status;
    const seen = new Set(Array.isArray(prior.seen_ids)
        ? prior.seen_ids.slice(0, 32).filter(id => typeof id === 'string' && storyNodeId.test(id)) : []);
    const cancelled = new AbortController();
    const signal = AbortSignal.any([context.request.signal, cancelled.signal, AbortSignal.timeout(100_000)]);
    const voice = body.stream === true && body.voice_reply === true;
    const generate = async (emit: (event: Record<string, unknown>) => void) => {
        for (const budget of [768, 1024]) {
            const retry = budget === 1024;
            if (retry) emit({ type: 'voice.reset' });
            const instruction = storyReplyInstruction(card, draft, scene, status, playerName, voice, retry);
            const raw = await streamCompletion(context, storyMessages(card, draft.world, history, instruction, false, playerName, draft.preset, '', typeof body.persona==='string' ? body.persona.slice(0,1200) : ''), budget,
                signal, text => emit({ type: 'preview', blocks: storyDisplayBlocks(previewStoryBlocks(text, card, input, voice, playerName), card) }), draft.preset);
            try {
                const reply = expandStoryTurn(parseTurn(normalizeStoryReplyTags(withoutStoryPlayerDialogue(raw, card.name, input)),
                    card.name, voice, draft, scene, status), character, playerName);
                const unlocks = storyNodeUnlocks(rules, opening.id, { ...(scene && { scene }), ...(status && { status }) }, reply, seen);
                return { ...result, raw_reply: raw, reply: { ...reply, blocks: storyDisplayBlocks(reply.blocks, card),
                    ...(unlocks.length && { node_unlocks: unlocks }) } };
            } catch (error) {
                if (retry) throw error;
            }
        }
        throw new HttpError(502, '未生成剧情回复。');
    };
    if (body.stream !== true) return json(await generate(() => {}));
    const encoder = new TextEncoder();
    const stream = new ReadableStream<Uint8Array>({
        start(controller) {
            const emit = (event: Record<string, unknown>) => {
                if (!signal.aborted) controller.enqueue(encoder.encode(JSON.stringify(event) + '\n'));
            };
            const run = async () => {
                const { reply, raw_reply } = await generate(emit);
                emit({ type: 'final', turn: reply, raw_reply });
                if (!voice || signal.aborted) return;
                const speech = new StorySpeech(context.env, emit, draft.voice);
                signal.addEventListener('abort', () => speech.cancel(), { once: true });
                speech.feed(reply.blocks, true);
                await speech.finish();
            };
            context.execution.waitUntil(run().catch(error => {
                emit({ type: 'error', error: error instanceof HttpError ? error.message : '试玩生成失败，请重试。' });
            }).finally(() => {
                if (!cancelled.signal.aborted && !context.request.signal.aborted) controller.close();
            }));
        },
        cancel() { cancelled.abort(); },
    });
    return new Response(stream, { headers: { 'content-type': 'application/x-ndjson', 'cache-control': 'no-store' } });
}

async function readSystemSettings(env: Env) {
    const [settings, chat] = await Promise.all([
        readStorySuggestionSettings(env.DB),
        getCapabilityProfile(env, 'chat'),
    ]);
    return { ...settings, model: chat.enabled ? chat.modelId : null };
}

export function registerAitaContentRoutes(router: Router) {
    const root = '/api/aita-content';
    for (const method of ['GET', 'PUT'] as const) {
        router.on(method, root + '/:id/plot-layout/:opening', async context => {
            allowed(context);
            const id = characterId(context);
            const opening = context.params.opening ?? '';
            const row = await draftRow(context.env, id);
            const data = JSON.parse(row.content_json).card.data;
            if (!/^(0|[1-9]\d*)$/u.test(opening) || Number(opening) > (data.alternate_greetings?.length ?? 0))
                throw new HttpError(404, '开场不存在。');
            const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(context.identity.subject));
            const actor = Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('');
            const key = ['aita-studio-layout', actor, id, opening + '.json'].join('/');
            const headers = { 'Cache-Control': 'private, no-store' };
            if (method === 'GET') {
                const file = await context.env.BUCKET.get(key);
                return json({ layout: file ? await file.json() : null, version: file?.etag ?? null }, { headers });
            }
            const { version, layout } = await readJson(context.request, 192 * 1024);
            const { x, y, zoom, nodes } = object(layout, '画布布局');
            const valid = (n: unknown) => typeof n === 'number' && Number.isFinite(n) && Math.abs(n) <= 1e7;
            if (!valid(x) || !valid(y) || typeof zoom !== 'number' || !(zoom >= 0.05 && zoom <= 3)
                || !Array.isArray(nodes) || nodes.length > 1200
                || (version !== null && (typeof version !== 'string' || !/^[a-f0-9]{32}$/u.test(version))))
                throw new HttpError(422, '布局参数无效。');
            const keys = new Set<string>();
            const points = nodes.map(item => {
                const { key, x, y, prompt } = object(item, '节点位置');
                if (prompt !== undefined && (typeof prompt !== 'string' || prompt.length > 4000))
                    throw new HttpError(422, '节点提示词过长。');
                if (typeof key !== 'string' || !/^[a-zA-Z0-9_.:-]{1,320}$/u.test(key) || keys.has(key) || !valid(x) || !valid(y))
                    throw new HttpError(422, '节点位置无效。');
                keys.add(key);
                return { key, x, y, ...(prompt && { prompt }) };
            });
            const saved = await context.env.BUCKET.put(key, JSON.stringify({ x, y, zoom, nodes: points }), {
                onlyIf: version ? { etagMatches: version } : new Headers({ 'If-None-Match': '*' }),
            });
            if (!saved) throw new HttpError(409, '布局已在其他窗口更新，请刷新后重试。');
            return json({ version: saved.etag }, { headers });
        });
    }
    registerDraftStoryRoutes(router, root);
    registerWorkInfo(router,root+'/work-info',allowed);
    registerObjectives(router,root+'/objectives',allowed);
    for (const path of ['/aita/characters', '/aita/characters/', '/aita-tavernforge.html', '/aita-characters.html']) {
        router.on('GET', path, async context => {
            allowed(context);
            const response = await context.env.ASSETS.fetch(new Request(new URL('/aita-tavernforge.html', context.url)));
            const headers = new Headers(response.headers);
            headers.set('content-security-policy', "default-src 'self'; script-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; media-src 'self' blob:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'");
            return new Response(response.body, { status: response.status, headers });
        });
    }
    router.on('GET', '/aita/characters/operations', context => {
        allowed(context);
        return Response.redirect(new URL('/aita/characters#characters', context.url).href, 308);
    });
    router.on('GET', root, async context => {
        const canPublish = allowed(context);
        const scope = context.identity.studioScope ?? '';
        const rows = await context.env.DB.prepare(`SELECT substr(d.character_id,?) AS character_id, d.revision, a.release_id AS active_release,
            json_extract(d.content_json, '$.card.data.name') AS name
            FROM aita_character_drafts d LEFT JOIN aita_character_directory a USING (character_id)
            WHERE CASE WHEN ? = '' THEN instr(d.character_id, ':') = 0 ELSE substr(d.character_id,1,?) = ? END
            ORDER BY d.character_id`).bind(scope.length+1,scope,scope.length,scope).all();
        return json({ characters: rows.results, can_publish: canPublish });
    });
    router.on('GET', root + '/choices', async context => {
        allowed(context);
        const settings = await readSystemSettings(context.env);
        return json(context.identity.studioScope !== undefined ? {model:settings.model} : settings);
    });
    router.on('PUT', root + '/choices', async context => {
        allowed(context, true);
        const body = await readJson(context.request, 64_000);
        const { prompt, personaPrompt, qwenPrompt, version } = body;
        if (typeof prompt !== 'string' || prompt.length > 4000 || (personaPrompt !== undefined && (typeof personaPrompt !== 'string' || personaPrompt.length > 4000)) || (version !== null && typeof version !== 'string')) {
            throw new HttpError(422, '每份系统提示词最多 4000 字，请核对配置版本。');
        }
        if (qwenPrompt !== undefined && (typeof qwenPrompt !== 'string' || qwenPrompt.length > 4000)) throw new HttpError(422, 'Qwen 系统提示词最多 4000 字。');
        const current = await readStorySuggestionSettings(context.env.DB);
        const sampling = { temperature: current.temperature, top_p: current.top_p, top_k: current.top_k, repetition_penalty: current.repetition_penalty };
        for (const field of qwenSamplingFields) {
            const value = body[field];
            if (value === undefined) continue;
            const limits = qwenSamplingLimits[field];
            const integer = 'integer' in limits;
            if (value !== null && (typeof value !== 'number' || !Number.isFinite(value) || value < limits.min || value > limits.max || (integer && !Number.isInteger(value)))) {
                throw new HttpError(422, `${field} 须为 ${limits.min} 至 ${limits.max} 的${integer ? '整数' : '数字'}，或留空。`);
            }
            sampling[field] = value;
        }
        const identity = personaPrompt ?? current.personaPrompt;
        const now = Date.now();
        const result = await context.env.DB.prepare(`INSERT INTO settings (section, key, value_json, etag, created_at, updated_at)
            SELECT 'aita', 'choices_prompt', ?, ?, ?, ? WHERE ? IS NULL OR EXISTS (
                SELECT 1 FROM settings WHERE section = 'aita' AND key = 'choices_prompt'
            )
            ON CONFLICT(section, key) DO UPDATE SET value_json = excluded.value_json,
                etag = excluded.etag, updated_at = excluded.updated_at WHERE settings.etag = ?`)
            .bind(JSON.stringify({prompt: prompt.trim(), personaPrompt: identity.trim(), qwenPrompt: (qwenPrompt ?? current.qwenPrompt).trim(), ...sampling}), crypto.randomUUID(), now, now, version, version).run();
        if (!result.meta.changes) throw new HttpError(409, '全局提示词已被更新，请刷新后核对。');
        const settings = await readSystemSettings(context.env);
        return json(context.identity.studioScope !== undefined ? {model:settings.model} : settings);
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
    router.on('POST', root + '/cover', async context => {
        allowed(context);
        const limit = 1_800_000;
        if (context.request.headers.get('content-type') !== 'image/jpeg'
            || Number(context.request.headers.get('content-length')) > limit) throw new HttpError(400, '请上传有效的 JPEG 封面。');
        const data = new Uint8Array(await context.request.arrayBuffer());
        if (data.length < 32 || data.length > limit || data[0] !== 255 || data[1] !== 216
            || data.at(-2) !== 255 || data.at(-1) !== 217) throw new HttpError(400, 'JPEG 封面格式或大小无效。');
        const digest = await crypto.subtle.digest('SHA-256', data);
        const sha256 = [...new Uint8Array(digest)].map(value => value.toString(16).padStart(2, '0')).join('');
        await context.env.BUCKET.put('aita-card-cover/' + sha256, data);
        return json({ sha256 });
    });
    router.on('GET', root + '/cover/:digest', context => {
        allowed(context);
        return storyCover(context.env, context.params.digest);
    });
    router.on('POST', root + '/media/:kind', context => {
        allowed(context);
        return uploadStoryMedia(context);
    });
    router.on('GET', root + '/media/:kind', context => {
        allowed(context);
        return listStoryMedia(context);
    });
    router.on('GET', root + '/media/:kind/:asset', context => {
        allowed(context);
        return readStoryMedia(context.env.BUCKET, context.request, context.params.kind, context.params.asset);
    });
    router.on('POST', root + '/transcribe', context => {
        allowed(context);
        return transcribeStoryRecording(context);
    });
    router.on('POST', root + '/voice', async context => {
        allowed(context);
        const body = await readJson(context.request, 1024);
        const text = requireString(body.text, '试听文本', 120);
        return storyVoiceSample(context.env, text, context.request.signal, voiceReference(body.voice));
    });
    router.on('GET', root + '/:id/draft', async context => {
        allowed(context);
        const id = characterId(context);
        const [row, active, releases] = await Promise.all([
            draftRow(context.env, id),
            context.env.DB.prepare(`SELECT r.release_id, json_extract(r.content_json, '$.cover') AS cover
                FROM aita_character_directory d JOIN aita_character_releases r USING (character_id, release_id)
                WHERE d.character_id = ?`).bind(id).first<{ release_id: string; cover: string | null }>(),
            context.env.DB.prepare(`SELECT release_id, draft_revision, published_at,
                    COALESCE(json_extract(content_json, '$.publication_version'),
                        ROW_NUMBER() OVER (ORDER BY published_at, release_id)) AS version
                FROM aita_character_releases WHERE character_id = ? ORDER BY version DESC`).bind(id).all(),
        ]);
        const draft = JSON.parse(row.content_json) as DraftContent;
        const cover = active ? active.cover : draft.cover;
        return json({ revision: row.revision, draft, active_release: active?.release_id ?? null, releases: releases.results,
            ...(cover && { preview_background_path: root + '/cover/' + cover }) });
    });
    router.on('PUT', root + '/:id/draft', saveDraft);
    router.on('DELETE', root + '/:id/draft', deleteDraft);
    router.on('POST', root + '/:id/publish', publishDraft);
    router.on('POST', root + '/:id/restore', restoreRelease);
    router.on('POST', root + '/presets/validate', async context => {
        allowed(context);
        return json(parseStoryPreset(await readJson(context.request, maxDraftBytes)));
    });
    router.on('POST', root + '/preview', previewDraft);
}
