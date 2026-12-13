import { HttpError } from '../http';
import { openingTurn, storyDisplayBlocks, type StoryCard } from './story-format';
import type { StoryWorld, StoryEntry } from './story-lore';
import { getState, listState } from '../storage/state';
import type { StoryPreset } from './story-preset';

export interface StoryContent {
    work?: { id: string; title: string; summary: string };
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

declare global {
    interface Env {
        STORY_CATALOG?: D1Database;
    }
}

const priorReleases = [
    { id: 'suqingyi', release: 'suqingyi-v1', file: '苏清漪.png', subtitle: '太玄宗 · 外门大师姐', scenePolicy: 'required', optionLength: 64 },
    { id: 'suwantang', release: 'suwantang-v1', file: '苏晚棠.png', subtitle: '晏宫 · 宫廷故事', scenePolicy: 'inherit', optionLength: 14 },
] as const;

async function priorStoryCharacter(env: Env, id: unknown, release?: string): Promise<StoryCharacter | undefined> {
    const prior = priorReleases.find(item => item.id === id && item.release === release);
    if (!prior) return undefined;
    const card = (await getState<{ data: StoryCard }>(env, 'character', prior.file))?.value;
    if (!card?.data.first_mes || !card.data.name) return undefined;

    let entries = card.data.character_book?.entries;
    const name = card.data.extensions?.world;
    if (!entries?.length && name) {
        type WorldBook = { name?: string; entries?: Record<string, StoryEntry> };
        const world = await getState<WorldBook>(env, 'world', name)
            ?? (await listState<WorldBook>(env, 'world')).find(item => item.value.name === name);
        entries = Object.values(world?.value.entries ?? {});
    }
    return { ...prior, card, world: { entries: entries ?? [] } };
}

export async function resolveCharacter(env: Env, id?: unknown, release?: string): Promise<StoryCharacter> {
    const catalog = env.STORY_CATALOG ?? env.DB;
    let row: StoryReleaseRow | null;
    if (id === undefined && release === undefined) {
        row = await catalog.prepare(directorySql + ' ORDER BY r.character_id LIMIT 1').first<StoryReleaseRow>();
    } else {
        if (typeof id !== 'string') throw new HttpError(404, '未找到这个角色版本。');
        row = release
            ? await catalog.prepare(`SELECT character_id, release_id, content_json FROM aita_character_releases
                WHERE character_id = ? AND release_id = ?`).bind(id, release).first<StoryReleaseRow>()
            : await catalog.prepare(directorySql + ' WHERE r.character_id = ?').bind(id).first<StoryReleaseRow>();
    }
    if (row) return publishedCharacter(row);
    if (env.STORY_CATALOG) {
        const prior = await priorStoryCharacter(env, id, release);
        if (prior) return prior;
    }
    throw new HttpError(404, '未找到这个角色版本。');
}

export function openingCatalog(card: StoryCard, character: Pick<StoryCharacter, 'scenePolicy'>) {
    return [card.first_mes, ...(card.alternate_greetings ?? [])].map((raw, index) => {
        const turn = openingTurn(raw, card.name, character, undefined, card.nickname);
        return { id: String(index), title: turn.scene[0], detail: turn.scene.slice(1).join(' · '), raw, turn };
    });
}

export function publishedSceneVideos(character: StoryCharacter, opening?: string | null, location?: string | null) {
    const media = character.card.data.extensions?.aita_media;
    const scenes = Object.entries(media?.scenes ?? {});
    const idle = opening === undefined || opening === null ? undefined : media?.openings[opening]?.idle_asset;
    if (idle && location) scenes.push([location, idle]);
    return scenes.length ? Object.fromEntries(scenes.map(([name, asset]) => [
        name, `/story/scene-video/${[character.id, character.release, asset].map(encodeURIComponent).join('/')}`,
    ])) : undefined;
}

// Reviewed legacy publications predate explicit work metadata. Never infer membership from book titles.
const legacyWorks = new Map<string, NonNullable<StoryContent['work']>>();
for (const key of [
    'char-1e27b65e-2885-4b6e-b69f-d5ca07a4ee1a:890a7c38-213f-4d20-a994-a91ad687b537',
    'char-eae9b8eb-c63b-4c44-a092-2d0269d9aafc:d1f68067-2365-4d8a-bf13-4225c34b8856',
    'suqingyi:71a6a901-c440-43b6-8fa5-4cc43b6fd2be',
]) legacyWorks.set(key, { id: 'lingyuan', title: '灵渊劫·问道', summary: '一条封在经脉里的锁，把你和三位同门牵到了一起。' });
for (const key of [
    'suwantang:167b2cac-b1c7-47cd-9e0b-ac90ed1faa12',
    'char-b1511878-602b-4ae2-8bfa-8b694a05f052:1a20487f-1477-404a-84d8-938d390eceae',
    'char-28a67ce1-c657-4d21-b63c-c559fb12fb9a:bb752535-f253-4e6a-9bf6-202ab531c099',
    'char-5932a72e-ca21-4347-9943-c7857df583a5:14344c39-417e-4d44-8f32-b01a450dee9c',
    'char-1f939dd1-c659-4dcd-937f-2c09e9633cfb:5152faf3-25ce-413a-8d16-3c51b0024cbd',
]) legacyWorks.set(key, { id: 'yangong', title: '晏宫-十妃定九州', summary: '从御书房到深宫，五个人，五种看待天下的方式。' });

export function publicCharacter(card: StoryCard, character: StoryCharacter) {
    const work = character.work ?? legacyWorks.get(character.id + ':' + character.release);
    const sceneVideos = publishedSceneVideos(character);
    return { id: character.id, release_id: character.release, name: card.name, subtitle: character.subtitle,
        ...(work && { work_id: work.id, work_title: work.title, work_summary: work.summary,
            work_lead: (work.id === 'lingyuan' && character.id === 'suqingyi') ||
                (work.id === 'yangong' && character.id === 'suwantang') }),
        ...(character.cover ? { portrait_path: '/story/portrait/' + character.id + '/' + character.release } : {}),
        ...(sceneVideos && { scene_videos: sceneVideos }),
        openings: openingCatalog(card, character).map(({ id, title, detail, turn }) => {
            const video = publishedOpeningVideo(character, id);
            const image_path = publishedOpeningImagePath(character, id);
            const excerpt = storyDisplayBlocks(turn.blocks, card).slice(0, 2)
                .map(block => block.speaker ? `${block.speaker}：「${block.text}」` : block.text).join(' ');
            const characters = Array.from(excerpt);
            const preview = characters.length > 140 ? characters.slice(0, 140).join('') + '…' : excerpt;
            return { id, title, detail, preview, affinity: turn.status.affinity, mood: turn.status.mood,
                ...(character.id === 'suqingyi' && work?.id === 'lingyuan' && ['外门杂役院', '青冥秘境'].includes(title ?? '')
                    && { player_role: title === '外门杂役院' ? '外门杂役弟子 · 苏清漪的师弟' : '与苏清漪一同守夜的师弟' }),
                ...(image_path && { image_path }), ...(video && { video }) };
        }) };
}

export function publishedOpeningImagePath(character: StoryCharacter, opening: string) {
    if (!character.card.data.extensions?.aita_media?.openings?.[opening]?.image_asset) return undefined;
    return '/story/opening-image/' + [character.id, character.release, opening].map(encodeURIComponent).join('/');
}

export function publishedOpeningVideo(character: StoryCharacter, opening: string) {
    const video = character.card.data.extensions?.aita_media?.openings?.[opening];
    if (!video?.asset) return undefined;
    const path = [character.id, character.release, opening].map(encodeURIComponent).join('/');
    return { path: `/story/opening-video/${path}`, autoplay: true };
}

export async function storyCatalog(env: Env) {
    const { results } = await (env.STORY_CATALOG ?? env.DB).prepare(directorySql + ' ORDER BY r.character_id').all<StoryReleaseRow>();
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
