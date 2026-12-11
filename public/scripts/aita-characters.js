import { readPngCard } from './character-card-png.js';

const $ = id => document.getElementById(id);
const root = '/api/aita-content';
const cardFields = {
    name: 'name', description: 'description', personality: 'personality', scenario: 'scenario', 'mes-example': 'mes_example',
    creator: 'creator', 'character-version': 'character_version', 'creator-notes': 'creator_notes', nickname: 'nickname',
    'system-prompt': 'system_prompt', 'post-history': 'post_history_instructions',
};
const presetFields = {
    'preset-temperature': 'temperature', 'preset-top-p': 'top_p', 'preset-max': 'max_tokens',
    'preset-context': 'context_tokens', 'preset-frequency': 'frequency_penalty', 'preset-presence': 'presence_penalty',
};
const entryFields = [
    ['position', 'position', '插入位置', 'position'],
    ['selectiveLogic', 'selectiveLogic', '次关键词逻辑', 'selective'],
    ['displayIndex', 'display_index', '展示排序', 'number'],
    ['depth', 'depth', '对话深度', 'number'], ['role', 'role', '消息角色', 'role'],
    ['outletName', 'outlet_name', '出口名称', 'text'], ['scanDepth', 'scan_depth', '扫描消息数', 'number'],
    ['caseSensitive', 'case_sensitive', '区分大小写', 'boolean'],
    ['matchWholeWords', 'match_whole_words', '匹配整词', 'boolean'],
    ['probability', 'probability', '触发概率（%）', 'number'],
    ['useProbability', 'useProbability', '使用概率', 'boolean'],
    ['group', 'group', '互斥组', 'text'], ['groupWeight', 'group_weight', '组权重', 'number'],
    ['groupOverride', 'group_override', '组优先级覆盖', 'boolean'],
    ['useGroupScoring', 'use_group_scoring', '组评分', 'boolean'],
    ['excludeRecursion', 'exclude_recursion', '禁止被递归触发', 'boolean'],
    ['preventRecursion', 'prevent_recursion', '禁止继续递归', 'boolean'],
    ['delayUntilRecursion', 'delay_until_recursion', '延迟至递归层（0 关闭）', 'number'],
    ['ignoreBudget', 'ignore_budget', '忽略书级预算', 'boolean'],
    ['sticky', 'sticky', '粘滞时长（保留）', 'number'], ['cooldown', 'cooldown', '冷却时长（保留）', 'number'],
    ['delay', 'delay', '初始延迟（保留）', 'number'], ['vectorized', 'vectorized', '向量检索（保留）', 'boolean'],
    ['automationId', 'automation_id', '自动化 ID（保留）', 'text'],
    ['matchCharacterDescription', 'match_character_description', '匹配角色描述', 'boolean'],
    ['matchCharacterPersonality', 'match_character_personality', '匹配角色性格', 'boolean'],
    ['matchScenario', 'match_scenario', '匹配故事背景', 'boolean'],
    ['matchCharacterDepthPrompt', 'match_character_depth_prompt', '匹配角色备注', 'boolean'],
    ['matchCreatorNotes', 'match_creator_notes', '匹配作者备注', 'boolean'],
    ['matchPersonaDescription', 'match_persona_description', '匹配用户人设（保留）', 'boolean'],
];
let draft;
let revision = 0;
let activeRelease = null;
let canPublish = false;
let requestInFlight = false;
let releases = [];
let unsaved = false;
let voiceURL;
let regexWorkerSource;
let selectedOpening = 0;
let selectedEntry = 0;
let selectedRule = 0;
let selectedPrompt = 0;
let choicesSettings;

const list = input => input.split('\n').map(value => value.trim()).filter(Boolean);
const pretty = value => value === undefined ? '' : JSON.stringify(value, null, 2);
const optionalNumber = input => input.value === '' ? undefined : Number(input.value);
const extensions = () => draft.card.data.extensions ??= {};
const regexRules = () => extensions().regex_scripts ??= [];
const embeddedEntry = entry => 'keys' in entry || 'insertion_order' in entry;
const entrySetting = (entry, camel, snake) => entry[camel] ?? entry[snake] ?? entry.extensions?.[snake];
function setEntrySetting(entry, camel, snake, value) {
    if (embeddedEntry(entry)) {
        delete entry[camel];
        delete entry[snake];
        (entry.extensions ??= {})[snake] = value;
    } else {
        entry[camel] = value;
        if (entry.extensions && snake in entry.extensions) entry.extensions[snake] = value;
    }
}

function arrayFromInput(id) {
    const value = $(id).value.trim();
    if (!value) return undefined;
    try {
        const result = JSON.parse(value);
        if (Array.isArray(result)) return result;
    } catch { /* Report the field name below. */ }
    throw new Error($(id).parentElement.firstChild.textContent.trim() + '需要一个 JSON 数组。');
}


async function api(path, body, method = body === undefined ? 'GET' : 'POST', headers = {}) {
    const raw = body instanceof Blob;
    const response = await fetch(root + path, {
        method,
        headers: { ...(raw ? {} : { 'content-type': 'application/json' }), ...headers },
        ...(body === undefined ? {} : { body: raw ? body : JSON.stringify(body) }),
    });
    const result = await response.json();
    if (!response.ok) {
        if (result.openings) renderPreview(result);
        throw new Error(result.error ?? '操作失败');
    }
    return result;
}

