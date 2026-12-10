import { readPngCard } from './character-card-png.js';

const $ = id => document.getElementById(id);
const root = '/api/aita-content';
const cardFields = { name: 'name', description: 'description', personality: 'personality', scenario: 'scenario', 'mes-example': 'mes_example' };
let draft;
let revision = 0;
let activeRelease = null;
let canPublish = false;
let requestInFlight = false;
let releases = [];
let unsaved = false;

async function api(path, body, method = body === undefined ? 'GET' : 'POST', headers = {}) {
    const raw = body instanceof File;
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
    for (const [input, field] of Object.entries(cardFields)) draft.card.data[field] = $(input).value;
    draft.subtitle = $('subtitle').value;
    draft.scenePolicy = $('scene-policy').value;
    draft.optionLength = Number($('option-length').value);
    draft.provenance = { author: $('author').value, source: $('origin').value, license: $('license').value };
    draft.world.name = $('world-name').value;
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

function appendOpenings() {
    const { data } = draft.card;
    const greetings = [data.first_mes, ...data.alternate_greetings];
    $('openings').replaceChildren();
    updateSummary();
    const selected = $('opening-picker').value;
    $('opening-picker').replaceChildren();
    for (const [index, text] of greetings.entries()) {
        const label = index === 0 ? '默认开场' : `备用开场 ${index}`;
        const option = create('option', label);
        option.value = String(index);
        $('opening-picker').append(option);
        const group = create('details');
        const box = editable('正文', 'textarea', text, value => {
            if (index === 0) data.first_mes = value;
            else data.alternate_greetings[index - 1] = value;
        });
        group.append(create('summary', label), box);
        if (index !== 0) group.append(create('button', '移除此开场', () => {
            data.alternate_greetings.splice(index - 1, 1);
            unsaved = true;
            appendOpenings();
        }));
        $('openings').append(group);
    }
    $('opening-picker').value = Number(selected) < greetings.length ? selected || '0' : '0';
}

function appendEntries() {
    $('entries').replaceChildren();
    updateSummary();
    for (const [index, entry] of draft.world.entries.entries()) {
        const group = create('details');
        const flags = create('div');
        for (const [caption, value, update] of [
            ['启用', entry.enabled !== false && !entry.disable, checked => { entry.enabled = checked; entry.disable = !checked; }],
            ['常驻', entry.constant === true, checked => { entry.constant = checked; }],
        ]) {
            const label = create('label', caption);
            const checkbox = create('input');
            checkbox.type = 'checkbox';
            checkbox.checked = value;
            checkbox.addEventListener('change', () => update(checkbox.checked));
            label.prepend(checkbox);
            flags.append(label);
        }
        const keyField = Array.isArray(entry.key) ? 'key' : 'keys';
        group.append(
            create('summary', entry.name || entry.comment || `第 ${index + 1} 条`),
            editable('条目名称', 'input', entry.name || entry.comment, value => { entry.name = value; }),
            editable('触发词（每行一个）', 'textarea', (entry[keyField] ?? []).join('\n'),
                value => { entry[keyField] = value.split('\n').map(word => word.trim()).filter(Boolean); }),
            editable('条目正文', 'textarea', entry.content, value => { entry.content = value; }),
            editable('排序', 'input', entry.order ?? entry.insertion_order ?? 0, value => { entry.order = Number(value) || 0; }),
            flags,
            create('button', '移除此条目', () => {
                draft.world.entries.splice(index, 1);
                unsaved = true;
                appendEntries();
            }),
        );
        $('entries').append(group);
    }
}

function updateSummary() {
    $('preview-name').textContent = $('name').value.trim() || '新角色';
    $('preview-description').textContent = $('description').value.trim().slice(0, 120);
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
    refreshLabels();
}

function newRole() {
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
    draft.card.data.alternate_greetings ??= [];
    $('role-id').value = id;
    $('role-id').disabled = true;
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
        return item;
    }));
    refreshLabels();
}

function renderPreview(result) {
    const panel = $('validation');
    panel.replaceChildren();
    for (const opening of result.openings ?? []) {
        const section = create('details');
        section.open = opening.id === $('opening-picker').value;
        section.append(create('summary', `开场 ${Number(opening.id) + 1} · ${opening.errors.length ? '待修正' : '通过'}`));
        for (const error of opening.errors) section.append(create('p', error));
        section.append(create('pre', opening.preview
            ? opening.preview.blocks.map(block => block.text).join('\n')
            : opening.raw));
        panel.append(section);
    }
    for (const diagnostic of result.diagnostics ?? []) panel.append(create('p', diagnostic));
    if (result.matched) panel.append(create('p', `命中世界书：${result.matched.map(item =>
        `${item.index + 1}（${item.constant ? '常驻' : item.keys.join('、')}）`).join('、') || '无'}`));
    if (result.reply) {
        panel.append(create('h3', '模型续写'), create('pre', result.reply.blocks.map(block => block.text).join('\n')));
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
    return { ...world, entries: Array.isArray(world.entries) ? world.entries : Object.values(world.entries) };
}

$('editor').addEventListener('input', () => { unsaved = true; updateSummary(); });
const sectionButtons = [...document.querySelectorAll('[data-panel]')];
for (const button of sectionButtons) {
    button.addEventListener('click', () => {
        for (const item of sectionButtons) {
            const selected = item === button;
            item.setAttribute('aria-pressed', String(selected));
            $(item.dataset.panel).hidden = !selected;
        }
    });
}
$('new-role').onclick = () => { if (!unsaved || window.confirm('放弃尚未保存的修改？')) newRole(); };
$('add-opening').onclick = () => { draft.card.data.alternate_greetings.push(''); unsaved = true; appendOpenings(); };
$('add-entry').onclick = () => { draft.world.entries.push({ keys: [], content: '', enabled: true }); unsaved = true; appendEntries(); };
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
    draft.source = source;
    draft.provenance = {
        author: card.data.creator ?? card.creator ?? '',
        source: card.data.source ?? card.source ?? '',
        license: card.data.license ?? card.license ?? '',
    };
    draft.world = card.data.character_book ? worldEntries(card.data.character_book) : { entries: [] };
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
    draft.world = worldEntries(JSON.parse(await file.text()));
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
