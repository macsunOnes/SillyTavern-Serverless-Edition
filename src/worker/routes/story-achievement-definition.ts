import { HttpError, safeName } from '../http';
import { storyNodeId } from './story-nodes';

export const achievementRewardKinds = ['reward_video', 'reward_voice', 'reward_card'] as const;
export type AchievementRewardKind = typeof achievementRewardKinds[number];

export interface StoryAchievement {
    id: string;
    name: string;
    description: string;
    badge?: string;
    rewards: { kind: AchievementRewardKind; asset: string; name: string }[];
}

function fields(value: unknown): Record<string, unknown> {
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw new HttpError(422, '成就配置无效。');
    return value as Record<string, unknown>;
}

export function parseStoryAchievements(value: unknown, assets: ReadonlySet<string>): StoryAchievement[] | undefined {
    if (value === undefined) return undefined;
    if (!Array.isArray(value) || value.length > 32) throw new HttpError(422, '每个角色最多配置 32 项成就。');
    const ids = new Set<string>();
    return value.map(raw => {
        const { id, name, description, badge, rewards } = fields(raw);
        if (typeof id !== 'string' || !storyNodeId.test(id) || ids.has(id)) throw new HttpError(422, '成就标识无效或重复。');
        ids.add(id);
        if (typeof description !== 'string' || description.trim().length > 400) throw new HttpError(422, '成就说明最多 400 字。');
        if (badge !== undefined && (typeof badge !== 'string' || !assets.has('achievement_badge/' + badge))) {
            throw new HttpError(422, '请选择已登记的成就展示图。');
        }
        if (!Array.isArray(rewards) || rewards.length > 8) throw new HttpError(422, '每项成就最多绑定 8 件奖励。');
        const selected = new Set<string>();
        const parsed = rewards.map(rawReward => {
            const reward = fields(rawReward);
            const { kind, asset } = reward as { kind?: AchievementRewardKind; asset?: unknown };
            const key = kind + '/' + asset;
            if (!kind || !achievementRewardKinds.includes(kind) || typeof asset !== 'string' || !assets.has(key) || selected.has(key)) {
                throw new HttpError(422, '请选择已登记的专属奖励，且每件素材只绑定一次。');
            }
            selected.add(key);
            return { kind, asset, name: safeName(reward.name, '奖励名称', 80) };
        });
        return { id, name: safeName(name, '成就名称', 80), description: description.trim(), rewards: parsed, ...(badge && { badge }) };
    });
}