function loadFields() {
    const invalid = [...$('entries').querySelectorAll('textarea:invalid')][0];
    if (invalid) throw new Error('有一条世界书的原始 JSON 格式有误。');
    const groupOpenings = arrayFromInput('group-openings');
    if (groupOpenings?.some(value => typeof value !== 'string')) throw new Error('群聊开场需为文字列表。');
    const preset = {
        name: $('preset-name').value.trim(),
        prompts: arrayFromInput('preset-prompts'), prompt_order: arrayFromInput('preset-order'),
    };
    for (const [id, key] of Object.entries(presetFields)) preset[key] = optionalNumber($(id));
    for (const [input, field] of Object.entries(cardFields)) {
        if ($(input).value || field in draft.card.data) draft.card.data[field] = $(input).value;
    }
    draft.card.data.tags = list($('tags').value);
    if (groupOpenings !== undefined || 'group_only_greetings' in draft.card.data) {
        draft.card.data.group_only_greetings = groupOpenings ?? [];
    }
    if ($('depth-prompt').value || extensions().depth_prompt) {
        extensions().depth_prompt = { ...extensions().depth_prompt, prompt: $('depth-prompt').value,
            depth: optionalNumber($('depth-prompt-depth')) ?? 4, role: Number($('depth-prompt-role').value) };
    }
    draft.subtitle = $('subtitle').value;
    draft.scenePolicy = $('scene-policy').value;
    draft.optionLength = Number($('option-length').value);
    draft.provenance = { author: $('author').value, source: $('origin').value, license: $('license').value };
    draft.world.name = $('world-name').value;
    draft.world.description = $('world-description').value;
    draft.world.scan_depth = optionalNumber($('world-scan'));
    draft.world.token_budget = optionalNumber($('world-budget'));
    draft.world.recursive_scanning = $('world-recursion').checked;
    draft.world.recursion_depth = optionalNumber($('world-recursion-depth'));
    draft.preset = Object.values(preset).some(value => value !== undefined && value !== '') ? preset : undefined;
    draft.voice = $('voice-id').value.trim() || undefined;
}

function create(tag, text, action) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (action) node.addEventListener('click', action);
    return node;
}

function editable(label, control, value, save) {
    const wrap = create('label', label);
    const field = create(control);
    field.value = value ?? '';
    if (control === 'textarea') field.rows = 3;
    field.addEventListener('input', () => save(field.value));
    wrap.append(field);
    return wrap;
}

function selectRecords(root, entries, selected, change, empty) {
    root.replaceChildren();
    if (!entries.length) {
        const message = create('p', empty);
        message.className = 'field-note';
        root.append(message);
        return null;
    }
    const list = create('div');
    list.className = 'record-list';
    for (const entry of entries) {
        const button = create('button', entry.title, () => { if (entry.index !== selected) change(entry.index); });
        button.type = 'button';
        button.dataset.index = entry.index;
        button.setAttribute('aria-pressed', String(entry.index === selected));
        list.append(button);
    }
    const panel = create('section');
    panel.className = 'record-editor';
    root.append(list, panel);
    list.querySelector('[aria-pressed=true]')?.scrollIntoView({ block: 'nearest', inline: 'nearest', container: 'nearest' });
    return panel;
}

function appendOpenings() {
    const { data } = draft.card;
    const greetings = [data.first_mes, ...data.alternate_greetings];
    const selected = $('opening-picker').value || '0';
    const rows = greetings.map((_, index) => ({ index, title: index === 0 ? '默认开场' : '备用开场 ' + index }));
    $('opening-picker').replaceChildren(...rows.map(row => {
        const option = create('option', row.title);
        option.value = row.index;
        return option;
    }));
    $('opening-picker').value = Number(selected) < greetings.length ? selected : '0';
    selectedOpening = Math.min(selectedOpening, greetings.length - 1);
    const index = selectedOpening;
    const panel = selectRecords($('openings'), rows, index, next => { selectedOpening = next; appendOpenings(); });
    const box = editable('正文', 'textarea', greetings[index], value => {
        if (index === 0) data.first_mes = value;
        else data.alternate_greetings[index - 1] = value;
    });
    box.querySelector('textarea').rows = 5;
    panel.append(create('h4', rows[index].title), box);
    if (index !== 0) {
        const move = offset => {
            const before = index - 1;
            const after = before + offset;
            [data.alternate_greetings[before], data.alternate_greetings[after]] =
                [data.alternate_greetings[after], data.alternate_greetings[before]];
            unsaved = true;
            selectedOpening += offset;
            appendOpenings();
        };
        const buttons = create('div');
        buttons.className = 'actions';
        const up = create('button', '上移', () => move(-1));
        const down = create('button', '下移', () => move(1));
        up.disabled = index === 1;
        down.disabled = index === greetings.length - 1;
        buttons.append(up, down, create('button', '设为默认', () => {
            [data.first_mes, data.alternate_greetings[index - 1]] = [data.alternate_greetings[index - 1], data.first_mes];
            selectedOpening = 0;
            unsaved = true;
            appendOpenings();
        }), create('button', '移除', () => {
            data.alternate_greetings.splice(index - 1, 1);
            unsaved = true;
            appendOpenings();
        }));
        panel.append(buttons);
    }
    updateSummary();
}

function check(label, value, update) {
    const wrap = create('label', label);
    wrap.className = 'checkbox-label';
    const field = create('input');
    field.type = 'checkbox';
    field.checked = value;
    field.onchange = () => { update(field.checked); unsaved = true; };
    wrap.prepend(field);
    return wrap;
}

const selectors = {
    position: [['0', '角色定义前'], ['1', '角色定义后'], ['2', '角色备注前'], ['3', '角色备注后'],
        ['4', '指定对话深度'], ['5', '示例对话前'], ['6', '示例对话后'], ['7', '命名出口']],
    selective: [['0', 'AND ANY'], ['3', 'AND ALL'], ['1', 'NOT ALL'], ['2', 'NOT ANY']],
    role: [['0', '系统'], ['1', '用户'], ['2', '助手']],
    boolean: [['true', '是'], ['false', '否']],
};

