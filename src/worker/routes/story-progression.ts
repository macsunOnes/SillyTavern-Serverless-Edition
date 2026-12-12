import { HttpError, requireString } from '../http';

export interface StoryProgression {
    opening: number | null;
    stages: Array<{ goal: string; triggers: string[]; max_turns: number; event: string }>;
}

export interface StoryProgress {
    plan: string;
    stage: number;
    waited: number;
    reason?: 'trigger' | 'deadline';
}

function record(value: unknown): Record<string, unknown> {
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw new HttpError(422, '剧情推进配置无效。');
    return value as Record<string, unknown>;
}

export function parseStoryProgression(value: unknown, openingCount: number): StoryProgression | undefined {
    if (value === undefined) return undefined;
    const { opening, stages } = record(value);
    if (opening !== null && (typeof opening !== 'number' || !Number.isInteger(opening) || opening < 0 || opening >= openingCount)) {
        throw new HttpError(422, '请选择有效的剧情推进开场。');
    }
    if (!Array.isArray(stages) || stages.length < 1 || stages.length > 12) {
        throw new HttpError(422, '剧情推进需要 1–12 个阶段。');
    }
    return { opening, stages: stages.map((value, index) => {
        const stage = record(value);
        const goal = requireString(stage.goal, '阶段 ' + (index + 1) + ' 的目标', 240).trim();
        const event = requireString(stage.event, '阶段 ' + (index + 1) + ' 的推进正文', 600).trim();
        if (!goal || !event || /[<>]/u.test(event)) throw new HttpError(422, '阶段目标和推进正文需要填写，正文使用纯文本。');
        const { triggers, max_turns } = stage;
        if (!Array.isArray(triggers) || triggers.length > 12 || triggers.some(term =>
            typeof term !== 'string' || !term.trim() || term.length > 60)) {
            throw new HttpError(422, '每阶段最多填写 12 个触发短语，每项最多 60 字。');
        }
        if (typeof max_turns !== 'number' || !Number.isInteger(max_turns) || max_turns < 1 || max_turns > 30) {
            throw new HttpError(422, '保底轮数须为 1–30 的整数。');
        }
        return { goal, event, triggers: triggers.map(term => term.trim()), max_turns };
    }) };
}

export async function planStoryTurn(
    config: StoryProgression | undefined, opening: number, previous: unknown, input: string,
): Promise<{ instruction: string; event?: string; next: StoryProgress } | undefined> {
    if (!config || (config.opening !== null && config.opening !== opening)) return undefined;
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify({ config, opening })));
    const key = Array.from(new Uint8Array(digest), value => value.toString(16).padStart(2, '0')).join('');
    const saved = previous && typeof previous === 'object' ? previous as Partial<StoryProgress> : {};
    const stageIndex = saved.plan === key && typeof saved.stage === 'number' && Number.isInteger(saved.stage)
        && saved.stage >= 0 && saved.stage <= config.stages.length ? saved.stage : 0;
    const stage = config.stages[stageIndex];
    if (!stage) return { instruction: '', next: { plan: key, stage: stageIndex, waited: 0 } };
    const waited = saved.plan === key && typeof saved.waited === 'number' && Number.isInteger(saved.waited)
        && saved.waited >= 0 && saved.waited < stage.max_turns ? saved.waited + 1 : 1;
    const message = input.normalize('NFKC').toLowerCase();
    const triggered = stage.triggers.some(term => message.includes(term.normalize('NFKC').toLowerCase()));
    const reason = triggered ? 'trigger' : waited >= stage.max_turns ? 'deadline' : undefined;
    if (!reason) return {
        instruction: '当前剧情阶段的目标：' + stage.goal + '。先自然回应玩家，给当前事件铺垫，暂不交付本阶段结果。',
        next: { plan: key, stage: stageIndex, waited },
    };
    return {
        instruction: '本轮回应玩家后即将发生的事件：' + stage.event
            + '。写出自然的前奏，保留玩家的选择。事件正文会自动加在对白后，请留出衔接位置。',
        event: stage.event,
        next: { plan: key, stage: stageIndex + 1, waited: 0, reason },
    };
}

export function appendStoryEvent(raw: string, event?: string): string {
    if (!event) return raw;
    const status = raw.search(/<状态>/u);
    const before = status < 0 ? raw : raw.slice(0, status);
    if (before.includes(event)) return raw;
    return [before.trimEnd(), event, status < 0 ? '' : raw.slice(status)].filter(Boolean).join('\n');
}
