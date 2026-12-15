import { choosePersona, lockedPersona, optionsFor, type Persona } from './story-persona';
import { publicPages } from './work-info';
import { workMedia } from './work-info';
import { objectiveEnv } from './objective-catalog';
import { memoryInstruction, memoryEvidence, memoryInstalled, memoryLive, recentMemory, processMemory, observerSnapshot, type Observation } from './story-memory';
import { campVectorsEnabled, processCampJobs } from './story-camp-vectors';
import { openCamp, campReply, campHistory, campGuestId, type Camp } from './story-camp';
import { HttpError, json, readJson, requireString } from '../http';
import type { RouteContext, Router } from '../router';
import { invokeCapability, qwenSamplingFields, type QwenSettings } from './ai';
import { actionSet, blocksFor, historyBlocks, clientTurn, expandStoryNames, expandStoryTurn, previewStoryBlocks, normalizeStoryReplyTags, openingTurn, parseTurn,
    storyDialogueSignature, storyLore, storyMessages, storyNarrative, storyPlayerName, storyDisplayBlocks,
    withoutStoryOptions, withoutStoryPlayerDialogue,
    type StoryBlock, type StoryCard, type StoryEntry, type StoryMessage, type StoryStatus, type StoryTurn } from './story-format';
import { openingCatalog, publicCharacter, publishedOpeningVideo, publishedSceneVideos, resolveCharacter, storyCatalog, storyCover,
    type StoryCharacter, type StoryContent } from './story-characters';
import { archiveStoryVoice, registerStoryVoiceArchive } from './story-voice-archive';
import { StorySpeech, transcribeStoryAudio } from './story-fish';
import { storySampling, type StoryPreset } from './story-preset';
import { readStoryMedia } from './story-media';
import { registerStoryAchievements, stageAchievementGrants } from './story-achievements';
import { planTask } from './story-planner';
import type { StoryAchievement } from './story-achievement-definition';
import { guidedObjective, objectiveHint, initialObjective, advanceObjective, type Objective } from './story-objectives';
import { storyNodeId, storyNodeUnlocks, type StoryNodeUnlock } from './story-nodes';

type StorySnapshot = ReturnType<typeof clientTurn> & { node_unlocks?: StoryNodeUnlock[] };

interface ActiveStory {
    id: string;
    lease: string;
    history: StoryMessage[];
    character: StoryCharacter;
    scene?: string[];
}

const recordingBytes = 2 * 1024 * 1024;
const voiceInstruction = '每段台词仅在开引号后用 [简短可听语气] 标记语气。动作和旁白不标语气。';

type StoryOpening = { player_persona?: Persona; opening_id?: string; scene?: string[]; opening_video?: unknown };

function storyMedia(character: StoryCharacter, opening?: StoryOpening) {
    const id = opening?.opening_id;
    const location = opening?.scene?.[0];
    const image = id && character.card.data.extensions?.aita_media?.openings?.[id]?.image_asset;
    return {
        opening_video: opening?.opening_video,
        scene_videos: publishedSceneVideos(character, id, location),
        opening_image: image && location ? {
            path: '/story/opening-image/' + [character.id, character.release, id].map(encodeURIComponent).join('/'),
            location,
        } : null,
    };
}

async function resumeStoryMedia(env: Env, character: StoryCharacter, opening: StoryOpening | undefined, raw: string | null) {
    const media = storyMedia(character, opening);
    const location = opening?.scene?.[0];
    if (media.opening_image || !raw || !location || media.scene_videos?.[location]) return media;

    const current = await resolveCharacter(env, character.id).catch(error => {
        if (error instanceof HttpError && error.status === 404) return undefined;
        throw error;
    });
    if (!current || current.release === character.release) return media;

    // An exact, unique match keeps illustrations tied to the historical opening.
    const matches = [current.card.data.first_mes, ...(current.card.data.alternate_greetings ?? [])]
        .flatMap((greeting, index) => greeting === raw ? [String(index)] : []);
    const [openingId, duplicate] = matches;
    if (!openingId || duplicate) return media;
    const illustration = storyMedia(current, { opening_id: openingId, scene: [location] }).opening_image;
    return illustration ? { ...media, opening_image: illustration } : media;
}

async function planGuide(context: RouteContext, character: StoryCharacter, objective: Objective | undefined,
    participants: readonly string[], scene: string, signal: AbortSignal, choice = '', blocks: StoryBlock[] = []) {
    const guide = guidedObjective(context.env, character, objective, participants);
    if (!guide?.current) return;
    const deadline = AbortSignal.any([signal, AbortSignal.timeout(18000)]);
    const update = await planTask(messages => streamCompletion(context, messages, 384, deadline, () => {}, undefined, false),
        guide.current.title, scene, character.card.data.name, guide.task, choice, blocks);
    if (signal.aborted) throw new HttpError(499, '剧情请求中断');
    if (update) Object.assign(guide, update);
}

async function startStory(context: RouteContext) {
    const { env, identity, request } = context;
    const body = request.body ? await readJson(request, 4096) : {};
    const character = await resolveCharacter(env, body.character_id);
    if (body.release_id !== undefined && body.release_id !== character.release) {
        throw new HttpError(409, '角色版本已变更，请重新选择。');
    }
    const card = character.card.data;
    const opening = openingCatalog(card, character).find(item => item.id === (body.opening_id ?? '0'));
    if (!opening) throw new HttpError(400, '未找到这个故事开场。');
    const actionSetId = crypto.randomUUID();
    const pages = await publicPages(env.STORY_CATALOG ?? env.DB).catch(error=>{
        if (String(error).includes('no such table: aita_work_pages')) return [];
        throw error;
    });
    const work = pages.find(w=>w.page.members.some(m=>m.id===character.id));
    const role = choosePersona(work && await optionsFor(work.page,character.id,opening.id,opening.raw),body.persona_id);
    const playerName = role?.name ?? storyPlayerName(body.player_name);
    const opened = openingTurn(opening.raw, card.name, character, playerName, card.nickname);
    const video = publishedOpeningVideo(character, opening.id);
    const rules = await objectiveEnv(context,character,{opening:opening.id});
    const turn = { ...clientTurn({ ...opened, blocks: storyDisplayBlocks(opened.blocks, card) }, actionSetId),
        opening_id: opening.id, ...(role && {player_persona:role}),
        ...initialObjective(rules, character, opening.id),
        ...(body.camp === true && { camp: await openCamp(env, character, opening.raw, playerName) }),
        ...(video && { opening_video: video }) };
    await planGuide({...context,env:rules}, character, turn.objective, [character.id], opened.scene?.[0] ?? '', request.signal);
    const openingContext = expandStoryNames(withoutStoryOptions(opening.raw), card.name, playerName);
    const id = crypto.randomUUID();
    const now = Date.now();
    await env.DB.batch([
        env.DB.prepare(`INSERT INTO liveavatar_story_turns
            (id, owner, history_json, options_json, shown_json, expires_at, updated_at, character_id,
             release_id, scene_json, action_set_id)
            VALUES (?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?)`).bind(id, identity.diagnosticId,
                JSON.stringify([{ role: 'assistant', content: openingContext }]),
                JSON.stringify(turn.options), JSON.stringify(turn.options), now, character.id, character.release,
                JSON.stringify(turn.scene), actionSetId),
        env.DB.prepare(`INSERT INTO liveavatar_story_transcript (session_id, sequence, raw, turn_json)
            VALUES (?, 0, ?, ?)`).bind(id, opening.raw, JSON.stringify(turn)),
    ]);
    return json({ session: id, character: publicCharacter(card, character), turn, revision: actionSetId, sequence: 0,
        story_media: storyMedia(character, turn) });
}

async function acquireStory(context: RouteContext, id: string): Promise<ActiveStory> {
    const lease = crypto.randomUUID();
    const now = Date.now();
    const row = await context.env.DB.prepare(`UPDATE liveavatar_story_turns
        SET lease = ?, lease_until = ? WHERE id = ? AND owner = ? AND lease_until <= ?
        RETURNING history_json, character_id, release_id, scene_json`)
        .bind(lease, now + 180_000, id, context.identity.diagnosticId, now)
        .first<{ history_json: string; character_id: string; release_id: string; scene_json: string | null }>();
    if (!row) {
        const existing = await context.env.DB.prepare(
            'SELECT 1 FROM liveavatar_story_turns WHERE id = ? AND owner = ?',
        ).bind(id, context.identity.diagnosticId).first();
        throw existing ? new HttpError(409, '角色正在回复，请等本轮结束。') : new HttpError(404, '故事已结束，请新建故事。');
    }
    try {
        return { id, lease, history: JSON.parse(row.history_json) as StoryMessage[],
            character: await resolveCharacter(context.env, row.character_id, row.release_id),
            ...(row.scene_json ? { scene: JSON.parse(row.scene_json) as string[] } : {}) };
    } catch (error) {
        await releaseStory(context.env, { id, lease });
        throw error;
    }
}