function entryControl(entry, [camel, snake, label, type]) {
    const wrap = create('label', label);
    const values = selectors[type];
    const field = create(values ? 'select' : 'input');
    if (values) {
        for (const [key, caption] of [['', '默认'], ...values]) {
            const option = create('option', caption);
            option.value = key;
            field.append(option);
        }
    } else field.type = type;
    let value = entrySetting(entry, camel, snake);
    if (type === 'position') value = value === 'before_char' ? 0 : value === 'after_char' ? 1 : value;
    if (camel === 'delayUntilRecursion' && typeof value === 'boolean') value = Number(value);
    field.value = value ?? '';
    field.oninput = () => {
        let next = field.value;
        if (next === '') next = null;
        else if (type === 'boolean') next = next === 'true';
        else if (type !== 'text') next = Number(next);
        setEntrySetting(entry, camel, snake, next);
    };
    wrap.append(field);
    return wrap;
}

function appendEntries() {
    const query = $('world-search').value.trim().toLowerCase();
    const rows = draft.world.entries.map((entry, index) => ({
        entry, index, title: entry.name || entry.comment || '第 ' + (index + 1) + ' 条',
    })).filter(({ entry, title }) => [title, ...(entry.key ?? entry.keys ?? []), ...(entry.keysecondary ?? entry.secondary_keys ?? [])]
        .join(' ').toLowerCase().includes(query))
        .sort((a, b) => (entrySetting(a.entry, 'displayIndex', 'display_index') ?? a.index)
            - (entrySetting(b.entry, 'displayIndex', 'display_index') ?? b.index));
    const record = rows.find(item => item.index === selectedEntry) ?? rows[0];
    if (record) selectedEntry = record.index;
    const panel = selectRecords($('entries'), rows, selectedEntry, next => {
        const invalid = $('entries').querySelector('textarea:invalid');
        if (invalid) { invalid.reportValidity(); return; }
        selectedEntry = next;
        appendEntries();
    }, query ? '没有符合条件的条目。' : '还没有世界书条目。');
    updateSummary();
    if (!panel) return;
    const { entry, index, title } = record;
    const keyField = embeddedEntry(entry) ? 'keys' : 'key';
    const secondary = embeddedEntry(entry) ? 'secondary_keys' : 'keysecondary';
    const flags = create('div');
    flags.append(
        check('启用', entry.enabled !== false && !entry.disable, checked => { entry.enabled = checked; entry.disable = !checked; }),
        check('常驻', entry.constant === true, checked => { entry.constant = checked; }),
        check('使用次关键词', entry.selective !== false, checked => { entry.selective = checked; }),
    );
    const titleField = editable('条目名称', 'input', title, value => {
        entry.comment = value;
        if ('name' in entry) entry.name = value;
        $('entries').querySelector('.record-list [aria-pressed=true]').textContent = value || title;
    });
    const advanced = create('section');
    advanced.className = 'compatibility-fields field-section';
    const options = create('div');
    options.className = 'fields four';
    options.append(...entryFields.map(field => entryControl(entry, field)));
    const json = editable('原始扩展 JSON（含高级兼容字段）', 'textarea', pretty(entry.extensions), () => {});
    const jsonField = json.querySelector('textarea');
    jsonField.rows = 2;
    jsonField.oninput = () => {
        try {
            const edited = JSON.parse(jsonField.value || '{}');
            if (!edited || typeof edited !== 'object' || Array.isArray(edited)) throw new Error();
            entry.extensions = edited;
            jsonField.setCustomValidity('');
        } catch { jsonField.setCustomValidity('扩展 JSON 需为对象。'); }
    };
    for (const control of options.querySelectorAll('input, select')) {
        control.addEventListener('input', () => {
            if (jsonField.validity.valid) jsonField.value = pretty(entry.extensions);
        });
    }
    advanced.append(create('h4', '激活与插入设置'), options, json);
    const orderKey = embeddedEntry(entry) ? 'insertion_order' : 'order';
    const order = editable('插入优先级', 'input', entry[orderKey] ?? 0, value => { entry[orderKey] = Number(value) || 0; });
    order.querySelector('input').type = 'number';
    const keywords = create('div');
    keywords.className = 'fields two';
    keywords.append(
        editable('主关键词（每行一个）', 'textarea', (entry[keyField] ?? []).join('\n'), value => { entry[keyField] = list(value); }),
        editable('次关键词（每行一个）', 'textarea', (entry[secondary] ?? []).join('\n'), value => { entry[secondary] = list(value); }),
    );
    panel.append(titleField, flags, keywords,
        editable('条目正文', 'textarea', entry.content, value => { entry.content = value; }), order, advanced,
        create('button', '移除条目', () => { draft.world.entries.splice(index, 1); unsaved = true; appendEntries(); }));
}

async function runRegex(rule, input) {
    if (!regexWorkerSource) {
        const response = await fetch('/scripts/aita-regex-preview.js');
        if (!response.ok) throw new Error('无法载入正则测试器。');
        regexWorkerSource = new Blob([await response.text()], { type: 'text/javascript' });
    }
    return new Promise((resolve, reject) => {
        const url = URL.createObjectURL(regexWorkerSource);
        const worker = new Worker(url);
        const finish = () => { clearTimeout(timeout); worker.terminate(); URL.revokeObjectURL(url); };
        const timeout = setTimeout(() => { finish(); reject(new Error('规则执行超时。')); }, 500);
        worker.onmessage = ({ data }) => {
            finish();
            if (data.error) reject(new Error(data.error));
            else resolve(data.output);
        };
        worker.onerror = () => { finish(); reject(new Error('无法启动正则测试。')); };
        worker.postMessage({ pattern: rule.findRegex ?? '', replacement: rule.replaceString ?? '', input, trimStrings: rule.trimStrings });
    });
}

