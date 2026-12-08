import { HttpError, json, readJson, requireString } from '../http';
import type { RouteContext, Router } from '../router';
import { getState, listState } from '../storage/state';
import { invokeCapability } from './ai';
import { blocksFor, fields, parseTurn, storyMessages, type StoryCard, type StoryEntry, type StoryMessage } from './story-format';
import { StorySpeech, transcribeStoryAudio } from './story-fish';

interface ActiveStory {
    id: string;
    lease: string;
    history: StoryMessage[];
    options: string[];
    shown: string[];
}

const day = 86_400_000;
const characterFile = '苏清漪.png';
const recordingBytes = 2 * 1024 * 1024;
const voiceInstruction = '每段台词先在引号内用 [简短可听语气] 标记语气，动作和环境另写在下方圆括号旁白中。';

async function loadCard(env: Env) {
    const card = (await getState<{ data: StoryCard }>(env, 'character', characterFile))?.value.data;
    if (!card?.first_mes || !card.name) throw new HttpError(404, '未找到苏清漪角色卡。');
    return card;
}

async function loadWorld(env: Env, card: StoryCard) {
    type WorldBook = { name?: string; entries?: Record<string, StoryEntry> };
    const name = card.extensions?.world;
    const record = name && (await getState<WorldBook>(env, 'world', name)
        ?? (await listState<WorldBook>(env, 'world')).find(item => item.value.name === name));
    if (!record || !record.value.entries || !Object.keys(record.value.entries).length) {
        throw new HttpError(422, '苏清漪的世界书未配置。');
    }
    return Object.values(record.value.entries);
}

async function startStory({ env, execution, identity }: RouteContext) {
    const card = await loadCard(env);
    const turn = parseTurn(card.first_mes, card.name, false);
    const id = crypto.randomUUID();
    const now = Date.now();
    await env.DB.prepare(`INSERT INTO liveavatar_story_turns
        (id, owner, history_json, options_json, shown_json, expires_at) VALUES (?, ?, ?, ?, ?, ?)`)
        .bind(id, identity.diagnosticId, JSON.stringify([{ role: 'assistant', content: card.first_mes }]),
            JSON.stringify(turn.options), JSON.stringify(turn.options), now + day).run();
    execution.waitUntil(env.DB.prepare(`DELETE FROM liveavatar_story_turns WHERE id IN
        (SELECT id FROM liveavatar_story_turns WHERE expires_at < ? LIMIT 32)`).bind(now).run());
    return json({ session: id, turn });
}

async function acquireStory(context: RouteContext, id: string): Promise<ActiveStory> {
    const lease = crypto.randomUUID();
    const now = Date.now();
    const row = await context.env.DB.prepare(`UPDATE liveavatar_story_turns
        SET lease = ?, lease_until = ? WHERE id = ? AND owner = ? AND expires_at >= ? AND lease_until <= ?
        RETURNING history_json, options_json, shown_json`)
        .bind(lease, now + 180_000, id, context.identity.diagnosticId, now, now)
        .first<{ history_json: string; options_json: string; shown_json: string }>();
    if (!row) {
        const existing = await context.env.DB.prepare(
            'SELECT 1 FROM liveavatar_story_turns WHERE id = ? AND owner = ? AND expires_at >= ?',
        ).bind(id, context.identity.diagnosticId, now).first();
        throw existing ? new HttpError(409, '角色正在回复，请等本轮结束。') : new HttpError(404, '剧情会话已结束，请重新开始。');
    }
    return { id, lease, history: JSON.parse(row.history_json) as StoryMessage[],
        options: JSON.parse(row.options_json) as string[], shown: JSON.parse(row.shown_json) as string[] };
}

async function releaseStory(env: Env, story: ActiveStory) {
    await env.DB.prepare('UPDATE liveavatar_story_turns SET lease = NULL, lease_until = 0 WHERE id = ? AND lease = ?')
        .bind(story.id, story.lease).run();
}

