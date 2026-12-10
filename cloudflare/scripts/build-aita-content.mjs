import { copyFile, mkdir } from 'node:fs/promises';

const root = new URL('../../', import.meta.url);
for (const asset of [
    'aita-characters.html',
    'css/aita-characters.css',
    'scripts/aita-characters.js',
    'scripts/aita-regex-preview.js',
    'scripts/character-card-png.js',
    'img/aita-wordmark.svg',
]) {
    const output = new URL('dist-aita-content/' + asset, root);
    await mkdir(new URL('./', output), { recursive: true });
    await copyFile(new URL('public/' + asset, root), output);
}
