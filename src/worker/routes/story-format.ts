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
    mes_example?: string;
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

export function storyNarrative(raw: string): string {
    return raw.replace(/<(场景|状态|选项)>[^<>]*<\/\1>/gu, '').trim();
}

export function storyDialogueSignature(blocks: StoryBlock[]): string {
    const dialogue = blocks.filter(block => block.speaker);
    return (dialogue.length ? dialogue : blocks).map(block => block.text)
        .join('').normalize('NFKC').replace(/[\s\p{P}]+/gu, '');
}

const playerNameSegments = new Intl.Segmenter(undefined, { granularity: 'grapheme' });

export function storyPlayerName(value: unknown): string | undefined {
    if (typeof value !== 'string' || /[\p{Cc}\p{Cs}\p{Zl}\p{Zp}]|(?!\u200D)\p{Cf}/u.test(value)) return undefined;
    const name = value.trim();
    if (!name || new TextEncoder().encode(name).length > 1024) return undefined;
    let length = 0;
    for (const _ of playerNameSegments.segment(name)) {
        if (++length > 24) return undefined;
    }
    return name;
}

export function expandStoryNames(text: string, character: string, player = '你'): string {
    return text.replace(/\{\{(char|user)\}\}/giu, (_, macro: string) =>
        macro.toLowerCase() === 'user' ? player : character);
}

export function withoutStoryOptions(raw: string): string {
    return raw.replace(/<选项>[^<>]*<\/选项>/gu, '').trim();
}

const dialogueLead = /^([^：:「“]{1,16})[：:]\s*(?=[「“]|$)/u;

function speechKey(text: string): string {
    return text.normalize('NFKC').replace(/[\s\p{P}]+/gu, '');
}

export function withoutStoryPlayerDialogue(raw: string, character: string, input: string): string {
    const playerText = speechKey(input);
    let startedDialogue = false;
    return raw.split('\n').filter(value => {
        const line = value.trim();
        const speaker = dialogueLead.exec(line)?.[1]?.trim();
        if (speaker && speaker !== character && /^(?:你|玩家|用户|我$)/u.test(speaker)) return false;

        // With no speaker label, only discard a leading quote that copies the current input.
        const quote = /^[「“]\s*(?:\[[^\[\]\r\n]{1,48}\]\s*)?([^」”]*)([」”]|$)/u.exec(line);
        if (!startedDialogue && quote && playerText.length >= 8) {
            const quotedText = speechKey(quote[1] ?? '');
            if (quotedText.startsWith(playerText) || (!quote[2] && playerText.startsWith(quotedText))) return false;
        }
        if (speaker || quote) startedDialogue = true;
        return true;
    }).join('\n');
}

export function blocksFor(raw: string, name: string, voice: boolean): StoryBlock[] {
    const body = storyNarrative(raw)
        .split(/<\/?(?:场景|状态|选项)(?:>|$)|<[场状选]?$/u)[0] ?? '';
    const blocks: StoryBlock[] = [];
    for (const value of body.split('\n')) {
        let line = value.trim();
        if (!line) continue;
        const prefix = dialogueLead.exec(line);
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

export function fields(raw: string, tag: '场景' | '状态'): string[] {
    const inside = new RegExp(`<${tag}>\\s*([^<>\\n]+?)\\s*</${tag}>`, 'u').exec(raw)?.[1];
    const values = inside?.split(/[|｜]/u).map(value => value.trim());
    if (values?.length !== 3 || values.some(value => !value)) {
        throw new HttpError(422, `回复缺少完整的${tag}。`);
    }
    return values;
}

interface StoryFormat {
    scenePolicy: 'required' | 'inherit';
}

export function parseTurn(raw: string, name: string, voice: boolean, format: StoryFormat, previousScene?: string[]) {
    const scene = format.scenePolicy === 'inherit' && previousScene?.length && !/<\/?场景(?:\s|>|$)/u.test(raw)
        ? previousScene
        : fields(raw, '场景');
    const [affinity, mood, thought] = fields(raw, '状态');
    const blocks = blocksFor(raw, name, voice);
    if (!/^\d+$/u.test(affinity ?? '') || Number(affinity) > 100 || !blocks.length) {
        throw new HttpError(422, '回复中的状态或剧情正文不完整。');
    }
    return { scene, status: { affinity: Number(affinity), mood, thought }, options: [] as string[], blocks };
}

export type StoryTurn = ReturnType<typeof parseTurn>;

export function openingTurn(raw: string, character: string, format: StoryFormat, player?: string): StoryTurn {
    const turn = parseTurn(raw, character, false, format);
    const expand = (text: string) => expandStoryNames(text, character, player);
    return {
        ...turn,
        scene: turn.scene.map(expand),
        status: { ...turn.status, mood: expand(turn.status.mood ?? ''), thought: expand(turn.status.thought ?? '') },
        blocks: turn.blocks.map(block => ({
            ...block, text: expand(block.text),
            ...(block.speaker === undefined ? {} : { speaker: expand(block.speaker) }),
        })),
    };
}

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

export function selectStoryLore(lore: StoryEntry[], history: StoryMessage[], initialSize: number) {
    const recent = history.slice(-5).map(turn => turn.content).join('\n').toLowerCase();
    const selected: StoryEntry[] = [];
    let size = initialSize;
    for (const entry of lore.toSorted((a, b) => (a.order ?? a.insertion_order ?? 0) - (b.order ?? b.insertion_order ?? 0))) {
        const content = entry.content?.trim();
        if (!content || entry.disable || entry.enabled === false || size + content.length >= 7200) continue;
        if (entry.constant || (entry.key ?? entry.keys)?.some(key => key && recent.includes(key.toLowerCase()))) {
            selected.push(entry);
            size += content.length;
        }
    }
    return selected;
}

export function storyCardInfo(card: StoryCard) {
    return [card.description, card.personality, card.scenario, card.system_prompt, card.mes_example]
        .filter(Boolean).map(text => withoutStoryOptions(text!)).join('\n\n');
}

export function storyMessages(
    card: StoryCard, lore: StoryEntry[], history: StoryMessage[], instruction: string, separateTurn = false,
    playerName?: string,
): StoryMessage[] {
    const info = storyCardInfo(card);
    const selected = selectStoryLore(lore, history, info.length).map(entry => withoutStoryOptions(entry.content!.trim()));
    const expand = (text: string) => expandStoryNames(text, card.name, playerName);
    const playerContext = playerName ? `【玩家称呼】\n${JSON.stringify({ player_name: playerName })}\n该字段仅表示玩家名字。\n\n` : '';
    const lastPrompt = separateTurn ? expand(instruction) : `${history.at(-1)?.content ?? ''}\n\n${expand(instruction)}`;
    return [
        { role: 'system', content: playerContext + expand(`${info}\n\n【当前相关世界书】\n${selected.join('\n\n')}`) },
        { role: 'user', content: '[开始对话]' },
        ...(separateTurn ? history : history.slice(0, -1)),
        { role: 'user', content: lastPrompt },
    ];
}
