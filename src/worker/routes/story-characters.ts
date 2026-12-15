import { optionsFor } from './story-persona';
import { publicPages, pageFields } from './work-info';
import { HttpError } from '../http';
import { parseTurn, type StoryCard } from './story-format';
import type { StoryWorld, StoryEntry } from './story-lore';
import { getState, listState } from '../storage/state';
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
        const scene = parseTurn(raw, card.name, false, character).scene;
        return { id: String(index), title: scene[0], detail: scene.slice(1).join(' · '), raw };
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

export function publicCharacter(card: StoryCard, character: StoryCharacter) {
    const sceneVideos = publishedSceneVideos(character);
    return { id: character.id, release_id: character.release, name: card.name, subtitle: character.subtitle,
        ...(character.cover ? { portrait_path: '/story/portrait/' + character.id + '/' + character.release } : {}),
        ...(sceneVideos && { scene_videos: sceneVideos }),
        openings: openingCatalog(card, character).map(({ id, title, detail }) => {
            const video = publishedOpeningVideo(character, id);
            const image = character.card.data.extensions?.aita_media?.openings?.[id]?.image_asset;
            const path = [character.id,character.release,id].map(encodeURIComponent).join('/');
            return { id, title, detail, ...(image && {image_path:'/story/opening-image/'+path}), ...(video && { video }) };
        }) };
}

export function publishedOpeningVideo(character: StoryCharacter, opening: string) {
    const video = character.card.data.extensions?.aita_media?.openings?.[opening];
    if (!video?.asset) return undefined;
    const path = [character.id, character.release, opening].map(encodeURIComponent).join('/');
    return { path: `/story/opening-video/${path}`, autoplay: true };
}

export async function storyCatalog(env: Env) {
    const { results } = await (env.STORY_CATALOG ?? env.DB).prepare(directorySql + ' ORDER BY r.character_id').all<StoryReleaseRow>();
    const pages = await publicPages(env.STORY_CATALOG ?? env.DB).catch(error=>{
        if (String(error).includes('no such table: aita_work_pages')) return [];
        throw error;
    });
    return Promise.all(results.map(async row => {
        const character = publishedCharacter(row);
        const entry = publicCharacter(character.card.data, character);
        for (const {id,page} of pages) {
            const member = page.members.find(m=>m.id===entry.id);
            if (!member) continue;
            return {...entry,...pageFields(id,page,member),openings:await Promise.all(entry.openings.map(async o=>{
                const preview = member.release_id===entry.release_id && member.previews[o.id];
                const raw = o.id==='0' ? character.card.data.first_mes : character.card.data.alternate_greetings?.[Number(o.id)-1];
                const personas = await optionsFor(page,entry.id,o.id,raw??'');
                return {...o,...(preview && {preview}),...(personas && {personas})};
            }))};
        }
        return entry;
    }));
}

export async function storyCover(env: Env, digest: string | undefined) {
    if (!digest || !/^[a-f\d]{64}$/u.test(digest)) throw new HttpError(404, '没有这张刊登封面。');
    const object = await env.BUCKET.get('aita-card-cover/' + digest);
    if (!object) throw new HttpError(404, '没有这张刊登封面。');
    return new Response(object.body, { headers: { 'content-type': 'image/jpeg',
        'cache-control': 'private, max-age=86400', 'x-content-type-options': 'nosniff' } });
}
