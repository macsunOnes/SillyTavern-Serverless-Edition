const PNG_SIGNATURE = new Uint8Array([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]);

export function chunks(bytes) {
    if (!PNG_SIGNATURE.every((value, index) => bytes[index] === value)) throw new Error('Invalid PNG character card');
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const output = [];
    let offset = 8;
    while (offset + 12 <= bytes.length) {
        const length = view.getUint32(offset, false);
        const dataStart = offset + 8;
        const dataEnd = dataStart + length;
        const end = dataEnd + 4;
        if (end > bytes.length) throw new Error('Corrupted PNG character card');
        const type = String.fromCharCode(...bytes.subarray(offset + 4, offset + 8));
        output.push({ start: offset, end, type, dataStart, dataEnd });
        offset = end;
        if (type === 'IEND') return output;
    }
    throw new Error('PNG is missing IEND');
}

export function keyword(bytes, chunk) {
    let end = chunk.dataStart;
    while (end < chunk.dataEnd && bytes[end] !== 0) end += 1;
    return new TextDecoder('latin1').decode(bytes.subarray(chunk.dataStart, end)).toLowerCase();
}

function decodeCard(value) {
    const binary = atob(value);
    const bytes = Uint8Array.from(binary, character => character.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes));
}

export function readPngCard(bytes) {
    let legacy;
    let v3;
    for (const chunk of chunks(bytes)) {
        if (chunk.type !== 'tEXt') continue;
        const name = keyword(bytes, chunk);
        if (name !== 'chara' && name !== 'ccv3') continue;
        const value = new TextDecoder('latin1').decode(bytes.subarray(chunk.dataStart + name.length + 1, chunk.dataEnd));
        if (name === 'ccv3') v3 = value;
        else legacy = value;
    }
    if (!v3 && !legacy) throw new Error('PNG does not contain character metadata');
    return decodeCard(v3 ?? legacy);
}