async function releaseStory(env: Env, story: Pick<ActiveStory, 'id' | 'lease'>) {
    await env.DB.prepare('UPDATE liveavatar_story_turns SET lease = NULL, lease_until = 0 WHERE id = ? AND lease = ?')
        .bind(story.id, story.lease).run();
}

async function saveStory(env: Env, story: ActiveStory, history: StoryMessage[], options: string[], shown: string[],
    actionSetId: string, completed?: { choice: string; raw: string; turn: StorySnapshot; grant?: StoryAchievement | undefined; observation?: Observation }) {
    const update = env.DB.prepare(`UPDATE liveavatar_story_turns SET history_json = ?, options_json = ?,
        shown_json = ?, action_set_id = ?, scene_json = COALESCE(?, scene_json),
        title = CASE WHEN title = '' THEN COALESCE(?, '') ELSE title END,
        updated_at = COALESCE(?, updated_at) WHERE id = ? AND lease = ?`)
        .bind(JSON.stringify(history.slice(-21)), JSON.stringify(options), JSON.stringify(shown.slice(-24)), actionSetId,
            completed ? JSON.stringify(completed.turn.scene) : null,
            completed?.choice.slice(0, 64) ?? null, completed ? Date.now() : null, story.id, story.lease);
    const statements = [update];
    const installed = memoryInstalled(env);
    const snapshot = installed && completed ? observerSnapshot(completed.observation ?? {
        player: [story.character.id], blocks: completed.turn.blocks.map(() => [story.character.id]),
    }) : null;
    if (completed) statements.push(env.DB.prepare(`INSERT INTO liveavatar_story_transcript
        (session_id, sequence, choice, raw, turn_json${installed ? ', memory_observers' : ''})
        SELECT id, COALESCE((SELECT MAX(sequence) FROM liveavatar_story_transcript WHERE session_id = id), -1) + 1, ?, ?, ?${installed ? ', ?' : ''}
        FROM liveavatar_story_turns WHERE id = ? AND lease = ? RETURNING sequence`)
        .bind(completed.choice, completed.raw, JSON.stringify(completed.turn), ...(installed ? [snapshot] : []), story.id, story.lease));
    const definitions = story.character.card.data.extensions?.aita_media?.achievements ?? [];
    const grant = completed?.grant;
    const grants = stageAchievementGrants(env, story, grant ? [...definitions, grant] : definitions,
        completed?.turn.node_unlocks, Date.now(), grant?.id);
    if (grants) statements.push(grants);
    const [result, inserted, awarded] = await env.DB.batch<{ sequence?: number; achievement_id?: string }>(statements);
    if (!result?.meta.changes) throw new HttpError(409, '故事已更新，请再试一次。');
    return { sequence: inserted?.results[0]?.sequence, achievements: awarded?.results.map(row => row.achievement_id) ?? [] };
}

async function storyNodeHistory(env: Env, session: string) {
    const result = await env.DB.batch<{ node_id?: string; opening_id?: string | null }>([
        env.DB.prepare(`SELECT json_extract(turn_json, '$.opening_id') AS opening_id
            FROM liveavatar_story_transcript WHERE session_id = ? AND sequence = 0`).bind(session),
        env.DB.prepare(`SELECT DISTINCT json_extract(unlock.value, '$.id') AS node_id
            FROM liveavatar_story_transcript AS transcript, json_each(transcript.turn_json, '$.node_unlocks') AS unlock
            WHERE transcript.session_id = ?`).bind(session),
    ]);
    return { openingId: result[0]?.results[0]?.opening_id,
        seen: new Set(result[1]?.results.flatMap(row => row.node_id ? [row.node_id] : [])) };
}

async function readUnlockedNodeVideo(context: RouteContext) {
    const { session, node } = context.params;
    if (!session || !node || !storyNodeId.test(node)) throw new HttpError(404, '找不到此节点视频。');
    const story = await context.env.DB.prepare(`SELECT character_id, release_id FROM liveavatar_story_turns AS story
        WHERE story.id = ? AND story.owner = ? AND EXISTS (
            SELECT 1 FROM liveavatar_story_transcript AS transcript, json_each(transcript.turn_json, '$.node_unlocks') AS unlock
            WHERE transcript.session_id = story.id AND json_extract(unlock.value, '$.id') = ?
        )`).bind(session, context.identity.diagnosticId, node).first<{ character_id: string; release_id: string }>();
    if (!story) throw new HttpError(404, '找不到此节点视频。');
    const character = await resolveCharacter(context.env, story.character_id, story.release_id);
    const video = character.card.data.extensions?.aita_media?.nodes?.find(item => item.id === node)?.video;
    if (!video) throw new HttpError(404, '找不到此节点视频。');
    return readStoryMedia(context.env.BUCKET, context.request, 'node_video', video.asset);
}

async function forkStory(context: RouteContext) {
    const body = await readJson(context.request, 4096);
    const session = requireString(body.session, 'session', 36);
    const sequence = storyCursor(body.sequence);
    if (sequence === null) throw new HttpError(400, '请选择要分支的轮次。');
    const { env } = context;
    const owner = context.identity.diagnosticId;
    const parent = await env.DB.prepare(`SELECT character_id, release_id, title FROM liveavatar_story_turns
        WHERE id = ? AND owner = ?`).bind(session, owner)
        .first<{ character_id: string; release_id: string; title: string }>();
    if (!parent) throw new HttpError(404, '没有找到这个故事。');
    const { results } = await env.DB.prepare(`SELECT sequence, choice, raw, turn_json
        FROM liveavatar_story_transcript WHERE session_id = ? AND sequence <= ?
        ORDER BY sequence DESC LIMIT 11`).bind(session, sequence)
        .all<{ sequence: number; choice: string | null; raw: string; turn_json: string | null }>();
    const selected = results[0];
    if (selected?.sequence !== sequence) throw new HttpError(404, '没有找到这个轮次。');
    const character = await resolveCharacter(env, parent.character_id, parent.release_id);
    const name = character.card.data.name;
    const role = await lockedPersona(env.DB,session,owner);
    const player = role?.name ?? storyPlayerName(body.player_name);
    const history: StoryMessage[] = [];
    for (const row of results.reverse()) {
        if (row.choice) history.push({ role: 'user', content: row.choice });
        history.push({ role: 'assistant', content: expandStoryNames(
            withoutStoryOptions(row.raw.replace(/([「“])\s*\[[^\[\]\r\n]{1,48}\]\s*/gu, '$1')), name, player) });
    }
    const id = crypto.randomUUID();
    const revision = crypto.randomUUID();
    const turn = selected.turn_json ? JSON.parse(selected.turn_json) as StoryTurn
        : parseTurn(selected.raw, name, false, character);
    const snapshot = clientTurn(turn, revision);
    const title = `${parent.title || '故事'} · 分支（第 ${sequence + 1} 轮）`;
    await env.DB.batch([
        env.DB.prepare(`INSERT INTO liveavatar_story_turns
            (id, owner, history_json, options_json, shown_json, expires_at, updated_at, title, character_id,
                release_id, scene_json, action_set_id, main_chat, fork_sequence)
            VALUES (?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, ?, ?, ?)`)
            .bind(id, owner, JSON.stringify(history.slice(-21)), JSON.stringify(snapshot.options),
                JSON.stringify(snapshot.options), Date.now(), title, character.id, character.release,
                JSON.stringify(snapshot.scene), revision, session, sequence),
        env.DB.prepare(`INSERT INTO liveavatar_story_transcript (session_id, sequence, choice, raw, turn_json${memoryInstalled(env) ? ', memory_observers' : ''})
            SELECT ?, sequence, choice, raw, CASE WHEN sequence = ? THEN ? ELSE turn_json END${memoryInstalled(env) ? ', memory_observers' : ''}
            FROM liveavatar_story_transcript WHERE session_id = ? AND sequence <= ? ORDER BY sequence`)
            .bind(id, sequence, JSON.stringify({...snapshot,...(sequence===0 && {opening_id:JSON.parse(selected.turn_json || '{}')?.opening_id,player_persona:role})}), session, sequence),
        ...(env.AITA_STORY_VOICE ? [env.DB.prepare(`INSERT INTO aita_story_voice
            (session_id, sequence, segment, audio_id, blocks_json)
            SELECT ?, sequence, segment, audio_id, blocks_json FROM aita_story_voice
            WHERE session_id = ? AND sequence <= ?`).bind(id, session, sequence)] : []),
    ]);
    return json({ session: id, title, main_chat: session, fork_sequence: sequence }, { status: 201 });
}