function appendRules() {
    const rules = regexRules();
    selectedRule = Math.max(0, Math.min(selectedRule, rules.length - 1));
    const index = selectedRule;
    const panel = selectRecords($('rules'), rules.map((rule, index) => ({ index, title: rule.scriptName || '新规则' })),
        index, next => { selectedRule = next; appendRules(); }, '还没有角色正则。');
    updateSummary();
    if (!panel) return;
    const rule = rules[index];
    const move = offset => {
        [rules[index], rules[index + offset]] = [rules[index + offset], rules[index]];
        selectedRule += offset;
        unsaved = true;
        appendRules();
    };
    const sample = editable('测试输入', 'textarea', '', () => {});
    sample.querySelector('textarea').addEventListener('input', event => event.stopPropagation());
    const result = create('pre');
    result.setAttribute('aria-live', 'polite');
    const test = create('button', '测试规则', async () => {
        test.disabled = true;
        try { result.textContent = await runRegex(rule, sample.querySelector('textarea').value); }
        catch (error) { result.textContent = error.message; }
        finally { test.disabled = false; }
    });
    test.id = 'test-regex';
    const up = create('button', '上移', () => move(-1)); up.disabled = index === 0;
    const down = create('button', '下移', () => move(1)); down.disabled = index === rules.length - 1;
    const buttons = create('div'); buttons.className = 'actions';
    buttons.append(up, down, create('button', '移除规则', () => { rules.splice(index, 1); unsaved = true; appendRules(); }));
    const flags = create('div');
    flags.append(...[['启用', 'disabled', true], ['仅显示', 'markdownOnly'], ['仅送模', 'promptOnly'], ['编辑时运行', 'runOnEdit'],
        ['在 aita 正文使用有限文本规则', 'aita_display']]
        .map(([title, key, invert]) => check(title, invert ? !rule[key] : !!rule[key], value => { rule[key] = invert ? !value : value; })));
    const placement = Array.isArray(rule.placement) ? rule.placement : [];
    const textFields = create('div');
    textFields.className = 'fields two';
    textFields.append(editable('查找正则', 'textarea', rule.findRegex, value => { rule.findRegex = value; }),
        editable('替换内容', 'textarea', rule.replaceString, value => { rule.replaceString = value; }));
    textFields.querySelectorAll('textarea')[0].id = 'regex-pattern';
    textFields.querySelectorAll('textarea')[1].id = 'regex-replace';
    sample.querySelector('textarea').id = 'regex-input';
    const options = create('div');
    options.className = 'fields four';
    options.append(editable('ST 应用位置编号', 'input', placement.join(', '), value => {
        rule.placement = value.split(',').map(item => item.trim()).filter(item => /^\d+$/.test(item)).map(Number);
    }), ...[['最小深度', 'minDepth'], ['最大深度', 'maxDepth'], ['查找宏模式', 'substituteRegex']].map(([title, key]) =>
        editable(title, 'input', rule[key], value => { rule[key] = value === '' ? null : Number(value); })));
    const name = editable('规则名称', 'input', rule.scriptName, value => {
        rule.scriptName = value;
        $('rules').querySelector('.record-list [aria-pressed=true]').textContent = value || '新规则';
    });
    name.querySelector('input').id = 'regex-name';
    panel.append(name, flags, textFields,
        editable('裁掉文字（每行一个）', 'textarea', (rule.trimStrings ?? []).join('\n'), value => { rule.trimStrings = list(value); }),
        options, sample, test, result, buttons);
}

function updateSummary() {
    $('preview-name').textContent = $('name').value.trim() || '新角色';
    $('preview-description').textContent = $('subtitle').value.trim();
    $('world-count').textContent = draft.world.entries.length;
    $('regex-count').textContent = regexRules().length;
    $('preview-count').textContent = `开场 ${1 + draft.card.data.alternate_greetings.length} · 世界书 ${draft.world.entries.length} 条`;
}

function refreshLabels() {
    updateSummary();
    $('role-name').textContent = $('name').value || '新角色';
    $('revision').textContent = revision ? `草稿修订 ${revision}` : '未保存';
    $('publish').disabled = !canPublish || !revision || requestInFlight;
}

function render() {
    for (const [input, field] of Object.entries(cardFields)) $(input).value = draft.card.data[field] ?? '';
    $('subtitle').value = draft.subtitle;
    $('scene-policy').value = draft.scenePolicy;
    $('option-length').value = draft.optionLength;
    $('world-name').value = draft.world.name ?? '';
    $('world-description').value = draft.world.description ?? '';
    $('world-scan').value = draft.world.scan_depth ?? '';
    $('world-budget').value = draft.world.token_budget ?? '';
    $('world-recursion').checked = !!draft.world.recursive_scanning;
    $('world-recursion-depth').value = draft.world.recursion_depth ?? '';
    $('world-search').value = '';
    $('world-source').textContent = '当前书源 · ' + (draft.world.sourceName
        ?? (draft.card.data.character_book ? '卡内世界书' : '工作台条目')) + '。导入独立书会替换当前有效书。';
    $('use-embedded').disabled = !draft.card.data.character_book;
    $('tags').value = (draft.card.data.tags ?? []).join('\n');
    $('group-openings').value = pretty(draft.card.data.group_only_greetings);
    $('depth-prompt').value = extensions().depth_prompt?.prompt ?? '';
    $('depth-prompt-depth').value = extensions().depth_prompt?.depth ?? '';
    $('depth-prompt-role').value = extensions().depth_prompt?.role ?? 0;
    $('card-extra').textContent = '格式 ' + draft.card.spec_version + ' · '
        + (draft.card.data.assets?.length ?? 0) + ' 个原卡素材 · '
        + Object.keys(draft.card.data.creator_notes_multilingual ?? {}).length + ' 种原卡语言备注';
    renderPreset();
    renderCover();
    if (voiceURL) URL.revokeObjectURL(voiceURL);
    voiceURL = null;
    $('voice-player').hidden = true;
    $('origin').value = draft.provenance.source;
    $('author').value = draft.provenance.author;
    $('license').value = draft.provenance.license;
    $('source').textContent = draft.source ? `原卡已归档 · ${draft.source.name}` : '';
    $('releases').hidden = !canPublish || releases.length === 0;
    $('release-picker').replaceChildren(...releases.map(release => {
        const option = create('option',
            `修订 ${release.draft_revision} · ${new Date(release.published_at).toLocaleString()}${release.release_id === activeRelease ? ' · 生效中' : ''}`);
        option.value = release.release_id;
        return option;
    }));
    appendOpenings();
    appendEntries();
    appendRules();
    refreshLabels();
}

