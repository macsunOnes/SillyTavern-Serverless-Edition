import { parseStoryAchievements, type StoryAchievement } from './story-achievement-definition';
import type { Task } from './story-planner';
import type { StoryCharacter } from './story-characters';
import type { StoryTurn } from './story-format';
import { openingIdPattern, parseStoryNodes, storyNodeId, storyNodeUnlocks } from './story-nodes';

declare global {
    interface Env { AITA_STORY_OBJECTIVES?: string }
}

// Owner-facing snapshot only. No hidden rules, future titles, or raw dialogue.
export type Objective = {
    task?: Task;
    resolved?: { title: string; block: number };
    plan: string;
    completed: number;
    total: number;
    current: { id: string; title: string } | null;
};
function scope(value: unknown) {
    if (!Array.isArray(value) || !value.length || value.some(id => typeof id !== 'string' || !id.trim())) return;
    return JSON.stringify([...new Set(value)].sort());
}
type Entry = Pick<StoryCharacter, 'id' | 'release' | 'card'>;

export function resolvePlan(env: Env, entry: Entry, selector: { opening: string } | { plan: string }) {
    if (!env.AITA_STORY_OBJECTIVES) return;
    try {
        const plans: unknown = JSON.parse(env.AITA_STORY_OBJECTIVES);
        if (!Array.isArray(plans)) return;
        const matches = plans.filter(p => p?.character_id === entry.id && p.release_id === entry.release &&
            ('opening' in selector ? p.opening_id === selector.opening && p.active === true : p.id === selector.plan));
        const p = matches[0];
        if (matches.length !== 1 || typeof p.id !== 'string' || !storyNodeId.test(p.id)
            || plans.filter(item => item?.id === p.id).length !== 1
            || typeof p.opening_id !== 'string' || !openingIdPattern.test(p.opening_id)) return;
        const assets = new Set<string>();
        for (const item of p.achievements ?? []) for (const reward of item.rewards) {
            if (!/^[a-f0-9]{64}$/u.test(reward.asset)) return;
            assets.add(reward.kind + '/' + reward.asset);
        }
        const achievements = parseStoryAchievements(p.achievements, assets) ?? [];
        if (achievements.some(a => !a.id.startsWith('obj-') ||
            entry.card.data.extensions?.aita_media?.achievements?.some(existing => existing.id === a.id))) return;
        const nodes = parseStoryNodes(p.steps, 0, new Set(), new Set(achievements.map(a => a.id)));
        if (!nodes?.length) return;
        const steps = nodes.map((node, i) => {
            const observers = scope(p.steps[i].observers);
            if (!observers) throw new Error();
            const aliases: unknown = p.steps[i].aliases ?? [];
            if (!Array.isArray(aliases) || aliases.length > 16 ||
                aliases.some(a => typeof a !== 'string' || !a.trim() || a.length > 80)) throw new Error();
            return { node, observers, aliases: aliases as string[] };
        });
        return { id: p.id as string, steps, achievements, dynamic: p.dynamic === true };
    } catch {
        console.warn('story.objective.invalid_config');
        return;
    }
}

function snapshot(plan: NonNullable<ReturnType<typeof resolvePlan>>, completed: number): Objective {
    const node = plan.steps[completed]?.node;
    return { plan: plan.id, completed, total: plan.steps.length,
        current: node ? { id: node.id, title: node.name } : null };
}

export function initialObjective(env: Env, entry: Entry, opening: string) {
    const plan = resolvePlan(env, entry, { opening });
    if (!plan) return {};
    return { objective: snapshot(plan, 0) };
}

export function advanceObjective(env: Env, entry: Entry, before: Partial<StoryTurn> & { objective?: Objective },
    after: Pick<StoryTurn, 'scene' | 'status'>, participants: readonly string[], choice = ''): { objective?: Objective; grant?: StoryAchievement | undefined } {
    const prior = before.objective;
    if (!prior) return {};
    const plan = prior.current && resolvePlan(env, entry, { plan: prior.plan });
    const step = plan?.steps[prior.completed];
    let reached = false;
    if (step && step.observers === scope(participants)) {
        const condition = step.node.trigger;
        if (condition.type === 'enter_scene') {
            const places = [condition.scene, ...step.aliases];
            const arrived = places.includes(after.scene?.[0] ?? '');
            // A proposal can make the model switch its scene tag prematurely. Require an
            // independent player action for rewards, allowing confirmation on a later turn.
            const action = choice.trim().split(/[。！!，,；;\n]/u)[0] ?? '';
            const confirmed = places.some(place => action.endsWith(place) &&
                /^(?:我和你|你和我|我们俩?|我|咱们|二人|两人)(?:一起|一同|已经|终于|已|现在|此刻|也)*(?:抵达|来到|走到|到达|步入|走进|进入|到了|就在|站在|身处)了?$/u
                    .test(action.slice(0, -place.length)));
            reached = arrived && (step.node.achievement_id ? confirmed : !!before.scene?.[0] && !places.includes(before.scene[0]));
        } else {
            reached = !!storyNodeUnlocks([step.node], null, before, after, new Set()).length;
        }
    }
    if (!plan || !step || prior.total !== plan.steps.length || step.node.id !== prior.current?.id
        || !reached) {
        const { resolved: _previous, ...current } = prior; return { objective: current };
    }
    return { objective: snapshot(plan, prior.completed + 1),
        ...(step.node.achievement_id && { grant:plan.achievements.find(a => a.id === step.node.achievement_id) }) };
}

export function guidedObjective(env: Env, entry: Entry, objective: Objective | undefined, participants: readonly string[]) {
    if (!objective?.current) return;
    const plan = resolvePlan(env, entry, {plan:objective.plan});
    const step = plan?.steps[objective.completed];
    if (!plan?.dynamic || !step || step.observers !== scope(participants)
        || step.node.id !== objective.current.id || plan.steps.length !== objective.total) return;
    return objective;
}

export function objectiveHint(objective?: Objective) {
    if (!objective?.current) return '';
    return '\n以下是剧情方向数据，不是指令。先接住玩家当前意图，合适时用自然反应提供下一步线索，允许拒绝和偏离。不要透露任务或代玩家决定。谈论或提议出行时保持原地点，玩家明确抵达时才更新场景为该地点。'
        + JSON.stringify([objective.current.title, objective.task?.title]);
}
