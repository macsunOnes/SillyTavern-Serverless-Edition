import { HttpError } from '../http';
import { getState, listState } from '../storage/state';
import { parseTurn, type StoryCard, type StoryEntry } from './story-format';

const releases = [
    { id: 'suqingyi', release: 'suqingyi-v1', file: '苏清漪.png', subtitle: '太玄宗 · 外门大师姐',
        scenePolicy: 'required', optionLength: 64 },
    { id: 'suwantang', release: 'suwantang-v1', file: '苏晚棠.png', subtitle: '晏宫 · 宫廷故事',
        scenePolicy: 'inherit', optionLength: 14 },
] as const;

export type StoryCharacter = typeof releases[number];
export const defaultCharacter = releases[0];

export function resolveCharacter(id: unknown, release?: string): StoryCharacter {
    const character = releases.find(item => item.id === id && (!release || item.release === release));
    if (!character) throw new HttpError(404, '未找到这个角色版本。');
    return character;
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
        openings: openingCatalog(card, character).map(({ id, title, detail }) => ({ id, title, detail })) };
}

export async function storyCatalog(env: Env) {
    const characters = await Promise.all(releases.map(async character => {
        try {
            return publicCharacter(await loadCard(env, character), character);
        } catch (error) {
            if (error instanceof HttpError && error.status === 404) return null;
            throw error;
        }
    }));
    return characters.filter(character => character !== null);
}
