import { expect, it } from 'vitest';
import { blocksFor, historyBlocks, storyDisplayBlocks, storyMessages, storyLore, type StoryCard, type StoryMessage } from '../../src/worker/routes/story-format';
import { parseStoryPreset, storySampling } from '../../src/worker/routes/story-preset';

const card: StoryCard = { name: '测试角色', first_mes: '', description: '角色设定', mes_example: '示例对话' };
const history: StoryMessage[] = [{ role: 'user', content: '放下木剑拜师' }];

it('enforces secondary keywords and groups, follows recursion and respects insertion positions', () => {
    const world = { recursive_scanning: true, recursion_depth: 2, entries: [
        { keys: ['木剑'], secondary_keys: ['拜师', '上山'], content: '不应命中', extensions: { selectiveLogic: 3 } },
        { keys: ['木剑'], secondary_keys: ['拜师'], content: '青石牌位', insertion_order: 100,
            extensions: { selectiveLogic: 0, position: 0, group: 'path', group_override: true } },
        { keys: ['木剑'], content: '同组落选', extensions: { group: 'path' } },
        { key: ['青石牌位'], content: '递归细节', position: 5, delayUntilRecursion: 1 },
        { key: ['青石牌位'], content: '禁止递归', excludeRecursion: true },
        { key: ['木剑'], content: '概率为零', probability: 0 },
    ] };
    const outcome = storyLore(world, history, card);
    expect(outcome.entries.map(entry => entry.content)).toEqual(['递归细节', '青石牌位']);
    expect(outcome.details.map(entry => entry.reason)).toEqual([
        '次关键词条件未满足', '关键词命中', '同组其他条目优先', '递归触发', '关键词未命中', '未通过触发概率',
    ]);
    const [system] = storyMessages(card, world, history, '请续写');
    expect(system?.content.indexOf('青石牌位')).toBeLessThan(system!.content.indexOf('角色设定'));
    expect(system?.content.indexOf('递归细节')).toBeLessThan(system!.content.indexOf('示例对话'));
});

it('uses ordered preset prompts and parameters while applying the card main prompt override', () => {
    const preset = parseStoryPreset({ name: '试写', temperature: 0.25, top_p: 0.85, max_tokens: 500,
        prompts: [{ identifier: 'main', role: 'system', content: '预设开头' },
            { identifier: 'disabled', role: 'system', content: '无效提示' },
            { identifier: 'depth', role: 'assistant', content: '插入台词', injection_position: 1, injection_depth: 0 }],
        prompt_order: [{ order: [{ identifier: 'main', enabled: true }, { identifier: 'disabled', enabled: false },
            { identifier: 'depth', enabled: true }] }],
    });
    const messages = storyMessages({ ...card, system_prompt: '{{original}}，角色补充' }, [], history, '请续写', false, undefined, preset);
    expect(messages[0]?.content).toContain('预设开头，角色补充');
    expect(messages[0]?.content).not.toContain('无效提示');
    expect(messages.at(-2)).toEqual({ role: 'assistant', content: '插入台词' });
    expect(storySampling(preset, 768)).toEqual({ max_tokens: 500, temperature: 0.25, top_p: 0.85 });
});

it('transforms only explicitly enabled safe text and keeps the speaker and voice cues', () => {
    expect(storyDisplayBlocks([{ text: '木剑与陈皮', speaker: '苏清漪', voice_cue: '温和' }],
        { ...card, extensions: { regex_scripts: [
            { findRegex: '/木剑/gu', replaceString: '斩木剑', aita_display: true },
            { findRegex: '陈皮', replaceString: '<style />', aita_display: true },
            { findRegex: '陈皮', replaceString: '无效' },
        ] } })).toEqual([{ text: '斩木剑与陈皮', speaker: '苏清漪', voice_cue: '温和' }]);
});

it('keeps a reply on its own line if a model sends a malformed leading location label', () => {
    expect(blocksFor('<场景>缺少闭合\n「请先坐。」\n<状态>10|平静|来访</状态>', card.name, false))
        .toEqual([{ text: '请先坐。', speaker: card.name }]);
});

it('extracts speech embedded in stage directions without voicing the directions', () => {
    const line = '白洁：「先等等。」\n（她攥着文件夹，声音低了下来：「[轻声]请听我说完。」）（她放下文件夹。）';
    const parsed = blocksFor(line, '白洁', true);
    expect(parsed).toEqual([
        { speaker: '白洁', text: '先等等。' },
        { text: '（她攥着文件夹，声音低了下来）' },
        { speaker: '白洁', text: '请听我说完。', voice_cue: '轻声' },
        { text: '（她放下文件夹。）' },
    ]);
    expect(blocksFor('(他轻声问:“听见了吗？”)', '林川', false)[1]).toEqual({ speaker: '林川', text: '听见了吗？' });
    expect(blocksFor('（苏清漪：「好。」）', '苏清漪', false)).toEqual([{ speaker: '苏清漪', text: '好。' }]);
    for (const text of ['（她心想：「等等。」）', '（她收到短信：「到了。」）', '（你问：「谁？」）', '（她听见你说：「好。」）', '（纸上写着：「你好。」）']) {
        expect(blocksFor(text, '白洁', true)).toEqual([{ text }]);
    }
});

it('repairs unwrapped quotes only for unambiguous history and leaves the source intact', () => {
    const lines = [{ speaker: '林川', text: '等一下。' }, { text: '他放下“旧物”，声音很轻：「再见。」' }];
    expect(historyBlocks(lines)).toEqual([lines[0], { text: '他放下“旧物”，声音很轻' }, { speaker: '林川', text: '再见。' }]);
    expect(lines).toHaveLength(2);
    expect(blocksFor('听到雨声，她回头，声音很轻：「走吧。」', '白洁', true)[1]?.speaker).toBe('白洁');
    const mixed = [...lines, { speaker: '陈然', text: '好。' }];
    expect(historyBlocks(mixed)).toEqual(mixed);
    expect(blocksFor('她的声音很轻。「再见。」', '她', true)[1]?.text).toBe('再见。');
});

it('keeps one narration and two dialogue-action pairs with only speech voiced', async () => {
    const { storyReplyInstruction } = await import('../../src/worker/routes/story');
    for (const voice of [false, true]) {
        const prompt = storyReplyInstruction(card, { scenePolicy: 'inherit' }, [], undefined, undefined, voice);
        expect(prompt).toContain('紧接该句下一行写（动作）');
        expect(prompt.includes('[简短可听语气]')).toBe(voice);
        const cue = voice ? '[轻声]' : '';
        const blocks = blocksFor(`窗外下起了雨。\n「${cue}等等。」\n（她合上文件。）\n白洁：「${cue}一起走吗？」\n（她拿起伞。）`, '白洁', voice);
        expect(blocks.map(b => b.text)).toEqual(['窗外下起了雨。', '等等。', '（她合上文件。）', '一起走吗？', '（她拿起伞。）']);
        expect(blocks.filter(b => b.speaker).map(b => b.text)).toEqual(['等等。', '一起走吗？']);
    }
});
