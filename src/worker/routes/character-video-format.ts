import { HttpError } from '../http';

const element = {
    header: 0x1a45dfa3, docType: 0x4282, segment: 0x18538067, tracks: 0x1654ae6b,
    track: 0xae, type: 0x83, codec: 0x86, cluster: 0x1f43b675,
    simpleBlock: 0xa3, blockGroup: 0xa0, block: 0xa1,
} as const;
type WebMElement = { id: number; start: number; end: number };

function invalidVideo(): never {
    throw new HttpError(422, '请上传完整的 WebM 文件，视频使用 VP8，有声文件使用 Opus。');
}

function vint(bytes: Uint8Array, start: number, end: number, isId: boolean) {
    const first = bytes[start] ?? 0;
    let marker = 128;
    let width = 1;
    while (marker && (first & marker) === 0) {
        marker >>= 1;
        width++;
    }
    const next = start + width;
    if (!marker || next > end || (isId && width > 4)) invalidVideo();
    let value = isId ? first : first & (marker - 1);
    let unknown = !isId && value === marker - 1;
    for (let offset = start + 1; offset < next; offset++) {
        const byte = bytes[offset]!;
        value = value * 256 + byte;
        unknown &&= byte === 255;
    }
    return { value, next, unknown };
}

function* elements(bytes: Uint8Array, start: number, end: number, allowSegment = false): Generator<WebMElement, void> {
    while (start < end) {
        const id = vint(bytes, start, end, true);
        const size = vint(bytes, id.next, end, false);
        if (size.unknown && (!allowSegment || id.value !== element.segment)) invalidVideo();
        const next = size.unknown ? end : size.next + size.value;
        if (!Number.isSafeInteger(next) || next > end) invalidVideo();
        yield { id: id.value, start: size.next, end: next };
        start = next;
    }
}

function mediaTracks(bytes: Uint8Array, tracks: WebMElement, silent: boolean) {
    let videoCount = 0;
    let audioCount = 0;
    const decoder = new TextDecoder();
    for (const track of elements(bytes, tracks.start, tracks.end)) {
        if (track.id !== element.track) continue;
        let type: number | undefined;
        let codec: string | undefined;
        for (const field of elements(bytes, track.start, track.end)) {
            if (field.id === element.type) {
                if (type !== undefined || field.end - field.start !== 1) invalidVideo();
                type = bytes[field.start];
            }
            if (field.id === element.codec) {
                if (codec !== undefined || field.end - field.start > 32) invalidVideo();
                codec = decoder.decode(bytes.subarray(field.start, field.end));
            }
        }
        if (type === 1) {
            if (codec !== 'V_VP8' || ++videoCount > 1) invalidVideo();
        } else if (type === 2) {
            if (silent) throw new HttpError(422, '场景待机视频请移除音轨后再上传。');
            if (codec !== 'A_OPUS' || ++audioCount > 1) invalidVideo();
        } else invalidVideo();
    }
    return videoCount === 1;
}

function hasBlock(bytes: Uint8Array, cluster: WebMElement) {
    for (const item of elements(bytes, cluster.start, cluster.end)) {
        if (item.id === element.simpleBlock && item.end - item.start > 4) return true;
        if (item.id !== element.blockGroup) continue;
        for (const block of elements(bytes, item.start, item.end)) {
            if (block.id === element.block && block.end - block.start > 4) return true;
        }
    }
    return false;
}

export function checkCharacterVideo(buffer: ArrayBuffer, silent: boolean) {
    const bytes = new Uint8Array(buffer);
    const file = elements(bytes, 0, bytes.length, true);
    const header = file.next().value;
    if (!header || header.id !== element.header) invalidVideo();
    let webm = false;
    for (const field of elements(bytes, header.start, header.end)) {
        if (field.id === element.docType && field.end - field.start === 4 &&
            new TextDecoder().decode(bytes.subarray(field.start, field.end)) === 'webm') webm = true;
    }
    if (!webm) invalidVideo();
    let segment: WebMElement | undefined;
    for (const item of file) {
        if (item.id !== element.segment) continue;
        if (segment) invalidVideo();
        segment = item;
    }
    if (!segment) invalidVideo();
    let tracks = false;
    let frames = false;
    for (const item of elements(bytes, segment.start, segment.end)) {
        if (item.id === element.tracks) {
            if (tracks || !mediaTracks(bytes, item, silent)) invalidVideo();
            tracks = true;
        } else if (item.id === element.cluster && !frames) frames = hasBlock(bytes, item);
    }
    if (!tracks || !frames) invalidVideo();
}
