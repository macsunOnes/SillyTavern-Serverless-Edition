import type { StoryMessage } from './story-format';

export interface StoryEntry {
    [key: string]: unknown;
    order?: number;
    insertion_order?: number;
    keys?: string[];
    key?: string[];
    secondary_keys?: string[];
    keysecondary?: string[];
    enabled?: boolean;
    disable?: boolean;
    constant?: boolean;
    selective?: boolean;
    content?: string;
    name?: string;
    comment?: string;
    extensions?: Record<string, unknown>;
}
export interface StoryWorld {
    entries: StoryEntry[];
    scan_depth?: number;
    token_budget?: number;
    recursive_scanning?: boolean;
    recursion_depth?: number;
}

const positions = ['角色定义前', '角色定义后', '角色备注前', '角色备注后', '对话深度', '示例前', '示例后', '命名出口'];
const aliases: Record<string, string> = {
    scanDepth: 'scan_depth', caseSensitive: 'case_sensitive', matchWholeWords: 'match_whole_words',
    excludeRecursion: 'exclude_recursion', preventRecursion: 'prevent_recursion', delayUntilRecursion: 'delay_until_recursion',
    groupWeight: 'group_weight', groupOverride: 'group_override', useGroupScoring: 'use_group_scoring',
    ignoreBudget: 'ignore_budget', outletName: 'outlet_name',
    matchCharacterDescription: 'match_character_description', matchCharacterPersonality: 'match_character_personality',
    matchScenario: 'match_scenario', matchCharacterDepthPrompt: 'match_character_depth_prompt', matchCreatorNotes: 'match_creator_notes',
};
export function loreSetting(entry: StoryEntry, key: string): unknown {
    const alias = aliases[key] ?? key;
    if (key === 'position' && typeof entry.position === 'string') return entry.extensions?.position ?? entry.position;
    return entry[key] ?? entry[alias] ?? entry.extensions?.[alias];
}
export function loreNumber(value: unknown, min: number, max: number, fallback: number) {
    return typeof value === 'number' && Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;
}
export function lorePosition(entry: StoryEntry) {
    const value = loreSetting(entry, 'position');
    if (value === 'before_char') return 0;
    if (value === 'after_char') return 1;
    return Math.trunc(loreNumber(value, 0, 7, 1));
}
export function loreRole(value: unknown): StoryMessage['role'] {
    return value === 1 || value === 'user' ? 'user' : value === 2 || value === 'assistant' ? 'assistant' : 'system';
}

const quote = (value: string) => value.replace(/[.*+?^$\x7b\x7d()|[\]\\]/g, '\\$&');
export function storyPlainPattern(pattern: string, flags: string): RegExp | undefined {
    // Bound runtime patterns to literals, character classes and alternatives without quantified backtracking.
    if (!pattern || pattern.length > 128 || /[^gimsu]/u.test(flags) || /[()*+?\x7b\x7d]/u.test(pattern.replace(/\\./gu, ''))
        || /\\(?:[0-9]|k|p|P)/u.test(pattern)) return undefined;
    try { return new RegExp(pattern, flags); }
    catch { return undefined; }
}

function keywordTest(key: string, text: string, caseSensitive: boolean, whole: boolean): boolean {
    const expression = /^\/(.+)\/([a-z]*)$/u.exec(key);
    if (expression) return storyPlainPattern(expression[1]!, expression[2]!)?.test(text) ?? false;
    const needle = caseSensitive ? key : key.toLowerCase();
    if (!needle) return false;
    const value = caseSensitive ? text : text.toLowerCase();
    return whole ? new RegExp('(?<![\\p{L}\\p{N}_])' + quote(needle) + '(?![\\p{L}\\p{N}_])', 'u').test(value)
        : value.includes(needle);
}

function roll(text: string) {
    let hash = 2166136261;
    for (let index = 0; index < text.length; index++) hash = Math.imul(hash ^ text.charCodeAt(index), 16777619);
    return (hash >>> 0) / 2 ** 32;
}

export function loreTokenEstimate(text: string) {
    const ascii = text.match(/[\u0000-\u007f]/gu)?.length ?? 0;
    return Math.ceil(ascii / 4) + text.length - ascii;
}

interface Decision {
    entry: StoryEntry;
    index: number;
    title: string;
    reason: string;
    position: string;
    selected: boolean;
}
interface Candidate {
    decision: Decision;
    groups: string[];
    score: number;
}
const groupsFor = (entry: StoryEntry) => String(loreSetting(entry, 'group') ?? '')
    .split(',').map(group => group.trim()).filter(Boolean);

