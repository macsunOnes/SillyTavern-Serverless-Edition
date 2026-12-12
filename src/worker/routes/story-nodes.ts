import { HttpError, safeName } from '../http';
import type { StoryTurn } from './story-format';

export const storyNodeId = /^[a-z0-9][a-z0-9-]{0,63}$/u;
export const openingIdPattern = /^(0|[1-9]\d*)$/u;

export interface StoryNode {
    id: string;
    name: string;
    opening_id?: string;
    achievement_id?: string;
    trigger: { type: 'enter_scene'; scene: string } | { type: 'affinity_crosses'; threshold: number };
    video?: { asset: string; autoplay: boolean };
}

export interface StoryNodeUnlock {
    id: string;
    name: string;
    video?: { autoplay: boolean };
    achievement_id?: string;
}

function nodeRecord(value: unknown): Record<string, unknown> {
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw new HttpError(422, '剧情节点配置无效。');
    return value as Record<string, unknown>;
}

export function parseStoryNodes(value: unknown, openingCount: number, assets: ReadonlySet<string>, achievements: ReadonlySet<string>): StoryNode[] | undefined {
    if (value === undefined) return undefined;
    if (!Array.isArray(value) || value.length > 32) throw new HttpError(422, '每个角色最多配置 32 个剧情节点。');
    const usedIds = new Set<string>();
    return value.map(raw => {
        const input = nodeRecord(raw);
        const { id, opening_id, achievement_id } = input;
        if (typeof id !== 'string' || !storyNodeId.test(id) || usedIds.has(id)) throw new HttpError(422, '剧情节点标识无效或重复。');
        usedIds.add(id);
        if (opening_id !== undefined && (typeof opening_id !== 'string' || !openingIdPattern.test(opening_id)
            || Number(opening_id) >= openingCount)) throw new HttpError(422, '剧情节点引用了不存在的开场。');
        if (achievement_id !== undefined && (typeof achievement_id !== 'string' || !achievements.has(achievement_id))) {
            throw new HttpError(422, '剧情节点引用了不存在的成就。');
        }
        const name = safeName(input.name, '剧情节点名称', 80);
        const condition = nodeRecord(input.trigger);
        let trigger: StoryNode['trigger'];
        if (condition.type === 'enter_scene') {
            const scene = safeName(condition.scene, '触发地点', 80);
            if (/[<>|｜]/u.test(scene)) throw new HttpError(422, '请填写剧情地点名称。');
            trigger = { type: condition.type, scene };
        } else if (condition.type === 'affinity_crosses' && typeof condition.threshold === 'number'
            && Number.isInteger(condition.threshold) && condition.threshold >= 1 && condition.threshold <= 100) {
            trigger = { type: condition.type, threshold: condition.threshold };
        } else throw new HttpError(422, '请选择地点或 1 到 100 的好感阈值。');
        let video: StoryNode['video'];
        if (input.video !== undefined) {
            const { asset, autoplay } = nodeRecord(input.video);
            if (typeof asset !== 'string' || !assets.has(asset) || typeof autoplay !== 'boolean') {
                throw new HttpError(422, '请为节点选择已登记的视频及播放方式。');
            }
            video = { asset, autoplay };
        }
        return { id, name, trigger, ...(opening_id !== undefined && { opening_id }),
            ...(achievement_id !== undefined && { achievement_id }), ...(video && { video }) };
    });
}

type TurnState = Partial<Pick<StoryTurn, 'scene' | 'status'>>;

export function storyNodeUnlocks(
    nodes: readonly StoryNode[] | undefined, openingId: string | null | undefined, before: TurnState,
    after: TurnState, seen: ReadonlySet<string>,
): StoryNodeUnlock[] {
    return (nodes ?? []).flatMap(node => {
        if (seen.has(node.id) || (node.opening_id !== undefined && openingId !== node.opening_id)) return [];
        const trigger = node.trigger;
        const affinity = before.status?.affinity;
        const nextAffinity = after.status?.affinity;
        const matches = trigger.type === 'enter_scene'
            ? Boolean(before.scene?.[0]) && before.scene?.[0] !== trigger.scene && after.scene?.[0] === trigger.scene
            : Number.isInteger(affinity) && Number.isInteger(nextAffinity) && affinity! < trigger.threshold
                && nextAffinity! >= trigger.threshold;
        if (!matches) return [];
        return [{ id: node.id, name: node.name, ...(node.video && { video: { autoplay: node.video.autoplay } }),
            ...(node.achievement_id && { achievement_id: node.achievement_id }) }];
    });
}
