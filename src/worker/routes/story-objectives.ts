import type { StoryCharacter } from './story-characters';
import type { StoryTurn } from './story-format';
import { openingIdPattern, parseStoryNodes, storyNodeId, storyNodeUnlocks } from './story-nodes';

declare global {
    interface Env { AITA_STORY_OBJECTIVES?: string }
}

// Owner-facing snapshot only. No hidden rules, future titles, or raw dialogue.
export type Objective = {
    plan: string;
    completed: number;
    total: number;
    current: { id: string; title: string } | null;
};
function scope(value: unknown) {
    if (!Array.isArray(value) || !value.length || value.some(id => typeof id !== 'string' || !id.trim())) return;
    return JSON.stringify([...new Set(value)].sort());
}
type Entry = Pick<StoryCharacter, 'id' | 'release'>;

function resolvePlan(env: Env, entry: Entry, selector: { opening: string } | { plan: string }) {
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
        const nodes = parseStoryNodes(p.steps, 0, new Set(), new Set());
        if (!nodes?.length) return;
        const steps = nodes.map((node, i) => {
            const observers = scope(p.steps[i].observers);
            if (!observers) throw new Error();
            return { node, observers };
        });
        return { id: p.id as string, steps };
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
    after: Pick<StoryTurn, 'scene' | 'status'>, participants: readonly string[]) {
    const prior = before.objective;
    if (!prior) return {};
    const plan = prior.current && resolvePlan(env, entry, { plan: prior.plan });
    const step = plan?.steps[prior.completed];
    if (!plan || !step || prior.total !== plan.steps.length || step.node.id !== prior.current?.id
        || step.observers !== scope(participants) || !storyNodeUnlocks([step.node], null, before, after, new Set()).length) {
        return { objective: prior };
    }
    return { objective: snapshot(plan, prior.completed + 1) };
}