async function saveStory(env: Env, story: ActiveStory, history: StoryMessage[], options: string[], shown: string[]) {
    const result = await env.DB.prepare(`UPDATE liveavatar_story_turns SET history_json = ?, options_json = ?,
        shown_json = ?, expires_at = ? WHERE id = ? AND lease = ?`)
        .bind(JSON.stringify(history.slice(-21)), JSON.stringify(options), JSON.stringify(shown.slice(-24)),
            Date.now() + day, story.id, story.lease).run();
    if (!result.meta.changes) throw new HttpError(409, '剧情会话已变化，请再试一次。');
}

async function streamCompletion(
    context: RouteContext, messages: StoryMessage[], budget: number, signal: AbortSignal, onText: (text: string) => void,
): Promise<string> {
    const response = await invokeCapability({ env: context.env, request: new Request(context.url, { signal }) }, 'chat',
        { messages, max_tokens: budget, temperature: 0.4, stream: true });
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
            choices?: { delta?: { content?: string }; finish_reason?: string }[];
        };
        if (event.error) throw new HttpError(502, '云端模型回复中断。');
        for (const choice of event.choices ?? []) {
            if (choice.finish_reason) finished = true;
            if (!choice.delta?.content) continue;
            text += choice.delta.content;
            if (text.length > 12_000) throw new HttpError(502, '模型回复超出长度限制。');
            onText(text);
        }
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

