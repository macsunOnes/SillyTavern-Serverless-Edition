import { HttpError } from '../http';
import { getState, listState } from '../storage/state';
import { findObject, serveObject } from '../storage/objects';
import { defaultStatusFields, parseTurn, type StoryCard, type StoryEntry, type StoryFormat } from './story-format';

interface ReleaseRow {
    character_id: string;
    release_id: string;
    card_file: string;
    subtitle: string;
    config_json: string;
}

export interface StoryCharacter extends StoryFormat {
    id: string;
    release: string;
    file: string;
    subtitle: string;
}

export const defaultCharacterId = 'suqingyi';

function releaseConfig(row: ReleaseRow): StoryCharacter {
    const config: Partial<StoryFormat> = JSON.parse(row.config_json) ?? {};
    const statusFields = config.statusFields ?? defaultStatusFields;
    const optionCount = config.optionCount ?? 3;
    const optionLength = config.optionLength ?? 64;
    const fieldsAreValid = Array.isArray(statusFields) && statusFields.length > 0 && statusFields.length <= 6
        && statusFields.every(field => field && /^[a-z][a-z0-9_]*$/u.test(field.key)
            && typeof field.label === 'string' && field.label.trim().length > 0
            && ['integer', 'text'].includes(field.type) && ['summary', 'detail'].includes(field.layout)
            && (field.min === undefined || Number.isSafeInteger(field.min))
            && (field.max === undefined || Number.isSafeInteger(field.max))
            && (field.maxLength === undefined || (Number.isSafeInteger(field.maxLength) && field.maxLength > 0))
            && (field.type !== 'integer' || (field.min ?? 0) <= (field.max ?? 100)))
        && new Set(statusFields.map(field => field.key)).size === statusFields.length;
    if (!fieldsAreValid || !Number.isInteger(optionCount) || optionCount < 0 || optionCount > 5
        || !Number.isInteger(optionLength) || optionLength < 1 || optionLength > 64
        || (config.scenePolicy !== 'required' && config.scenePolicy !== 'inherit')) {
        throw new HttpError(422, '角色发布配置无效。');
    }
    return { id: row.character_id, release: row.release_id, file: row.card_file, subtitle: row.subtitle,
        scenePolicy: config.scenePolicy, optionLength, optionCount, statusFields };
}

export async function resolveCharacter(env: Env, id: unknown, release?: string): Promise<StoryCharacter> {
    if (typeof id !== 'string') throw new HttpError(404, '未找到这个角色版本。');
    const filter = release ? 'release_id = ?' : 'published = 1';
    const row = await env.DB.prepare(`SELECT character_id, release_id, card_file, subtitle, config_json
        FROM liveavatar_story_releases WHERE character_id = ? AND ${filter}`)
        .bind(...(release ? [id, release] : [id])).first<ReleaseRow>();
    if (!row) throw new HttpError(404, '未找到这个角色版本。');
    return releaseConfig(row);
}

export async function loadCard(env: Env, character: StoryCharacter) {
    const card = (await getState<{ data: StoryCard }>(env, 'character', character.file))?.value.data;
    if (!card?.first_mes || !card.name) throw new HttpError(404, '未找到这个角色卡。');
    return card;
}

export async function loadWorld(env: Env, card: StoryCard): Promise<StoryEntry[]> {
    if (card.character_book?.entries?.length) return card.character_book.entries;
    type WorldBook = { name?: string; entries?: Record<string, StoryEntry> };
    const name = card.extensions?.world;
    const record = name && (await getState<WorldBook>(env, 'world', name)
        ?? (await listState<WorldBook>(env, 'world')).find(item => item.value.name === name));
    if (!record || !record.value.entries || !Object.keys(record.value.entries).length) {
        throw new HttpError(422, '角色的世界书未配置。');
    }
    return Object.values(record.value.entries);
}

export function openingCatalog(card: StoryCard, character: StoryCharacter) {
    return [card.first_mes, ...(card.alternate_greetings ?? [])].flatMap((raw, index) => {
        try {
            const scene = parseTurn(raw, card.name, false, character).scene;
            return [{ id: String(index), title: scene[0], detail: scene.slice(1).join(' · '), raw }];
        } catch (error) {
            if (index === 0 || !(error instanceof HttpError)) throw error;
            return [];
        }
    });
}

export function publicCharacter(card: StoryCard, character: StoryCharacter) {
    return { id: character.id, release_id: character.release, name: card.name, subtitle: character.subtitle,
        portrait_path: `/story/portrait/${encodeURIComponent(character.id)}/${encodeURIComponent(character.release)}`,
        openings: openingCatalog(card, character).map(({ id, title, detail }) => ({ id, title, detail })) };
}

export async function storyCatalog(env: Env) {
    const { results } = await env.DB.prepare(`SELECT character_id, release_id, card_file, subtitle, config_json
        FROM liveavatar_story_releases WHERE published = 1 ORDER BY character_id`).all<ReleaseRow>();
    const characters = await Promise.all(results.map(async row => {
        try {
            const character = releaseConfig(row);
            return publicCharacter(await loadCard(env, character), character);
        } catch (error) {
            if (error instanceof HttpError && [404, 422].includes(error.status)) return null;
            throw error;
        }
    }));
    return characters.filter(character => character !== null);
}


export async function storyPortrait(env: Env, request: Request, id: unknown, release: unknown) {
    if (typeof release !== 'string') throw new HttpError(404, '未找到角色图像。');
    const character = await resolveCharacter(env, id, release);
    const object = await findObject(env, 'character-avatar', character.file);
    if (object?.mimeType !== 'image/jpeg' || object.byteLength > 2_000_000) {
        throw new HttpError(404, '未找到角色图像。');
    }
    return serveObject(env, 'character-avatar', character.file, request);
}
