import { HttpError } from '../http';

type Box = { type: string; start: number; end: number };

const mp4Brands = new Set(['isom', 'iso2', 'iso3', 'iso4', 'iso5', 'iso6', 'iso7', 'iso8', 'iso9', 'mp41', 'mp42', 'avc1', 'M4V ']);
const avcProfiles = new Set([66, 77, 100]); // Baseline, Main, High.

function invalidVideo(): never {
    throw new HttpError(422, '请上传可播放的 MP4（H.264 视频）。有声素材请使用 AAC-LC 音轨。');
}

function code(data: DataView, offset: number) {
    return String.fromCharCode(...[0, 1, 2, 3].map(index => data.getUint8(offset + index)));
}

function* boxes(data: DataView, offset: number, end: number): Generator<Box, void> {
    while (offset < end) {
        if (end - offset < 8) invalidVideo();
        const type = code(data, offset + 4);
        let size = data.getUint32(offset);
        const header = size === 1 ? 16 : 8;
        if (end - offset < header) invalidVideo();
        if (size === 1) size = Number(data.getBigUint64(offset + 8));
        if (size === 0) size = end - offset;
        if (!Number.isSafeInteger(size) || size < header || size > end - offset) invalidVideo();
        yield { type, start: offset + header, end: offset + size };
        offset += size;
    }
}

function child(data: DataView, parent: Box, type: string): Box {
    for (const box of boxes(data, parent.start, parent.end)) {
        if (box.type === type) return box;
    }
    return invalidVideo();
}

function descriptor(data: DataView, start: number, end: number, tag: number) {
    if (start >= end || data.getUint8(start++) !== tag) invalidVideo();
    let size = 0;
    for (let count = 0; count < 4 && start < end; count++) {
        const byte = data.getUint8(start++);
        size = size * 128 + (byte & 127);
        if ((byte & 128) === 0 && size <= end - start) return { start, end: start + size };
    }
    return invalidVideo();
}

function checkAudio(data: DataView, entry: Box) {
    if (entry.type !== 'mp4a' || entry.end - entry.start < 28 || data.getUint16(entry.start + 8) !== 0) invalidVideo();
    const esds = child(data, { ...entry, start: entry.start + 28 }, 'esds');
    const stream = descriptor(data, esds.start + 4, esds.end, 3);
    if (stream.end - stream.start < 3) invalidVideo();
    const flags = data.getUint8(stream.start + 2);
    let offset = stream.start + 3 + ((flags & 0x80) ? 2 : 0);
    if (flags & 0x40) {
        if (offset >= stream.end) invalidVideo();
        offset += data.getUint8(offset) + 1;
    }
    const decoder = descriptor(data, offset + ((flags & 0x20) ? 2 : 0), stream.end, 4);
    if (decoder.end - decoder.start < 13 || data.getUint8(decoder.start) !== 0x40) invalidVideo();
    const config = descriptor(data, decoder.start + 13, decoder.end, 5);
    if (config.end - config.start < 2 || data.getUint8(config.start) >> 3 !== 2) invalidVideo();
}

export function checkCharacterVideo(bytes: ArrayBuffer, silent: boolean) {
    const data = new DataView(bytes);
    const top = boxes(data, 0, data.byteLength);
    const file = top.next().value;
    if (!file || file.type !== 'ftyp' || file.end - file.start < 8 || !mp4Brands.has(code(data, file.start))) invalidVideo();
    let movie: Box | undefined;
    let hasPayload = false;
    for (const box of top) {
        if (box.type === 'moov') movie = box;
        if (box.type === 'mdat' && box.end > box.start) {
            if (!movie) throw new HttpError(422, '请重新导出 MP4，并启用「快速开始」以便边载入边播放。');
            hasPayload = true;
        }
    }
    if (!movie || !hasPayload) invalidVideo();
    let videoCount = 0;
    let audioCount = 0;
    for (const track of boxes(data, movie.start, movie.end)) {
        if (track.type !== 'trak') continue;
        const media = child(data, track, 'mdia');
        const handler = child(data, media, 'hdlr');
        if (handler.end - handler.start < 12) invalidVideo();
        const kind = code(data, handler.start + 8);
        if (kind !== 'vide' && kind !== 'soun') continue;
        const description = child(data, child(data, child(data, media, 'minf'), 'stbl'), 'stsd');
        const entries = boxes(data, description.start + 8, description.end);
        const entry = entries.next().value;
        if (!entry || !entries.next().done || data.getUint32(description.start + 4) !== 1) invalidVideo();
        if (kind === 'soun') {
            if (silent) throw new HttpError(422, '场景待机视频请移除音轨后再上传。');
            if (++audioCount > 1) invalidVideo();
            checkAudio(data, entry);
            continue;
        }
        if (++videoCount > 1 || (entry.type !== 'avc1' && entry.type !== 'avc3') || entry.end - entry.start < 78) invalidVideo();
        const config = child(data, { ...entry, start: entry.start + 78 }, 'avcC');
        if (config.end - config.start < 7 || data.getUint8(config.start) !== 1 || !avcProfiles.has(data.getUint8(config.start + 1))) invalidVideo();
    }
    if (videoCount !== 1) invalidVideo();
}