async function listStories({ env, identity, request }: RouteContext) {
    const body = request.body ? await readJson(request, 4096) : {};
    if (body.scope === 'account') {
        const { results } = await env.DB.prepare(`SELECT id AS session, title, updated_at AS updatedAt,
            character_id, release_id, main_chat, fork_sequence
            FROM liveavatar_story_turns WHERE owner = ? ORDER BY updated_at DESC, id ASC`)
            .bind(identity.diagnosticId).all<{ character_id: string; release_id: string; session: string }>();
        const catalog = env.STORY_CATALOG ?? env.DB;
        const releases = [...new Set(results.map(row => row.release_id).filter(Boolean))];
        const cardsByRelease = new Map<string, { name: string | null; cover: string | null }>();
        for (let offset = 0; offset < releases.length; offset += 100) {
            const batch = releases.slice(offset, offset + 100);
            const { results: cards } = await catalog.prepare(`SELECT character_id, release_id,
                json_extract(content_json, '$.card.data.name') AS name,
                json_extract(content_json, '$.cover') AS cover FROM aita_character_releases
                WHERE release_id IN (${batch.map(() => '?').join(', ')})`)
                .bind(...batch).all<{ character_id: string; release_id: string; name: string | null; cover: string | null }>();
            for (const card of cards) cardsByRelease.set(JSON.stringify([card.character_id, card.release_id]), card);
        }
        const sessions = results.map(row => {
            const card = cardsByRelease.get(JSON.stringify([row.character_id, row.release_id]));
            return { ...row, character_name: card?.name ?? undefined,
                portrait_path: card?.cover ? `/story/portrait/${row.character_id}/${row.release_id}` : undefined };
        });
        return json({ sessions });
    }
    const provided = body.character_id;
    const id = typeof provided === 'string' && /^[a-z0-9][a-z0-9-]{0,47}$/u.test(provided)
        ? provided : (await resolveCharacter(env, provided)).id;
    const rows = await env.DB.prepare(`SELECT id AS session, title, updated_at AS updatedAt, character_id, main_chat, fork_sequence,
        (SELECT json_extract(t.turn_json, '$.opening_id') FROM liveavatar_story_transcript t
            WHERE t.session_id = liveavatar_story_turns.id AND t.sequence = 0) AS opening_id
        FROM liveavatar_story_turns WHERE owner = ? AND character_id = ? ORDER BY updated_at DESC, id ASC`)
        .bind(identity.diagnosticId, id).all<{ session: string; title: string; updatedAt: number }>();
    if (!rows.results.length && body.character_id !== undefined) await resolveCharacter(env, id);
    return json({ sessions: rows.results });
}

async function personalHistory({ env, identity, request }: RouteContext) {
    const body = await readJson(request, 4096);
    const character = requireString(body.character_id, 'character_id', 48);
    const session = body.session === undefined ? null : requireString(body.session, 'session', 36);
    const limit = body.limit === undefined ? 20 : body.limit;
    const cursor = body.cursor === undefined ? null : body.cursor;
    if (!/^[a-z0-9][a-z0-9-]{0,47}$/u.test(character)
        || Object.keys(body).some(k => !['character_id', 'session', 'limit', 'cursor'].includes(k))
        || typeof limit !== 'number' || !Number.isInteger(limit) || limit < 1 || limit > 50
        || (cursor !== null && (!Array.isArray(cursor) || cursor.length !== 3
            || !Number.isSafeInteger(cursor[0]) || typeof cursor[1] !== 'string' || cursor[1].length > 36
            || !Number.isSafeInteger(cursor[2]) || cursor[2] < 0))) {
        throw new HttpError(400, '历史记录查询参数无效。');
    }
    const { results } = await env.DB.prepare(`SELECT s.id AS session, s.updated_at, s.release_id,
        t.sequence, t.choice, t.turn_json, CASE WHEN t.turn_json IS NULL THEN t.raw END AS legacy
        FROM liveavatar_story_turns s JOIN liveavatar_story_transcript t ON t.session_id = s.id
        WHERE s.owner = ?1 AND s.character_id = ?2 AND (?3 IS NULL OR s.id = ?3)
        AND (?4 IS NULL OR (s.updated_at, s.id, t.sequence) < (?4, ?5, ?6))
        ORDER BY s.updated_at DESC, s.id DESC, t.sequence DESC LIMIT ?7`)
        .bind(identity.diagnosticId, character, session, ...(cursor ?? [null, null, null]), limit + 1)
        .all<{ session: string; updated_at: number; release_id: string; sequence: number;
            choice: string | null; turn_json: string | null; legacy: string | null }>();
    const history = [];
    const releases = new Map<string, Awaited<ReturnType<typeof resolveCharacter>>>();
    for (const row of results.slice(0, limit)) {
        let turn: StoryTurn;
        if (row.turn_json) turn = JSON.parse(row.turn_json);
        else {
            const release = releases.get(row.release_id) ?? await resolveCharacter(env, character, row.release_id);
            releases.set(row.release_id, release);
            turn = parseTurn(row.legacy ?? '', release.card.data.name, false, release);
        }
        history.push({ session: row.session, session_updated_at: row.updated_at, release_id: row.release_id,
            sequence: row.sequence, choice: row.choice, scene: turn.scene,
            blocks: historyBlocks(turn.blocks).map(({ speaker, text }) => ({ speaker, text })) });
    }
    const last = results[limit - 1];
    return json({ character_id: character, history,
        next_cursor: last && results.length > limit ? [last.updated_at, last.session, last.sequence] : null },
    { headers: { 'Cache-Control': 'private, no-store' } });
}

async function resumeStory(context: RouteContext) {
    const body = await readJson(context.request, 4096);
    const session = requireString(body.session, 'session', 36);
    if (body.sync === true) return syncStory(context, session, body);
    const rows = await context.env.DB.prepare(`SELECT transcript.choice, transcript.raw, transcript.turn_json,
        sessions.options_json, sessions.character_id, sessions.release_id, sessions.action_set_id,
        sessions.main_chat, sessions.fork_sequence
        FROM liveavatar_story_turns AS sessions
        JOIN liveavatar_story_transcript AS transcript ON transcript.session_id = sessions.id
        WHERE sessions.id = ? AND sessions.owner = ? ORDER BY transcript.sequence ASC`)
        .bind(session, context.identity.diagnosticId).all<{ choice: string | null; raw: string; turn_json: string | null;
            options_json: string; character_id: string; release_id: string; action_set_id: string;
            main_chat: string | null; fork_sequence: number | null }>();
    const latest = rows.results.at(-1);
    if (!latest || (body.character_id !== undefined && latest.character_id !== body.character_id)) {
        throw new HttpError(404, '没有找到这个故事。');
    }
    const character = await resolveCharacter(context.env, latest.character_id, latest.release_id);
    const card = character.card.data;
    const history = rows.results.map(row => ({ choice: row.choice,
        turn: row.turn_json ? JSON.parse(row.turn_json)
            : clientTurn(parseTurn(row.raw, card.name, false, character), session),
    }));
    const options: string[] = [];
    const opening = history[0]?.turn;
    return json({ session, character: publicCharacter(card, character), history, options,
        story_media: await resumeStoryMedia(context.env, character, opening, rows.results[0]?.raw ?? null),
        main_chat: latest.main_chat, fork_sequence: latest.fork_sequence,
        actions: actionSet(options, latest.action_set_id || session) });
}

const storyPageSize = 12;

function storyCursor(value: unknown): number | null {
    if (value === undefined) return null;
    if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0) {
        throw new HttpError(400, '无效的剧情游标。');
    }
    return value;
}

