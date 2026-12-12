import { HttpError, json, readJson, requireString } from '../http';
import type { RouteContext, Router } from '../router';
import type { StoryBlock } from './story-format';

declare global {
    interface Env {
        AITA_STORY_VOICE?: R2Bucket;
    }
}

const prefix = 'story-voice/';
const ownedVoice = `FROM aita_story_voice AS voice
    JOIN liveavatar_story_turns AS story ON story.id = voice.session_id
    WHERE story.id = ? AND story.owner = ?`;

export async function archiveStoryVoice(env: Env, session: string, sequence: number,
    segment: number, blocks: StoryBlock[], chunks: Uint8Array<ArrayBuffer>[]) {
    const bucket = env.AITA_STORY_VOICE;
    if (!bucket) return;
    const audioId = crypto.randomUUID();
    const key = prefix + audioId;
    await bucket.put(key, new Blob(chunks, { type: 'audio/mpeg' }), {
        httpMetadata: { contentType: 'audio/mpeg' },
    });
    const result = await env.DB.prepare(`WITH RECURSIVE lineage(id, owner) AS (
        SELECT id, owner FROM liveavatar_story_turns WHERE id = ?1
        UNION
        SELECT child.id, child.owner FROM liveavatar_story_turns AS child
        JOIN lineage ON child.main_chat = lineage.id AND child.owner = lineage.owner
        WHERE child.fork_sequence >= ?2
    )
    INSERT OR IGNORE INTO aita_story_voice (session_id, sequence, segment, audio_id, blocks_json)
    SELECT transcript.session_id, transcript.sequence, ?3, ?4, ?5
    FROM lineage JOIN liveavatar_story_transcript AS transcript ON transcript.session_id = lineage.id
    WHERE transcript.sequence = ?2 AND EXISTS (
        SELECT 1 FROM liveavatar_story_transcript WHERE session_id = ?1 AND sequence = ?2
    ) AND NOT EXISTS (
        SELECT 1 FROM aita_story_voice WHERE session_id = ?1 AND sequence = ?2 AND segment = ?3
    )`).bind(session, sequence, segment, audioId, JSON.stringify(blocks)).run();
    if (!result.meta.changes) await bucket.delete(key);
}

async function manifest(context: RouteContext) {
    const body = await readJson(context.request, 4096);
    const session = requireString(body.session, 'session', 36);
    const owner = context.identity.diagnosticId;
    const { env } = context;
    if (!env.AITA_STORY_VOICE) throw new HttpError(503, '历史语音暂不可用。');
    const story = await env.DB.prepare('SELECT 1 FROM liveavatar_story_turns WHERE id = ? AND owner = ?')
        .bind(session, owner).first();
    if (!story) throw new HttpError(404, '没有找到这个故事。');
    const { results } = await env.DB.prepare(`SELECT voice.sequence, voice.segment, voice.audio_id, voice.blocks_json
        ${ownedVoice} ORDER BY voice.sequence, voice.segment`).bind(session, owner)
        .all<{ sequence: number; segment: number; audio_id: string; blocks_json: string }>();
    return json({ segments: results.map(({ blocks_json, ...segment }) => ({ ...segment, blocks: JSON.parse(blocks_json) })) },
        { headers: { 'cache-control': 'private, no-store' } });
}

async function audio(context: RouteContext) {
    const { env, params } = context;
    const bucket = env.AITA_STORY_VOICE;
    if (!bucket) throw new HttpError(503, '历史语音暂不可用。');
    const row = await env.DB.prepare(`SELECT 1 ${ownedVoice} AND voice.audio_id = ? LIMIT 1`)
        .bind(params.session, context.identity.diagnosticId, params.audio).first();
    if (!row) throw new HttpError(404, '没有找到这段语音。');
    const key = prefix + params.audio;
    const headers = new Headers({
        'content-type': 'audio/mpeg', 'cache-control': 'private, no-store', 'accept-ranges': 'bytes',
    });
    const requestedRange = context.request.headers.get('range');
    if (requestedRange) {
        const metadata = await bucket.head(key);
        if (!metadata) throw new HttpError(404, '没有找到这段语音。');
        const match = /^bytes=(\d*)-(\d*)$/u.exec(requestedRange);
        const start = match?.[1] ? Number(match[1]) : Math.max(0, metadata.size - Number(match?.[2]));
        const end = match?.[1] && match[2] ? Math.min(metadata.size - 1, Number(match[2])) : metadata.size - 1;
        if (!match || !Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start > end) {
            headers.set('content-range', `bytes */${metadata.size}`);
            return new Response(null, { status: 416, headers });
        }
        const length = end - start + 1;
        const object = await bucket.get(key, { range: { offset: start, length } });
        if (!object) throw new HttpError(404, '没有找到这段语音。');
        headers.set('content-length', String(length));
        headers.set('content-range', `bytes ${start}-${end}/${metadata.size}`);
        return new Response(object.body, { status: 206, headers });
    }
    const object = await bucket.get(key);
    if (!object) throw new HttpError(404, '没有找到这段语音。');
    headers.set('content-length', String(object.size));
    return new Response(object.body, { headers });
}

export function registerStoryVoiceArchive(router: Router, path: string) {
    router.on('POST', path + '/voice/manifest', manifest);
    router.on('GET', path + '/voice/:session/:audio', audio);
}