export function evaluateStoryLore(world: StoryWorld, history: StoryMessage[], initialSize: number, sources: Record<string, string> = {}) {
    const seed = history.at(-1)?.content.slice(-4096) ?? '';
    const byPriority = (a: Decision, b: Decision) => Number(!!b.entry.constant) - Number(!!a.entry.constant)
        || (b.entry.order ?? b.entry.insertion_order ?? 0) - (a.entry.order ?? a.entry.insertion_order ?? 0) || a.index - b.index;
    const decisions: Decision[] = world.entries.map((entry, index) => ({
        entry, index, title: entry.name || entry.comment || '第 ' + (index + 1) + ' 条',
        reason: '关键词未命中', position: positions[lorePosition(entry)] ?? '', selected: false,
    }));
    const ordered = [...decisions].sort(byPriority);
    const eligible = new Set(ordered);
    const selected: Decision[] = [];
    const groups = new Set<string>();
    let cost = 0;
    let length = initialSize;
    let extra = '';
    const recursionDepth = world.recursive_scanning ? Math.trunc(loreNumber(world.recursion_depth, 1, 8, 3)) : 0;
    const tokens = loreNumber(world.token_budget, 0, 8192, 8192);

    for (let level = 0; level <= recursionDepth; level++) {
        const candidates: Candidate[] = [];
        for (const decision of eligible) {
            const { entry, index } = decision;
            const dispose = (reason: string) => { decision.reason = reason; eligible.delete(decision); };
            if (entry.enabled === false || entry.disable) { dispose('已关闭'); continue; }
            if (!entry.content?.trim()) { dispose('无正文'); continue; }
            const delay = loreSetting(entry, 'delayUntilRecursion');
            if (level < (delay === true ? 1 : loreNumber(delay, 0, 8, 0))) { decision.reason = '等待递归层'; continue; }
            const depth = Math.trunc(loreNumber(loreSetting(entry, 'scanDepth'), 0, 64, loreNumber(world.scan_depth, 0, 64, 5)));
            const matchedSources = Object.entries(sources).filter(([key]) => loreSetting(entry, key) === true).map(([, text]) => text);
            const base = [...(depth ? history.slice(-depth).map(turn => turn.content) : []), ...matchedSources].join('\n').slice(-24_000);
            const text = loreSetting(entry, 'excludeRecursion') ? base : base + (extra ? '\n' + extra : '');
            const matches = (key: string) => keywordTest(key, text,
                loreSetting(entry, 'caseSensitive') === true, loreSetting(entry, 'matchWholeWords') === true);
            const primary = (entry.key ?? entry.keys ?? []).filter(matches).length;
            if (!entry.constant && !primary) continue;
            const second = entry.keysecondary ?? entry.secondary_keys ?? [];
            const logic = loreSetting(entry, 'selectiveLogic');
            const count = second.filter(matches).length;
            if (!entry.constant && entry.selective !== false && second.length) {
                const passed = logic === 1 ? count < second.length : logic === 2 ? !count
                    : logic === 3 ? count === second.length : count > 0;
                if (!passed) { decision.reason = '次关键词条件未满足'; continue; }
            }
            const probability = loreNumber(loreSetting(entry, 'probability'), 0, 100, 100);
            if (loreSetting(entry, 'useProbability') !== false && roll(seed + '|probability|' + index) * 100 >= probability) {
                dispose('未通过触发概率');
                continue;
            }
            candidates.push({ decision, groups: groupsFor(entry), score: primary + count });
        }
        if (!candidates.length) {
            if (level < recursionDepth && [...eligible].some(({ entry }) => Number(loreSetting(entry, 'delayUntilRecursion')) > level)) continue;
            break;
        }

        const winners = new Map<string, Candidate>();
        for (const group of new Set(candidates.flatMap(item => item.groups))) {
            if (groups.has(group)) continue;
            let options = candidates.filter(item => item.groups.includes(group));
            if (options.some(item => loreSetting(item.decision.entry, 'useGroupScoring'))) {
                const highest = Math.max(...options.map(item => item.score));
                options = options.filter(item => item.score === highest);
            }
            const override = options.find(item => loreSetting(item.decision.entry, 'groupOverride'));
            if (override) { winners.set(group, override); continue; }
            const weights = options.map(item => loreNumber(loreSetting(item.decision.entry, 'groupWeight'), 0, 10000, 100));
            let draw = roll(seed + '|group|' + group) * weights.reduce((total, weight) => total + weight, 0);
            const winner = options.find((_, index) => (draw -= weights[index] ?? 0) < 0) ?? options[0];
            if (winner) winners.set(group, winner);
        }
        const added: string[] = [];
        for (const candidate of candidates) {
            const { decision } = candidate;
            const { entry } = decision;
            eligible.delete(decision);
            if (candidate.groups.some(group => groups.has(group) || winners.get(group) !== candidate)) {
                decision.reason = '同组其他条目优先';
                continue;
            }
            const content = entry.content!.trim();
            const estimate = loreTokenEstimate(content);
            if (length + content.length > 24_000 || (!loreSetting(entry, 'ignoreBudget')
                    && (cost + estimate > tokens || (world.token_budget === undefined && length + content.length >= 7200)))) {
                decision.reason = '超出世界书预算';
                continue;
            }
            decision.selected = true;
            decision.reason = entry.constant ? '常驻' : level ? '递归触发' : '关键词命中';
            selected.push(decision);
            if (!loreSetting(entry, 'ignoreBudget')) cost += estimate;
            length += content.length;
            for (const group of candidate.groups) groups.add(group);
            if (!loreSetting(entry, 'preventRecursion')) added.push(content);
        }
        if (!added.length && ![...eligible].some(({ entry }) => Number(loreSetting(entry, 'delayUntilRecursion')) > level)) break;
        extra = (extra + '\n' + added.join('\n')).slice(-24_000);
    }
    const entries = selected.sort((a, b) => (a.entry.order ?? a.entry.insertion_order ?? 0)
        - (b.entry.order ?? b.entry.insertion_order ?? 0) || a.index - b.index).map(item => item.entry);
    return { entries, details: decisions.map(({ entry: _entry, ...details }) => details) };
}