async function syncStory(context: RouteContext, session: string, body: Record<string, unknown>) {
    const after = storyCursor(body.after_sequence);
    const before = storyCursor(body.before_sequence);
    if (after !== null && before !== null) throw new HttpError(400, '无效的剧情游标组合。');
    const known = body.known_revision === undefined ? null : requireString(body.known_revision, 'known_revision', 36);
    const rows = await context.env.DB.prepare(`WITH head AS (
        SELECT id, COALESCE(NULLIF(action_set_id, ''), id) AS revision, character_id, release_id, options_json,
            (SELECT turn_json FROM liveavatar_story_transcript
                WHERE session_id = s.id AND sequence = 0) AS opening_json,
            (SELECT raw FROM liveavatar_story_transcript
                WHERE session_id = s.id AND sequence = 0) AS opening_raw,
            (SELECT MAX(sequence) FROM liveavatar_story_transcript WHERE session_id = s.id) AS latest_sequence
        FROM liveavatar_story_turns AS s WHERE id = ?1 AND owner = ?2
    )
    SELECT head.*, transcript.sequence, transcript.choice, transcript.raw, transcript.turn_json
    FROM head LEFT JOIN liveavatar_story_transcript AS transcript ON transcript.session_id = head.id
        AND transcript.sequence IN (
            SELECT sequence FROM liveavatar_story_transcript
            WHERE session_id = head.id AND (?3 IS NULL OR sequence < ?3)
                AND (?3 IS NOT NULL OR ?4 IS NULL OR head.revision != ?4 OR head.latest_sequence IS NOT ?5)
            ORDER BY sequence DESC LIMIT 13
        )
    ORDER BY transcript.sequence ASC`).bind(session, context.identity.diagnosticId, before, known, after).all<{
        revision: string; character_id: string; release_id: string; options_json: string; opening_json: string | null; opening_raw: string | null;
        latest_sequence: number | null; sequence: number | null; choice: string | null;
        raw: string | null; turn_json: string | null;
    }>();
    const head = rows.results[0];
    if (!head || head.latest_sequence === null ||
        (body.character_id !== undefined && body.character_id !== head.character_id)) {
        throw new HttpError(404, '没有找到这个故事。');
    }

    const character = await resolveCharacter(context.env, head.character_id, head.release_id);
    const opening = head.opening_json ? JSON.parse(head.opening_json) as StoryOpening : undefined;
    const sync = { session, revision: head.revision, latest_sequence: head.latest_sequence, player_persona:opening?.player_persona };
    const originalMedia = storyMedia(character, opening);
    const media = await resumeStoryMedia(context.env, character, opening, head.opening_raw);
    const includesNewIllustration = !!media.opening_image && !originalMedia.opening_image;
    if (before === null && known === head.revision && after === head.latest_sequence && !includesNewIllustration) {
        return json({ ...sync, mode: 'unchanged' });
    }
    const available = rows.results.filter(row => row.sequence !== null);
    const page = available.slice(-storyPageSize);
    const isDelta = before === null && after !== null && after <= head.latest_sequence
        && (after === head.latest_sequence || (page[0]?.sequence ?? 0) <= after + 1);
    const records = isDelta ? page.filter(row => row.sequence! > after) : page;
    const needsLegacyCard = records.some(row => !row.turn_json);
    const card = needsLegacyCard ? character.card.data : undefined;
    const history = records.map(row => ({ sequence: row.sequence!, choice: row.choice,
        turn: row.turn_json ? JSON.parse(row.turn_json)
            : clientTurn(parseTurn(row.raw ?? '', card!.name, false, character), session),
    }));
    const options: string[] = [];
    return json({ ...sync, mode: before !== null ? 'page' : isDelta ? 'delta' : 'snapshot',
        history, options, actions: actionSet(options, head.revision),
        story_media: media,
        has_more: available.length > storyPageSize });
}

export async function streamCompletion(
    context: RouteContext, messages: StoryMessage[], budget: number, signal: AbortSignal, onText: (text: string) => void, preset?: StoryPreset, qwen?: QwenSettings | false,
): Promise<string> {
    const response = await invokeCapability({ env: context.env, request: new Request(context.url, { signal }), shortDialogue: true,
        modelDatabase: context.env.AITA_CONTENT,
        storyQwenSettings: qwen === false ? undefined : async () => qwen ?? readStorySuggestionSettings(context.env.STORY_CATALOG ?? context.env.DB) }, 'chat',
        { messages, ...storySampling(preset, budget), stream: true });
    if (!response.ok || !response.body || !response.headers.get('content-type')?.includes('text/event-stream')) {
        throw new HttpError(502, '云端聊天模型暂时不可用。');
    }
    const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
    let buffer = '';
    let text = '';
    let finished = false;
    function parseLine(line: string) {
        if (!line.startsWith('data:')) return;
        const data = line.slice(5).trim();
        if (!data) return;
        if (data === '[DONE]') {
            finished = true;
            return;
        }
        const event = JSON.parse(data) as {
            error?: unknown;
            response?: string;
            choices?: { delta?: { content?: string }; finish_reason?: string }[];
        };
        if (event.error) throw new HttpError(502, '云端模型回复中断。');
        const choice = event.choices?.[0];
        if (choice?.finish_reason) finished = true;
        const delta = choice?.delta?.content ?? event.response;
        if (typeof delta !== 'string' || !delta) return;
        text += delta;
        if (text.length > 12_000) throw new HttpError(502, '模型回复超出长度限制。');
        onText(text);
    }
    try {
        while (true) {
            const chunk = await reader.read();
            if (chunk.done) break;
            buffer += chunk.value;
            if (buffer.length > 64_000) throw new HttpError(502, '模型流式数据异常。');
            const lines = buffer.split('\n');
            buffer = lines.pop() ?? '';
            for (const line of lines) parseLine(line);
        }
        if (buffer) parseLine(buffer);
    } finally {
        await reader.cancel().catch(() => undefined);
    }
    if (!finished || !text) throw new HttpError(502, '云端模型未返回完整回复。');
    return text;
}

export function storyReplyInstruction(card: StoryCard, character: Pick<StoryCharacter, 'scenePolicy'>,
    scene?: string[], previousStatus?: StoryStatus, playerName?: string, voice = false, retry = false, recall = false,
) {
    return [
        withoutStoryOptions(card.post_history_instructions ?? ''),
        recall ? '若在询问往事，只回答所问事实，用即时反应表达情绪。其余情况自然推进故事。' : '接着玩家刚发的这句话行动或回答。给出一条新信息、一个新反应或一个后果，让故事往下走。',
        '从玩家最新输入之后开始续写。单独写出角色的回应和新的剧情旁白。不要重述最新输入，也不要替玩家写新的台词或决定。',
        previousStatus ? `上一轮状态（好感｜心情｜心声）：${[previousStatus.affinity, previousStatus.mood, previousStatus.thought].join('｜')}。根据本轮发展决定是否更新。` : '',
        playerName ? '可在合适时用玩家名字称呼对方，也可沿用剧情中的称谓。' : '',
        '旁白独立成段，环境描写不用圆括号。台词独立成行，写成「台词」或说话者：「台词」。若有说话者的动作，紧接该句下一行写（动作），每句分别对应。动作不放进引号，台词不放进动作或旁白。',
        '最后一行用 <状态>好感数值｜心情｜心声</状态>，恰好三个字段。正文里不附加回复选项或行动菜单。',
        character.scenePolicy === 'inherit'
            ? `当前地点：${scene?.join('｜') ?? ''}。切换地点时首行写 <场景>地点｜时间｜氛围</场景>，原地续聊时省略地点标签。`
            : '首行写 <场景>地点｜时间｜氛围</场景>，恰好三个字段。',
        voice ? voiceInstruction : '',
        retry ? '必须在地点和状态标签之外写角色台词。另起一行，以「」括住一句直接回应玩家的话，然后给出一个后续方向。不要只输出标签或复述玩家台词。' : '',
    ].filter(Boolean).join('\n');
}