function resetRecordSelection() {
    selectedOpening = 0;
    selectedEntry = 0;
    selectedRule = 0;
    selectedPrompt = 0;
}

function newRole() {
    resetRecordSelection();
    revision = 0;
    activeRelease = null;
    releases = [];
    unsaved = false;
    $('role-id').disabled = false;
    $('role-id').value = '';
    $('validation').replaceChildren();
    draft = { card: { spec: 'chara_card_v2', spec_version: '2.0', data: { first_mes: '', alternate_greetings: [] } },
        world: { entries: [] }, subtitle: '', optionLength: 64, scenePolicy: 'required', provenance: {} };
    render();
}

async function loadRole(id) {
    const result = await api(`/${encodeURIComponent(id)}/draft`);
    ({ revision, draft, active_release: activeRelease, releases } = result);
    resetRecordSelection();
    draft.card.data.alternate_greetings ??= [];
    $('role-id').value = id;
    $('role-id').disabled = true;
    for (const button of $('roles').querySelectorAll('button')) {
        button.setAttribute('aria-pressed', String(button.dataset.characterId === id));
    }
    $('validation').replaceChildren();
    unsaved = false;
    render();
}

async function listRoles() {
    const data = await api('');
    canPublish = data.can_publish;
    $('roles').replaceChildren(...data.characters.map(role => {
        const item = create('button', role.name || role.character_id, () => {
            if (!unsaved || window.confirm('放弃尚未保存的修改？')) void work(() => loadRole(role.character_id));
        });
        item.dataset.characterId = role.character_id;
        item.setAttribute('aria-pressed', String($('role-id').value === role.character_id));
        return item;
    }));
    refreshLabels();
}

function renderPreview(result) {
    const panel = $('validation');
    panel.replaceChildren();
    if (result.reply) {
        panel.append(create('h3', '模型续写'), create('pre', result.reply.blocks.map(block => block.text).join('\n')));
    }
    const openings = result.openings ?? [];
    const selected = openings.find(opening => opening.id === $('opening-picker').value);
    if (openings.length) {
        const row = create('p', openings.map(opening =>
            '开场 ' + (Number(opening.id) + 1) + ' ' + (opening.errors.length ? '待修正' : '通过')).join(' · '));
        row.className = 'field-note';
        panel.append(row);
    }
    if (selected) {
        const body = create('section');
        body.className = 'selected-opening';
        body.append(create('h3', '当前开场'));
        for (const error of selected.errors) body.append(create('p', error));
        body.append(create('pre', selected.preview ? selected.preview.blocks.map(block => block.text).join('\n') : selected.raw));
        panel.append(body);
    }
    for (const diagnostic of result.diagnostics ?? []) panel.append(create('p', diagnostic));
    if (result.lore_details?.length) {
        const contents = create('ul');
        contents.className = 'diagnostics';
        const relevant = result.lore_details.filter(entry => entry.selected || entry.reason !== '关键词未命中');
        for (const entry of relevant) contents.append(create('li', entry.title + ' · ' + entry.reason + ' · ' + entry.position));
        panel.append(create('h3', '世界书 · ' + (result.matched?.length ?? 0) + ' 条命中'));
        if (relevant.length) panel.append(contents);
    }
}

async function work(action) {
    if (requestInFlight) return;
    requestInFlight = true;
    refreshLabels();
    const status = $('status');
    status.dataset.error = 'false';
    status.textContent = '处理中…';
    try { status.textContent = await action() ?? ''; }
    catch (error) { status.dataset.error = 'true'; status.textContent = error.message; }
    finally { requestInFlight = false; refreshLabels(); }
}

function worldEntries(world) {
    if (!world?.entries || typeof world.entries !== 'object') throw new Error('世界书文件缺少条目');
    return { ...world, entries: Array.isArray(world.entries) ? world.entries : Object.entries(world.entries)
        .map(([id, entry]) => ({ ...entry, uid: entry.uid ?? (/^\d+$/.test(id) ? Number(id) : id) })) };
}

$('editor').addEventListener('input', event => {
    if (event.target.id === 'suggestion-prompt') return;
    unsaved = true;
    updateSummary();
});
const qwenSamplingInputs = Array.from(document.querySelectorAll('[data-qwen-field]'), group => {
    const number = group.querySelector('input[type="number"]');
    const slider = group.querySelector('input[type="range"]');
    const reference = group.querySelector('.qwen-sampling-reference');
    const noteId = number.getAttribute('aria-describedby');
    const syncControls = () => {
        const inherited = number.value === '' && !number.validity.badInput;
        if (!number.validity.badInput) slider.value = inherited ? slider.defaultValue : number.value;
        reference.hidden = !inherited;
        number.setAttribute('aria-describedby', inherited ? `${reference.id} ${noteId}` : noteId);
    };
    number.placeholder = slider.defaultValue;
    number.addEventListener('input', syncControls);
    slider.addEventListener('input', () => {
        number.value = slider.value;
        syncControls();
    });
    syncControls();
    return { field: group.dataset.qwenField, number, slider, syncControls };
});

