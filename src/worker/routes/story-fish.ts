import { decode, encode } from '@msgpack/msgpack';
import { HttpError } from '../http';
import type { StoryBlock } from './story-format';

declare global {
    interface Env {
        FISH_AUDIO_API_KEY?: string;
        FISH_AUDIO_VOICE_ID?: string;
    }
}

const FISH_ASR = 'https://api.fish.audio/v1/asr';
const FISH_TTS = 'https://api.fish.audio/v1/tts/live';
const client = 'LiveAvatar-Story-Worker/1.0';
const maxAudio = 8 * 1024 * 1024;
type VoiceEvent = (event: Record<string, unknown>) => void;
class FishStreamError extends Error {}

const transcriptionAnnotations = new Set([
    '背景音乐', '背景音', '音乐', '噪音', '噪声', '背景噪音', '背景噪声', '杂音', '环境音', '环境音效',
    '回声', '混响', '背景嘈杂声', '背景有其他人的说话声', '背景有人说话', '背景说话声',
    '关心', '期待', '担忧', '疑惑', '困惑', '苦恼', '疑问', '轻声', '轻声耳语', '吸气声', '呼气声', '呼吸声', '咳嗽声', '笑声', '静音', '听不清',
    'background music', 'music', 'background noise', 'noise', 'background speech', 'echo', 'silence', 'inaudible', 'beep',
]);

const transcriptAnnotationPattern = /\[([^\[\]\r\n]{1,32})\]|［([^［］\r\n]{1,32})］|【([^【】\r\n]{1,32})】/gu;

export function cleanStoryTranscript(text: string): string {
    const cleaned = text.replace(/<\|speaker:\d+\|>/gu, '')
        .replace(transcriptAnnotationPattern,
            (match: string, ascii?: string, fullWidth?: string, decorative?: string) =>
                transcriptionAnnotations.has((ascii ?? fullWidth ?? decorative ?? '').trim().toLowerCase()) ? '' : match)
        .trim();
    const spoken = cleaned.replace(transcriptAnnotationPattern, '');
    return /[\p{L}\p{N}]/u.test(spoken) ? cleaned.slice(0, 500) : '';
}

export async function transcribeStoryAudio(env: Env, audio: Uint8Array, signal: AbortSignal): Promise<string> {
    if (!env.FISH_AUDIO_API_KEY) throw new HttpError(503, '云端录音识别尚未配置。');
    const response = await fetch(FISH_ASR, {
        method: 'POST', redirect: 'manual',
        headers: { Authorization: `Bearer ${env.FISH_AUDIO_API_KEY}`, 'Content-Type': 'application/msgpack', 'User-Agent': client, model: 'transcribe-1-pro' },
        body: encode({ audio, language: 'zh', ignore_timestamps: true }),
        signal: AbortSignal.any([signal, AbortSignal.timeout(20_000)]),
    }).catch(() => null);
    if (!response?.ok) throw new HttpError(502, `云端录音识别暂时不可用（${response?.status ?? '网络连接失败'}）。`);
    const result = await response.json<{ text?: unknown }>();
    return typeof result.text === 'string' ? cleanStoryTranscript(result.text) : '';
}

async function synthesize(env: Env, text: string, emit: VoiceEvent, signal: AbortSignal, voice?: string, capture?: (audio: Uint8Array<ArrayBuffer>) => void): Promise<void> {
    if (!env.FISH_AUDIO_API_KEY) throw new Error('Fish Audio is not configured');
    const deadline = AbortSignal.any([signal, AbortSignal.timeout(30_000)]);
    const response = await fetch(FISH_TTS, {
        redirect: 'manual', signal: deadline,
        headers: { Upgrade: 'websocket', Authorization: `Bearer ${env.FISH_AUDIO_API_KEY}`, model: 'drama-3', 'User-Agent': client },
    }).catch(error => {
        throw new FishStreamError(error instanceof Error ? error.name : 'fetch');
    });
    const socket = response.webSocket;
    if (!socket) throw new FishStreamError(`http_${response.status}`);
    socket.binaryType = 'arraybuffer';
    socket.accept();
    try {
        await new Promise<void>((resolve, reject) => {
            let size = 0;
            const fail = (stage: string) => reject(new FishStreamError(stage));
            const abort = () => fail('timeout_or_cancel');
            deadline.addEventListener('abort', abort, { once: true });
            if (deadline.aborted) return abort();
            socket.addEventListener('error', () => fail('socket_error'), { once: true });
            socket.addEventListener('close', ({ code }) => fail(`socket_close_${code}`), { once: true });
            socket.addEventListener('message', ({ data }) => {
                try {
                    if (!(data instanceof ArrayBuffer)) return fail('non_binary_frame');
                    const event = decode(data) as { event: string; audio?: Uint8Array; reason?: string };
                    if (event.event === 'audio' && event.audio?.length) {
                        size += event.audio.length;
                        if (size > maxAudio) return fail('audio_limit');
                        capture?.(new Uint8Array(event.audio));
                        // Keep each event bounded for the native client's NDJSON reader.
                        for (let offset = 0; offset < event.audio.length; offset += 8192) {
                            const audio = event.audio.subarray(offset, offset + 8192);
                            emit({ type: 'voice.chunk', audio: btoa(String.fromCharCode(...audio)) });
                        }
                    } else if (event.event === 'finish') {
                        if (event.reason !== 'stop' || !size) return fail('incomplete_audio');
                        resolve();
                    } else if (event.event === 'error') {
                        fail('provider_error');
                    }
                } catch {
                    fail('invalid_frame');
                }
            });
            const request = {
                text: '', format: 'mp3', chunk_length: 100, latency: 'low',
                ...(voice || env.FISH_AUDIO_VOICE_ID ? { reference_id: voice || env.FISH_AUDIO_VOICE_ID } : {}),
            };
            for (const event of [{ event: 'start', request }, { event: 'text', text }, { event: 'flush' }, { event: 'stop' }]) {
                socket.send(encode(event));
            }
        });
    } finally {
        socket.close(1000);
    }
}