function replyStream(context: RouteContext, story: ActiveStory, card: StoryCard, lore: StoryEntry[],
    history: StoryMessage[], voice: boolean, playerName?: string, audience?: unknown, persona = ''): Response {
    const cancelled = new AbortController();
    const signal = AbortSignal.any([context.request.signal, cancelled.signal, AbortSignal.timeout(125_000)]);
    const encoder = new TextEncoder();
    let speech: StorySpeech | undefined;
    let stage = 'history';
    let attempt = 0;
    let saved = false;
    const stream = new ReadableStream<Uint8Array>({
        start(controller) {
            const emit = (event: Record<string, unknown>) => {
                if (!signal.aborted) controller.enqueue(encoder.encode(JSON.stringify(event) + '\n'));
            };
            const indexTurn = (sequence?: number) => {
                if (sequence !== undefined && memoryInstalled(context.env)) {
                    context.execution.waitUntil(processMemory(context.env, { session: story.id, sequence })
                        .catch(() => console.warn('story.memory.write_failed')));
                }
            };
            const complete = async () => {
                const playerInput = history.at(-1)?.content ?? '';
                const lastReply = story.history.at(-1)?.content ?? '';
                const lastDialogue = storyDialogueSignature(blocksFor(lastReply, card.name, true));
                let dialogueHistory = history.map(message => message.role === 'assistant'
                    ? { ...message, content: storyNarrative(message.content) || message.content }
                    : message);
                const lastTurn = await context.env.DB.prepare(`SELECT sequence, turn_json FROM liveavatar_story_transcript
                    WHERE session_id = ? ORDER BY sequence DESC LIMIT 1`).bind(story.id).first<{ sequence: number; turn_json: string }>();
                const previousTurn = lastTurn?.turn_json ? JSON.parse(lastTurn.turn_json) as Partial<StoryTurn> & { camp?: Camp; objective?: Objective } : {};
                const rules = previousTurn.objective?.current
                    ? await objectiveEnv(context,story.character,{plan:previousTurn.objective.plan}) : context.env;
                if (lastTurn && previousTurn.camp && previousTurn.status && story.scene) {
                    stage = 'camp';
                    const participants = audience === 'private' ? [story.character.id] : [story.character.id, campGuestId];
                    const hint = objectiveHint(guidedObjective(rules, story.character, previousTurn.objective, participants));
                    const { guest, raw, observation, ...parsed } = await campReply(context.env, context.identity.diagnosticId,
                        story.id, story.character, previousTurn.camp, previousTurn.status, story.scene, playerInput, audience, lastTurn.sequence,
                        (who, messages) => {
                            if (hint) messages.at(-1)!.content += hint;
                            return streamCompletion(context, messages, 512, signal, () => {}, who.preset);
                        },
                        (blocks, speaker) => emit({ type: 'preview', blocks, speaker }));
                    if (signal.aborted) return;
                    const revision = crypto.randomUUID();
                    const { grant, ...progress } = advanceObjective(rules, story.character, previousTurn, parsed, observation.player, playerInput);
                    await planGuide({...context,env:rules}, story.character, progress.objective, observation.player, parsed.scene?.[0] ?? '',
                        signal, playerInput, parsed.blocks);
                    const turn = { ...clientTurn(parsed, revision), ...progress };
                    const { sequence, achievements } = await saveStory(context.env, story, [...history, { role: 'assistant', content: raw }],
                        [], [], revision, { choice: playerInput, raw, turn, observation, grant });
                    saved = true;
                    indexTurn(sequence);
                    if (sequence !== undefined && campVectorsEnabled(context.env)) {
                        context.execution.waitUntil(processCampJobs(context.env, { session: story.id, sequence })
                            .catch(() => console.warn('camp.vector.write_failed')));
                    }
                    if (voice) {
                        speech = new StorySpeech(context.env, emit, story.character.voice,
                            Boolean(context.env.AITA_STORY_VOICE) && context.url.pathname.startsWith('/v1/story/'),
                            { [guest.card.data.name]: guest.voice });
                        signal.addEventListener('abort', () => speech?.cancel(), { once: true });
                        speech.feed(parsed.blocks, true);
                    }
                    emit({ type: 'final', session: story.id, turn, sequence, revision,
                        ...(achievements.length && { achievement_unlocks: achievements }) });
                    await speech?.finish();
                    if (sequence !== undefined) await speech?.archive((segment, blocks, chunks) =>
                        archiveStoryVoice(context.env, story.id, sequence, segment, blocks, chunks));
                    return;
                }
                if (audience !== undefined) throw new HttpError(409, '请同步守夜故事后再发送。');
                const previousStatus = previousTurn.status;
                emit({ type: 'preview', blocks: [] });
                const scope = { session: story.id, owner: context.identity.diagnosticId };
                if (memoryLive(context.env, story.id) && lastTurn?.sequence) {
                    dialogueHistory = await recentMemory(context.env.DB, scope, [story.character.id]);
                    if (lastTurn.sequence < 10) {
                        const opening = await context.env.DB.prepare('SELECT raw FROM liveavatar_story_transcript WHERE session_id=? AND sequence=0')
                            .bind(story.id).first<string>('raw');
                        if (opening) dialogueHistory.unshift({ role: 'assistant', content: storyNarrative(expandStoryNames(opening, card.name, playerName)) });
                    }
                    dialogueHistory.push({ role: 'user', content: playerInput });
                }
                const evidence = await memoryEvidence(context.env, scope,
                    [story.character.id], playerInput, lastTurn?.sequence ?? 0);
                for (const budget of [768, 1024]) {
                    if (signal.aborted) return;
                    const retry = budget === 1024;
                    attempt++;
                    if (retry) {
                        speech?.cancel();
                        if (voice) emit({ type: 'voice.reset' });
                        emit({ type: 'preview', blocks: [], retry: true });
                    }
                    const archiveEnabled = Boolean(context.env.AITA_STORY_VOICE)
                        && context.url.pathname.startsWith('/v1/story/');
                    speech = voice ? new StorySpeech(context.env, emit, story.character.voice, archiveEnabled) : undefined;
                    const thisSpeech = speech;
                    signal.addEventListener('abort', () => thisSpeech?.cancel(), { once: true });
                    let previous = '';
                    let nextUpdate = 0;
                    let format: Pick<StoryCharacter, 'scenePolicy'> = story.character;
                    if (retry && format.scenePolicy === 'required' && story.scene?.length === 3
                        && story.scene.every(value => value.trim())) {
                        stage = 'catalog';
                        const catalog = context.env.STORY_CATALOG ?? context.env.DB;
                        const listed = await catalog.prepare('SELECT 1 FROM aita_character_directory WHERE character_id = ?')
                            .bind(story.character.id).first();
                        if (!listed) format = { scenePolicy: 'inherit' };
                    }
                    const live = memoryLive(context.env, story.id);
                    const instruction = storyReplyInstruction(card, format, story.scene, previousStatus, playerName, voice, retry, live);
                    const messages = storyMessages(card, { ...story.character.world, entries: lore }, dialogueHistory,
                        instruction, false, playerName, story.character.preset, live ? memoryInstruction(evidence) : '', persona);
                    const hint = objectiveHint(guidedObjective(rules, story.character, previousTurn.objective, [story.character.id]));
                    if (hint) messages.at(-1)!.content += hint;
                    stage = 'model';
                    const raw = await streamCompletion(context, messages, budget, signal, text => {
                        if (Date.now() < nextUpdate || signal.aborted) return;
                        const blocks = previewStoryBlocks(text, card, playerInput, voice, playerName);
                        const partialDialogue = storyDialogueSignature(blocks);
                        if (partialDialogue && lastDialogue.startsWith(partialDialogue)) return;
                        const encoded = JSON.stringify(blocks);
                        if (encoded === previous) return;
                        previous = encoded;
                        nextUpdate = Date.now() + 90;
                        const display = storyDisplayBlocks(blocks, card);
                        speech?.feed(display);
                        emit({ type: 'preview', blocks: display });
                    }, story.character.preset);
                    const continuation = normalizeStoryReplyTags(withoutStoryPlayerDialogue(raw, card.name, playerInput));
                    let parsed: StoryTurn;
                    stage = 'format';
                    try {
                        parsed = expandStoryTurn(parseTurn(continuation, card.name, voice, format, story.scene, previousStatus),
                            card.nickname?.trim() || card.name, playerName);
                        if (lastDialogue && storyDialogueSignature(parsed.blocks) === lastDialogue) {
                            throw new HttpError(422, '角色重复了上一轮台词，请重试这一步。');
                        }
                    } catch (error) {
                        if (!retry) continue;
                        throw error;
                    }
                    if (signal.aborted) return;
                    const withoutVoiceCues = (text: string) => voice
                        ? text.replace(/([「“])\s*\[[^\[\]\r\n]{1,48}\]\s*/gu, '$1') : text;
                    const content = expandStoryNames(withoutStoryOptions(withoutVoiceCues(continuation)), card.nickname?.trim() || card.name, playerName);
                    const actionSetId = crypto.randomUUID();
                    const turn = clientTurn({ ...parsed, blocks: storyDisplayBlocks(parsed.blocks, card) }, actionSetId);
                    const nodeRules = card.extensions?.aita_media?.nodes;
                    const nodeHistory = nodeRules?.length ? await storyNodeHistory(context.env, story.id) : undefined;
                    const unlocks = nodeHistory && storyNodeUnlocks(nodeRules, nodeHistory.openingId, previousTurn, parsed, nodeHistory.seen);
                    const { grant, ...progress } = advanceObjective(rules, story.character, previousTurn, parsed, [story.character.id], playerInput);
                    await planGuide({...context,env:rules}, story.character, progress.objective, [story.character.id], parsed.scene?.[0] ?? '',
                        signal, playerInput, turn.blocks);
                    const snapshot = { ...turn, ...progress,
                        blocks: turn.blocks.map(({ voice_cue: _voiceCue, ...block }) => block),
                        ...(unlocks?.length && { node_unlocks: unlocks }) };
                    stage = 'save';
                    const { sequence, achievements } = await saveStory(context.env, story, [...history, { role: 'assistant', content }], turn.options, turn.options,
                        actionSetId, { choice: playerInput, raw: withoutVoiceCues(raw), turn: snapshot, grant });
                    saved = true;
                    indexTurn(sequence);
                    console.info('Story continuation saved', { session: story.id, sequence, attempt,
                        archivedSceneFallback: format !== story.character });
                    speech?.feed(storyDisplayBlocks(parsed.blocks, card), true);
                    emit({ type: 'final', session: story.id, turn: snapshot, sequence, revision: actionSetId,
                        ...(achievements.length && { achievement_unlocks: achievements }) });
                    await speech?.finish();
                    if (sequence !== undefined) {
                        await speech?.archive((segment, blocks, chunks) =>
                            archiveStoryVoice(context.env, story.id, sequence, segment, blocks, chunks));
                    }
                    return;
                }
            };
            context.execution.waitUntil(complete()
                .catch(error => {
                    if (!signal.aborted) {
                        console.warn('Story continuation failed', { session: story.id, stage, attempt, saved,
                            status: error instanceof HttpError ? error.status : undefined });
                    }
                    emit({ type: 'error', error: error instanceof HttpError ? error.message : '云端剧情暂不可用。' });
                })
                .finally(async () => {
                    if (signal.aborted && !saved) console.warn('Story continuation interrupted', { session: story.id, stage, attempt });
                    speech?.cancel();
                    try {
                        await releaseStory(context.env, story);
                    } finally {
                        if (!cancelled.signal.aborted) controller.close();
                    }
                }));
        },
        cancel() { cancelled.abort(); },
    });
    return new Response(stream, { headers: { 'Content-Type': 'application/x-ndjson; charset=utf-8', 'Cache-Control': 'no-store' } });
}