async function editChoicesSettings(save = false) {
    const field = $('suggestion-prompt');
    if (save && !qwenSamplingInputs.every(({ number }) => number.reportValidity())) return;
    const button = $('save-suggestion-prompt');
    const status = $('suggestion-prompt-status');
    const controls = [field, button, $('persona-prompt'), $('qwen-prompt'), ...qwenSamplingInputs.flatMap(({ number, slider }) => [number, slider])];
    controls.forEach(control => { control.disabled = true; });
    status.textContent = save ? '保存中…' : '读取中…';
    try {
        choicesSettings = save
            ? await api('/choices', { prompt: field.value, personaPrompt: $('persona-prompt').value, qwenPrompt: $('qwen-prompt').value, ...Object.fromEntries(qwenSamplingInputs.map(({ field, number }) => [field, number.value === '' ? null : number.valueAsNumber])), version: choicesSettings.version }, 'PUT')
            : await api('/choices');
        $('story-model').textContent = choicesSettings.model || '未配置';
        field.value = choicesSettings.prompt;
        $('qwen-prompt').value = choicesSettings.qwenPrompt;
        for (const { field, number, syncControls } of qwenSamplingInputs) {
            number.value = choicesSettings[field] ?? '';
            syncControls();
        }
        $('persona-prompt').value = choicesSettings.personaPrompt;
        status.textContent = save ? '已保存' : '';
    } catch (error) {
        if (!choicesSettings) $('story-model').textContent = '读取失败';
        status.textContent = error.message;
    } finally {
        controls.forEach(control => { control.disabled = !choicesSettings; });
    }
}
$('save-suggestion-prompt').onclick = () => void editChoicesSettings(true);
function showWorkspace() {
    const system = location.hash === '#system-prompts';
    $('system-prompts').hidden = !system;
    $('characters').hidden = system;
    if (system && !choicesSettings && !$('suggestion-prompt-status').textContent.startsWith('读取中')) void editChoicesSettings();
}
window.addEventListener('hashchange', showWorkspace);
showWorkspace();
const sectionButtons = [...document.querySelectorAll('[data-panel]')];
for (const button of sectionButtons) {
    button.addEventListener('click', () => {
        $('editor-fields').scrollTop = 0;
        for (const item of sectionButtons) {
            const selected = item === button;
            item.setAttribute('aria-pressed', String(selected));
            $(item.dataset.panel).hidden = !selected;
        }
    });
}
function renderCover() {
    for (const id of ['cover-image', 'preview-cover']) {
        const image = $(id);
        if (draft.cover) image.src = root + '/cover/' + draft.cover;
        else image.removeAttribute('src');
        image.hidden = !draft.cover;
    }
    $('remove-cover').disabled = !draft.cover;
}

async function uploadCover(file) {
    if (file.size > 8_000_000) throw new Error('封面不能大于 8 MB。');
    const image = await createImageBitmap(file);
    const canvas = document.createElement('canvas');
    canvas.width = 720;
    canvas.height = 1280;
    const scale = Math.max(canvas.width / image.width, canvas.height / image.height);
    const ctx = canvas.getContext('2d', { alpha: false });
    ctx.fillStyle = '#211e27';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(image, (canvas.width - image.width * scale) / 2, (canvas.height - image.height * scale) / 2,
        image.width * scale, image.height * scale);
    image.close();
    const jpeg = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.88));
    if (!jpeg) throw new Error('无法生成刊登封面。');
    const result = await api('/cover', jpeg, 'POST', { 'content-type': 'image/jpeg' });
    draft.cover = result.sha256;
    unsaved = true;
    renderCover();
}

function renderPreset() {
    const preset = draft.preset ?? {};
    $('preset-name').value = preset.name ?? '';
    $('preset-prompts').value = pretty(preset.prompts);
    $('preset-order').value = pretty(preset.prompt_order);
    $('voice-id').value = draft.voice ?? '';
    for (const [id, key] of Object.entries(presetFields)) $(id).value = preset[key] ?? '';
    renderPresetPrompts();
}

function presetPromptData() {
    const prompts = arrayFromInput('preset-prompts') ?? [];
    const orders = arrayFromInput('preset-order') ?? [];
    if (prompts.some(item => !item || typeof item !== 'object' || Array.isArray(item))
        || orders.some(group => !Array.isArray(group?.order) || group.order.some(row => typeof row?.identifier !== 'string'))) throw new Error('提示词或顺序格式有误。');
    const current = orders.find(group => group.character_id === 100001) ?? orders[0];
    const order = current?.order ?? prompts.map(prompt => ({ identifier: prompt.identifier, enabled: prompt.enabled }));
    return { prompts, orders, order };
}

