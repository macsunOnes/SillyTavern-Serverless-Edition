import { HttpError } from '../http';
import { evaluateStoryLore, loreNumber, lorePosition, loreRole, loreSetting, loreTokenEstimate, storyPlainPattern,
    type StoryEntry, type StoryWorld } from './story-lore';
import { resolvedPresetPrompts, type StoryPreset } from './story-preset';
import type { StoryMedia } from './story-media';
export type { StoryEntry } from './story-lore';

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
    nickname?: string;
    creator_notes?: string;
    extensions?: {
        world?: string;
        aita_media?: StoryMedia;
        depth_prompt?: { prompt?: string; depth?: number; role?: number | string };
        regex_scripts?: Array<{ aita_display?: boolean; disabled?: boolean; findRegex?: string; replaceString?: string }>;
    };
}

export function storyNarrative(raw: string): string {
    return raw.replace(/<(场景|状态|选项)>[\s\S]*?<\/\1>/gu, '')
        .replace(/^[ \t]*<(?:场景|状态|选项)>[^\n]*\n/gmu, '').trim();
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
    return text.replace(/\{\{[ \t]*(char|user)[ \t]*\}\}/giu, (_, macro: string) =>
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

// Models sometimes put direct speech inside an action. Split only speech attributed
// to this character, before speaker detection, so previews, playback and archives agree.
function separateSpeech(body: string, name: string): string {
    if (!/[「“]/u.test(body)) return body;
    function attribute(raw: string) {
        const lead = raw.trim();
        if (lead === name) return true;
        // A prior sentence may describe listening. Attribute the final clause independently.
        const cue = lead.split(/[。！？；，]\s*(?=[她他](?!们))/u).at(-1) ?? lead;
        if (/(?:听见|听到|听着|看见|看到|想说|想问|写着|写道|屏幕|短信|消息|纸条|想起|心想|心里|默念|回忆|转述|上写|读到|[你您]的?声音|[你您](?:说|问|答))/u.test(cue)) return false;
        if (!cue.startsWith(name) && !/^[她他](?!们)/u.test(cue) && !/[她他]的?声音/u.test(cue)) return false;
        return /(?:声音|嗓音|语气|开口|说道?|问道?|答道?|低语|呢喃|耳语|轻声|嘀咕|喊道?|喃喃|低声道$)/u.test(cue);
    }
    return body.replace(/([（(])([^()（）「」\n]{1,300}?)[：:]\s*(「[^」\n]*」|“[^”\n]*”)\s*[）)]/gu,
        (whole, bracket: string, raw: string, quote: string) => {
            if (!attribute(raw)) return whole;
            const aside = raw.trim() === name ? '' : bracket + raw.trim() + (bracket === '（' ? '）' : ')');
            return '\n' + aside + '\n' + quote + '\n';
        }).replace(/^([^()（）「」\n]{1,300}?)([：:。])\s*(「[^」\n]*」|“[^”\n]*”)/gmu,
        (whole, raw: string, punctuation: string, quote: string) => {
            if (raw.trim() === name || !attribute(raw)) return whole;
            return raw.trim() + (punctuation === '。' ? '。' : '') + '\n' + quote;
        });
}

// Preserve the stored turn and its original audio indexes. Only normalize the
// text-only history projection when the turn has a single known speaker.
export function historyBlocks(blocks: StoryBlock[]): StoryBlock[] {
    const names = new Set(blocks.map(b => b.speaker).filter(Boolean));
    const name = names.size === 1 ? [...names][0] : undefined;
    return blocks.flatMap(block => {
        if (!name || block.speaker || separateSpeech(block.text, name) === block.text) return [block];
        return blocksFor(block.text, name, true);
    });
}

export function blocksFor(raw: string, name: string, voice: boolean): StoryBlock[] {
    const body = storyNarrative(raw)
        .split(/<\/?(?:场景|状态|选项)(?:>|$)|<[场状选]?$/u)[0] ?? '';
    const blocks: StoryBlock[] = [];
    for (const value of separateSpeech(body, name).split('\n')) {
        let line = value.trim();
        if (!line) continue;
        const prefix = /^[（(]/u.test(line) ? null : dialogueLead.exec(line);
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

// Some complete model replies use a bare > where the first or last metadata line needs a closing tag.
export function normalizeStoryReplyTags(raw: string): string {
    return raw
        .replace(/^(\s*<场景>)([^<>\r\n]+)>[ \t]*(?=\r?\n)/u, (line, opening: string, fields: string) =>
            completeStoryTagFields(fields) ? opening + fields + '</场景>' : line)
        .replace(/(^|\n)([ \t]*<状态>)([^<>\r\n]+)>[ \t]*(?=\s*$)/u, (line, boundary: string, opening: string, fields: string) =>
            completeStoryTagFields(fields) ? boundary + opening + fields + '</状态>' : line);
}

function completeStoryTagFields(body: string): boolean {
    const values = body.split(/[|｜]/u);
    return values.length === 3 && values.every(value => Boolean(value.trim()));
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

export interface StoryStatus {
    affinity: number;
    mood: string;
    thought: string;
}

function readStatus(raw: string): StoryStatus {
    const [affinity, mood, thought] = fields(raw, '状态');
    if (affinity === undefined || mood === undefined || thought === undefined
        || !/^\d+$/u.test(affinity) || Number(affinity) > 100) {
        throw new HttpError(422, '回复中的状态无效。');
    }
    return { affinity: Number(affinity), mood, thought };
}

export function parseTurn(raw: string, name: string, voice: boolean, format: StoryFormat,
    previousScene?: string[], previousStatus?: StoryStatus,
) {
    let scene: string[];
    try {
        scene = fields(raw, '场景');
    } catch (error) {
        if (!(error instanceof HttpError) || format.scenePolicy !== 'inherit' || !previousScene?.length) throw error;
        scene = previousScene;
    }
    let status: StoryStatus;
    try {
        status = readStatus(raw);
    } catch (error) {
        if (!(error instanceof HttpError) || !previousStatus) throw error;
        status = previousStatus;
    }
    const blocks = blocksFor(raw, name, voice);
    if (!blocks.length) throw new HttpError(422, '回复中的剧情正文不完整。');
    return { scene, status, options: [] as string[], blocks };
}

export type StoryTurn = ReturnType<typeof parseTurn>;

export function openingTurn(raw: string, character: string, format: StoryFormat, player?: string, nickname?: string): StoryTurn {
    return expandStoryTurn(parseTurn(raw, character, false, format), nickname?.trim() || character, player);
}

// Parse structure before inserting names: a name can contain quotes or a field delimiter.
function namedBlocks(blocks: StoryBlock[], expand: (value: string) => string): StoryBlock[] {
    return blocks.map(block => ({
        ...block, text: expand(block.text),
        ...(block.speaker === undefined ? {} : { speaker: expand(block.speaker) }),
    }));
}

// Some model replies lose a brace. Keep authored ST templates and player input unchanged.
function displayNames(text: string, character: string, player = '你') {
    return text.replace(/(?<!\{)(\{\{?)[ \t]*(char|user)[ \t]*(\}\}?)(?!\})/giu,
        (raw, left, key, right) => left.length !== right.length ? raw :
            key.toLowerCase() === 'user' ? player : character);
}

export function previewStoryBlocks(raw: string, card: StoryCard, input: string, voice: boolean, player?: string) {
    // Streaming deltas may stop partway through a macro. Wait for the closing braces.
    const complete = raw.replace(/\{(?:\{?[ \t]*(?:u(?:s(?:e(?:r)?)?)?|c(?:h(?:a(?:r)?)?)?)?[ \t]*\}?)?$/iu, '');
    const blocks = blocksFor(withoutStoryPlayerDialogue(complete, card.name, input), card.name, voice);
    return namedBlocks(blocks, text => displayNames(text, card.nickname?.trim() || card.name, player));
}

export function expandStoryTurn(turn: StoryTurn, character: string, player?: string): StoryTurn {
    const expand = (text: string) => displayNames(text, character, player);
    return {
        ...turn,
        scene: turn.scene.map(expand),
        status: { ...turn.status, mood: expand(turn.status.mood ?? ''), thought: expand(turn.status.thought ?? '') },
        blocks: namedBlocks(turn.blocks, expand),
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

export function storyDisplayBlocks(blocks: StoryBlock[], card: StoryCard): StoryBlock[] {
    const rules = (card.extensions?.regex_scripts ?? []).filter(rule =>
        rule.aita_display && !rule.disabled && typeof rule.findRegex === 'string'
        && typeof rule.replaceString === 'string' && !/[<>]/u.test(rule.replaceString)).slice(0, 24)
        .flatMap(rule => {
            const pattern = rule.findRegex!;
            const match = /^\/(.+)\/([a-z]*)$/u.exec(pattern);
            const regex = match ? storyPlainPattern(match[1]!, match[2]!) : storyPlainPattern(pattern, '');
            return regex ? [{ regex, replacement: rule.replaceString!.replace(/\{\{match\}\}/gu, () => '$&').slice(0, 200) }] : [];
        });
    if (!rules.length) return blocks;
    return blocks.map(block => ({ ...block, text: rules.reduce((text, rule) =>
        text.replace(rule.regex, rule.replacement).slice(0, 12_000), block.text) }));
}

export function selectStoryLore(lore: StoryEntry[], history: StoryMessage[], initialSize: number) {
    return evaluateStoryLore({ entries: lore }, history, initialSize).entries;
}

export function storyCardInfo(card: StoryCard) {
    return [card.description, card.personality, card.scenario, card.system_prompt, card.mes_example]
        .filter(Boolean).map(text => withoutStoryOptions(text!)).join('\n\n');
}

export function storyLore(world: StoryWorld, history: StoryMessage[], card: StoryCard) {
    return evaluateStoryLore(world, history, storyCardInfo(card).length, {
        matchCharacterDescription: card.description ?? '', matchCharacterPersonality: card.personality ?? '',
        matchScenario: card.scenario ?? '', matchCharacterDepthPrompt: card.extensions?.depth_prompt?.prompt ?? '',
        matchCreatorNotes: card.creator_notes ?? '',
    });
}

export function storyMessages(
    card: StoryCard, lore: StoryEntry[] | StoryWorld, history: StoryMessage[], instruction: string,
    separateTurn = false, playerName?: string, preset?: StoryPreset, memory = '', persona = '',
): StoryMessage[] {
    const world = Array.isArray(lore) ? { entries: lore } : lore;
    const selected = storyLore(world, history, card).entries;
    const expand = (text: string) => expandStoryNames(text.replace(/\{\{persona\}\}/giu, () => persona), card.nickname?.trim() || card.name, playerName);
    const loreText = (entry: StoryEntry) => withoutStoryOptions(entry.content!.trim());
    const at = (position: number) => selected.filter(entry => lorePosition(entry) === position).map(loreText).join('\n\n');
    const presetPrompts = resolvedPresetPrompts(preset);
    const defaultMain = presetPrompts.find(prompt => prompt.identifier === 'main')?.content ?? '';
    const main = card.system_prompt?.trim()
        ? card.system_prompt.replace(/\{\{original\}\}/giu, () => defaultMain)
        : defaultMain;
    const base = [card.description, card.personality, card.scenario, main].filter(Boolean)
        .map(text => withoutStoryOptions(text!)).join('\n\n');
    const fullName = playerName ? '【玩家称呼】\n' + JSON.stringify({ player_name: playerName }) + '\n该字段仅表示玩家名字。\n\n' : '';
    const systemPrompts: string[] = [];
    const depthMessages: Array<{ depth: number; message: StoryMessage }> = [];
    const beforeHistory: StoryMessage[] = [];
    for (const prompt of presetPrompts.filter(prompt => prompt.identifier !== 'main')) {
        if (prompt.injection_position === 1) {
            depthMessages.push({ depth: prompt.injection_depth ?? 4,
                message: { role: prompt.role, content: expand(prompt.content) } });
        } else if (prompt.role === 'system') systemPrompts.push(prompt.content);
        else beforeHistory.push({ role: prompt.role, content: expand(prompt.content) });
    }
    const note = card.extensions?.depth_prompt;
    const authoredNote = [at(2), note?.prompt, at(3)].filter(Boolean).join('\n\n');
    if (authoredNote) depthMessages.push({ depth: loreNumber(note?.depth, 0, 64, 4),
        message: { role: loreRole(note?.role), content: expand(authoredNote) } });
    for (const entry of selected.filter(value => lorePosition(value) === 4)) {
        depthMessages.push({ depth: loreNumber(loreSetting(entry, 'depth'), 0, 64, 4),
            message: { role: loreRole(loreSetting(entry, 'role')), content: expand(loreText(entry)) } });
    }
    const outlets = selected.filter(value => lorePosition(value) === 7);
    const expandOutlets = (text: string) => text.replace(/\{\{outlet::([^}]+)\}\}/gu, (_, name: string) =>
        outlets.filter(entry => loreSetting(entry, 'outletName') === name.trim()).map(loreText).join('\n\n'));
    const grounding = memory ? '\n【角色知情边界】玩家问起既往约定、数量、秘密或物件时，仅可从角色听过的对话中查证。回答回忆问题时暂停推进新情节，只用一句简短台词，逐字说出已知答案，保留数字。若是只有旁人听过或记录里没有答案，直接表示不知情，禁止猜答案、增添反转或编造出处。仍遵守场景与状态格式。' : '';
    const identity = persona ? '【本存档玩家身份】\n' + expandStoryNames(persona,card.name,playerName) + '\n此身份优先于示例中的扮演身份，示例不属于本档历史。\n\n' : '';
    const system = fullName + identity + expand(expandOutlets([...systemPrompts, at(0), base, at(5), withoutStoryOptions(card.mes_example ?? ''),
        at(6), '【当前相关世界书】\n' + at(1)].filter(Boolean).join('\n\n'))) + grounding;
    // Keep historical data literal and include it in the context budget.
    const input = history.at(-1)?.content ?? '';
    const rules = expand(instruction) + memory;
    const lastPrompt = separateTurn ? rules : memory
        ? rules + '\n【玩家本轮输入】' + input
        : input + '\n\n' + rules;
    let earlier = separateTurn ? [...history] : history.slice(0, -1);
    if (preset?.context_tokens) {
        let available = preset.context_tokens - (preset.max_tokens ?? 768) - loreTokenEstimate(system + lastPrompt);
        let start = earlier.length;
        while (start > 0) {
            available -= loreTokenEstimate(earlier[start - 1]!.content);
            if (available < 0) break;
            start--;
        }
        earlier = earlier.slice(start);
    }
    for (const { depth, message } of depthMessages) {
        earlier.splice(Math.max(0, earlier.length - depth), 0, message);
    }
    return [
        { role: 'system', content: system },
        { role: 'user', content: '[开始对话]' },
        ...beforeHistory,
        ...earlier,
        { role: 'user', content: lastPrompt },
    ];
}
