import { HttpError } from '../http';

export interface StoryBlock { text: string; speaker?: string; voice_cue?: string }
export interface StoryMessage { role: 'system' | 'assistant' | 'user'; content: string }
export interface StoryCard {
    name: string;
    first_mes: string;
    description?: string;
    personality?: string;
    scenario?: string;
    system_prompt?: string;
    post_history_instructions?: string;
    extensions?: { world?: string };
}
export interface StoryEntry {
    order?: number;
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

export function fields(raw: string, tag: '场景' | '状态' | '选项'): string[] {
    const inside = new RegExp(`<${tag}>\\s*([^<>\\n]+?)\\s*</${tag}>`, 'u').exec(raw)?.[1];
    const values = inside?.split(/[|｜]/u).map(value => value.trim());
    if (values?.length !== 3 || values.some(value => !value)) {
        throw new HttpError(422, `回复缺少完整的${tag}。`);
    }
    return values;
}

export function parseTurn(raw: string, name: string, voice: boolean) {
    const scene = fields(raw, '场景');
    const [affinity, mood, thought] = fields(raw, '状态');
    const options = fields(raw, '选项');
    const blocks = blocksFor(raw, name, voice);
    if (!/^\d+$/u.test(affinity ?? '') || Number(affinity) > 100 || new Set(options).size !== 3 || !blocks.length) {
        throw new HttpError(422, '回复中的状态或行动选项不完整。');
    }
    return { scene, status: { affinity: Number(affinity), mood, thought }, options, blocks };
}

export function storyMessages(
    card: StoryCard, lore: StoryEntry[], history: StoryMessage[], instruction: string, separateTurn = false,
): StoryMessage[] {
    const recent = history.slice(-5).map(turn => turn.content).join('\n').toLowerCase();
    const info = [card.description, card.personality, card.scenario, card.system_prompt].filter(Boolean).join('\n\n');
    const selected: string[] = [];
    let size = info.length;
    for (const entry of lore.toSorted((a, b) => (a.order ?? 0) - (b.order ?? 0))) {
        const content = entry.content?.trim();
        if (!content || entry.disable || size + content.length >= 7200) continue;
        if (entry.constant || entry.key?.some(key => key && recent.includes(key.toLowerCase()))) {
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