type StorySuggestion = { label: string; text: string };
type SavedBatch = { suggestions: StorySuggestion[]; recent: string[]; labels: string[]; batch: number };

function previousSuggestions(value: unknown): string[] {
    const previous = value ?? [];
    if (!Array.isArray(previous) || previous.length > 4
        || previous.some(draft => typeof draft !== 'string' || draft.length > 220)) {
        throw new HttpError(400, '上一批回复建议格式无效。');
    }
    return previous;
}
const suggestionPromptVersion = 30;
const suggestionOutputFormat = '每行格式为【标签】正文。用简短的动作短语概括玩家的意图，标签可用与正文不同的措辞。说清亲属属于谁。同回合换批时更换行动目的。不要编号或解释。';
const defaultStorySuggestionPrompt = [
    '暂停角色扮演。只给出 {{suggestionNumber}} 条剧情建议，每条从玩家的视角写一句能直接发送的话或主动做的事。',
    '根据开场中对玩家的称呼、双方的处境和最近已发生的事，保持玩家身份。只写玩家这一侧，不代写对方的反应或决定。每条给出不同的实质推进方向，例如作出决定、取得线索、改变关系或采取下一步行动。避免原地等待、仅换措辞或重演已发生的事。',
    '句首自由，可以直接提问、称呼对方、发出邀请或采取行动，自然需要时也可以自称。不要扮演对话角色、旁白或系统，不描述对方的动作或内心。',
    suggestionOutputFormat,
].join('\n');

const defaultPersonaPrompt = '玩家名字为 {{user}}，对话角色为 {{char}}。以下是当前聊天绑定的玩家 Persona 描述，空白表示没有描述。\n{{persona}}';
export function renderPersonaPrompt(template: string, user: string, char: string, persona: string) {
    const values: Record<string, string> = { user, char, persona };
    return template.replace(/\{\{(user|char|persona)\}\}/gu, (_, key: string) => values[key]!);
}

export async function readStorySuggestionSettings(db: D1Database) {
    const row = await db.prepare("SELECT value_json, etag FROM settings WHERE section = 'aita' AND key = 'choices_prompt'")
        .first<{ value_json: string; etag: string }>();
    const stored = row ? JSON.parse(row.value_json) : null;
    const prompt = typeof stored === 'string' ? stored : stored?.prompt;
    const settings: QwenSettings & { prompt: string; personaPrompt: string; version: string | null } = {
        prompt: prompt || defaultStorySuggestionPrompt,
        personaPrompt: stored?.personaPrompt || defaultPersonaPrompt,
        qwenPrompt: String(stored?.qwenPrompt ?? ''),
        temperature: null,
        top_p: null,
        top_k: null,
        repetition_penalty: null,
        version: row?.etag ?? null,
    };
    for (const field of qwenSamplingFields) {
        if (typeof stored?.[field] === 'number') settings[field] = stored[field];
    }
    return settings;
}
const suggestionHeaders = { 'Content-Type': 'application/x-ndjson; charset=utf-8', 'Cache-Control': 'no-store' };

function suggestionEvent(suggestion: StorySuggestion, index: number) {
    return { type: 'suggestion', index, ...suggestion };
}

// Only an explicitly linked chat in this ST instance may supply a description.
export async function boundStoryPersona(db: D1Database, session: string, owner: string): Promise<string> {
    const row = await db.prepare(`SELECT d.value AS description FROM aita_story_st_chat link
        JOIN liveavatar_story_turns story ON story.id=link.session_id AND story.owner=link.owner
        JOIN chat_index c ON c.id=link.chat_id AND c.scope='character' AND c.tombstoned_at IS NULL
        JOIN settings s ON s.section='settings' AND s.key='current'
        JOIN json_each(s.value_json,'$.power_user.persona_descriptions') AS persona
          ON persona.key=json_extract(c.metadata_json,'$.persona') AND persona.type='object'
        JOIN json_each(persona.value) AS d ON d.key='description' AND d.type='text'
        WHERE link.session_id=? AND link.owner=?`).bind(session, owner).first<{description:string}>();
    return row?.description ?? '';
}

async function suggestReplies(context: RouteContext) {
    const body = await readJson(context.request, 8192);
    const session = requireString(body.session, 'session', 36);
    const previous = previousSuggestions(body.previous);
    const owner = context.identity.diagnosticId;
    const role = await lockedPersona(context.env.DB,session,owner);
    const playerName = role?.name ?? storyPlayerName(body.player_name);
    const settings = await readStorySuggestionSettings(context.env.STORY_CATALOG ?? context.env.DB);
    const persona = role?.description ?? (body.mode === 'impersonate' ? '' : await boundStoryPersona(context.env.DB, session, owner));
    const suggestionCacheKey = JSON.stringify([suggestionPromptVersion, memoryLive(context.env, session), settings.version, playerName ?? '', persona]);
    const row = await context.env.DB.prepare(`SELECT story.history_json, story.scene_json, story.character_id, story.release_id,
            (SELECT json_extract(turn_json, '$.objective') FROM liveavatar_story_transcript
                WHERE session_id=story.id ORDER BY sequence DESC LIMIT 1) AS objective,
            COALESCE(NULLIF(story.action_set_id, ''), story.id) AS revision, drafts.suggestions_json, opening.raw AS opening_raw, json_extract(opening.turn_json, '$.camp.awake') AS camp
        FROM liveavatar_story_turns story
        LEFT JOIN liveavatar_story_transcript opening ON opening.session_id = story.id AND opening.sequence = 0
        LEFT JOIN aita_story_suggestions drafts ON drafts.session_id = story.id
            AND drafts.revision = COALESCE(NULLIF(story.action_set_id, ''), story.id)
            AND drafts.player_name = ?
        WHERE story.id = ? AND story.owner = ?`)
        .bind(suggestionCacheKey, session, owner)
        .first<{ history_json: string; scene_json: string | null; character_id: string;
            release_id: string; revision: string; opening_raw: string | null; objective: string | null; camp: number | null; suggestions_json: string | null }>();
    if (!row) throw new HttpError(404, '没有找到这个故事。');
    const saved = !row.objective && row.suggestions_json && !memoryLive(context.env, session) ? JSON.parse(row.suggestions_json) as SavedBatch : null;
    if (body.mode !== 'impersonate' && !previous.length && saved) {
        const suggestions = saved.suggestions;
        const events = [...suggestions.map(suggestionEvent), { type: 'done' }];
        return new Response(events.map(event => JSON.stringify(event) + '\n').join(''), { headers: suggestionHeaders });
    }

    const character = await resolveCharacter(context.env, row.character_id, row.release_id);
    const objective: Objective | undefined = row.objective ? JSON.parse(row.objective) : undefined;
    const rules = objective?.current ? await objectiveEnv(context,character,{plan:objective.plan}) : context.env;
    return generateStorySuggestions(context, {
        recommendation: objective && !previous.length ? guidedObjective(rules, character, objective,
            row.camp != null ? [character.id, campGuestId] : [character.id])?.task?.suggestion : undefined,
        character, history: memoryLive(context.env, session)
            ? await recentMemory(context.env.DB, { session, owner }, row.camp != null ? [character.id, campGuestId] : [character.id])
            : row.camp != null ? await campHistory(context.env.DB, session, owner, false)
                : JSON.parse(row.history_json) as StoryMessage[],
        openingRaw: row.camp != null ? null : row.opening_raw,
        scene: row.scene_json ? JSON.parse(row.scene_json) as string[] : undefined,
        impersonate: body.mode === 'impersonate', playerName, persona, settings, previous, saved,
        persist: async value => {
            await context.env.DB.prepare(`INSERT INTO aita_story_suggestions (session_id, revision, player_name, suggestions_json)
                SELECT id, ?, ?, ? FROM liveavatar_story_turns
                WHERE id = ? AND owner = ? AND COALESCE(NULLIF(action_set_id, ''), id) = ?
                ON CONFLICT(session_id) DO UPDATE SET revision = excluded.revision,
                    player_name = excluded.player_name, suggestions_json = excluded.suggestions_json`)
                .bind(row.revision, suggestionCacheKey, JSON.stringify(value), session, owner, row.revision).run();
        },
    });
}