function replyStream(context: RouteContext, story: ActiveStory, card: StoryCard, lore: StoryEntry[],
    history: StoryMessage[], voice: boolean): Response {
    const cancelled = new AbortController();
    const signal = AbortSignal.any([context.request.signal, cancelled.signal, AbortSignal.timeout(125_000)]);
    const encoder = new TextEncoder();
    let speech: StorySpeech | undefined;
    const stream = new ReadableStream<Uint8Array>({
        start(controller) {
            const emit = (event: Record<string, unknown>) => {
                if (!signal.aborted) controller.enqueue(encoder.encode(JSON.stringify(event) + '\n'));
            };
            const complete = async () => {
                emit({ type: 'preview', blocks: [] });
                for (const budget of [768, 1024]) {
                    if (signal.aborted) return;
                    const retry = budget === 1024;
                    if (retry) {
                        speech?.cancel();
                        if (voice) emit({ type: 'voice.reset' });
                        emit({ type: 'preview', blocks: [], retry: true });
                    }
                    speech = voice ? new StorySpeech(context.env, emit) : undefined;
                    const thisSpeech = speech;
                    signal.addEventListener('abort', () => thisSpeech?.cancel(), { once: true });
                    let previous = '';
                    let nextUpdate = 0;
                    const instruction = [
                        card.post_history_instructions,
                        '先写短台词或简短旁白，为完整的状态栏和三个行动选项留出空间。',
                        voice ? voiceInstruction : '',
                        retry ? '台词最多两句，务必保留场景、状态和选项的结束标签。' : '',
                    ].filter(Boolean).join('\n');
                    const raw = await streamCompletion(context, storyMessages(card, lore, history, instruction), budget, signal, text => {
                        if (Date.now() < nextUpdate || signal.aborted) return;
                        const blocks = blocksFor(text, card.name, voice);
                        const encoded = JSON.stringify(blocks);
                        if (encoded === previous) return;
                        previous = encoded;
                        nextUpdate = Date.now() + 90;
                        speech?.feed(blocks);
                        emit({ type: 'preview', blocks });
                    });
                    let turn;
                    try {
                        turn = parseTurn(raw, card.name, voice);
                    } catch (error) {
                        if (!retry) continue;
                        throw error;
                    }
                    if (signal.aborted) return;
                    const content = voice ? raw.replace(/([「“])\s*\[[^\[\]\r\n]{1,48}\]\s*/gu, '$1') : raw;
                    await saveStory(context.env, story, [...history, { role: 'assistant', content }], turn.options, turn.options);
                    speech?.feed(turn.blocks, true);
                    emit({ type: 'final', session: story.id, turn });
                    await speech?.finish();
                    return;
                }
            };
            context.execution.waitUntil(complete()
                .catch(error => emit({ type: 'error', error: error instanceof HttpError ? error.message : '云端剧情暂不可用。' }))
                .finally(async () => {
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

async function refreshOptions(context: RouteContext, story: ActiveStory, card: StoryCard, lore: StoryEntry[]) {
    const key = (value: string) => value.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
    const seen = new Set(story.shown.map(key));
    const instructions = '界面操作：换一批可选回复，剧情尚未推进。依据当前场景和已知事实，给玩家三条走向不同的选项。'
        + '只输出一行 <选项>第一项|第二项|第三项</选项>，每项不超过64字，避开最近的建议及其近义改写。'
        + `\n最近的建议：${story.shown.slice(-12).join('｜')}`;
    for (let attempt = 0; attempt < 3; attempt++) {
        const request = attempt ? instructions + '\n输出三个全新选项，保留完整标签。' : instructions;
        const raw = await streamCompletion(context, storyMessages(card, lore, story.history, request, true),
            512, context.request.signal, () => undefined);
        let options;
        try {
            options = fields(raw.split('\n').join(' '), '选项');
        } catch {
            continue;
        }
        const keys = options.map(key);
        if (new Set(keys).size !== 3 || keys.some(value => !value || seen.has(value))
            || options.some(value => value.length > 64)) continue;
        await saveStory(context.env, story, story.history, options, [...story.shown, ...options]);
        return json({ session: story.id, options });
    }
    throw new HttpError(422, '暂时没有生成新的回复选项，可以再试一次。');
}

async function storyRequest(context: RouteContext) {
    const action = context.params.action ?? '';
    if (!['choose', 'say', 'options', 'transcribe'].includes(action)) throw new HttpError(404, '未知的剧情入口。');
    if (action === 'transcribe') {
        const id = requireString(context.request.headers.get('X-Story-Session'), 'session', 36);
        const duration = Number(context.request.headers.get('X-Story-Audio-Duration'));
        const bytes = Number(context.request.headers.get('Content-Length'));
        if (context.request.headers.get('Content-Type') !== 'audio/mp4'
            || !Number.isFinite(bytes) || bytes < 32 || bytes > recordingBytes
            || !Number.isFinite(duration) || duration <= 0 || duration > 45) {
            throw new HttpError(400, '录音格式或长度无效。');
        }
        const story = await acquireStory(context, id);
        try {
            const audio = new Uint8Array(await context.request.arrayBuffer());
            if (audio.length !== bytes || audio.length > recordingBytes
                || new TextDecoder().decode(audio.subarray(4, 8)) !== 'ftyp') {
                throw new HttpError(400, '录音格式或长度无效。');
            }
            const text = await transcribeStoryAudio(context.env, audio, context.request.signal);
            return json({ text });
        } finally {
            await releaseStory(context.env, story);
        }
    }

    const body = await readJson(context.request, 4096);
    const story = await acquireStory(context, requireString(body.session, 'session', 36));
    let streaming = false;
    try {
        const card = await loadCard(context.env);
        const lore = await loadWorld(context.env, card);
        if (action === 'options') return await refreshOptions(context, story, card, lore);
        const choice = requireString(action === 'choose' ? body.choice : body.text, 'text', 500).trim();
        if (!choice || (action === 'choose' && !story.options.includes(choice))) {
            throw new HttpError(400, '请输入文字或选择当前行动。');
        }
        const response = replyStream(context, story, card, lore, [...story.history, { role: 'user', content: choice }], body.voice === true);
        streaming = true;
        return response;
    } finally {
        if (!streaming) await releaseStory(context.env, story);
    }
}

export function registerStoryRoutes(router: Router) {
    router.on('POST', '/api/liveavatar/story/start', startStory);
    router.on('POST', '/api/liveavatar/story/:action', storyRequest);
}