function renderPresetPrompts() {
    const { prompts, orders, order } = presetPromptData();
    const root = $('preset-prompt-list');
    const persist = () => {
        $('preset-prompts').value = pretty(prompts);
        $('preset-order').value = pretty(orders.length ? orders : [{ character_id: 100001, order }]);
        unsaved = true;
    };
    selectedPrompt = Math.max(0, Math.min(selectedPrompt, order.length - 1));
    const index = selectedPrompt;
    const rows = order.map((row, index) => ({
        index, title: prompts.find(item => item.identifier === row.identifier)?.name || row.identifier || '提示词',
    }));
    const panel = selectRecords(root, rows, index, next => { selectedPrompt = next; renderPresetPrompts(); }, '使用平台默认提示词。');
    if (!panel) return;
    const row = order[index];
    const prompt = prompts.find(item => item.identifier === row.identifier);
    if (!prompt) { panel.append(create('p', row.identifier + ' · ST 内置占位')); return; }
    {
        const move = offset => {
            [order[index], order[index + offset]] = [order[index + offset], order[index]];
            selectedPrompt += offset;
            persist();
            renderPresetPrompts();
        };
        const up = create('button', '上移', () => move(-1));
        const down = create('button', '下移', () => move(1));
        up.disabled = index === 0;
        down.disabled = index === order.length - 1;
        const actions = create('div');
        actions.className = 'actions';
        actions.append(up, down, create('button', '移除', () => {
            order.splice(index, 1);
            prompts.splice(prompts.indexOf(prompt), 1);
            persist();
            renderPresetPrompts();
        }));
        const role = create('label', '消息角色');
        const picker = create('select');
        for (const [value, heading] of [['system', '系统'], ['user', '用户'], ['assistant', '助手']]) {
            const option = create('option', heading); option.value = value; picker.append(option);
        }
        picker.value = prompt.role || 'system';
        picker.oninput = () => { prompt.role = picker.value; persist(); };
        role.append(picker);
        panel.append(create('h4', rows[index].title + (prompt.marker ? ' · ST 占位' : '')),
            check('启用', row.enabled !== false && prompt.enabled !== false, checked => {
                row.enabled = checked; prompt.enabled = checked; persist();
            }),
            editable('名称', 'input', prompt.name, value => { prompt.name = value; persist(); }),
            role, editable('正文', 'textarea', prompt.content, value => { prompt.content = value; persist(); }),
            check('插入对话历史', prompt.injection_position === 1, value => { prompt.injection_position = value ? 1 : 0; persist(); }),
            editable('注入深度', 'input', prompt.injection_depth, value => {
                prompt.injection_depth = value ? Number(value) : undefined; persist();
            }), actions);
    }
}

$('refresh-preset-prompts').onclick = () => void work(() => renderPresetPrompts());
$('add-preset-prompt').onclick = () => void work(() => {
    const { prompts, orders, order } = presetPromptData();
    const identifier = crypto.randomUUID();
    prompts.push({ identifier, name: '新提示词', role: 'system', content: '' });
    order.push({ identifier, enabled: true });
    selectedPrompt = order.length - 1;
    $('preset-prompts').value = pretty(prompts);
    $('preset-order').value = pretty(orders.length ? orders : [{ character_id: 100001, order }]);
    unsaved = true;
    renderPresetPrompts();
});

function downloadable(filename, value) {
    const url = URL.createObjectURL(new Blob([JSON.stringify(value, null, 2)], { type: 'application/json' }));
    const link = create('a');
    link.href = url;
    link.download = filename;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function embeddedBook(world) {
    const { entries, sourceName, originalData, ...settings } = world;
    return { ...settings, entries: entries.map((entry, index) => {
        const updated = { ...entry, id: entry.id ?? entry.uid ?? index, keys: entry.keys ?? entry.key ?? [],
            secondary_keys: entry.secondary_keys ?? entry.keysecondary ?? [], enabled: entry.enabled !== false && !entry.disable,
            insertion_order: entry.insertion_order ?? entry.order ?? 0, comment: entry.comment ?? entry.name ?? '',
            extensions: { ...entry.extensions } };
        for (const [camel, snake] of entryFields) {
            const value = entrySetting(entry, camel, snake);
            if (value != null) updated.extensions[snake] = value;
            if (camel !== 'position') delete updated[camel];
        }
        if (typeof updated.position === 'number') delete updated.position;
        for (const alias of ['key', 'keysecondary', 'disable', 'order', 'uid']) delete updated[alias];
        return updated;
    }) };
}

$('export-card').onclick = () => void work(() => {
    loadFields();
    downloadable(($('role-id').value || 'character') + '.json', { ...draft.card,
        data: { ...draft.card.data, character_book: embeddedBook(draft.world) } });
    return '已导出当前角色卡。';
});
$('export-world').onclick = () => void work(() => {
    loadFields();
    downloadable(($('role-id').value || 'character') + '.world.json', embeddedBook(draft.world));
    return '已导出当前世界书。';
});
$('world-search').oninput = event => { event.stopPropagation(); appendEntries(); };
$('use-embedded').onclick = () => void work(() => {
    if (!draft.card.data.character_book || !window.confirm('用卡内世界书替换当前有效书？')) return;
    loadFields();
    draft.world = worldEntries(structuredClone(draft.card.data.character_book));
    unsaved = true;
    render();
    return '已改用卡内世界书。';
});
$('cover-file').onchange = event => void work(async () => {
    const file = event.target.files[0];
    event.target.value = '';
    if (file) await uploadCover(file);
    return file && '封面已上传，请保存草稿。';
});
$('remove-cover').onclick = () => { delete draft.cover; unsaved = true; renderCover(); };
$('add-regex').onclick = () => { selectedRule = regexRules().length; regexRules().push({ scriptName: '', findRegex: '', replaceString: '', placement: [2] }); unsaved = true; appendRules(); };
$('regex-file').onchange = event => void work(async () => {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file) return;
    if (file.size > 500_000) throw new Error('正则文件过大。');
    const raw = JSON.parse(await file.text());
    const rules = Array.isArray(raw) ? raw : raw?.regex_scripts ?? [raw];
    if (rules.some(item => typeof item?.findRegex !== 'string' || typeof item?.scriptName !== 'string')) {
        throw new Error('请选择 ST 正则规则 JSON。');
    }
    regexRules().push(...rules);
    unsaved = true;
    appendRules();
    return '已导入 ' + rules.length + ' 条正则规则。';
});
$('preset-file').onchange = event => void work(async () => {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file) return;
    if (file.size > 500_000) throw new Error('预设文件过大。');
    const raw = JSON.parse(await file.text());
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error('请选择 ST 对话预设 JSON。');
    draft.preset = { name: raw.name ?? file.name.replace(/\.json$/i, ''), prompts: raw.prompts, prompt_order: raw.prompt_order,
        temperature: raw.temperature ?? raw.temp_openai, top_p: raw.top_p ?? raw.top_p_openai,
        max_tokens: raw.openai_max_tokens ?? raw.max_tokens, context_tokens: raw.openai_max_context ?? raw.context_tokens,
        frequency_penalty: raw.frequency_penalty, presence_penalty: raw.presence_penalty };
    draft.voice = $('voice-id').value.trim() || undefined;
    unsaved = true;
    renderPreset();
    return '已导入对话预设，请核对参数后保存。';
});

