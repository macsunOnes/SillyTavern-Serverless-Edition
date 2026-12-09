import { HttpError } from '../http';

export interface StoryBlock { text: string; speaker?: string; voice_cue?: string }
export interface StoryMessage { role: 'system' | 'assistant' | 'user'; content: string }
export interface StoryCard {
    name: string;
    first_mes: string;
    alternate_greetings?: string[];
    character_book?: { entries?: StoryEntry[] };
    description?: string;
    personality?: string;
    scenario?: string;
    system_prompt?: string;
    post_history_instructions?: string;
    extensions?: { world?: string };
}
export interface StoryEntry {
    order?: number;
    insertion_order?: number;
    keys?: string[];
    enabled?: boolean;
    constant?: boolean;
    disable?: boolean;
    key?: string[];
    content?: string;
}

export function blocksFor(raw: string, name: string, voice: boolean): StoryBlock[] {
    const body = raw.replace(/<(场景|状态|选项)>[^<>]*<\/\1>/gu, '')
        .split(/<\/?(?:场景|状态|选项)(?:>|$)|<[场状选]?$/u)[0] ?? '';
    const blocks: StoryBlock[] = [];
    for (const value of body.split('\n')) {
        let line = value.trim();
        if (!line) continue;
        const prefix = /^([^：:「“]{1,16})[：:]\s*(?=[「“]|$)/u.exec(line);
        const speaker = prefix?.[1]?.trim() || (/^[「“]/u.test(line) ? name : '');
        if (!speaker) {
            blocks.push({ text: line });
            continue;
        }
        if (prefix) line = line.slice(prefix[0].length);
        let cursor = 0;
        for (const match of line.matchAll(/[「“]([^」”]*)(?:[」”]|$)/gu)) {
            const aside = line.slice(cursor, match.index).trim();
            if (aside) blocks.push({ text: aside });
            let text = match[1]?.trim() ?? '';
            const cue = voice ? /^\[([^\[\]\r\n]{1,48})\]\s*/u.exec(text) : null;
            if (cue) text = text.slice(cue[0].length);
            else if (voice && text.startsWith('[') && !text.includes(']')) text = '';
            if (text) blocks.push(cue ? { speaker, text, voice_cue: cue[1]?.trim() ?? '' } : { speaker, text });
            cursor = match.index + match[0].length;
        }
        const tail = line.slice(cursor).trim();
        if (tail) blocks.push({ text: tail });
    }
    return blocks;
}

export function fields(raw: string, tag: '场景' | '状态' | '选项', count = 3): string[] {
    const inside = new RegExp(`<${tag}>\\s*([^<>\\n]+?)\\s*</${tag}>`, 'u').exec(raw)?.[1];
    const values = inside?.split(/[|｜]/u).map(value => value.trim());
    if (values?.length !== count || values.some(value => !value)) {
        throw new HttpError(422, `回复缺少完整的${tag}。`);
    }
    return values;
}

export interface StoryStatusField {
    key: string;
    label: string;
    type: 'integer' | 'text';
    layout: 'summary' | 'detail';
    min?: number;
    max?: number;
    maxLength?: number;
}

export interface StoryFormat {
    scenePolicy: 'required' | 'inherit';
    optionLength: number;
    optionCount: number;
    statusFields: StoryStatusField[];
}

export const defaultStatusFields: StoryStatusField[] = [
    { key: 'affinity', label: '好感', type: 'integer', layout: 'summary', min: 0, max: 100 },
    { key: 'mood', label: '心情', type: 'text', layout: 'summary' },
    { key: 'thought', label: '心声', type: 'text', layout: 'detail' },
];

export function statusItems(values: unknown[], format: StoryFormat) {
    return format.statusFields.map(({ min, max, maxLength, ...field }, index) => {
        const input = values[index];
        const value = field.type === 'integer' ? Number(input) : input;
        if (field.type === 'integer'
            ? !/^-?\d+$/u.test(String(input)) || !Number.isSafeInteger(value)
                || Number(value) < (min ?? 0) || Number(value) > (max ?? 100)
            : typeof value !== 'string' || !value.length || (maxLength !== undefined && value.length > maxLength)) {
            throw new HttpError(422, `回复中的${field.label}不符合角色配置。`);
        }
        return { ...field, value };
    });
}

export function parseTurn(raw: string, name: string, voice: boolean, format: StoryFormat, previousScene?: string[]) {
    const scene = format.scenePolicy === 'inherit' && previousScene?.length && !/<\/?场景(?:\s|>|$)/u.test(raw)
        ? previousScene
        : fields(raw, '场景');
    const values = fields(raw, '状态', format.statusFields.length);
    const status_items = statusItems(values, format);
    const options = format.optionCount ? fields(raw, '选项', format.optionCount) : [];
    const blocks = blocksFor(raw, name, voice);
    if (new Set(options).size !== format.optionCount || options.some(option => option.length > format.optionLength) || !blocks.length) {
        throw new HttpError(422, '回复中的正文或行动选项不完整。');
    }
    // Existing builds use the original three fields. Only send this view for that layout.
    const [affinity, mood, thought] = status_items.map(item => item.value);
    const legacy = format.statusFields.map(item => item.key).join('|') === 'affinity|mood|thought';
    return { scene, ...(legacy ? { status: { affinity, mood, thought } } : {}), status_items, options, blocks };
}

export type StoryTurn = ReturnType<typeof parseTurn>;

export function actionSet(options: string[], id: string) {
    return { action_set_id: id, items: options.map((label, index) => ({ action_id: String(index), kind: 'choice', label })) };
}

export function clientTurn(turn: StoryTurn, actionSetId: string) {
    return { ...turn, schema_version: 1, actions: actionSet(turn.options, actionSetId),
        blocks: turn.blocks.map((block, index, blocks) => ({ ...block, block_id: String(index),
            kind: block.speaker ? 'dialogue' : index > 0 && blocks[index - 1]?.speaker && /^[（(]/u.test(block.text)
                ? 'reaction' : 'narration',
        })) };
}

export function storyMessages(
    card: StoryCard, lore: StoryEntry[], history: StoryMessage[], instruction: string, separateTurn = false,
): StoryMessage[] {
    const recent = history.slice(-5).map(turn => turn.content).join('\n').toLowerCase();
    const info = [card.description, card.personality, card.scenario, card.system_prompt].filter(Boolean).join('\n\n');
    const selected: string[] = [];
    let size = info.length;
    for (const entry of lore.toSorted((a, b) => (a.order ?? a.insertion_order ?? 0) - (b.order ?? b.insertion_order ?? 0))) {
        const content = entry.content?.trim();
        if (!content || entry.disable || entry.enabled === false || size + content.length >= 7200) continue;
        if (entry.constant || (entry.key ?? entry.keys)?.some(key => key && recent.includes(key.toLowerCase()))) {
            selected.push(content);
            size += content.length;
        }
    }
    const expand = (text: string) => text.replaceAll('{{char}}', () => card.name).replaceAll('{{user}}', '你');
    const lastPrompt = separateTurn ? instruction : `${history.at(-1)?.content}\n\n${instruction}`;
    return [
        { role: 'system', content: expand(`${info}\n\n【当前相关世界书】\n${selected.join('\n\n')}`) },
        { role: 'user', content: '[开始对话]' },
        ...(separateTurn ? history : history.slice(0, -1)),
        { role: 'user', content: expand(lastPrompt) },
    ];
}
