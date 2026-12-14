import { HttpError, json, maxUploadBytes, safeName } from '../http';
import type { RouteContext } from '../router';
import { checkCharacterVideo } from './character-video-format';
import { achievementRewardKinds, parseStoryAchievements, type StoryAchievement } from './story-achievement-definition';
import { parseStoryNodes, type StoryNode } from './story-nodes';

export const storyMediaKinds = ['work_poster', 'work_trailer', 'character_banner', 'vlog', 'avatar', 'card', 'opening_image', 'scene_idle', 'opening_video', 'node_video', 'achievement_badge', ...achievementRewardKinds] as const;
export type StoryMediaKind = typeof storyMediaKinds[number];

export interface StoryMediaAsset {
    id: string;
    kind: StoryMediaKind;
    name: string;
}

export interface StoryOpeningMedia {
    asset?: string;
    autoplay?: boolean;
    idle_asset?: string;
    image_asset?: string;
}

export interface StoryMedia {
    assets: StoryMediaAsset[];
    openings: Record<string, StoryOpeningMedia>;
    scenes?: Record<string, string>;
    nodes?: StoryNode[];
    achievements?: StoryAchievement[];
}

const digestPattern = /^[a-f\d]{64}$/u;
const mediaPrefix = 'aita-character-media/';
const imageKinds = new Set<StoryMediaKind>(['work_poster', 'character_banner', 'avatar', 'card', 'opening_image', 'achievement_badge', 'reward_card']);

function mediaKind(value: unknown): StoryMediaKind {
    if (typeof value !== 'string' || !storyMediaKinds.includes(value as StoryMediaKind)) {
        throw new HttpError(422, '角色素材类型无效。');
    }
    return value as StoryMediaKind;
}

function mediaId(value: unknown): string {
    if (typeof value !== 'string' || !digestPattern.test(value)) throw new HttpError(422, '角色素材标识无效。');
    return value;
}

function record(value: unknown): Record<string, unknown> {
    if (typeof value !== 'object' || value === null || Array.isArray(value)) {
        throw new HttpError(422, '角色素材配置无效。');
    }
    return value as Record<string, unknown>;
}

export function assetKey(kind: StoryMediaKind, id: string) {
    return `${mediaPrefix}${kind}/${id}`;
}

export function parseStoryMedia(value: unknown, openingCount: number): StoryMedia | undefined {
    if (value === undefined) return undefined;
    const input = record(value);
    if (!Array.isArray(input.assets) || input.assets.length > 64) throw new HttpError(422, '每个角色最多登记 64 份素材。');
    const assets: StoryMediaAsset[] = input.assets.map(item => {
        const asset = record(item);
        return { id: mediaId(asset.id), kind: mediaKind(asset.kind), name: safeName(asset.name, '素材名称') };
    });
    const keys = new Set(assets.map(asset => assetKey(asset.kind, asset.id)));
    if (keys.size !== assets.length) throw new HttpError(422, '同一类型的素材不能重复登记。');
    const openings: Record<string, StoryOpeningMedia> = {};
    for (const [index, raw] of Object.entries(record(input.openings ?? {}))) {
        if (!/^(0|[1-9]\d*)$/u.test(index) || Number(index) >= openingCount) {
            throw new HttpError(422, '开场素材引用了不存在的开场。');
        }
        const item = record(raw);
        const opening: StoryOpeningMedia = {};
        if (item.asset !== undefined || item.autoplay !== undefined) {
            const asset = mediaId(item.asset);
            if (!keys.has(assetKey('opening_video', asset)) || typeof item.autoplay !== 'boolean') {
                throw new HttpError(422, '请为开场选择已登记的视频及播放方式。');
            }
            opening.asset = asset;
            opening.autoplay = item.autoplay;
        }
        if (item.idle_asset !== undefined) {
            const idle = mediaId(item.idle_asset);
            if (!keys.has(assetKey('scene_idle', idle))) throw new HttpError(422, '请为开场选择已登记的待机视频。');
            opening.idle_asset = idle;
        }
        if (item.image_asset !== undefined) {
            const image = mediaId(item.image_asset);
            if (!keys.has(assetKey('opening_image', image))) throw new HttpError(422, '请为开场选择已登记的场景图。');
            opening.image_asset = image;
        }
        if (opening.asset || opening.idle_asset || opening.image_asset) openings[index] = opening;
    }
    const scenes = Object.fromEntries(Object.entries(record(input.scenes ?? {})).map(([name, raw]) => {
        if (!name.trim() || name.length > 80 || name !== name.trim()) throw new HttpError(422, '待机场景名称无效。');
        const id = mediaId(raw);
        if (!keys.has(assetKey('scene_idle', id))) throw new HttpError(422, '请为场景选择已登记的待机视频。');
        return [name, id];
    }));
    if (Object.keys(scenes).length > 64) throw new HttpError(422, '每个角色最多配置 64 处场景待机。');
    const achievements = parseStoryAchievements(input.achievements, new Set(assets.map(asset => asset.kind + '/' + asset.id)));
    const nodes = parseStoryNodes(input.nodes, openingCount,
        new Set(assets.filter(asset => asset.kind === 'node_video').map(asset => asset.id)),
        new Set(achievements?.map(achievement => achievement.id)));
    return { assets, openings, ...(Object.keys(scenes).length && { scenes }),
        ...(nodes && { nodes }), ...(achievements && { achievements }) };
}