$('voice-preview').onclick = () => void work(async () => {
    const response = await fetch(root + '/voice', { method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ voice: $('voice-id').value.trim(), text: '你好，我是' + $('name').value.trim() + '。很高兴见到你。' }) });
    if (!response.ok) throw new Error((await response.json()).error || '音色试听失败。');
    if (voiceURL) URL.revokeObjectURL(voiceURL);
    voiceURL = URL.createObjectURL(await response.blob());
    $('voice-player').src = voiceURL;
    $('voice-player').hidden = false;
    return '试听已生成。';
});

$('new-role').onclick = () => { if (!unsaved || window.confirm('放弃尚未保存的修改？')) newRole(); };
$('add-opening').onclick = () => { draft.card.data.alternate_greetings.push(''); selectedOpening = draft.card.data.alternate_greetings.length; unsaved = true; appendOpenings(); };
$('add-entry').onclick = () => { selectedEntry = draft.world.entries.length; $('world-search').value = ''; draft.world.entries.push({ keys: [], content: '', enabled: true }); unsaved = true; appendEntries(); };
$('card-file').onchange = event => void work(async () => {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file) return;
    if (file.size > 8_000_000) throw new Error('角色卡不能大于 8 MB');
    loadFields();
    const card = file.name.toLowerCase().endsWith('.png')
        ? readPngCard(new Uint8Array(await file.arrayBuffer())) : JSON.parse(await file.text());
    if (!['chara_card_v2', 'chara_card_v3'].includes(card.spec) || typeof card.data?.first_mes !== 'string') {
        throw new Error('需要有效的 SillyTavern 角色卡');
    }
    const source = await api('/source', file, 'POST', { 'x-aita-source-name': encodeURIComponent(file.name) });
    card.data.alternate_greetings ??= [];
    draft.card = card;
    resetRecordSelection();
    draft.source = source;
    draft.provenance = {
        author: card.data.creator ?? card.creator ?? '',
        source: Array.isArray(card.data.source) ? card.data.source.join(' · ') : card.data.source ?? card.source ?? '',
        license: card.data.license ?? card.license ?? '',
    };
    draft.world = card.data.character_book ? worldEntries(structuredClone(card.data.character_book)) : { entries: [] };
    if (file.name.toLowerCase().endsWith('.png')) await uploadCover(file);
    unsaved = true;
    render();
    return '角色卡已导入。请核对开场和世界书。';
});
$('world-file').onchange = event => void work(async () => {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file) return;
    if (file.size > 512_000) throw new Error('世界书文件不能大于 512 KB');
    loadFields();
    const imported = worldEntries(JSON.parse(await file.text()));
    if (draft.world.entries.length && !window.confirm('用该文件替换当前有效世界书？')) return;
    draft.world = { ...imported, sourceName: file.name };
    unsaved = true;
    render();
    return '已将独立世界书设为本草稿的剧情来源。';
});
$('save').onclick = () => void work(async () => {
    const id = $('role-id').value.trim();
    if (!/^[a-z0-9][a-z0-9-]{0,47}$/u.test(id)) throw new Error('请先填写有效角色 ID');
    loadFields();
    const result = await api(`/${id}/draft`, { ...draft, revision }, 'PUT');
    renderPreview(result);
    revision = result.revision;
    $('role-id').disabled = true;
    unsaved = false;
    await listRoles();
    return '草稿已保存。';
});
$('publish').onclick = () => void work(async () => {
    if (unsaved) throw new Error('请先保存修改并核对预览。');
    if (!window.confirm(`发布当前草稿修订 ${revision}？`)) return '';
    const id = $('role-id').value;
    await api(`/${id}/publish`, { revision, active_release: activeRelease });
    await loadRole(id);
    return '已发布。请在 App 刷新角色目录。';
});
$('restore').onclick = () => void work(async () => {
    if (unsaved) throw new Error('请先保存当前草稿。');
    const target = $('release-picker').value;
    if (target === activeRelease) return '该版本已生效。';
    if (!window.confirm('将新进入的故事切换到所选版本？')) return '';
    const id = $('role-id').value;
    await api(`/${id}/restore`, { release_id: target, active_release: activeRelease });
    await loadRole(id);
    return '已切换生效版本。';
});
for (const [button, run] of [['preview', false], ['run', true]]) {
    $(button).onclick = () => void work(async () => {
        loadFields();
        renderPreview(await api('/preview', { ...draft, opening_id: $('opening-picker').value, input: $('test-input').value, run }));
        return run ? '模型续写已完成。' : '预览检查完成。';
    });
}
newRole();
void work(listRoles);