function speechText(group: StoryBlock[]): string {
    const dialogue = group.filter(block => block.speaker);
    return (dialogue.length ? dialogue : group)
        .map(block => block.voice_cue ? `[${block.voice_cue}]${block.text}` : block.text)
        .join('\n');
}

export class StorySpeech {
    private readonly cancelSignal = new AbortController();
    private readonly jobs: Promise<void>[] = [];
    private emitted = 0;

    private readonly completed = new Map<number, {
        text: string; chunks: Uint8Array<ArrayBuffer>[];
    }>();
    private finalGroups: StoryBlock[][] = [];

    constructor(private readonly env: Env, private readonly emit: VoiceEvent, private readonly voice?: string,
        private readonly archiveEnabled = false, private readonly voices?: Record<string, string | undefined>) {}

    feed(blocks: StoryBlock[], final = false): void {
        const groups: StoryBlock[][] = [];
        let opening: StoryBlock[] = [];
        for (const block of blocks) {
            if (block.speaker && groups.length < 8) {
                groups.push([...opening, block]);
                opening = [];
            } else if (groups.length) groups.at(-1)?.push(block);
            else opening.push(block);
        }
        if (final && !groups.length && opening.length) groups.push(opening);
        if (final) this.finalGroups = groups;
        while (this.emitted < groups.length - (final ? 0 : 1)) {
            const segment = this.emitted++;
            const group = groups[segment] ?? [];
            const text = speechText(group);
            const emit = (event: Record<string, unknown>) => {
                if (!this.cancelSignal.signal.aborted) this.emit({ ...event, segment });
            };
            emit({ type: 'voice.transcript', blocks: group });
            // Limit provider concurrency to two segments per reply.
            const previous = this.jobs.at(-2) ?? Promise.resolve();
            const job = previous.then(async () => {
                if (this.cancelSignal.signal.aborted) return;
                try {
                    const chunks: Uint8Array<ArrayBuffer>[] = [];
                    const capture = this.archiveEnabled ? (chunk: Uint8Array<ArrayBuffer>) => chunks.push(chunk) : undefined;
                    const speaker = group.find(block => block.speaker)?.speaker;
                    const voice = speaker && this.voices && Object.hasOwn(this.voices, speaker) ? this.voices[speaker] : this.voice;
                    await synthesize(this.env, text, emit, this.cancelSignal.signal, voice, capture);
                    if (!this.cancelSignal.signal.aborted && chunks.length) this.completed.set(segment, { text, chunks });
                    emit({ type: 'voice.end' });
                } catch (error) {
                    emit({ type: 'voice.error', error: '语音生成失败，可查看原文。',
                        stage: error instanceof FishStreamError ? error.message : 'configuration_or_socket' });
                }
            });
            this.jobs.push(job);
        }
    }

    finish(): Promise<void[]> { return Promise.all(this.jobs); }
    async archive(save: (index: number, group: StoryBlock[], chunks: Uint8Array<ArrayBuffer>[]) => Promise<void>) {
        const results = await Promise.allSettled(Array.from(this.completed, async ([index, audio]) => {
            const group = this.finalGroups[index];
            if (group && audio.text === speechText(group)) {
                await save(index, group.map(({ voice_cue: _cue, ...block }) => block), audio.chunks);
            }
        }));
        const failures = results.filter(result => result.status === 'rejected').length;
        if (failures) console.warn('Story voice archive writes failed', { failures });
    }

    cancel(): void { this.cancelSignal.abort(); }
}

export async function storyVoiceSample(env: Env, text: string, signal: AbortSignal, voice?: string) {
    const chunks: Uint8Array<ArrayBuffer>[] = [];
    await synthesize(env, text, event => {
        if (event.type === 'voice.chunk' && typeof event.audio === 'string') {
            chunks.push(Uint8Array.from(atob(event.audio), value => value.charCodeAt(0)));
        }
    }, signal, voice).catch(() => { throw new HttpError(502, '无法试听该音色，请核对音色 ID 和权限。'); });
    return new Response(new Blob(chunks, { type: 'audio/mpeg' }), {
        headers: { 'content-type': 'audio/mpeg', 'cache-control': 'no-store' },
    });
}
