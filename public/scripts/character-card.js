import { strFromU8, unzipSync, yaml } from '../lib.js';

import { chunks, keyword, readPngCard } from './character-card-png.js';
export { readPngCard } from './character-card-png.js';

function encodeCard(value) {
    const bytes = new TextEncoder().encode(JSON.stringify(value));
    let binary = '';
    for (let offset = 0; offset < bytes.length; offset += 8_192) {
        binary += String.fromCharCode(...bytes.subarray(offset, offset + 8_192));
    }
    return btoa(binary);
}

function crc32(bytes) {
    let crc = 0xFFFF_FFFF;
    for (const byte of bytes) {
        crc ^= byte;
        for (let bit = 0; bit < 8; bit += 1) crc = (crc >>> 1) ^ (crc & 1 ? 0xEDB8_8320 : 0);
    }
    return (crc ^ 0xFFFF_FFFF) >>> 0;
}

function textChunk(name, value) {
    const type = new TextEncoder().encode('tEXt');
    const nameBytes = new TextEncoder().encode(name);
    const valueBytes = new TextEncoder().encode(value);
    const payload = new Uint8Array(nameBytes.length + valueBytes.length + 1);
    payload.set(nameBytes);
    payload.set(valueBytes, nameBytes.length + 1);
    const crcInput = new Uint8Array(type.length + payload.length);
    crcInput.set(type);
    crcInput.set(payload, type.length);
    const result = new Uint8Array(payload.length + 12);
    const view = new DataView(result.buffer);
    view.setUint32(0, payload.length, false);
    result.set(type, 4);
    result.set(payload, 8);
    view.setUint32(payload.length + 8, crc32(crcInput), false);
    return result;
}

export function writePngCard(bytes, card) {
    const additions = [
        textChunk('chara', encodeCard(card)),
        textChunk('ccv3', encodeCard({ ...card, spec: 'chara_card_v3', spec_version: '3.0' })),
    ];
    const parts = [bytes.subarray(0, 8)];
    for (const chunk of chunks(bytes)) {
        if (chunk.type === 'IEND') parts.push(...additions);
        if (chunk.type === 'tEXt' && ['chara', 'ccv3'].includes(keyword(bytes, chunk))) continue;
        parts.push(bytes.subarray(chunk.start, chunk.end));
    }
    const result = new Uint8Array(parts.reduce((total, part) => total + part.length, 0));
    let offset = 0;
    for (const part of parts) {
        result.set(part, offset);
        offset += part.length;
    }
    return result;
}

export async function readCharacterCard(file) {
    const format = file.name.split('.').pop()?.toLowerCase();
    if (format === 'json') return JSON.parse(await file.text());
    if (format === 'yaml' || format === 'yml') {
        const source = yaml.parse(await file.text());
        return { name: source.name, description: source.context, first_mes: source.greeting };
    }
    if (format === 'png') return readPngCard(new Uint8Array(await file.arrayBuffer()));
    if (format === 'charx') {
        const archive = unzipSync(new Uint8Array(await file.arrayBuffer()), { filter: entry => entry.name === 'card.json' });
        if (!archive['card.json']) throw new Error('CharX is missing card.json');
        return JSON.parse(strFromU8(archive['card.json']));
    }
    throw new Error(`Unsupported character format: ${format}`);
}
