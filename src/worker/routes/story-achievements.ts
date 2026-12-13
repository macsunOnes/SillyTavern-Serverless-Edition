import { HttpError, json } from '../http';
import type { RouteContext, Router } from '../router';
import { resolveCharacter } from './story-characters';
import { readStoryMedia } from './story-media';
import type { StoryAchievement } from './story-achievement-definition';
import { storyNodeId, type StoryNodeUnlock } from './story-nodes';

interface AchievementGrant {
    achievement_id: string;
    definition_json: string;
    awarded_at: number;
    claimed_at: number | null;
}

function accountOwner(context: RouteContext) {
    const { diagnosticId } = context.identity;
    if (!diagnosticId.startsWith('aita:')) throw new HttpError(403, '请使用 aita 账号领取成就。');
    return diagnosticId;
}

function routeId(value: string | undefined) {
    if (!value || !storyNodeId.test(value)) throw new HttpError(404, '找不到此成就。');
    return value;
}

function privateJson(value: unknown) {
    return json(value, { headers: { 'cache-control': 'private, no-store' } });
}

async function activeAchievements(env: Env, character: string) {
    try {
        const release = await resolveCharacter(env, character);
        return release.card.data.extensions?.aita_media?.achievements ?? [];
    } catch (error) {
        if (error instanceof HttpError && error.status === 404) return [];
        throw error;
    }
}

async function readGrant(env: Env, owner: string, character: string, achievement: string) {
    return env.DB.prepare(`SELECT achievement_id, definition_json, awarded_at, claimed_at FROM aita_story_achievements
        WHERE owner = ? AND character_id = ? AND achievement_id = ?`)
        .bind(owner, character, achievement).first<AchievementGrant>();
}

function disclosedAchievement(character: string, definition: StoryAchievement, grant?: AchievementGrant) {
    const prefix = `/story/achievements/${character}/${definition.id}`;
    return {
        id: definition.id, name: definition.name, description: definition.description,
        status: grant ? grant.claimed_at === null ? 'claimable' : 'claimed' : 'locked',
        ...(grant && { awarded_at: grant.awarded_at, claimed_at: grant.claimed_at }),
        ...(definition.badge && { badge_path: prefix + '/badge' }),
        rewards: grant?.claimed_at != null
            ? definition.rewards.map(({ kind, name }, index) => ({ kind, name, path: prefix + '/reward/' + index }))
            : [],
    };
}

export function stageAchievementGrants(env: Env, story: { id: string; lease: string; character: { release: string } },
    definitions: StoryAchievement[] | undefined, unlocks: StoryNodeUnlock[] | undefined, awardedAt: number, objectiveId?: string) {
    const ids = new Set(unlocks?.flatMap(node => node.achievement_id ? [node.achievement_id] : []));
    if (objectiveId) ids.add(objectiveId);
    const earned = definitions?.filter(achievement => ids.has(achievement.id));
    if (!earned?.length) return undefined;
    // The story lease and the INSERT live in the same D1 batch as the completed transcript.
    return env.DB.prepare(`INSERT INTO aita_story_achievements
        (owner, character_id, achievement_id, release_id, definition_json, awarded_at)
        SELECT story.owner, story.character_id, json_extract(award.value, '$.id'), ?, award.value, ?
        FROM liveavatar_story_turns AS story, json_each(?) AS award
        WHERE story.id = ? AND story.lease = ? AND substr(story.owner, 1, 5) = 'aita:'
        ON CONFLICT (owner, character_id, achievement_id) DO NOTHING
        RETURNING achievement_id`)
        .bind(story.character.release, awardedAt, JSON.stringify(earned), story.id, story.lease);
}

export function registerStoryAchievements(router: Router, prefix: string) {
    const base = prefix + '/achievements/:character';
    router.on('GET', base, async context => {
        const owner = accountOwner(context);
        const character = routeId(context.params.character);
        const [active, { results }] = await Promise.all([
            activeAchievements(context.env, character),
            context.env.DB.prepare(`SELECT achievement_id, definition_json, awarded_at, claimed_at
                FROM aita_story_achievements WHERE owner = ? AND character_id = ? ORDER BY awarded_at, achievement_id`)
                .bind(owner, character).all<AchievementGrant>(),
        ]);
        const grants = new Map(results.map(grant => [grant.achievement_id, grant]));
        const list = active.map(definition => {
            const grant = grants.get(definition.id);
            grants.delete(definition.id);
            return disclosedAchievement(character, grant ? JSON.parse(grant.definition_json) as StoryAchievement : definition, grant);
        });
        for (const grant of grants.values()) {
            list.push(disclosedAchievement(character, JSON.parse(grant.definition_json) as StoryAchievement, grant));
        }
        return privateJson({ achievements: list });
    });
    router.on('POST', base + '/:achievement/claim', async context => {
        const owner = accountOwner(context);
        const character = routeId(context.params.character);
        const achievement = routeId(context.params.achievement);
        const grant = await context.env.DB.prepare(`UPDATE aita_story_achievements SET claimed_at = COALESCE(claimed_at, ?)
            WHERE owner = ? AND character_id = ? AND achievement_id = ?
            RETURNING achievement_id, definition_json, awarded_at, claimed_at`)
            .bind(Date.now(), owner, character, achievement).first<AchievementGrant>();
        if (!grant) throw new HttpError(404, '尚未获得此成就。');
        return privateJson(disclosedAchievement(character, JSON.parse(grant.definition_json) as StoryAchievement, grant));
    });
    router.on('GET', base + '/:achievement/badge', async context => {
        const owner = accountOwner(context);
        const character = routeId(context.params.character);
        const achievement = routeId(context.params.achievement);
        const grant = await readGrant(context.env, owner, character, achievement);
        const definition = grant ? JSON.parse(grant.definition_json) as StoryAchievement
            : (await activeAchievements(context.env, character)).find(item => item.id === achievement);
        if (!definition?.badge) throw new HttpError(404, '找不到成就展示图。');
        return readStoryMedia(context.env.BUCKET, context.request, 'achievement_badge', definition.badge);
    });
    router.on('GET', base + '/:achievement/reward/:index', async context => {
        const owner = accountOwner(context);
        const character = routeId(context.params.character);
        const achievement = routeId(context.params.achievement);
        const index = context.params.index;
        if (!index || !/^[0-7]$/u.test(index)) throw new HttpError(404, '找不到此奖励。');
        const grant = await readGrant(context.env, owner, character, achievement);
        const reward = grant?.claimed_at != null
            ? (JSON.parse(grant.definition_json) as StoryAchievement).rewards[Number(index)] : undefined;
        if (!reward) throw new HttpError(404, '找不到此奖励。');
        return readStoryMedia(context.env.BUCKET, context.request, reward.kind, reward.asset);
    });
}
