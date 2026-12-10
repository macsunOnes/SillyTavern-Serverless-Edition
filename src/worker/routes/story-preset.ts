import { HttpError } from '../http';
import type { StoryMessage } from './story-format';

interface PresetPrompt {
    identifier?: string;
    name?: string;
    role: StoryMessage['role'];
    content: string;
    enabled?: boolean;
    injection_position?: number;
    injection_depth?: number;
    injection_order?: number;
    marker?: boolean;
}
interface PresetOrder { character_id?: number; order: Array<{ identifier: string; enabled?: boolean }> }
export interface StoryPreset {
    name?: string;
    temperature?: number;
    top_p?: number;
    max_tokens?: number;
    context_tokens?: number;
    frequency_penalty?: number;
    presence_penalty?: number;
    prompts?: PresetPrompt[];
    prompt_order?: PresetOrder[];
}

function record(value: unknown, label: string): Record<string, unknown> {
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw new HttpError(422, label + '需为对象。');
    return value as Record<string, unknown>;
}
const range = {
    temperature: [0, 5], top_p: [0, 1], max_tokens: [64, 4096], context_tokens: [1024, 32768],
    frequency_penalty: [-2, 2], presence_penalty: [-2, 2],
} as const;

function text(value: unknown, label: string, limit: number) {
    if (typeof value !== 'string' || value.length > limit) throw new HttpError(422, label + '文字格式无效。');
    return value;
}

export function parseStoryPreset(source: unknown): StoryPreset | undefined {
    if (source === undefined) return undefined;
    const input = record(source, '对话预设');
    const preset: StoryPreset = {};
    if (input.name !== undefined) preset.name = text(input.name, '预设名', 120).trim();
    for (const key of Object.keys(range) as Array<keyof typeof range>) {
        const value = input[key];
        if (value === undefined) continue;
        const [min, max] = range[key];
        if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max
            || (key.endsWith('_tokens') && !Number.isInteger(value))) throw new HttpError(422, '预设参数范围无效：' + key);
        preset[key] = value;
    }
    if (preset.context_tokens && preset.max_tokens && preset.max_tokens >= preset.context_tokens) {
        throw new HttpError(422, '回复 token 上限必须小于上下文上限。');
    }
    if (input.prompts !== undefined) {
        if (!Array.isArray(input.prompts) || input.prompts.length > 64) throw new HttpError(422, '提示词需为不超过 64 条的数组。');
        preset.prompts = input.prompts.map(item => {
            const prompt = record(item, '提示词');
            const role = prompt.role ?? 'system';
            if (role !== 'system' && role !== 'assistant' && role !== 'user') throw new HttpError(422, '提示词的消息角色无效。');
            return { role, content: text(prompt.content ?? '', '提示词', 6000),
                ...(prompt.identifier !== undefined ? { identifier: text(prompt.identifier, '提示词 ID', 120) } : {}),
                ...(prompt.name !== undefined ? { name: text(prompt.name, '提示词名称', 120) } : {}),
                ...(typeof prompt.enabled === 'boolean' ? { enabled: prompt.enabled } : {}),
                ...(typeof prompt.marker === 'boolean' ? { marker: prompt.marker } : {}),
                ...(prompt.injection_position === 1 ? { injection_position: 1 } : {}),
                ...(Number.isInteger(prompt.injection_depth) ? { injection_depth: Math.min(64, Math.max(0, Number(prompt.injection_depth))) } : {}),
                ...(Number.isInteger(prompt.injection_order) ? { injection_order: Number(prompt.injection_order) } : {}),
            };
        });
        if (preset.prompts.reduce((length, prompt) => length + prompt.content.length, 0) > 12_000) {
            throw new HttpError(422, '提示词预设总长度超过上限。');
        }
    }
    if (input.prompt_order !== undefined) {
        if (!Array.isArray(input.prompt_order) || input.prompt_order.length > 40) throw new HttpError(422, '提示词顺序格式无效。');
        preset.prompt_order = input.prompt_order.map(item => {
            const group = record(item, '提示词顺序');
            if (!Array.isArray(group.order) || group.order.length > 64) throw new HttpError(422, '提示词顺序缺少有效条目。');
            return { ...(Number.isInteger(group.character_id) ? { character_id: Number(group.character_id) } : {}),
                order: group.order.map(item => {
                    const row = record(item, '提示词顺序条目');
                    return { identifier: text(row.identifier, '提示词 ID', 120),
                        ...(typeof row.enabled === 'boolean' ? { enabled: row.enabled } : {}) };
                }),
            };
        });
    }
    return preset;
}

export function resolvedPresetPrompts(preset?: StoryPreset) {
    const prompts = preset?.prompts ?? [];
    const order = preset?.prompt_order?.find(group => group.character_id === 100001)?.order
        ?? preset?.prompt_order?.[0]?.order;
    const usable = (prompt: PresetPrompt | undefined): prompt is PresetPrompt =>
        !!prompt && !prompt.marker && prompt.enabled !== false && !!prompt.content.trim();
    if (!order) return prompts.filter(usable);
    const byId = new Map(prompts.map(prompt => [prompt.identifier, prompt]));
    return order.filter(row => row.enabled !== false).map(row => byId.get(row.identifier)).filter(usable);
}

export function storySampling(preset: StoryPreset | undefined, defaultBudget: number) {
    return {
        max_tokens: preset?.max_tokens ?? defaultBudget,
        temperature: preset?.temperature ?? 0.4,
        ...(preset?.top_p === undefined ? {} : { top_p: preset.top_p }),
        ...(preset?.presence_penalty === undefined ? {} : { presence_penalty: preset.presence_penalty }),
        ...(preset?.frequency_penalty === undefined ? {} : { frequency_penalty: preset.frequency_penalty }),
    };
}
