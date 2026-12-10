import { HttpError } from '../http';
import { parseTurn, type StoryCard } from './story-format';
import type { StoryWorld } from './story-lore';
import type { StoryPreset } from './story-preset';

export interface StoryContent {
    card: { data: StoryCard };
    world: StoryWorld;
    cover?: string;
    preset?: StoryPreset;
    voice?: string;
    subtitle: string;
    scenePolicy: 'required' | 'inherit';
    optionLength: number;
}

export interface StoryCharacter extends StoryContent {
    id: string;
    release: string;
}

interface StoryReleaseRow { character_id: string; release_id: string; content_json: string }

const directorySql = `SELECT r.character_id, r.release_id, r.content_json
    FROM aita_character_directory d JOIN aita_character_releases r USING (character_id, release_id)`;

function publishedCharacter(row: StoryReleaseRow): StoryCharacter {
    return { ...JSON.parse(row.content_json) as StoryContent, id: row.character_id, release: row.release_id };
}

export async function resolveCharacter(env: Env, id?: unknown, release?: string): Promise<StoryCharacter> {
    let row: StoryReleaseRow | null;
    if (id === undefined && release === undefined) {
        row = await env.DB.prepare(directorySql + ' ORDER BY r.character_id LIMIT 1').first<StoryReleaseRow>();
    } else {
        if (typeof id !== 'string') throw new HttpError(404, '未找到这个角色版本。');
        row = release
            ? await env.DB.prepare(`SELECT character_id, release_id, content_json FROM aita_character_releases
                WHERE character_id = ? AND release_id = ?`).bind(id, release).first<StoryReleaseRow>()
            : await env.DB.prepare(directorySql + ' WHERE r.character_id = ?').bind(id).first<StoryReleaseRow>();
    }
    if (!row) throw new HttpError(404, '未找到这个角色版本。');
    return publishedCharacter(row);
}

export function openingCatalog(card: StoryCard, character: Pick<StoryCharacter, 'scenePolicy'>) {
    return [card.first_mes, ...(card.alternate_greetings ?? [])].map((raw, index) => {
        const scene = parseTurn(raw, card.name, false, character).scene;
        return { id: String(index), title: scene[0], detail: scene.slice(1).join(' · '), raw };
    });
}

export function publicCharacter(card: StoryCard, character: StoryCharacter) {
    return { id: character.id, release_id: character.release, name: card.name, subtitle: character.subtitle,
        ...(character.cover ? { portrait_path: '/story/portrait/' + character.id + '/' + character.release } : {}),
        openings: openingCatalog(card, character).map(({ id, title, detail }) => ({ id, title, detail })) };
}

export async function storyCatalog(env: Env) {
    const { results } = await env.DB.prepare(directorySql + ' ORDER BY r.character_id').all<StoryReleaseRow>();
    return results.map(row => {
        const character = publishedCharacter(row);
        return publicCharacter(character.card.data, character);
    });
}

export async function storyCover(env: Env, digest: string | undefined) {
    if (!digest || !/^[a-f\d]{64}$/u.test(digest)) throw new HttpError(404, '没有这张刊登封面。');
    const object = await env.BUCKET.get('aita-card-cover/' + digest);
    if (!object) throw new HttpError(404, '没有这张刊登封面。');
    return new Response(object.body, { headers: { 'content-type': 'image/jpeg',
        'cache-control': 'private, max-age=86400', 'x-content-type-options': 'nosniff' } });
}