export async function verifyStoryMedia(bucket: R2Bucket, media: StoryMedia | undefined) {
    if (!media) return;
    for (let offset = 0; offset < media.assets.length; offset += 8) {
        const assets = media.assets.slice(offset, offset + 8);
        const available = await Promise.all(assets.map(asset => bucket.head(assetKey(asset.kind, asset.id))));
        const missing = available.findIndex(object => !object);
        if (missing >= 0) throw new HttpError(422, `找不到素材「${assets[missing]!.name}」。`);
    }
}

export async function listStoryMedia(context: RouteContext) {
    const kind = mediaKind(context.params.kind);
    const prefix = `${mediaPrefix}${kind}/`;
    const cursor = context.url.searchParams.get('cursor') || undefined;
    const listed = await context.env.BUCKET.list({ prefix, ...(cursor ? { cursor } : {}), limit: 40, include: ['customMetadata'] });
    const assets = listed.objects.flatMap(object => {
        const id = object.key.slice(prefix.length);
        return digestPattern.test(id) && object.customMetadata?.name
            ? [{ id, kind, name: object.customMetadata.name } satisfies StoryMediaAsset] : [];
    });
    return json({ assets, ...(listed.truncated && { cursor: listed.cursor }) });
}

function detectedImageMime(bytes: Uint8Array) {
    if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg';
    if ([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((value, index) => bytes[index] === value)) return 'image/png';
    throw new HttpError(422, '请选择 JPEG 或 PNG 素材。');
}

function detectedMp3Mime(bytes: Uint8Array) {
    // Skip an ID3v2 tag before checking the first MPEG Layer III frame header.
    const tagged = bytes[0] === 0x49 && bytes[1] === 0x44 && bytes[2] === 0x33;
    let offset = 0;
    if (tagged) {
        const tagSize = bytes.slice(6, 10);
        if (tagSize.some(value => value >= 128)) throw new HttpError(422, 'MP3 文件头无效。');
        offset = 10 + tagSize.reduce((size, value) => size * 128 + value, 0) + (bytes[3] === 4 && bytes[5]! & 0x10 ? 10 : 0);
    }
    const header = bytes[offset + 1] ?? 0;
    const rate = bytes[offset + 2] ?? 0;
    if (offset + 4 > bytes.length || bytes[offset] !== 0xff || (header & 0xe0) !== 0xe0
        || (header & 0x18) === 0x08 || (header & 0x06) !== 0x02 || (rate & 0xf0) === 0xf0 || (rate & 0x0c) === 0x0c) {
        throw new HttpError(422, '请选择 MP3 专属语音。');
    }
    return 'audio/mpeg';
}

export async function uploadStoryMedia(context: RouteContext) {
    const kind = mediaKind(context.params.kind);
    let name: string;
    try { name = safeName(decodeURIComponent(context.request.headers.get('x-aita-media-name') ?? ''), '素材名称'); }
    catch { throw new HttpError(422, '素材名称无效。'); }
    const sizeMiB = imageKinds.has(kind) ? 5 : kind === 'reward_voice' ? 8 : 24;
    const limit = Math.min(maxUploadBytes(context.env), sizeMiB * 1024 * 1024);
    const { body } = context.request;
    if (!body) throw new HttpError(422, '请选择素材文件。');
    if (Number(context.request.headers.get('content-length')) > limit) throw new HttpError(413, '素材文件超出大小限制。');
    const parts: Uint8Array<ArrayBuffer>[] = [];
    let size = 0;
    const reader = body.getReader();
    try {
        while (true) {
            const { value, done } = await reader.read();
            if (done) break;
            size += value.byteLength;
            if (size > limit) throw new HttpError(413, '素材文件超出大小限制。');
            parts.push(new Uint8Array(value));
        }
    } finally {
        await reader.cancel().catch(() => undefined);
    }
    if (size < 12) throw new HttpError(422, '素材文件不完整。');
    const bytes = await new Blob(parts).arrayBuffer();
    const image = imageKinds.has(kind);
    const audio = kind === 'reward_voice';
    if (!image && !audio) checkCharacterVideo(bytes, kind === 'scene_idle');
    const mime = image ? detectedImageMime(new Uint8Array(bytes))
        : audio ? detectedMp3Mime(new Uint8Array(bytes)) : 'video/webm';
    const hash = await crypto.subtle.digest('SHA-256', bytes);
    const id = [...new Uint8Array(hash)].map(value => value.toString(16).padStart(2, '0')).join('');
    const object = await context.env.BUCKET.put(assetKey(kind, id), bytes, {
        onlyIf: new Headers({ 'If-None-Match': '*' }),
        httpMetadata: { contentType: mime },
        customMetadata: { name },
    });
    return json({ id, kind, name } satisfies StoryMediaAsset, { status: object ? 201 : 200 });
}

export async function readStoryMedia(bucket: R2Bucket, request: Request, kindValue: unknown, idValue: unknown) {
    const kind = mediaKind(kindValue);
    const id = mediaId(idValue);
    const key = assetKey(kind, id);
    const headers = new Headers({ 'cache-control': 'private, no-store', 'accept-ranges': 'bytes' });
    const requested = request.headers.get('range');
    if (requested) {
        const metadata = await bucket.head(key);
        if (!metadata) throw new HttpError(404, '找不到此素材。');
        const size = metadata.size;
        const match = /^bytes=(\d*)-(\d*)$/u.exec(requested);
        const start = match?.[1] ? Number(match[1]) : Math.max(0, size - Number(match?.[2]));
        const end = match?.[1] && match[2] ? Math.min(size - 1, Number(match[2])) : size - 1;
        if (!match || !Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start > end) {
            headers.set('content-range', `bytes */${size}`);
            return new Response(null, { status: 416, headers });
        }
        const length = end - start + 1;
        const object = await bucket.get(key, { range: { offset: start, length } });
        if (!object) throw new HttpError(404, '找不到此素材。');
        object.writeHttpMetadata(headers);
        headers.set('content-range', `bytes ${start}-${end}/${size}`);
        headers.set('content-length', String(length));
        return new Response(object.body, { status: 206, headers });
    }
    const object = await bucket.get(key);
    if (!object) throw new HttpError(404, '找不到此素材。');
    object.writeHttpMetadata(headers);
    headers.set('content-length', String(object.size));
    return new Response(object.body, { headers });
}