export async function suggestDraftReplies(context: RouteContext, character: StoryContent, history: StoryMessage[],
    openingRaw: string, scene: string[] | undefined, body: Record<string, unknown>) {
    return generateStorySuggestions(context, {
        character, history, openingRaw, scene, impersonate: body.mode === 'impersonate',
        playerName: storyPlayerName(body.player_name), persona: typeof body.persona==='string' ? body.persona.slice(0,1200) : '',
        settings: await readStorySuggestionSettings(context.env.DB), previous: previousSuggestions(body.previous),
    });
}

async function generateStorySuggestions(context: RouteContext, {
    character, history, openingRaw, scene, impersonate, playerName, persona, settings, previous, saved, persist, recommendation,
}: {
    character: StoryContent; history: StoryMessage[]; openingRaw?: string | null; scene: string[] | undefined;
    impersonate: boolean; playerName: string | undefined; persona: string;
    settings: Awaited<ReturnType<typeof readStorySuggestionSettings>>; previous: string[];
    recommendation?: string | undefined; saved?: SavedBatch | null; persist?: (value: SavedBatch) => Promise<void>;
}) {
    const card = character.card.data;
    const prior = [...new Set([...(saved?.recent ?? []), ...previous])].slice(-16);
    const batch = (saved?.batch ?? (previous.length ? 0 : -1)) + 1;
    const directions = [
        '眼前证据、一个具体疑问、保护对方、一项当场决定',
        '改变谈话条件、核对信息来源、争取盟友、安排下一次接触',
        '应对眼前风险、给出承诺、让对方提供不同见证、亲自采取补救行动',
    ][batch % 3];
    const opening = withoutStoryOptions(openingRaw ?? history.find(m => m.role === 'assistant')?.content ?? '');
    if (impersonate) {
        const playerProfile = storyLore(character.world, history, card).entries.flatMap(entry =>
            [...(entry.content ?? '').matchAll(/【(?=[^】]*(?:主角|玩家))[^】]*】([^【]*)/gu)].map(m => m[1]!.trim().slice(0, 800))
        ).filter(Boolean).slice(0, 2);
        const identity = {
            玩家在本故事中的身份: persona ? [persona] : playerProfile,
            玩家称呼: playerName ?? null, 对话角色: card.name,
            身份依据: '玩家是开场中对话角色面对的人。示例中的玩家台词属于玩家，对话角色的台词不属于玩家。',
            玩家示例台词: (card.mes_example ?? '').split(/\r?\n/u)
                .filter(line => /^\s*\{\{user\}\}\s*[:：]/iu.test(line)).slice(0, 3)
                .map(line => line.replace(/^\s*\{\{user\}\}\s*[:：]\s*/iu, '').slice(0, 240)),
            本局所选开场: opening, 当前地点: scene?.[0] ?? null,
        };
        // Bind the speaker from player-authored examples and an explicit form of address.
        // NPC examples and an account display name do not establish the player's role.
        const self = identity.玩家示例台词.map(line => line.match(/^(朕|寡人|本宫|本王|在下|我)/u)?.[1]).find(Boolean) ?? '我';
        const address = (card.description ?? '').split(/[。\n]/u)
            .filter(line => line.includes('{{user}}')).map(line => line.match(/称[“「"]([^”」"]{1,8})[”」"]/u)?.[1]).find(Boolean);
        // Standalone, read-only player draft. Mirrors ST's chat-completion impersonation
        // instruction without adding character-reply formatting or committing a turn.
        const role = address ? `在本故事中别人称你为“${address}”。` : '';
        const draft = (await streamCompletion(context, [
            { role: 'system', content: `只用玩家的视角写下一条能直接发送的简短中文回复。参考玩家已说过的话和口吻。不要扮演${card.name}、旁白或系统，不描述对方的动作。自称“${self}”。${role}只输出一条自然的台词或行动，不要标签或解释。` },
            { role: 'user', content: JSON.stringify({身份与开场: identity, 已发生对话: history.slice(-8).map(m => ({说话人: m.role === 'user' ? '玩家' : card.name, 内容: withoutStoryOptions(m.content).slice(-1200)}))}) },
        ], 400, AbortSignal.any([context.request.signal, AbortSignal.timeout(40_000)]), () => {}, character.preset, false)).trim();
        if (!draft || draft.length > 500) throw new HttpError(502, '未生成合适的草稿，请重试。');
        return json({draft}, {headers:{'Cache-Control':'no-store'}});
    }
    const [reference] = storyMessages({ ...card, system_prompt: '', mes_example: '' }, character.world, history, '', true, playerName);
    const background = reference?.content ?? '';
    const recent = history.slice(-8).map(m => (m.role === 'user' ? '玩家' : card.name) + '：' + withoutStoryOptions(m.content).slice(0, 800)).join('\n').slice(-2600);
    const normalize = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
    const seen = new Set<string>(prior.map(normalize));
    const pairs = (s: string) => new Set(Array.from({length: Math.max(0, s.length - 1)}, (_, i) => s.slice(i,i+2)));
    const resembles = (a: string, b: string) => {
        if (a.length < 12 || b.length < 12) return a === b;
        const x = pairs(a), y = pairs(b);
        return [...x].filter(k => y.has(k)).length / Math.min(x.size, y.size) >= 0.43;
    };
    const fatherIsCounterpart = opening.includes('家父');
    // A vocative in the counterpart's own opening identifies the addressee, not a first-person pronoun.
    const openingSpeech = opening.split(/\r?\n/u).filter(line => line.trimStart().startsWith(card.name)).join('\n');
    const playerAddress = openingSpeech.match(/[「“](陛下|殿下|师弟|师妹)(?=[，、。？！您你一若批])/u)?.[1];
    const actionKey = (label: string) => normalize(label)
        .replace(/奏折|文件|折子|奏疏|奏章/gu, '文书')
        .replace(/保管|保存|收存|留存|收好|封存/gu, '保留')
        .replace(/审阅|翻阅|细读|阅读|查阅/gu, '阅')
        .replace(/^(?:亲自|轻轻|立即|先|将|把)/u, '');
    const usedLabels = new Set((saved?.labels ?? []).map(actionKey));
    const cancel = new AbortController();
    const signal = AbortSignal.any([context.request.signal, cancel.signal, AbortSignal.timeout(65_000)]);
    const encoder = new TextEncoder();
    const stream = new ReadableStream<Uint8Array>({
        start(controller) {
            const emit = (event: Record<string, unknown>) => {
                if (!cancel.signal.aborted && !context.request.signal.aborted) {
                    controller.enqueue(encoder.encode(JSON.stringify(event) + '\n'));
                }
            };
            const drafts: StorySuggestion[] = [];
            if (recommendation) {
                drafts.push({ label:'推进剧情', text:recommendation });
                emit(suggestionEvent(drafts[0]!, 0));
            }
            const generate = async () => {
                for (let attempt = 0; attempt < 4 && drafts.length < 4 && !signal.aborted; attempt++) {
                    const missing = 4 - drafts.length;
                    const request = settings.prompt.replaceAll('{{suggestionNumber}}', String(missing));
                    const excluded = [...prior, ...drafts.map(d => d.text)];
                    const speaker = playerAddress || playerName || '玩家';
                    const messages: StoryMessage[] = [
                        { role: 'system', content: [renderPersonaPrompt(settings.personaPrompt, playerName ?? '', card.name, persona), request, '已展示的动作：' + JSON.stringify([...usedLabels]), JSON.stringify({开场:opening}),
                            `说话的是${speaker}，听话的是${card.name}。`,
                            '只写自己的下一步，不替别人行动或回答。无需表明身份、加称谓或作解释。',
                        ].join('\n') },
                        { role: 'user', content: [
                            '【资料摘录】' + background.slice(0, 2500), '【开场】' + opening,
                            ...(!persist && scene ? ['【当前场景】' + scene.join('｜')] : []),
                            '【近期对话】' + recent,
                            excluded.length ? '已经展示过的选择：' + JSON.stringify(excluded) : '',
                            `这次尝试：${directions}。`,
                            fatherIsCounterpart ? `奏报由${card.name}的父亲写成。` : '',
                            `最后一个发言者是${card.name}。请给${speaker}写 ${missing} 条回答${card.name}的话，内容写在${speaker}的气泡里。`,
                        ].join('\n') + '\n你是玩家本人。' },
                    ];
                    let cursor = 0;
                    let rejectedFormat = 0;
                    let rejectedDraft = 0;
                    let upstreamFailure: string | number | undefined;
                    const collectLines = (text: string, finished: boolean) => {
                        if (signal.aborted || drafts.length >= 4) return;
                        const lines = text.slice(cursor).split('\n');
                        if (!finished) lines.pop();
                        for (const line of lines) {
                            cursor += line.length + 1;
                            const candidate = line.trim();
                            if (!candidate || candidate.startsWith('```')) continue;
                            const match = /^<((?:suggestion|option|choice)_\d+)>(.+)<\/\1>$/u.exec(candidate)
                                ?? /^[`"](.+)[`"]$/u.exec(candidate)
                                ?? /^(?:[-*•]\s+|\d{1,2}[.)、．]\s*)(.+)$/u.exec(candidate);
                            const content = (match?.at(-1) ?? candidate).trim();
                            const clean = content.replace(/^[\s`*]+|[\s`*]+$/gu, '');
                            const tagged = /^(?:【([^【】]{1,16})】|\[([^\[\]]{1,16})\])[:：\s`*]*(.+)$/u.exec(clean);
                            if (!tagged) { rejectedFormat++; continue; }
                            const label = (tagged[1] ?? tagged[2] ?? '').trim();
                            const draft = tagged[3]!.trim();
                            const labelKey = actionKey(label);
                            if (!draft || labelKey.length < 2 || /^(?:师姐|师兄|师妹|师弟|陛下|殿下|好的|好吧|行吧|嗯嗯|可以)$/u.test(labelKey)
                                || labelKey === actionKey(card.name) || (playerAddress && draft.startsWith(playerAddress))
                                || usedLabels.has(labelKey) || /[【】]/u.test(draft) || (fatherIsCounterpart && /(?:朕的?|我的?|孤的?|本人的?)(?:父亲|爹爹)|(?<!你|您|卿|的)(?:父亲|爹爹)|(?:父亲|爹爹)(?:为何|为什么)?被退回|家父|我爹/u.test(draft))
                                || draft.length > 220 || [...seen].some(previous => resembles(previous, normalize(draft)))) {
                                rejectedDraft++;
                                continue;
                            }
                            seen.add(normalize(draft));
                            usedLabels.add(labelKey);
                            const suggestion = { label, text: draft };
                            drafts.push(suggestion);
                            emit(suggestionEvent(suggestion, drafts.length - 1));
                            if (drafts.length >= 4) break;
                        }
                    };
                    try {
                        const attemptSignal = AbortSignal.any([signal, AbortSignal.timeout(24_000)]);
                        const raw = await streamCompletion(context, messages, 850, attemptSignal,
                            text => collectLines(text, false), character.preset, settings);
                        collectLines(raw, true);
                    } catch (error) {
                        if (signal.aborted) throw error;
                        upstreamFailure = error instanceof HttpError ? error.status
                            : error instanceof Error ? error.name : 'unknown';
                    }
                    if (drafts.length < 4 && !signal.aborted) {
                        console.info('Story suggestion refill', {
                            attempt: attempt + 1, requested: missing, accepted: drafts.length - (4 - missing),
                            rejectedFormat, rejectedDraft, upstreamFailure,
                        });
                    }
                }
                if (drafts.length !== 4) throw new HttpError(502, '回复建议未全部生成，可以换一批。');
                if (signal.aborted) return;
                await persist?.({ suggestions: drafts,
                    labels: [...(saved?.labels ?? []), ...drafts.map(d => d.label)].slice(-16),
                    recent: [...prior, ...drafts.map(d => d.text)].slice(-16), batch });
                emit({ type: 'done' });
            };
            context.execution.waitUntil(generate()
                .catch(() => emit({ type: 'error', error: drafts.length
                    ? '回复建议未全部生成，可以换一批。' : '暂时无法生成回复建议，请重试。' }))
                .finally(() => {
                    if (!cancel.signal.aborted && !context.request.signal.aborted) controller.close();
                }));
        },
        cancel() { cancel.abort(); },
    });
    return new Response(stream, { headers: suggestionHeaders });
}

export async function transcribeStoryRecording(context: RouteContext): Promise<Response> {
    const duration = Number(context.request.headers.get('X-Story-Audio-Duration'));
    const bytes = Number(context.request.headers.get('Content-Length'));
    if (context.request.headers.get('Content-Type') !== 'audio/mp4'
        || !Number.isFinite(bytes) || bytes < 32 || bytes > recordingBytes
        || !Number.isFinite(duration) || duration <= 0 || duration > 45) {
        throw new HttpError(400, '录音格式或长度无效。');
    }
    const audio = new Uint8Array(await context.request.arrayBuffer());
    if (audio.length !== bytes || audio.length > recordingBytes
        || new TextDecoder().decode(audio.subarray(4, 8)) !== 'ftyp') {
        throw new HttpError(400, '录音格式或长度无效。');
    }
    const text = await transcribeStoryAudio(context.env, audio, context.request.signal);
    return json({ text });
}

async function storyRequest(context: RouteContext) {
    const action = context.params.action ?? '';
    if (!['say', 'transcribe'].includes(action)) throw new HttpError(404, '未知的剧情入口。');
    if (action === 'transcribe') {
        const id = requireString(context.request.headers.get('X-Story-Session'), 'session', 36);
        const story = await acquireStory(context, id);
        try {
            return await transcribeStoryRecording(context);
        } finally {
            await releaseStory(context.env, story);
        }
    }

    const body = await readJson(context.request, 4096);
    const story = await acquireStory(context, requireString(body.session, 'session', 36));
    let streaming = false;
    try {
        const card = story.character.card.data;
        const lore = story.character.world.entries;
        const choice = requireString(body.text, 'text', 500).trim();
        if (!choice) throw new HttpError(400, '请输入文字。');
        const role = await lockedPersona(context.env.DB,story.id,context.identity.diagnosticId);
        const response = replyStream(context, story, card, lore, [...story.history, { role: 'user', content: choice }],
            body.voice === true, role?.name ?? storyPlayerName(body.player_name), body.audience, role?.description);
        streaming = true;
        return response;
    } finally {
        if (!streaming) await releaseStory(context.env, story);
    }
}

export function registerStoryRoutes(router: Router, prefix = '/api/liveavatar/story') {
    if (prefix === '/v1/story') {
        router.on('GET',prefix+'/work-media/:id/:kind/:digest',workMedia);
        registerStoryVoiceArchive(router, prefix);
        registerStoryAchievements(router, prefix);
        router.on('GET', prefix + '/node-video/:session/:node', readUnlockedNodeVideo);
        router.on('GET', prefix + '/opening-video/:id/:release/:opening', async context => {
            const params = context.params;
            if (!/^(0|[1-9]\d*)$/u.test(params.opening ?? '')) throw new HttpError(404, '找不到此开场视频。');
            const character = await resolveCharacter(context.env, params.id, params.release);
            const video = character.card.data.extensions?.aita_media?.openings?.[params.opening!];
            if (!video?.asset) throw new HttpError(404, '找不到此开场视频。');
            return readStoryMedia(context.env.BUCKET, context.request, 'opening_video', video.asset);
        });
        router.on('GET', prefix + '/opening-image/:id/:release/:opening', async context => {
            const { id, release, opening } = context.params;
            if (!opening || !/^(0|[1-9]\d*)$/u.test(opening)) throw new HttpError(404, '找不到此开场场景图。');
            const character = await resolveCharacter(context.env, id, release);
            const image = character.card.data.extensions?.aita_media?.openings?.[opening]?.image_asset;
            if (!image) throw new HttpError(404, '找不到此开场场景图。');
            return readStoryMedia(context.env.BUCKET, context.request, 'opening_image', image);
        });
        router.on('GET', prefix + '/scene-video/:id/:release/:asset', async context => {
            const { id, release, asset } = context.params;
            const character = await resolveCharacter(context.env, id, release);
            const media = character.card.data.extensions?.aita_media;
            if (!asset || (!Object.values(media?.scenes ?? {}).includes(asset)
                && !Object.values(media?.openings ?? {}).some(opening => opening.idle_asset === asset))) {
                throw new HttpError(404, '找不到此场景待机。');
            }
            return readStoryMedia(context.env.BUCKET, context.request, 'scene_idle', asset);
        });
    }
    router.on('GET', prefix + '/portrait/:id/:release', async context => {
        const character = await resolveCharacter(context.env, context.params.id, context.params.release);
        return storyCover(context.env, character.cover);
    });
    router.on('POST', prefix + '/characters', async ({ env }) => json({ characters: await storyCatalog(env) }));
    router.on('POST', prefix + '/start', startStory);
    router.on('POST', prefix + '/list', listStories);
    if (prefix === '/v1/story') router.on('POST', prefix + '/history', personalHistory);
    router.on('POST', prefix + '/fork', forkStory);
    router.on('POST', prefix + '/resume', resumeStory);
    router.on('POST', prefix + '/suggestions', suggestReplies);
    router.on('POST', prefix + '/:action', storyRequest);
}
