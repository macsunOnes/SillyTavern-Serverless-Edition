/* global mountStudioSystemSettings, DOMPurify, createAitaTavernForgeAdapter, createSillyTavernApiAdapter, lucide */
// =========================================================================
// 1. Sample Images & Grounded Initial State
// =========================================================================

function savedTheme() {
    try { return localStorage.getItem('aita-studio-theme') || 'light'; } catch { return 'light'; }
}

let activeWork = null;
const pageEdits = new Map();
const initialState = {
    mode: 'characters', theme: savedTheme(),
    selectedCharId: null, selectedLoreId: null, selectedLoreEntryUid: 0,
    charTab: 'dialogue', loreTab: 'entries', searchQuery: '', activeTagFilter: '',
    loreFilter: 'all', sidebarView: 'worldbooks', charBookSubTab: 'entries',
    selectedCharBookEntryUid: 0, mergeLinkedOnExport: true, loreScopeToChar: false,
    tagDrawerOpen: false, rightSidebarOpen: true, rightSidebarWidth: 380,
    rightSplitPercent: 78, userName: '你', chatTrees: {}, simulatorInput: '',
    characters: [], lorebooks: [],
};
let state = initialState;

const savedRecords = new Map();
function recordFingerprint(record) {
    return JSON.stringify(record.data
        ? [record.data, record._avatar, record._linkedLoreIds, record._originalFile?.name, (record._settings ?? record._aita?.draft)?.voice, (record._settings ?? record._aita?.draft)?.preset]
        : record);
}

function markSaved(record) { savedRecords.set(record._id, recordFingerprint(record)); }

window.addEventListener('beforeunload', event => {
    if ([...state.characters, ...state.lorebooks].some(record => savedRecords.get(record._id) !== recordFingerprint(record))) {
        event.preventDefault();
        event.returnValue = '';
    }
});

function saveState() {
    try { localStorage.setItem('aita-studio-theme', state.theme); } catch { /* Optional preference. */ }
    if (!ApiService.isOfficial && state.mode === 'characters') scheduleCharacterSave(getSelectedCharacter());
}

const apiFactory = location.pathname === '/tavernforge_sillytavern.html' ? createSillyTavernApiAdapter : createAitaTavernForgeAdapter;
const ApiService = apiFactory({
    state: () => state, normalizeImportedCharacter, normalizeImportedLorebook, toV2DualEntry, applyPlaytestRegex, findSharedWorldBook,
});

// =========================================================================
// 2. Utilities: Token Estimation, Escape HTML, Toast, Modal, Clipboard
// =========================================================================
function estimateTokens(text) {
    if (!text || typeof text !== 'string') return 0;
    const cjkMatches = text.match(/[\u4e00-\u9fff\u3040-\u30ff\uac00-\ud7af]/g);
    const cjkCount = cjkMatches ? cjkMatches.length : 0;
    const otherCount = text.length - cjkCount;
    return Math.ceil(cjkCount * 1.5 + otherCount * 0.28);
}

function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function uidGen(prefix) {
    return prefix + '_' + Math.random().toString(36).slice(2, 9) + '_' + Date.now().toString(36);
}

function showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    const el = document.createElement('div');
    const colors = {
        success: 'bg-emerald-600 text-white border-emerald-500',
        error: 'bg-rose-600 text-white border-rose-500',
        info: 'bg-slate-800 text-white border-slate-700 dark:bg-slate-700',
    };
    el.className = `pointer-events-auto px-4 py-2.5 rounded-xl border shadow-lg text-xs sm:text-sm font-medium flex items-center gap-2 transition-all duration-200 ${colors[type] || colors.info}`;
    el.textContent = message;
    container.appendChild(el);
    setTimeout(() => {
        el.style.opacity = '0';
        el.style.transform = 'translateY(8px)';
        setTimeout(() => el.remove(), 200);
    }, 2600);
}

function openModal({ title, bodyHtml, confirmText = '确认', confirmClass = 'bg-indigo-600 hover:bg-indigo-500 text-white', onConfirm, showCancel = true }) {
    const root = document.getElementById('modal-root');
    document.getElementById('modal-title').textContent = title;
    document.getElementById('modal-body').innerHTML = bodyHtml;
    const footer = document.getElementById('modal-footer');
    footer.innerHTML = '';
    if (showCancel) {
        const cancelBtn = document.createElement('button');
        cancelBtn.type = 'button';
        cancelBtn.className = 'px-3.5 py-1.5 rounded-lg text-xs font-medium bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors';
        cancelBtn.textContent = '取消';
        cancelBtn.addEventListener('click', closeModal);
        footer.appendChild(cancelBtn);
    }
    if (onConfirm) {
        const okBtn = document.createElement('button');
        okBtn.type = 'button';
        okBtn.className = `px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${confirmClass}`;
        okBtn.textContent = confirmText;
        okBtn.addEventListener('click', () => {
            onConfirm();
            closeModal();
        });
        footer.appendChild(okBtn);
    }
    root.classList.remove('hidden');
    root.classList.add('flex');
    if (window.lucide) lucide.createIcons();
}

function closeModal() {
    const root = document.getElementById('modal-root');
    root.classList.add('hidden');
    root.classList.remove('flex');
}

async function copyToClipboard(text) {
    try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(text);
            showToast('已复制到剪贴板', 'success');
            return;
        }
    } catch { /* Fall back to the legacy clipboard API below. */ }
    try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        showToast('已复制到剪贴板', 'success');
    } catch (e) {
        showToast('复制失败，请手动复制', 'error');
    }
}

// =========================================================================
// 3. Pure-JS PNG `tEXt` (`chara`) Chunk Reader & Writer (with CRC32)
// =========================================================================
const CRC_TABLE = (() => {
    const table = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
        let c = n;
        for (let k = 0; k < 8; k++) {
            c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
        }
        table[n] = c >>> 0;
    }
    return table;
})();

function crc32(bytes) {
    let c = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) {
        c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
    }
    return (c ^ 0xffffffff) >>> 0;
}

function utf8ToBase64(str) {
    const bytes = new TextEncoder().encode(str);
    let bin = '';
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
}

function base64ToUtf8(b64) {
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder('utf-8').decode(bytes);
}

function extractCharaFromPngBuffer(arrayBuffer) {
    const bytes = new Uint8Array(arrayBuffer);
    const sig = [137, 80, 78, 71, 13, 10, 26, 10];
    for (let i = 0; i < 8; i++) {
        if (bytes[i] !== sig[i]) throw new Error('不是有效的 PNG 文件');
    }
    const view = new DataView(arrayBuffer);
    let offset = 8;
    while (offset + 8 <= bytes.length) {
        const length = view.getUint32(offset, false);
        const type = String.fromCharCode(bytes[offset + 4], bytes[offset + 5], bytes[offset + 6], bytes[offset + 7]);
        const dataStart = offset + 8;
        const dataEnd = dataStart + length;
        if (dataEnd + 4 > bytes.length) break;
        if (type === 'tEXt') {
            const chunkData = bytes.slice(dataStart, dataEnd);
            const nullIdx = chunkData.indexOf(0);
            if (nullIdx !== -1) {
                const keyword = new TextDecoder('latin1').decode(chunkData.slice(0, nullIdx));
                if (keyword === 'chara') {
                    const base64Text = new TextDecoder('latin1').decode(chunkData.slice(nullIdx + 1));
                    const jsonStr = base64ToUtf8(base64Text);
                    return JSON.parse(jsonStr);
                }
            }
        }
        offset = dataEnd + 4;
    }
    throw new Error('PNG 中未找到 SillyTavern \'chara\' 元数据块');
}

function injectCharaIntoPngBuffer(pngArrayBuffer, jsonObject) {
    const bytes = new Uint8Array(pngArrayBuffer);
    const view = new DataView(pngArrayBuffer);
    const chunks = [];
    chunks.push(bytes.slice(0, 8)); // PNG signature

    const jsonStr = JSON.stringify(jsonObject);
    const b64Str = utf8ToBase64(jsonStr);
    const keywordBytes = new TextEncoder().encode('chara');
    const textBytes = new TextEncoder().encode(b64Str);
    const tEXtPayload = new Uint8Array(keywordBytes.length + 1 + textBytes.length);
    tEXtPayload.set(keywordBytes, 0);
    tEXtPayload[keywordBytes.length] = 0;
    tEXtPayload.set(textBytes, keywordBytes.length + 1);

    const typeAndData = new Uint8Array(4 + tEXtPayload.length);
    typeAndData.set([116, 69, 88, 116], 0); // "tEXt"
    typeAndData.set(tEXtPayload, 4);
    const crc = crc32(typeAndData);

    const newChunk = new Uint8Array(4 + 4 + tEXtPayload.length + 4);
    const ncView = new DataView(newChunk.buffer);
    ncView.setUint32(0, tEXtPayload.length, false);
    newChunk.set(typeAndData, 4);
    ncView.setUint32(4 + 4 + tEXtPayload.length, crc, false);

    let offset = 8;
    let injected = false;
    while (offset + 8 <= bytes.length) {
        const length = view.getUint32(offset, false);
        const type = String.fromCharCode(bytes[offset + 4], bytes[offset + 5], bytes[offset + 6], bytes[offset + 7]);
        const totalLen = 12 + length;
        if (offset + totalLen > bytes.length) break;

        if (type === 'tEXt') {
            const chunkData = bytes.slice(offset + 8, offset + 8 + length);
            const nullIdx = chunkData.indexOf(0);
            if (nullIdx !== -1) {
                const keyword = new TextDecoder('latin1').decode(chunkData.slice(0, nullIdx));
                if (keyword === 'chara') {
                    offset += totalLen; // Strip old chara chunk
                    continue;
                }
            }
        }
        if (type === 'IEND' && !injected) {
            chunks.push(newChunk);
            injected = true;
        }
        chunks.push(bytes.slice(offset, offset + totalLen));
        offset += totalLen;
    }
    if (!injected) chunks.push(newChunk);

    const totalSize = chunks.reduce((acc, c) => acc + c.length, 0);
    const out = new Uint8Array(totalSize);
    let pos = 0;
    for (const c of chunks) {
        out.set(c, pos);
        pos += c.length;
    }
    return out.buffer;
}

function renderAvatarToPngBuffer(avatarSrc, charName) {
    return new Promise((resolve, reject) => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (avatarSrc) {
            const img = new Image();
            img.onload = () => {
                const maxDim = 1024;
                let w = img.naturalWidth || 512;
                let h = img.naturalHeight || 512;
                if (w > maxDim || h > maxDim) {
                    const scale = maxDim / Math.max(w, h);
                    w = Math.round(w * scale);
                    h = Math.round(h * scale);
                }
                canvas.width = w;
                canvas.height = h;
                ctx.drawImage(img, 0, 0, w, h);
                canvas.toBlob((blob) => {
                    if (!blob) return reject(new Error('PNG 编码失败'));
                    blob.arrayBuffer().then(resolve).catch(reject);
                }, 'image/png');
            };
            img.onerror = () => {
                renderFallbackCanvas(canvas, ctx, charName).then(resolve).catch(reject);
            };
            img.src = avatarSrc;
        } else {
            renderFallbackCanvas(canvas, ctx, charName).then(resolve).catch(reject);
        }
    });
}

function renderFallbackCanvas(canvas, ctx, charName) {
    canvas.width = 512;
    canvas.height = 512;
    const grad = ctx.createLinearGradient(0, 0, 512, 512);
    grad.addColorStop(0, '#312e81');
    grad.addColorStop(1, '#0f172a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.beginPath();
    ctx.arc(256, 220, 90, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e0e7ff';
    ctx.font = 'bold 64px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const letter = (charName || '?').trim().slice(0, 2).toUpperCase();
    ctx.fillText(letter, 256, 224);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '500 22px Inter, sans-serif';
    ctx.fillText('SillyTavern Card V2', 256, 380);
    return new Promise((resolve, reject) => {
        canvas.toBlob((blob) => {
            if (!blob) return reject(new Error('PNG 编码失败'));
            blob.arrayBuffer().then(resolve).catch(reject);
        }, 'image/png');
    });
}

// =========================================================================
// 4. Import / Export Normalization (V1 -> V2, Lorebook JSON)
// =========================================================================
function buildCleanV2Json(charObj) {
    const d = charObj.data || {};
    const out = {
        spec: 'chara_card_v2',
        spec_version: '2.0',
        data: {
            name: d.name || '',
            description: d.description || '',
            personality: d.personality || '',
            scenario: d.scenario || '',
            first_mes: d.first_mes || '',
            mes_example: d.mes_example || '',
            creator_notes: d.creator_notes || '',
            system_prompt: d.system_prompt || '',
            post_history_instructions: d.post_history_instructions || '',
            alternate_greetings: Array.isArray(d.alternate_greetings) ? d.alternate_greetings : [],
            tags: Array.isArray(d.tags) ? d.tags : [],
            creator: d.creator || '',
            character_version: d.character_version || '',
            extensions: d.extensions && typeof d.extensions === 'object' ? d.extensions : {},
        },
    };
    const mergedEntries = [];
    if (d.character_book && Array.isArray(d.character_book.entries)) {
        mergedEntries.push(...d.character_book.entries);
    }
    if (state.mergeLinkedOnExport && Array.isArray(charObj._linkedLoreIds)) {
        const seenComments = new Set(mergedEntries.map(e => (e.comment || '') + '|' + (e.content || '').slice(0, 40)));
        charObj._linkedLoreIds.forEach(lid => {
            const lore = state.lorebooks.find(l => l._id === lid);
            if (lore && lore.entries) {
                Object.values(lore.entries).forEach(le => {
                    const sig = (le.comment || '') + '|' + (le.content || '').slice(0, 40);
                    if (!seenComments.has(sig)) {
                        seenComments.add(sig);
                        mergedEntries.push(le);
                    }
                });
            }
        });
    }
    if (mergedEntries.length > 0 || d.character_book) {
        out.data.character_book = {
            ...(d.character_book || { name: (d.name || '角色') + ' 世界书', description: '', scan_depth: 4, token_budget: 512, recursive_scanning: true, extensions: {} }),
            entries: mergedEntries.map((entry, idx) => toV2DualEntry(entry, idx)),
        };
    }
    return out;
}

function normalizeImportedCharacter(raw, avatarDataUrl = '') {
    const now = Date.now();
    let d = {};
    if (raw && ['chara_card_v2', 'chara_card_v3'].includes(raw.spec) && raw.data) {
        d = raw.data;
    } else if (raw && (raw.name !== undefined || raw.description !== undefined)) {
        // V1 fallback
        d = {
            name: raw.name || '未命名角色',
            description: raw.description || '',
            personality: raw.personality || '',
            scenario: raw.scenario || '',
            first_mes: raw.first_mes || '',
            mes_example: raw.mes_example || '',
            creator_notes: raw.creator_notes || raw.creatorcomment || '',
            system_prompt: raw.system_prompt || '',
            post_history_instructions: raw.post_history_instructions || '',
            alternate_greetings: Array.isArray(raw.alternate_greetings) ? raw.alternate_greetings : [],
            tags: Array.isArray(raw.tags) ? raw.tags : [],
            creator: raw.creator || '',
            character_version: raw.character_version || '1.0',
            extensions: raw.extensions || {},
            character_book: raw.character_book || undefined,
        };
    } else {
        throw new Error('无法识别的角色卡 JSON 格式');
    }

    return {
        _id: 'char-' + crypto.randomUUID(),
        _avatar: avatarDataUrl,
        _updatedAt: now,
        spec: raw.spec === 'chara_card_v3' ? raw.spec : 'chara_card_v2',
        spec_version: raw.spec === 'chara_card_v3' ? raw.spec_version ?? '3.0' : '2.0',
        data: {
            ...d,
            name: d.name || '未命名角色',
            description: d.description || '',
            personality: d.personality || '',
            scenario: d.scenario || '',
            first_mes: d.first_mes || '',
            mes_example: d.mes_example || '',
            creator_notes: d.creator_notes || '',
            system_prompt: d.system_prompt || '',
            post_history_instructions: d.post_history_instructions || '',
            alternate_greetings: Array.isArray(d.alternate_greetings) ? [...d.alternate_greetings] : [],
            tags: Array.isArray(d.tags) ? [...d.tags] : [],
            creator: d.creator || '',
            character_version: d.character_version || '1.0',
            extensions: d.extensions && typeof d.extensions === 'object' ? { ...d.extensions } : {},
            character_book: d.character_book ? JSON.parse(JSON.stringify(d.character_book)) : undefined,
        },
    };
}

function normalizeImportedLorebook(raw, fallbackName = '导入的世界书') {
    if (!raw || typeof raw !== 'object' || !raw.entries) {
        throw new Error('JSON 中缺少 entries 字段，不是有效的世界书');
    }
    const entriesObj = {};
    if (Array.isArray(raw.entries)) {
        raw.entries.forEach((e, idx) => {
            const uid = e.uid !== undefined ? Number(e.uid) : idx;
            entriesObj[String(uid)] = normalizeLoreEntry(e, uid);
        });
    } else {
        Object.keys(raw.entries).forEach((k, idx) => {
            const e = raw.entries[k];
            const uid = e.uid !== undefined ? Number(e.uid) : (isNaN(Number(k)) ? idx : Number(k));
            entriesObj[String(uid)] = normalizeLoreEntry(e, uid);
        });
    }
    return {
        _id: uidGen('lore'),
        _updatedAt: Date.now(),
        name: raw.name || fallbackName,
        description: raw.description || '',
        scanDepth: Number(raw.scanDepth ?? raw.scan_depth ?? 4),
        tokenBudget: Number(raw.tokenBudget ?? raw.token_budget ?? 512),
        recursiveScanning: Boolean(raw.recursiveScanning ?? raw.recursive_scanning ?? true),
        extensions: raw.extensions && typeof raw.extensions === 'object' ? { ...raw.extensions } : {},
        entries: entriesObj,
    };
}

function normalizeLoreEntry(e, uid) {
    const base = (e && typeof e === 'object') ? { ...e } : {};
    return {
        ...base,
        uid: Number(uid),
        key: Array.isArray(e.key) ? e.key : (Array.isArray(e.keys) ? e.keys : []),
        keysecondary: Array.isArray(e.keysecondary) ? e.keysecondary : (Array.isArray(e.secondary_keys) ? e.secondary_keys : []),
        comment: e.comment || e.name || '未命名条目',
        content: e.content || '',
        constant: Boolean(e.constant),
        selective: Boolean(e.selective),
        selectiveLogic: Number(e.selectiveLogic ?? 0),
        order: Number(e.order ?? e.insertion_order ?? 100),
        position: ({ before_char: 0, after_char: 1, before_an: 2, after_an: 3, at_depth: 4 }[e.position] ?? Number(e.position ?? 0)) || 0,
        disable: Boolean(e.disable ?? (e.enabled === false)),
        excludeRecursion: Boolean(e.excludeRecursion),
        probability: Number(e.probability ?? 100),
        useProbability: Boolean(e.useProbability),
        depth: Number(e.depth ?? 4),
        role: Number(e.role ?? 0),
        caseSensitive: Boolean(e.caseSensitive ?? e.case_sensitive),
        matchWholeWords: Boolean(e.matchWholeWords),
        sticky: Number(e.sticky ?? 0),
        cooldown: Number(e.cooldown ?? 0),
        delay: Number(e.delay ?? 0),
        scanDepth: e.scanDepth !== undefined && e.scanDepth !== null && e.scanDepth !== '' ? Number(e.scanDepth) : null,
        group: e.group || '',
    };
}

function toV2DualEntry(e, idx) {
    const norm = normalizeLoreEntry(e, e.uid ?? idx);
    return {
        ...norm,
        keys: norm.key,
        secondary_keys: norm.keysecondary,
        enabled: !norm.disable,
        insertion_order: norm.order,
        case_sensitive: norm.caseSensitive,
    };
}

function buildCleanLorebookJson(lore) {
    return {
        name: lore.name || '',
        description: lore.description || '',
        scanDepth: Number(lore.scanDepth || 4),
        tokenBudget: Number(lore.tokenBudget || 512),
        recursiveScanning: Boolean(lore.recursiveScanning),
        extensions: lore.extensions || {},
        entries: lore.entries || {},
    };
}

function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// =========================================================================
// 5. Lorebook Trigger Simulator Engine
// =========================================================================
function matchKeyword(text, kw, caseSensitive, wholeWords) {
    if (!kw || !kw.trim()) return false;
    const needle = kw.trim();
    if (wholeWords) {
        const escaped = needle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const flags = caseSensitive ? '' : 'i';
        const regex = new RegExp(`(?:^|[^\\w\\u4e00-\\u9fff])${escaped}(?:$|[^\\w\\u4e00-\\u9fff])`, flags);
        return regex.test(text);
    }
    if (caseSensitive) return text.includes(needle);
    return text.toLowerCase().includes(needle.toLowerCase());
}

function simulateLorebookTriggers(lore, inputText) {
    const entries = Object.values(lore.entries || {}).sort((a, b) => (b.order || 0) - (a.order || 0));
    const activated = [];
    const activatedUids = new Set();
    let scanBuffer = inputText || '';
    const maxDepth = lore.recursiveScanning ? 3 : 1;

    for (let pass = 0; pass < maxDepth; pass++) {
        let newlyAddedText = '';
        for (const entry of entries) {
            if (entry.disable || activatedUids.has(entry.uid)) continue;
            if (pass > 0 && entry.excludeRecursion) continue;

            let matched = false;
            let reason = '';
            if (entry.constant) {
                matched = true;
                reason = '常驻 (Constant)';
            } else {
                const primaryHit = (entry.key || []).find(k => matchKeyword(scanBuffer, k, entry.caseSensitive, entry.matchWholeWords));
                if (primaryHit) {
                    if (entry.selective && (entry.keysecondary || []).length > 0) {
                        const logic = Number(entry.selectiveLogic ?? 0); // 0: AND ANY, 1: NOT ALL, 2: NOT ANY, 3: AND ALL
                        const secHits = entry.keysecondary.filter(k => matchKeyword(scanBuffer, k, entry.caseSensitive, entry.matchWholeWords));
                        let secPass = false;
                        if (logic === 0) secPass = secHits.length > 0;
                        else if (logic === 1) secPass = secHits.length < entry.keysecondary.length;
                        else if (logic === 2) secPass = secHits.length === 0;
                        else if (logic === 3) secPass = secHits.length === entry.keysecondary.length;
                        if (secPass) {
                            matched = true;
                            reason = pass > 0 ? `递归命中: ${primaryHit}` : `选择性命中: ${primaryHit}`;
                        }
                    } else {
                        matched = true;
                        reason = pass > 0 ? `递归命中: ${primaryHit}` : `关键词命中: ${primaryHit}`;
                    }
                }
            }

            if (matched) {
                activatedUids.add(entry.uid);
                const tokens = estimateTokens(entry.content);
                activated.push({ entry, reason, tokens, pass });
                if (!entry.excludeRecursion) {
                    newlyAddedText += '\n' + (entry.content || '');
                }
            }
        }
        if (!newlyAddedText) break;
        scanBuffer += newlyAddedText;
    }

    const totalTokens = activated.reduce((sum, item) => sum + item.tokens, 0);
    return { activated, totalTokens };
}

// =========================================================================
// 6. Theme & Global Event Wiring
// =========================================================================
function applyTheme() {
    const html = document.documentElement;
    if (state.theme === 'dark') html.classList.add('dark');
    else html.classList.remove('dark');
}

function toggleMobileSidebar(open) {
    const sidebar = document.getElementById('left-sidebar');
    const backdrop = document.getElementById('sidebar-backdrop');
    if (open) {
        sidebar.classList.remove('-translate-x-full');
        backdrop.classList.remove('hidden');
    } else {
        sidebar.classList.add('-translate-x-full');
        backdrop.classList.add('hidden');
    }
}

// =========================================================================
// 7. Rendering Engine
// =========================================================================

function getCharacterCollection(c) {
    const tags = (c.data && c.data.tags) || [];
    if (tags.some(t => ['古风', '仙侠', '聊斋', '奇幻', '西幻'].includes(t))) return '古风 / 奇幻 / 仙侠';
    if (tags.some(t => ['校园', '高中', '大学'].includes(t))) return '现代校园';
    if (tags.some(t => ['都市', '豪门世家', '总裁', '现代'].includes(t))) return '都市 / 现代';
    if (tags.some(t => ['赛博朋克', '科幻', '无限流', '模拟器', '架空世界'].includes(t))) return '科幻 / 架空 / 无限流';
    return '其他角色';
}

function getCharacterLorebooks(char) {
    if (!char) return [];
    const linkedIds = new Set(char._linkedLoreIds || []);
    return state.lorebooks.filter(l => linkedIds.has(l._id));
}

function findSharedWorldBook(reference, books) {
    if (typeof reference !== 'string' || !reference.trim()) return undefined;
    const key = reference.trim();
    const byFile = books.find(book => (book._stFileId ?? book._id) === key);
    if (byFile) return byFile;
    const byTitle = books.filter(book => book.name === key);
    if (byTitle.length === 1) return byTitle[0];
}

function getCharacterWorldGroup(char) {
    const linked = getCharacterLorebooks(char)[0];
    if (linked) return { key: linked._id, name: linked.name || '未命名世界书' };
    const embedded = char.data.character_book;
    const name = typeof embedded?.name === 'string' ? embedded.name.trim() : '';
    const shared = findSharedWorldBook(name, state.lorebooks);
    if (shared) return { key: shared._id, name: shared.name };
    if (embedded) return { key: 'embedded:' + (name || char._id), name: name || char.data.name + ' · 内嵌世界书' };
    return { key: 'no-worldbook', name: '未关联世界书' };
}

function getCharacterTotalBookEntries(char) {
    const emb = (char.data.character_book && Array.isArray(char.data.character_book.entries)) ? char.data.character_book.entries.length : 0;
    let linked = 0;
    (char._linkedLoreIds || []).forEach(lid => {
        const l = state.lorebooks.find(x => x._id === lid);
        if (l && l.entries) linked += Object.keys(l.entries).length;
    });
    return { emb, linked, total: emb + linked };
}

function openLoreDrawer(char) {
    const drawer = document.getElementById('lore-drawer');
    const backdrop = document.getElementById('lore-drawer-backdrop');
    const body = document.getElementById('lore-drawer-body');
    const embEntries = (char.data.character_book && char.data.character_book.entries) || [];
    const linkedBooks = (char._linkedLoreIds || []).map(id => state.lorebooks.find(l => l._id === id)).filter(Boolean);

    let htmlParts = [];
    htmlParts.push(`
        <div class="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 pb-2 border-b border-slate-200 dark:border-slate-800">
          <span>当前角色：<strong class="text-slate-800 dark:text-slate-200">${escapeHtml(char.data.name)}</strong></span>
          <button type="button" id="btn-drawer-goto-book" class="text-indigo-600 dark:text-indigo-400 hover:underline font-medium">去编辑世界书 →</button>
        </div>
      `);

    if (embEntries.length > 0) {
        htmlParts.push(`<div class="text-[11px] font-semibold uppercase tracking-wider text-indigo-500 pt-1">内嵌角色书 (${embEntries.length})</div>`);
        embEntries.forEach(e => {
            const keys = (e.key || e.keys || []).join(', ');
            htmlParts.push(`
            <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1">
              <div class="flex items-center justify-between gap-2">
                <span class="text-xs font-semibold truncate">${escapeHtml(e.comment || '未命名')}</span>
                <span class="text-[10px] font-mono ${e.constant ? 'text-sky-500' : 'text-emerald-500'}">${e.constant ? '常驻' : '关键词'}</span>
              </div>
              ${keys ? `<div class="text-[10px] text-slate-400 truncate">触发词: ${escapeHtml(keys)}</div>` : ''}
              <p class="text-[11px] text-slate-600 dark:text-slate-300 line-clamp-2">${escapeHtml(e.content || '')}</p>
            </div>
          `);
        });
    }

    linkedBooks.forEach(lb => {
        const lEntries = Object.values(lb.entries || {});
        htmlParts.push(`
          <div class="flex items-center justify-between pt-2">
            <span class="text-[11px] font-semibold uppercase tracking-wider text-emerald-500">关联: ${escapeHtml(lb.name)} (${lEntries.length})</span>
            <button type="button" data-jump-lore="${escapeHtml(lb._id)}" class="text-[11px] text-emerald-600 dark:text-emerald-400 hover:underline">编辑</button>
          </div>
        `);
        lEntries.forEach(e => {
            const keys = (e.key || []).join(', ');
            htmlParts.push(`
            <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1">
              <div class="flex items-center justify-between gap-2">
                <span class="text-xs font-semibold truncate">${escapeHtml(e.comment || '未命名')}</span>
                <span class="text-[10px] font-mono ${e.constant ? 'text-sky-500' : 'text-emerald-500'}">${e.constant ? '常驻' : '关键词'}</span>
              </div>
              ${keys ? `<div class="text-[10px] text-slate-400 truncate">触发词: ${escapeHtml(keys)}</div>` : ''}
              <p class="text-[11px] text-slate-600 dark:text-slate-300 line-clamp-2">${escapeHtml(e.content || '')}</p>
            </div>
          `);
        });
    });

    if (embEntries.length === 0 && linkedBooks.length === 0) {
        htmlParts.push('<div class="py-10 text-center text-xs text-slate-400">暂无内嵌或关联的世界书条目</div>');
    }

    body.innerHTML = htmlParts.join('');
    drawer.classList.remove('translate-x-full');
    backdrop.classList.remove('hidden');
    if (window.lucide) lucide.createIcons();

    const gotoBtn = document.getElementById('btn-drawer-goto-book');
    if (gotoBtn) {
        gotoBtn.addEventListener('click', () => {
            closeLoreDrawer();
            state.charTab = 'book';
            saveState();
            renderMainEditor();
            activateDblClickFields(document.getElementById('main-editor'));
            if (window.lucide) lucide.createIcons();
        });
    }
    body.querySelectorAll('[data-jump-lore]').forEach(b => {
        b.addEventListener('click', () => {
            closeLoreDrawer();
            state.mode = 'lorebooks';
            state.selectedLoreId = b.getAttribute('data-jump-lore');
            saveState();
            renderAll();
        });
    });
}

function closeLoreDrawer() {
    document.getElementById('lore-drawer').classList.add('translate-x-full');
    document.getElementById('lore-drawer-backdrop').classList.add('hidden');
}


// =========================================================================
// 6.5 Right Sidebar: Mobile Chat Simulator & Node Branching Timeline
// =========================================================================
function formatMacros(text, charName) {
    return (text || '')
        .replace(/\{\{char\}\}/gi, charName || '角色')
        .replace(/\{\{user\}\}/gi, state.userName || '你');
}

function ensureCharChatTree(char) {
    if (!char) return null;
    if (!state.chatTrees) state.chatTrees = {};
    if (!state.chatTrees[char._id]) {
        const rootId = uidGen('branch');
        const firstText = char.data.first_mes || `你好，我是 ${char.data.name || '角色'}。`;
        const firstId = uidGen('node');
        state.chatTrees[char._id] = {
            activeBranchId: rootId,
            activeNodeId: firstId,
            greetingIdx: 0,
            branches: {
                [rootId]: {
                    id: rootId, openingId: 0,
                    name: '主线',
                    parentBranchId: null,
                    forkFromNodeId: null,
                    pendingOpeningVideo: true,
                    nodes: [
                        {
                            id: firstId,
                            turn: 1,
                            role: 'char',
                            content: firstText,
                            triggeredLore: [],
                            timestamp: Date.now(),
                        },
                    ],
                },
            },
        };
        saveState();
    }
    return state.chatTrees[char._id];
}

// Keep the cursor and composition of each opening. A swipe never rewrites a saved branch.
function activateOpening(tree, index, content) {
    const old = tree.branches[tree.activeBranchId];
    tree.cursors ??= new Map();
    if (old) tree.cursors.set(tree.greetingIdx, { branch: old, node: tree.activeNodeId });
    const cursor = tree.cursors.get(index);
    let branch = cursor?.branch;
    if (!branch || tree.branches[branch.id] !== branch) {
        const id = uidGen('branch');
        branch = { id, openingId: index, name: '主线', pendingOpeningVideo: true,
            nodes: [{ id: uidGen('node'), turn: 1, role: 'char', content, triggeredLore: [], timestamp: Date.now() }] };
        tree.branches[id] = branch;
    }
    tree.greetingIdx = index;
    tree.activeBranchId = branch.id;
    tree.activeNodeId = branch.nodes.find(n => n.id === cursor?.node)?.id ?? branch.nodes.at(-1).id;
}

function switchOpening(char, index) {
    const greetings = [char.data.first_mes, ...(char.data.alternate_greetings ?? [])];
    const tree = ensureCharChatTree(char);
    if (index === tree.greetingIdx || !Number.isInteger(index) || index < 0 || index >= greetings.length) return;
    activateOpening(tree, index, greetings[index]);
    renderAll();
}

function getCombinedLorebookForChar(char) {
    const combined = {};
    let idx = 0;
    const emb = (char.data.character_book && char.data.character_book.entries) || [];
    emb.forEach(e => { combined[String(idx++)] = normalizeLoreEntry(e, idx); });
    getCharacterLorebooks(char).forEach(lb => {
        Object.values(lb.entries || {}).forEach(le => {
            combined[String(idx++)] = normalizeLoreEntry(le, idx);
        });
    });
    return { entries: combined, recursiveScanning: true, tokenBudget: 1024 };
}

const activeReplies = new Set();
const playtestAudio = new Map();
let playtestInputMode = 'keyboard';
let stopActiveRecording;

function playtestAvatar(char) {
    return char._avatar
        ? `<img src="${escapeHtml(char._avatar)}" alt="${escapeHtml(char.data.name)}" class="w-8 h-8 rounded-full object-cover border border-white/20 shrink-0" />`
        : `<div class="w-8 h-8 rounded-full bg-indigo-500 text-white flex items-center justify-center text-xs font-bold shrink-0">${escapeHtml((char.data.name || '?').slice(0, 1))}</div>`;
}

async function sendChatMessage(char, text) {
    const tree = ensureCharChatTree(char);
    const branch = tree.branches[tree.activeBranchId];
    if (!branch || !text.trim() || activeReplies.has(branch.id)) return;

    // Truncate if user jumped back to an earlier node before typing, OR append after activeNodeId
    const activeIdx = branch.nodes.findIndex(n => n.id === tree.activeNodeId);
    if (activeIdx !== -1 && activeIdx < branch.nodes.length - 1) {
        // Auto-fork if user sends from a historical node on current branch!
        forkBranchFromNode(char, tree.activeBranchId, tree.activeNodeId, text.trim());
        return;
    }

    const userNode = {
        id: uidGen('node'),
        turn: branch.nodes.length + 1,
        role: 'user',
        content: text.trim(),
        triggeredLore: [],
        timestamp: Date.now(),
    };
    activeReplies.add(branch.id);
    delete branch.scrollTop;
    branch.nodes.push(userNode);
    tree.activeNodeId = userNode.id;
    saveState();
    renderRightSidebar();

    // Run Worldbook Trigger Engine on recent messages
    const voiceReply = !ApiService.isOfficial && (branch.voiceReply ?? Boolean(branch.publishedSession));
    let replyContent = '';
    let playingSegment;
    const pendingAudio = new Map();
    const updatePublished = update => {
        if (update.reset) {
            for (const segment of pendingAudio.values()) URL.revokeObjectURL(segment.url);
            pendingAudio.clear();
        }
        if (update.audio) pendingAudio.set(update.segment, {
            blocks: update.blocks, url: URL.createObjectURL(update.audio),
        });
        const pending = document.querySelector('[data-streaming-branch]');
        if (pending?.dataset.streamingBranch !== branch.id) return;
        const nearbyBottom = pending.parentElement.parentElement;
        const follow = nearbyBottom.scrollHeight - nearbyBottom.scrollTop - nearbyBottom.clientHeight < 64;
        if (update.reset) pending.replaceChildren();
        if (update.preview && !pendingAudio.size) {
            pending.innerHTML = storyPreviewBlocks(update.preview, playtestAvatar(char), char.data.name);
        }
        if (update.audio) {
            if (pendingAudio.size === 1) pending.replaceChildren();
            const row = document.createElement('div');
            row.dataset.segment = update.segment;
            row.innerHTML = renderVoiceSegments([pendingAudio.get(update.segment)], playtestAvatar(char), char.data.name);
            const later = [...pending.children].find(item => Number(item.dataset.segment) > update.segment);
            pending.insertBefore(row, later ?? null);
            bindPlaytestVoice(row, pending.closest('aside') ?? pending);
        }
        if (follow) nearbyBottom.scrollTop = nearbyBottom.scrollHeight;
    };
    try {
        replyContent = branch.publishedSession
            ? await ApiService.generatePublishedReply(branch.publishedSession, userNode.content, state.userName, voiceReply, updatePublished)
            : await ApiService.generateReply({
                char,
                branch,
                openingId: branch.openingId ?? 0,
                voice: voiceReply,
                onUpdate: updatePublished,
                triggeredLore: ApiService.isOfficial ? simulateLorebookTriggers(getCombinedLorebookForChar(char),
                    branch.nodes.slice(-4).map(node => node.content).join('\n')).activated : [],
            });
    } catch (err) {
        activeReplies.delete(branch.id);
        branch.nodes.pop();
        if (tree.activeBranchId === branch.id) tree.activeNodeId = branch.nodes.at(-1)?.id;
        else if (tree.cursors?.get(branch.openingId)?.branch === branch) tree.cursors.get(branch.openingId).node = branch.nodes.at(-1)?.id;
        branch.composer ||= text;
        if (getSelectedCharacter() !== char || tree.activeBranchId !== branch.id) return;
        renderRightSidebar();
        if (getSelectedCharacter()?._id === char._id && tree.activeBranchId === branch.id) {
            const input = document.getElementById('phone-chat-input');
            if (input) {
                input.value = branch.composer;
                fitPlaytestComposer(input);
            }
        }
        showToast(err.message, 'error');
        return;
    } finally {
        const pending = document.querySelector('[data-streaming-branch]');
        if (pending?.dataset.streamingBranch === branch.id) {
            for (const row of pending.children) {
                const audio = row.querySelector('audio');
                if (audio && !audio.paused) playingSegment = { index: Number(row.dataset.segment), time: audio.currentTime };
            }
        }
        for (const segment of pendingAudio.values()) URL.revokeObjectURL(segment.url);
    }

    const charNode = {
        id: uidGen('node'),
        turn: branch.nodes.length + 1,
        role: 'char',
        content: typeof replyContent === 'string' ? replyContent : replyContent.content,
        source: typeof replyContent === 'string' ? undefined : replyContent.source,
        storyTurn: typeof replyContent === 'string' ? undefined : replyContent.turn,
        storySequence: typeof replyContent === 'string' ? undefined : replyContent.sequence,
        triggeredLore: [],
        timestamp: Date.now(),
    };
    if (replyContent.voiceSegments?.length) {
        playtestAudio.set(charNode.id, replyContent.voiceSegments.map(segment => ({
            blocks: segment.blocks, url: segment.audio ? URL.createObjectURL(segment.audio) : null,
        })));
    } else if (voiceReply) charNode.audioUnavailable = true;
    delete branch.scrollTop;
    branch.nodes.push(charNode);
    if (tree.activeBranchId === branch.id) tree.activeNodeId = charNode.id;
    else if (tree.cursors?.get(branch.openingId)?.branch === branch) tree.cursors.get(branch.openingId).node = charNode.id;
    if (!ApiService.isOfficial && !branch.publishedSession) {
        try { await ApiService.saveDraftStory(char, branch); } catch (error) { showToast('草稿故事未保存：' + error.message, 'error'); }
    }
    activeReplies.delete(branch.id);
    if (getSelectedCharacter() !== char || tree.activeBranchId !== branch.id) return;
    saveState();
    renderRightSidebar();
    let resumedVoice;
    if (playingSegment && getSelectedCharacter()?._id === char._id && tree.activeBranchId === branch.id) {
        const message = document.querySelector(`[data-voice-node="${charNode.id}"]`);
        const audio = message?.querySelectorAll('.story-voice-segment')[playingSegment.index]?.querySelector('audio');
        if (audio) {
            audio.currentTime = playingSegment.time;
            resumedVoice = audio;
            void audio.play().catch(() => {});
        }
    }
    autoplayPlaytestNodeVideos(char, tree, branch, charNode, resumedVoice);
}

async function forkBranchFromNode(char, sourceBranchId, nodeId, pendingUserText = '') {
    const tree = ensureCharChatTree(char);
    const srcBranch = tree.branches[sourceBranchId];
    if (!srcBranch) return;
    const idx = srcBranch.nodes.findIndex(n => n.id === nodeId);
    if (idx === -1 || activeReplies.has(sourceBranchId)) return;

    let fork, draftFork;
    if (srcBranch.publishedSession) {
        const sequence = srcBranch.nodes[idx].storySequence;
        if (!Number.isSafeInteger(sequence)) {
            showToast('请选择已生成的角色回复作为分支起点。');
            return;
        }
        try {
            fork = await ApiService.forkPublishedStory(srcBranch.publishedSession, sequence, state.userName);
        } catch (error) {
            showToast(error.message, 'error');
            return;
        }
    } else if (!ApiService.isOfficial) {
        try {
            await ApiService.saveDraftStory(char, srcBranch);
            draftFork = await ApiService.forkDraftStory(char, srcBranch, nodeId);
        } catch (error) {
            showToast(error.message, 'error');
            return;
        }
    }
    const branchCount = Object.keys(tree.branches).length;
    const newBranchId = uidGen('branch');
    const slicedNodes = srcBranch.nodes.slice(0, idx + 1).map(n => ({ ...n }));
    tree.branches[newBranchId] = {
        id: newBranchId,
        name: fork?.title ?? draftFork?.name ?? `分支 ${branchCount}（从第 ${idx + 1} 条消息）`,
        ...(fork && { publishedSession: fork.session, main_chat: fork.main_chat, sceneVideos: srcBranch.sceneVideos, openingImage: srcBranch.openingImage }),
        ...(draftFork && { draftStoryId: draftFork.id, draftRevision: draftFork.revision, main_chat: draftFork.main_chat }),
        parentBranchId: sourceBranchId,
        forkFromNodeId: nodeId,
        openingId: srcBranch.openingId,
        nodes: slicedNodes,
    };
    if (tree.activeBranchId !== sourceBranchId || getSelectedCharacter()?._id !== char._id || state.chatTrees[char._id] !== tree) return;
    tree.activeBranchId = newBranchId;
    tree.activeNodeId = slicedNodes[slicedNodes.length - 1].id;
    saveState();
    renderRightSidebar();
    showToast(`已从第 ${idx + 1} 轮开启新分支`, 'success');
    if (pendingUserText) {
        sendChatMessage(char, pendingUserText);
    }
}

const openingPreviews = new WeakMap();

function fetchStoryOpening(char, index, content) {
    let previews = openingPreviews.get(char);
    if (!previews) {
        previews = new Map();
        openingPreviews.set(char, previews);
    }
    const signature = JSON.stringify([content, char.data.name, char.data.nickname,
        char.data.extensions?.regex_scripts, char._aita?.draft?.scenePolicy]);
    const previous = previews.get(index);
    if (previous?.signature === signature) return previous.request;
    const request = ApiService.previewOpening(char, index).catch(error => {
        if (previews.get(index)?.request === request) previews.delete(index);
        throw error;
    });
    previews.set(index, { signature, request });
    return request;
}

function storyPreviewStatus(turn) {
    if (!turn) return '';
    const fields = [
        ['heart', '好感', turn.status?.affinity], ['smile', '心情', turn.status?.mood],
        ['quote', '心声', turn.status?.thought], ['map-pin', '地点', turn.scene?.[0]],
    ];
    return fields.filter(([, , value]) => value !== undefined && value !== '').map(([icon, label, value]) =>
        `<div><i data-lucide="${icon}" aria-hidden="true"></i><span aria-label="${label}">${escapeHtml(String(value))}</span></div>`).join('');
}

function storyPreviewBlocks(turn, avatar, characterName) {
    let html = '';
    let dialogue;
    const flush = () => {
        if (!dialogue) return;
        html += `<div class="story-preview-line">${avatar}<div class="story-preview-bubble">
            ${dialogue.speaker !== characterName ? `<small>${escapeHtml(dialogue.speaker)}</small>` : ''}
            <div>${escapeHtml(dialogue.text)}</div>
            ${dialogue.actions.map(action => `<em>${escapeHtml(action)}</em>`).join('')}
        </div></div>`;
        dialogue = undefined;
    };
    for (const block of turn.blocks ?? []) {
        const text = block.text.trim();
        if (!text) continue;
        if (block.speaker) {
            flush();
            dialogue = { ...block, actions: [] };
        } else if (dialogue && /^(?:（[\s\S]*）|\([\s\S]*\))$/u.test(text)) {
            dialogue.actions.push(text);
        } else {
            flush();
            html += `<p class="story-preview-narration">${escapeHtml(text)}</p>`;
        }
    }
    flush();
    return html;
}

function renderVoiceSegments(segments, avatar, characterName) {
    return segments.map(({ blocks, url, archived }) => {
        const transcript = storyPreviewBlocks({ blocks }, avatar, characterName);
        if (!url) return transcript + '<p class="story-preview-narration">这段语音未生成</p>';
        return `<div class="story-voice-segment">
            <div class="story-preview-line">${avatar}
                <button type="button" class="story-voice-play" aria-label="播放语音" aria-pressed="false">
                    <span class="story-voice-waves" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
                    <span class="story-voice-duration" aria-label="语音时长">…</span>
                </button>
                <button type="button" class="story-voice-transcribe" aria-expanded="false">转文字</button>
            </div>
            <audio preload="${archived ? 'none' : 'metadata'}" src="${escapeHtml(url)}"></audio>
            <div class="story-voice-transcript" hidden>${transcript}</div>
        </div>`;
    }).join('');
}

function bindPlaytestVoice(scope, aside = scope) {
    for (const row of scope.querySelectorAll('.story-voice-segment')) {
        const audio = row.querySelector('audio');
        const play = row.querySelector('.story-voice-play');
        const transcribe = row.querySelector('.story-voice-transcribe');
        const transcript = row.querySelector('.story-voice-transcript');
        const duration = row.querySelector('.story-voice-duration');
        audio.onloadedmetadata = () => {
            if (Number.isFinite(audio.duration)) duration.textContent = Math.ceil(audio.duration) + '″';
        };
        const sync = () => {
            play.setAttribute('aria-pressed', String(!audio.paused));
            play.setAttribute('aria-label', audio.paused ? '播放语音' : '暂停语音');
        };
        audio.onplay = audio.onpause = audio.onended = sync;
        play.onclick = () => {
            if (!audio.paused) {
                audio.pause();
                return;
            }
            for (const other of aside.querySelectorAll('.story-voice-segment audio')) {
                if (other !== audio) other.pause();
            }
            void audio.play().catch(() => showToast('语音播放失败，请重试。', 'error'));
        };
        transcribe.onclick = () => {
            transcript.hidden = !transcript.hidden;
            transcribe.setAttribute('aria-expanded', String(!transcript.hidden));
            transcribe.textContent = transcript.hidden ? '转文字' : '收起文字';
        };
    }
}

function restorePublishedVoice(aside, session, nodes, avatar, characterName) {
    const messages = aside.querySelector('.story-preview-messages');
    if (!messages) return;
    const rows = new Map([...messages.querySelectorAll('[data-archived-voice]')]
        .map(row => [row.dataset.archivedVoice, row]));
    if (!rows.size) return;

    async function refresh() {
        if (!messages.isConnected) return;
        try {
            const { segments } = await ApiService.publishedVoiceManifest(session);
            if (!messages.isConnected) return;
            const byTurn = new Map();
            for (const segment of segments) {
                if (!byTurn.has(segment.sequence)) byTurn.set(segment.sequence, []);
                byTurn.get(segment.sequence).push(segment);
            }
            for (const node of nodes) {
                const row = rows.get(String(node.storySequence));
                const archived = byTurn.get(node.storySequence);
                if (!row || !archived?.length || playtestAudio.has(node.id)) continue;
                const signature = archived.map(segment => segment.audio_id).join(',');
                if (row.dataset.voiceSignature === signature) continue;
                const playing = [...row.querySelectorAll('audio')].some(audio => !audio.paused);
                if (playing) continue;
                row.dataset.voiceSignature = signature;
                const voice = archived.map(segment => ({
                    blocks: segment.blocks,
                    archived: true,
                    url: '/v1/story/voice/' + encodeURIComponent(session) + '/' + encodeURIComponent(segment.audio_id),
                }));
                const expected = Math.min(8, Math.max(1, node.storyTurn.blocks.filter(block => block.speaker).length));
                row.innerHTML = renderVoiceSegments(voice, avatar, characterName) +
                    (voice.length < expected ? storyPreviewBlocks(node.storyTurn, avatar, characterName) : '');
                bindPlaytestVoice(row, aside);
            }
        } catch {
            // The story text stays readable when archival is disabled or temporarily unavailable.
        }
    }

    void refresh();
    for (const delay of [4000, 15000, 35000]) setTimeout(refresh, delay);
}

function bindStoryAssistance(aside, char, branch, input, visibleNodes, showKeyboard) {
    const panel = aside.querySelector('#published-suggestions-panel');
    if (!panel) return;
    const current = branch.publishedSession ? branch : { ...branch, nodes: visibleNodes };
    const toggle = aside.querySelector('#btn-published-suggestions');
    const draft = aside.querySelector('#btn-published-draft');
    const refresh = aside.querySelector('#btn-published-refresh');
    const rows = aside.querySelector('#published-suggestion-rows');
    let suggestions = [];
    const show = open => {
        panel.hidden = !open;
        toggle.setAttribute('aria-expanded', String(open));
    };
    async function load(previous) {
        refresh.disabled = true;
        rows.textContent = '正在生成建议…';
        try {
            const result = await ApiService.storySuggestions(char, current, state.userName, previous);
            if (!panel.isConnected) return;
            suggestions = result;
            rows.replaceChildren(...suggestions.map(({ label, text }) => {
                const button = document.createElement('button');
                button.type = 'button';
                if (label) {
                    const tag = document.createElement('span');
                    tag.className = 'story-suggestion-tag';
                    tag.textContent = label;
                    button.append(tag);
                }
                const message = document.createElement('span');
                message.className = 'story-suggestion-text';
                message.textContent = text;
                button.append(message);
                button.onclick = () => {
                    if (input.value.trim()) {
                        showToast('输入框已有草稿，请先发送或清空。');
                        return;
                    }
                    show(false);
                    void sendChatMessage(char, text);
                };
                return button;
            }));
        } catch (error) {
            rows.textContent = error.message;
        } finally {
            refresh.disabled = false;
        }
    }
    toggle.onclick = () => {
        const opening = panel.hidden;
        show(opening);
        if (opening && !suggestions.length && !refresh.disabled) void load([]);
    };
    refresh.onclick = () => void load(suggestions.map(({ text }) => text));
    draft.onclick = async () => {
        if (input.value.trim()) {
            showToast('输入框已有草稿，请先发送或清空。');
            return;
        }
        show(false);
        draft.disabled = true;
        try {
            const text = await ApiService.storyPlayerDraft(char, current, state.userName);
            if (input.isConnected && !input.value.trim()) {
                input.value = text;
                showKeyboard();
            }
        } catch (error) {
            if (input.isConnected) showToast(error.message, 'error');
        } finally {
            draft.disabled = false;
        }
    };
}

function fitPlaytestComposer(input) {
    if (input.hidden || CSS.supports('field-sizing', 'content')) return;
    input.style.height = 'auto';
    input.style.height = input.scrollHeight + 'px';
}

function bindPlaytestInput(aside, branch, input, sendButton) {
    const mode = aside.querySelector('#phone-keyboard-mode');
    const hold = aside.querySelector('#phone-hold-to-talk');
    if (!mode || !hold) return;
    const supported = navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== 'undefined'
        && MediaRecorder.isTypeSupported('audio/mp4');
    let recording;
    function showMode() {
        const voice = playtestInputMode === 'voice' && supported;
        input.hidden = sendButton.hidden = Boolean(voice);
        hold.hidden = !voice;
        mode.setAttribute('aria-label', voice ? '切换到键盘输入' : '切换到语音输入');
        mode.title = mode.getAttribute('aria-label');
        mode.innerHTML = `<i data-lucide="${voice ? 'keyboard' : 'mic'}"></i>`;
        window.lucide?.createIcons();
    }
    function showKeyboard() {
        playtestInputMode = 'keyboard';
        showMode();
        fitPlaytestComposer(input);
        input.focus();
    }
    mode.onclick = () => {
        if (!supported) {
            showToast('当前浏览器不支持 App 使用的 MP4 录音，请使用键盘输入。');
            return;
        }
        if (input.hidden) {
            showKeyboard();
        } else {
            playtestInputMode = 'voice';
            showMode();
        }
    };
    function stop(cancel = false) {
        const capture = recording;
        if (!capture) return;
        capture.cancelled ||= cancel;
        capture.released = true;
        clearTimeout(capture.timer);
        if (capture.recorder?.state === 'recording') capture.recorder.stop();
    }
    stopActiveRecording = () => stop(true);
    async function start() {
        if (!supported || recording || activeReplies.has(branch.id)) return;
        const capture = { chunks: [] };
        recording = capture;
        hold.textContent = '准备录音…';
        let stream;
        try {
            stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            if (capture.released || !hold.isConnected) {
                if (hold.isConnected && !capture.cancelled) showToast('麦克风已就绪，请重新按住说话。');
                return;
            }
            const recorder = new MediaRecorder(stream, { mimeType: 'audio/mp4', audioBitsPerSecond: 64000 });
            capture.recorder = recorder;
            const stopped = new Promise((resolve, reject) => {
                recorder.ondataavailable = event => capture.chunks.push(event.data);
                recorder.onstop = resolve;
                recorder.onerror = () => reject(new Error('录音失败，请重试。'));
            });
            const started = performance.now();
            recorder.start();
            capture.timer = setTimeout(stop, 40000);
            hold.textContent = '松开转文字';
            await stopped;
            const duration = (performance.now() - started) / 1000;
            if (capture.cancelled || duration < .25 || !hold.isConnected) return;
            stream.getTracks().forEach(track => track.stop());
            hold.textContent = '正在转文字…';
            const text = await ApiService.transcribeRecording(branch.publishedSession,
                new Blob(capture.chunks, { type: 'audio/mp4' }), duration);
            if (!capture.cancelled && input.isConnected && text) {
                input.value = [input.value, text].filter(Boolean).join(' ');
                showKeyboard();
            }
        } catch (error) {
            if (!capture.cancelled && hold.isConnected) {
                showToast(error.name === 'NotAllowedError' ? '请允许麦克风权限后重试。' : error.message, 'error');
            }
        } finally {
            stream?.getTracks().forEach(track => track.stop());
            clearTimeout(capture.timer);
            recording = null;
            hold.textContent = '按住说话';
        }
    }
    hold.onpointerdown = event => {
        if (event.button !== 0) return;
        hold.setPointerCapture(event.pointerId);
        void start();
    };
    hold.onpointerup = () => stop();
    hold.onpointercancel = hold.onlostpointercapture = () => {
        if (!recording?.released) stop(true);
    };
    hold.onkeydown = event => {
        if (event.code !== 'Space') return;
        event.preventDefault();
        if (!event.repeat) void start();
    };
    hold.onkeyup = event => {
        if (event.code !== 'Space') return;
        event.preventDefault();
        stop();
    };
    hold.onblur = () => {
        if (!recording?.released) stop(true);
    };
    showMode();
    return showKeyboard;
}

function bindPlaytestStories(aside, char, tree, branch, openingId) {
    const menu = aside.querySelector('#phone-story-menu');
    if (!menu) return;
    const create = aside.querySelector('#phone-new-story');
    const createDraft = aside.querySelector('#phone-new-draft-story');
    const list = aside.querySelector('#phone-story-list');
    const feedback = aside.querySelector('#phone-story-feedback');
    function select(target) {
        if (!menu.isConnected || getSelectedCharacter()?._id !== char._id || Number(target.openingId) !== openingId) return;
        tree.activeBranchId = target.id;
        tree.activeNodeId = target.nodes.at(-1)?.id;
        saveState();
        renderRightSidebar();
    }
    function fromHistory(session, title, history, storyMedia, character, parent) {
        const nodes = [];
        for (const [sequence, { choice, turn }] of history.entries()) {
            if (choice) nodes.push({ id: uidGen('node'), turn: nodes.length + 1, role: 'user', content: choice, triggeredLore: [] });
            nodes.push({ id: uidGen('node'), turn: nodes.length + 1, role: 'char', storyTurn: turn, storySequence: sequence, triggeredLore: [],
                content: turn.blocks.map(block => block.speaker ? `${block.speaker}：「${block.text}」` : block.text).join('\n') });
        }
        const id = uidGen('branch');
        const created = { id, name: title || '故事', openingId: history[0]?.turn?.opening_id ?? openingId,
            publishedSession: session, main_chat: parent, sceneVideos: storyMedia?.scene_videos ?? character?.scene_videos,
            openingImage: storyMedia?.opening_image, nodes };
        tree.branches[id] = created;
        return created;
    }
    function addOption(label, selected, run) {
        const item = document.createElement('button');
        item.type = 'button';
        item.textContent = label;
        if (selected) item.setAttribute('aria-current', 'true');
        item.onclick = async () => {
            item.disabled = true;
            try { await run(); } catch (error) { feedback.textContent = error.message; } finally { item.disabled = false; }
        };
        list.append(item);
    }

    menu.ontoggle = async () => {
        if (!menu.open) return;
        list.replaceChildren();
        feedback.textContent = '';
        for (const local of Object.values(tree.branches).filter(item => Number(item.openingId) === openingId && !item.publishedSession && !item.draftRevision)) {
            addOption(local.name, local.id === branch.id, () => select(local));
        }
        try {
            const { stories } = await ApiService.listDraftStories(char);
            if (!menu.isConnected || !menu.open) return;
            for (const story of stories) {
                if (Number(story.opening_id) !== openingId) continue;
                const local = Object.values(tree.branches).find(item => item.draftStoryId === story.id);
                addOption('草稿 · ' + story.name, local?.id === branch.id, async () => {
                    if (local?.draftRevision === story.revision) return select(local);
                    const opened = await ApiService.readDraftStory(char, story.id);
                    if (!menu.isConnected || Number(opened.opening_id) !== openingId) return;
                    const id = local?.id ?? uidGen('branch');
                    const restored = { id, name: opened.name, openingId: opened.opening_id, nodes: opened.nodes,
                        draftStoryId: opened.id, draftRevision: opened.revision, main_chat: opened.main_chat };
                    tree.branches[id] = restored;
                    select(restored);
                });
            }
            if (!char._aita?.active_release) return;
            const { sessions } = await ApiService.listPublishedStories(char);
            if (!menu.isConnected || !menu.open) return;
            for (const { session, title, updatedAt, opening_id } of sessions) {
                if (Number(opening_id ?? 0) !== openingId) continue;
                const local = Object.values(tree.branches).find(item => item.publishedSession === session);
                const date = Number.isFinite(updatedAt) ? new Date(updatedAt).toLocaleString() : '';
                const name = title || '故事';
                addOption(date ? `${name} · ${date}` : name, local?.id === branch.id, async () => {
                    if (local) return select(local);
                    const opened = await ApiService.resumePublishedStory(char, session);
                    if (!menu.isConnected || Number(opened.history[0]?.turn?.opening_id ?? 0) !== openingId) return;
                    select(fromHistory(session, name, opened.history, opened.story_media, opened.character, opened.main_chat));
                });
            }
        } catch (error) {
            feedback.textContent = error.message;
        }
    };
    async function newDraftStory() {
        const id = uidGen('branch');
        const first = [char.data.first_mes, ...(char.data.alternate_greetings ?? [])][openingId] ?? '';
        const created = { id, name: '新草稿故事', openingId, pendingOpeningVideo: true, nodes: [
            { id: uidGen('node'), turn: 1, role: 'char', content: first },
        ] };
        await ApiService.saveDraftStory(char, created);
        tree.branches[id] = created;
        select(created);
    }

    if (createDraft) createDraft.onclick = async () => {
        createDraft.disabled = true;
        try { await newDraftStory(); } catch (error) { feedback.textContent = error.message; } finally { createDraft.disabled = false; }
    };
    create.onclick = async () => {
        create.disabled = true;
        try {
            if (char._aita?.active_release) {
                const opened = await ApiService.startPublishedStory(char, openingId, state.userName);
                const story = fromHistory(opened.session, '新故事', [{ turn: opened.turn }], opened.story_media, opened.character);
                story.pendingOpeningVideo = true;
                select(story);
            } else {
                await newDraftStory();
            }
        } catch (error) {
            feedback.textContent = error.message;
        } finally {
            create.disabled = false;
        }
    };
}

function showPlaytestVideo(aside, path, label, autoplay, trigger, onEnded) {
    if (!path || aside.querySelector('dialog[data-story-video][open]')) return;
    aside.querySelectorAll('audio').forEach(audio => audio.pause());
    const idle = aside.querySelector('[data-story-scene-video]');
    idle?.pause();
    const dialog = document.createElement('dialog');
    dialog.dataset.storyVideo = '';
    dialog.className = 'rounded-xl bg-slate-900 text-white max-w-full';
    dialog.setAttribute('aria-label', label);
    const media = document.createElement('video');
    media.className = 'max-w-full';
    media.style.maxHeight = '75vh';
    media.controls = true;
    media.playsInline = true;
    media.muted = autoplay;
    media.src = path;
    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'p-3 text-sm';
    close.textContent = '跳过' + label;
    close.onclick = () => dialog.close();
    let finished = false;
    media.onended = () => {
        finished = true;
        dialog.close();
    };
    media.onerror = () => {
        if (!dialog.open) return;
        dialog.close();
        showToast(label + '暂时无法播放。', 'error');
    };
    dialog.onclose = () => {
        media.pause();
        media.removeAttribute('src');
        dialog.remove();
        trigger?.focus();
        if (idle?.isConnected && idle.getAttribute('src')) void idle.play().catch(() => {});
        if (finished) onEnded?.();
    };
    dialog.append(media, close);
    aside.append(dialog);
    dialog.showModal();
    void media.play().catch(() => {});
}

function bindPlaytestOpeningVideo(aside, branch, video) {
    const trigger = aside.querySelector('#phone-opening-video');
    if (!trigger || !video) return;
    const play = (autoplay) => {
        trigger.setAttribute('aria-label', '重播开场视频');
        trigger.title = '重播开场视频';
        branch.playedOpeningVideo = true;
        showPlaytestVideo(aside, video.path, '开场视频', autoplay, trigger);
    };
    trigger.onclick = () => play(false);
    if (branch.pendingOpeningVideo) play(true);
    delete branch.pendingOpeningVideo;
}

function nodeVideoPath(char, branch, id) {
    if (branch.publishedSession) return '/v1/story/node-video/' + encodeURIComponent(branch.publishedSession) + '/' + encodeURIComponent(id);
    const video = char.data.extensions?.aita_media?.nodes?.find(node => node.id === id)?.video;
    return video ? ApiService.characterMediaPath('node_video', video.asset) : '';
}

function playtestNodeUnlocks(node, char) {
    return (node.storyTurn?.node_unlocks ?? []).map(unlock => {
        const label = escapeHtml('已解锁 · ' + unlock.name);
        const achievement = char.data.extensions?.aita_media?.achievements?.find(item => item.id === unlock.achievement_id);
        const badge = achievement ? `<p class="story-preview-narration">成就条件达成 · ${escapeHtml(achievement.name)}</p>` : '';
        return (unlock.video
            ? `<button type="button" class="story-preview-narration underline" data-node-video="${escapeHtml(unlock.id)}">${label} · 播放视频</button>`
            : `<p class="story-preview-narration">${label}</p>`) + badge;
    }).join('');
}

function autoplayPlaytestNodeVideos(char, tree, branch, reply, voice) {
    const pending = (reply.storyTurn?.node_unlocks ?? []).filter(node => node.video?.autoplay);
    if (!pending.length) return;
    const aside = document.getElementById('right-chat-sidebar');
    const message = aside?.querySelector(`[data-voice-node="${reply.id}"]`);
    function playNext() {
        if (getSelectedCharacter()?._id !== char._id || tree.activeBranchId !== branch.id
            || branch.nodes.at(-1) !== reply || (message && !message.isConnected)) return;
        const node = pending.shift();
        if (!node || !aside) return;
        const trigger = [...aside.querySelectorAll('[data-node-video]')].find(button => button.dataset.nodeVideo === node.id);
        if (!trigger) return;
        showPlaytestVideo(aside, nodeVideoPath(char, branch, node.id), '节点视频', true, trigger, playNext);
    }
    if (voice && !voice.paused) {
        const finished = () => {
            voice.removeEventListener('ended', finished);
            voice.removeEventListener('pause', finished);
            playNext();
        };
        voice.addEventListener('ended', finished);
        voice.addEventListener('pause', finished);
    } else playNext();
}

function openingSceneName(greeting) {
    return /^\s*<场景>\s*([^|｜<>\n]+)[|｜]/u.exec(greeting ?? '')?.[1]?.trim() ?? '';
}

function showPlaytestSceneIdle(aside, char, branch, location) {
    const player = aside.querySelector('[data-story-scene-video]');
    if (!player) return;
    const media = char.data.extensions?.aita_media;
    const index = branch.openingId ?? state.chatTrees[char._id]?.greetingIdx ?? 0;
    const greeting = [char.data.first_mes, ...(char.data.alternate_greetings ?? [])][index];
    const opening = openingSceneName(greeting) === location ? media?.openings?.[index] : undefined;
    const poster = aside.querySelector('[data-story-scene-image]');
    const publishedImage = branch.openingImage;
    const image = branch.publishedSession
        ? (publishedImage?.location === location && publishedImage.path?.startsWith('/story/opening-image/')
            ? '/v1' + publishedImage.path : '')
        : (opening?.image_asset ? ApiService.characterMediaPath('opening_image', opening.image_asset) : '');
    const openingIdle = opening?.idle_asset;
    const asset = openingIdle ?? media?.scenes?.[location];
    const released = branch.sceneVideos?.[location];
    const path = branch.publishedSession
        ? (typeof released === 'string' && released.startsWith('/story/scene-video/') ? '/v1' + released : '')
        : (typeof asset === 'string' ? ApiService.characterMediaPath('scene_idle', asset) : '');
    const cover = aside.querySelector('[data-story-fallback-cover]');
    const refreshCover = () => {
        if (!cover) return;
        const hasSceneImage = poster?.hasAttribute('src') && !poster.dataset.failed;
        const hasSceneVideo = player.hasAttribute('src') && !player.dataset.failed;
        const show = !hasSceneImage && !hasSceneVideo;
        if (show && !cover.hasAttribute('src')) cover.src = cover.dataset.storyFallbackCover;
        cover.hidden = !show;
    };

    if (poster && poster.getAttribute('src') !== (image || null)) {
        delete poster.dataset.failed;
        poster.onerror = () => {
            poster.dataset.failed = 'true';
            refreshCover();
        };
        if (image) poster.src = image;
        else poster.removeAttribute('src');
    }
    if (player.getAttribute('src') === (path || null)) {
        refreshCover();
        return;
    }
    delete player.dataset.failed;
    player.style.opacity = '0';
    if (!path) {
        player.removeAttribute('src');
        player.load();
        refreshCover();
        return;
    }
    player.muted = true;
    player.onplaying = () => { player.style.opacity = '1'; };
    player.onerror = () => {
        player.style.opacity = '0';
        player.dataset.failed = 'true';
        refreshCover();
    };
    player.src = path;
    refreshCover();
    if (!aside.querySelector('dialog[open]')) void player.play().catch(() => {});
}

function renderRightSidebar() {
    stopActiveRecording?.();
    stopActiveRecording = undefined;
    const aside = document.getElementById('right-chat-sidebar');
    if (!aside) return;

    if (activeWork || !state.rightSidebarOpen) {
        aside.classList.add('hidden');
        return;
    }
    aside.classList.remove('hidden');
    const targetW = Math.max(340, Math.min(920, Number(state.rightSidebarWidth || 380)));
    aside.style.width = (window.innerWidth < 640 ? '100vw' : targetW + 'px');
    const topPct = Math.max(30, Math.min(80, Number(state.rightSplitPercent || 62)));

    const char = getSelectedCharacter();
    if (!char) {
        aside.innerHTML = '<div class="flex-1 flex items-center justify-center text-xs text-slate-400 p-6">请先选择一张角色卡</div>';
        return;
    }

    const tree = ensureCharChatTree(char);
    const branch = tree.branches[tree.activeBranchId];
    const greetings = [char.data.first_mes, ...(char.data.alternate_greetings || [])];
    const allGreetings = greetings;
    const gIdx = Math.min(tree.greetingIdx || 0, Math.max(0, allGreetings.length - 1));

    // Nodes to display in phone (up to activeNodeId if jumped back, otherwise all)
    const activeIdx = branch.nodes.findIndex(n => n.id === tree.activeNodeId);
    const visibleNodes = activeIdx !== -1 ? branch.nodes.slice(0, activeIdx + 1) : branch.nodes;

    const avatarHtml = playtestAvatar(char);

    const appPreview = !ApiService.isOfficial;
    const previewBackground = char._aita?.preview_background_path;
    const opening = visibleNodes[0];
    const latestStoryTurn = visibleNodes.findLast(node => node.storyTurn)?.storyTurn;
    const progress = branch.publishedSession && latestStoryTurn?.objective;
    const progressLabel = progress ? (progress.current?.title || '全部完成') : '未配置';
    const draftVideo = char.data.extensions?.aita_media?.openings?.[branch.openingId ?? gIdx];
    const releasedVideo = branch.publishedSession && opening?.storyTurn?.opening_video;
    const openingVideo = !appPreview ? undefined : branch.publishedSession
        ? (releasedVideo && /^\/story\/opening-video\//u.test(releasedVideo.path) ? { ...releasedVideo, path: '/v1' + releasedVideo.path } : undefined)
        : (draftVideo?.asset ? { path: ApiService.characterMediaPath('opening_video', draftVideo.asset), autoplay: draftVideo.autoplay } : undefined);

    aside.querySelectorAll('.story-voice-segment audio').forEach(audio => audio.pause());
    aside.querySelectorAll('video').forEach(video => video.pause());
    aside.innerHTML = `
        <!-- Left-Edge Width Drag Handle -->
        <div id="right-width-resizer" class="hidden sm:flex absolute left-0 top-0 bottom-0 w-2 -ml-1 cursor-col-resize z-40 items-center justify-center group hover:bg-indigo-500/20 transition-colors" title="左右拖动调整右侧栏宽度">
          <div class="w-0.5 h-10 rounded-full bg-slate-300 dark:bg-slate-700 group-hover:bg-indigo-500 transition-colors"></div>
        </div>

        <!-- Top Zone: Full-Width Adaptive Chat Panel -->
        <div id="right-top-zone" style="height: ${topPct}%;" class="min-h-0 w-full flex flex-col bg-white dark:bg-slate-900 shrink-0 overflow-hidden ${appPreview ? 'story-preview-viewport' : ''}">
          <div class="w-full h-full flex flex-col overflow-hidden ${appPreview ? 'story-preview' : ''}">
            ${appPreview && previewBackground ? `<img class="story-preview-cover" data-story-fallback-cover="${escapeHtml(previewBackground)}" hidden alt="" aria-hidden="true">` : ''}
            ${appPreview ? '<img data-story-scene-image class="story-preview-cover" alt="" aria-hidden="true"><video data-story-scene-video class="story-preview-cover" muted loop playsinline aria-hidden="true" style="opacity: 0"></video>' : ''}
            <!-- Chat Header -->
            <div class="px-4 py-2.5 bg-white dark:bg-slate-900 text-slate-900 dark:text-white flex items-center justify-between gap-2 shrink-0 border-b border-slate-200 dark:border-slate-800">
              <div class="flex items-center gap-2.5 min-w-0">
                ${avatarHtml}
                <div class="min-w-0">
                  <div class="text-xs font-semibold truncate">${escapeHtml(char.data.name || '角色')}</div>
                  <div class="text-[10px] text-slate-500 dark:text-slate-400 truncate">${appPreview ? branch.publishedSession ? '发布版' : '草稿' : escapeHtml(branch.name)} · ${branch.nodes.length} 条消息</div>
                </div>
              </div>
              <div class="flex items-center gap-1 shrink-0">
                ${allGreetings.length > 1 && !branch.publishedSession ? `
                  <button id="btn-phone-swipe-prev" type="button" class="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-300" title="切换开场白"><i data-lucide="chevron-left" class="w-3.5 h-3.5"></i></button>
                  <span class="text-[10px] font-mono text-slate-500 dark:text-slate-400">${gIdx + 1}/${allGreetings.length}</span>
                  <button id="btn-phone-swipe-next" type="button" class="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-300" title="切换开场白"><i data-lucide="chevron-right" class="w-3.5 h-3.5"></i></button>
                ` : ''}
                ${appPreview ? '<button id="btn-phone-voice-reply" class="story-composer-action story-voice-reply-toggle" type="button"></button>' : ''}
                ${openingVideo ? `<button id="phone-opening-video" class="story-composer-action" type="button" aria-label="${branch.playedOpeningVideo ? '重播' : '播放'}开场视频" title="${branch.playedOpeningVideo ? '重播' : '播放'}开场视频"><i data-lucide="play"></i></button>` : ''}
                <button id="btn-phone-api-cfg" type="button" class="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 " title="配置真实 LLM API (可选)">
                  <i data-lucide="settings-2" class="w-3.5 h-3.5"></i>
                </button>
                ${appPreview ? `<details id="phone-story-menu" class="story-menu">
                  <summary>故事</summary>
                  <div class="story-menu-panel">
                    <button id="phone-new-story" type="button">新建故事</button>
                    ${char._aita?.active_release ? '<button id="phone-new-draft-story" type="button">新建草稿故事</button>' : ''}
                    <div id="phone-story-list" aria-label="故事列表"></div>
                    <div id="phone-story-feedback" aria-live="polite"></div>
                  </div>
                </details>` : `<button id="btn-phone-reset-chat" type="button" class="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-300" title="重置对话">
                  <i data-lucide="rotate-ccw" class="w-3.5 h-3.5"></i>
                </button>`}
              </div>
            </div>

            ${appPreview ? `<div class="story-preview-status" aria-label="剧情状态">${storyPreviewStatus(latestStoryTurn)}</div>` : ''}
            ${appPreview && branch.publishedSession ? `<div class="studio-progress">攻略目标 · ${escapeHtml(progressLabel)}</div>` : ''}
            <!-- Phone Chat Messages -->
            <div id="phone-chat-scroll" class="flex-1 overflow-y-auto p-3 space-y-3 bg-slate-50 dark:bg-slate-950/80 text-xs">
              <div class="${appPreview ? 'story-preview-messages' : 'space-y-3'}">
              ${visibleNodes.map(node => {
        const isUser = node.role === 'user';
        if (appPreview) {
            if (isUser) return `<div class="story-preview-user">${escapeHtml(node.content)}</div>`;
            const segments = playtestAudio.get(node.id);
            const unlocks = playtestNodeUnlocks(node, char);
            if (segments) return `<div data-voice-node="${node.id}">${renderVoiceSegments(segments, avatarHtml, char.data.name)}</div>${unlocks}`;
            if (node.storyTurn) {
                const text = storyPreviewBlocks(node.storyTurn, avatarHtml, char.data.name) +
                    (node.audioUnavailable ? '<p class="story-preview-narration">本轮语音生成失败</p>' : '');
                if (branch.publishedSession && node.storySequence > 0) {
                    return `<div data-archived-voice="${node.storySequence}">${text}</div>${unlocks}`;
                }
                return text + unlocks;
            }
            if (node === opening) return '<div data-story-preview-opening class="story-preview-narration">正在加载开场…</div>';
        }
        return `
                  <div class="flex flex-col ${isUser ? 'items-end' : 'items-start'} gap-1">
                    <div class="max-w-[88%] rounded-2xl px-3 py-2 leading-relaxed shadow-xs ${isUser ? 'bg-indigo-600 text-white rounded-br-sm' : 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-bl-sm'}">
                      <div data-playtest-message>${playtestMessageHtml(node.content, char, isUser)}</div>
                    </div>
                    ${!isUser && node.triggeredLore && node.triggeredLore.length > 0 ? `
                      <div class="flex flex-wrap gap-1 px-1">
                        ${node.triggeredLore.map(tl => `<span class="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-[9px] font-medium inline-flex items-center gap-1"><i data-lucide="book-open" class="w-2.5 h-2.5"></i>${escapeHtml(tl.comment)}</span>`).join('')}
                      </div>
                    ` : ''}
                  </div>
                `;
    }).join('')}
                ${appPreview && activeReplies.has(branch.id) ? `<div data-streaming-branch="${branch.id}" aria-live="polite"></div>` : ''}
              </div>
            </div>

            ${appPreview ? `<section id="published-suggestions-panel" class="story-suggestions" hidden>
              <div><strong>回复建议</strong><button id="btn-published-refresh" type="button">换一批</button></div>
              <div id="published-suggestion-rows" aria-live="polite"></div>
            </section>` : ''}
            <!-- Phone Input Bar -->
            <div class="p-2 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex items-end gap-1.5 shrink-0">
              ${appPreview ? `<button type="button" id="phone-keyboard-mode" class="story-composer-action story-input-mode" aria-label="切换到语音输入"></button>
                <button type="button" id="phone-hold-to-talk" class="story-hold-to-talk" hidden>按住说话</button>` : ''}
              <textarea id="phone-chat-input" rows="1" placeholder="以「${escapeHtml(state.userName || '你')}」身份发送消息..." class="flex-1 rounded-xl bg-slate-100 dark:bg-slate-800 px-3 py-2 text-xs resize-none max-h-24 focus:outline-none focus:ring-1 focus:ring-indigo-500"></textarea>
              ${appPreview ? `
                <button id="btn-published-draft" class="story-composer-action" type="button" aria-label="代我写" title="代我写" ${activeReplies.has(branch.id) ? 'disabled' : ''}><i data-lucide="pencil"></i></button>
                <button id="btn-published-suggestions" class="story-composer-action" type="button" aria-label="回复建议" title="回复建议" aria-expanded="false" aria-controls="published-suggestions-panel" ${activeReplies.has(branch.id) ? 'disabled' : ''}><i data-lucide="sparkles"></i></button>` : ''}
              <button id="btn-phone-send" type="button" class="p-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white shrink-0 transition-colors" title="发送">
                <i data-lucide="send" class="w-3.5 h-3.5"></i>
              </button>
            </div>
          </div>
        </div>

        <!-- Middle Horizontal Split Drag Handle -->
        <div id="right-split-resizer" class="h-2 shrink-0 cursor-row-resize bg-slate-200/80 dark:bg-slate-800/80 hover:bg-indigo-500/30 border-y border-slate-200 dark:border-slate-800 flex items-center justify-center group transition-colors" title="上下拖动调整对话与时间线比例">
          <div class="w-10 h-0.5 rounded-full bg-slate-400 dark:bg-slate-600 group-hover:bg-indigo-500 transition-colors"></div>
        </div>

        <!-- Bottom Green Zone: Node-based Turn History & Branching Timeline -->
        <div id="right-bottom-zone" class="flex-1 min-h-0 flex flex-col bg-white dark:bg-slate-900">
          <div class="px-3.5 py-2 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 shrink-0">
            <div class="flex items-center gap-1.5">
              <i data-lucide="git-branch" class="w-3.5 h-3.5 text-emerald-500"></i>
              <span class="text-xs font-semibold">轮次历史时间线</span>
            </div>
            <div class="flex items-center gap-1 overflow-x-auto">
              ${Object.values(tree.branches).filter(b => Number(b.openingId) === gIdx).map(b => {
        const isAct = b.id === tree.activeBranchId;
        return `<button type="button" data-switch-branch="${escapeHtml(b.id)}" class="px-2 py-0.5 rounded-md text-[10px] font-medium whitespace-nowrap transition-colors ${isAct ? 'bg-emerald-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'}">${escapeHtml(b.name)}</button>`;
    }).join('')}
            </div>
          </div>

          <div id="timeline-nodes-list" class="flex-1 overflow-y-auto p-3 space-y-2">
            ${branch.nodes.map((node, i) => {
        const isSelected = node.id === tree.activeNodeId;
        const isUser = node.role === 'user';
        const isPast = activeIdx !== -1 && i > activeIdx;
        let replyId;
        if (appPreview && !isUser && i > 0) {
            if (branch.publishedSession && Number.isSafeInteger(node.storySequence)) {
                replyId = `${branch.publishedSession}:${node.storySequence}`;
            } else if (branch.draftStoryId && branch.draftRevision) {
                replyId = `${branch.draftStoryId}:${node.id}`;
            }
        }
        return `
                <div class="relative pl-5 group">
                  <!-- Timeline vertical connector -->
                  ${i < branch.nodes.length - 1 ? '<div class="absolute left-[7px] top-4 bottom-[-10px] w-0.5 bg-slate-200 dark:bg-slate-700"></div>' : ''}
                  <!-- Node Dot -->
                  <div class="absolute left-0 top-2 w-4 h-4 rounded-full border-2 flex items-center justify-center ${isSelected ? 'border-emerald-500 bg-emerald-500 text-white' : (isUser ? 'border-indigo-500 bg-white dark:bg-slate-900' : 'border-slate-400 bg-white dark:bg-slate-900')}">
                    <span class="w-1.5 h-1.5 rounded-full ${isSelected ? 'bg-white' : (isUser ? 'bg-indigo-500' : 'bg-slate-400')}"></span>
                  </div>

                  <div data-jump-node="${escapeHtml(node.id)}" class="cursor-pointer rounded-xl p-2 border transition-all flex items-start justify-between gap-2 ${isSelected ? 'bg-emerald-50/80 dark:bg-emerald-950/30 border-emerald-500/60' : (isPast ? 'opacity-50 border-slate-200/60 dark:border-slate-800/60 hover:opacity-90' : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60')}">
                    <div class="min-w-0 flex-1">
                      <div class="flex items-center gap-1.5">
                        <span class="text-[10px] font-mono font-semibold ${isUser ? 'text-indigo-500' : 'text-emerald-600 dark:text-emerald-400'}">#${i + 1} ${isUser ? (state.userName || '你') : (char.data.name || '角色')}</span>
                        ${replyId ? `<button type="button" data-copy-reply-id="${escapeHtml(replyId)}" aria-label="复制回复 ID" title="复制回复 ID" class="inline-flex shrink-0 items-center gap-1 rounded px-1 py-0.5 text-[10px] font-medium text-slate-500 hover:bg-slate-200 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white"><i data-lucide="copy" class="h-3 w-3" aria-hidden="true"></i>ID</button>` : ''}
                        ${node.triggeredLore?.length ? `<span class="text-[9px] px-1 rounded bg-emerald-500/15 text-emerald-500 font-mono inline-flex items-center gap-0.5"><i data-lucide="book-open" class="w-2.5 h-2.5"></i>${node.triggeredLore.length}</span>` : ''}
                      </div>
                      <p class="text-[11px] text-slate-600 dark:text-slate-300 truncate mt-0.5">${escapeHtml(formatMacros(node.content, char.data.name).replace(/<style[\s\S]*?<\/style>/gi, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim())}</p>
                    </div>
                    ${!branch.publishedSession || Number.isSafeInteger(node.storySequence) ? `<button type="button" data-fork-node="${escapeHtml(node.id)}" class="opacity-70 group-hover:opacity-100 px-1.5 py-0.5 rounded text-[10px] font-medium bg-indigo-500/10 hover:bg-indigo-600 hover:text-white text-indigo-600 dark:text-indigo-300 shrink-0 transition-colors" title="从此轮次开启新分支">
                      分支
                    </button>` : ''}
                  </div>
                </div>
              `;
    }).join('')}
          </div>
        </div>
      `;

    // Auto-scroll phone chat to bottom
    const chatScroll = document.getElementById('phone-chat-scroll');
    bindPlaytestVoice(aside);
    if (chatScroll) {
        chatScroll.scrollTop = branch.scrollTop ?? chatScroll.scrollHeight;
        chatScroll.onscroll = () => {
            if (chatScroll.isConnected) branch.scrollTop = chatScroll.scrollTop;
        };
    }

    // Wire phone chat events
    const inputEl = document.getElementById('phone-chat-input');
    const sendBtn = document.getElementById('btn-phone-send');
    const showKeyboard = bindPlaytestInput(aside, branch, inputEl, sendBtn);
    bindStoryAssistance(aside, char, branch, inputEl, visibleNodes, showKeyboard);
    inputEl.value = branch.composer ?? '';
    fitPlaytestComposer(inputEl);
    inputEl.addEventListener('input', () => {
        branch.composer = inputEl.value;
        fitPlaytestComposer(inputEl);
    });
    const doSend = () => {
        const val = inputEl.value;
        if (!val.trim() || activeReplies.has(branch.id)) return;
        branch.composer = '';
        inputEl.value = '';
        sendChatMessage(char, val);
    };
    sendBtn.addEventListener('click', doSend);
    inputEl.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            doSend();
        }
    });

    const prevSwipe = document.getElementById('btn-phone-swipe-prev');
    const nextSwipe = document.getElementById('btn-phone-swipe-next');
    const applySwipe = delta => switchOpening(char, (gIdx + delta + allGreetings.length) % allGreetings.length);
    if (prevSwipe) prevSwipe.addEventListener('click', () => applySwipe(-1));
    if (nextSwipe) nextSwipe.addEventListener('click', () => applySwipe(1));

    bindPlaytestStories(aside, char, tree, branch, gIdx);
    bindPlaytestOpeningVideo(aside, branch, openingVideo);
    aside.querySelectorAll('[data-node-video]').forEach(trigger => {
        trigger.onclick = () => showPlaytestVideo(aside, nodeVideoPath(char, branch, trigger.dataset.nodeVideo),
            '节点视频', false, trigger);
    });
    if (appPreview) showPlaytestSceneIdle(aside, char, branch, latestStoryTurn?.scene?.[0] ?? openingSceneName(opening?.content));
    if (!ApiService.isOfficial && branch.publishedSession) {
        restorePublishedVoice(aside, branch.publishedSession, visibleNodes, avatarHtml, char.data.name);
    }
    document.getElementById('btn-phone-reset-chat')?.addEventListener('click', () => {
        for (const branch of Object.values(tree.branches)) {
            if (Number(branch.openingId) !== gIdx) continue;
            delete tree.branches[branch.id];
            for (const node of branch.nodes) {
                for (const segment of playtestAudio.get(node.id) ?? []) {
                    if (segment.url) URL.revokeObjectURL(segment.url);
                }
                playtestAudio.delete(node.id);
            }
        }
        tree.cursors?.delete(gIdx);
        activateOpening(tree, gIdx, greetings[gIdx]);
        saveState();
        renderRightSidebar();
        showToast('已重置当前开场预览', 'success');
    });

    const voiceReplyToggle = aside.querySelector('#btn-phone-voice-reply');
    if (voiceReplyToggle) {
        const updateToggle = () => {
            const enabled = branch.voiceReply ?? Boolean(branch.publishedSession);
            voiceReplyToggle.setAttribute('aria-pressed', String(enabled));
            voiceReplyToggle.setAttribute('aria-label', '语音回复');
            voiceReplyToggle.title = enabled ? '当前为语音回复，点击切换到文字' : '当前为文字回复，点击切换到语音';
            voiceReplyToggle.innerHTML = `<i data-lucide="${enabled ? 'volume-2' : 'volume-x'}" aria-hidden="true"></i>`;
            window.lucide?.createIcons();
        };
        updateToggle();
        voiceReplyToggle.onclick = () => {
            branch.voiceReply = !(branch.voiceReply ?? Boolean(branch.publishedSession));
            saveState();
            updateToggle();
            showToast(branch.voiceReply ? '下一轮使用语音回复' : '下一轮使用文字回复');
        };
    }

    document.getElementById('btn-phone-api-cfg').addEventListener('click', () => {
        if (ApiService.isOfficial) location.assign('/');
        else location.hash = 'system-prompts';
    });

    // Wire timeline node clicks & branch switching
    aside.querySelectorAll('[data-switch-branch]').forEach(btn => {
        btn.addEventListener('click', () => {
            const bid = btn.getAttribute('data-switch-branch');
            tree.activeBranchId = bid;
            const b = tree.branches[bid];
            if (b && b.nodes.length > 0) tree.activeNodeId = b.nodes[b.nodes.length - 1].id;
            saveState();
            renderRightSidebar();
        });
    });

    aside.querySelectorAll('[data-jump-node]').forEach(el => {
        el.addEventListener('click', (e) => {
            if (e.target.closest('[data-fork-node]')) return;
            tree.activeNodeId = el.getAttribute('data-jump-node');
            saveState();
            renderRightSidebar();
        });
    });

    aside.querySelectorAll('[data-fork-node]').forEach(btn => {
        btn.addEventListener('click', async (e) => {
            e.stopPropagation();
            btn.disabled = true;
            try { await forkBranchFromNode(char, tree.activeBranchId, btn.getAttribute('data-fork-node')); } finally { btn.disabled = false; }
        });
    });

    aside.querySelectorAll('[data-copy-reply-id]').forEach(button => {
        button.addEventListener('click', event => {
            event.stopPropagation();
            void copyToClipboard(button.dataset.copyReplyId);
        });
    });

    const openingElement = aside.querySelector('[data-story-preview-opening]');
    if (openingElement && opening) {
        const scroller = aside.querySelector('#phone-chat-scroll');
        const status = aside.querySelector('.story-preview-status');
        void fetchStoryOpening(char, branch.openingId ?? 0, opening.content).then(turn => {
            if (!openingElement.isConnected) return;
            openingElement.classList.remove('story-preview-narration');
            openingElement.innerHTML = storyPreviewBlocks(turn, avatarHtml, char.data.name);
            if (!latestStoryTurn) {
                status.innerHTML = storyPreviewStatus(turn);
                showPlaytestSceneIdle(aside, char, branch, turn.scene?.[0]);
            }
            window.lucide?.createIcons();
            scroller.scrollTop = branch.scrollTop ?? scroller.scrollHeight;
        }).catch(error => {
            if (openingElement.isConnected) openingElement.textContent = error.message;
        });
    }

    // Wire left-edge width drag resizer
    const wResizer = document.getElementById('right-width-resizer');
    if (wResizer) {
        wResizer.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            wResizer.setPointerCapture(e.pointerId);
            const startX = e.clientX;
            const startW = aside.getBoundingClientRect().width;
            document.body.style.userSelect = 'none';
            const onMove = (ev) => {
                const delta = startX - ev.clientX;
                const newW = Math.max(340, Math.min(window.innerWidth - 280, Math.round(startW + delta)));
                state.rightSidebarWidth = newW;
                aside.style.width = newW + 'px';
            };
            const onUp = () => {
                document.body.style.userSelect = '';
                wResizer.removeEventListener('pointermove', onMove);
                wResizer.removeEventListener('pointerup', onUp);
                saveState();
            };
            wResizer.addEventListener('pointermove', onMove);
            wResizer.addEventListener('pointerup', onUp);
        });
    }

    // Wire middle vertical split drag resizer
    const sResizer = document.getElementById('right-split-resizer');
    const topZone = document.getElementById('right-top-zone');
    if (sResizer && topZone) {
        sResizer.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            sResizer.setPointerCapture(e.pointerId);
            const asideRect = aside.getBoundingClientRect();
            document.body.style.userSelect = 'none';
            const onMove = (ev) => {
                const relY = ev.clientY - asideRect.top;
                const pct = Math.max(30, Math.min(80, Math.round((relY / asideRect.height) * 100)));
                state.rightSplitPercent = pct;
                topZone.style.height = pct + '%';
            };
            const onUp = () => {
                document.body.style.userSelect = '';
                sResizer.removeEventListener('pointermove', onMove);
                sResizer.removeEventListener('pointerup', onUp);
                saveState();
            };
            sResizer.addEventListener('pointermove', onMove);
            sResizer.addEventListener('pointerup', onUp);
        });
    }

    if (window.lucide) lucide.createIcons();
}

function getSelectedCharacter() {
    return state.characters.find(c => c._id === state.selectedCharId) || state.characters[0] || null;
}

function getSelectedLorebook() {
    return state.lorebooks.find(l => l._id === state.selectedLoreId) || state.lorebooks[0] || null;
}

function renderAll() {
    applyTheme();
    renderTopNav();
    renderSidebar();
    renderMainEditor();
    activateDblClickFields(document.getElementById('main-editor'));
    renderRightSidebar();
    if (window.lucide) lucide.createIcons();
}

const characterSaveTimers = new Map();
const characterSaves = new Map();

function setCharacterSaveStatus(char, message) {
    if (getSelectedCharacter()?._id !== char._id) return;
    const status = document.getElementById('studio-draft-status');
    if (status) status.textContent = message;
}

function scheduleCharacterSave(char) {
    if (!char || !char.data.name.trim() || savedRecords.get(char._id) === recordFingerprint(char)) return;
    clearTimeout(characterSaveTimers.get(char._id));
    characterSaveTimers.set(char._id, setTimeout(() => {
        characterSaveTimers.delete(char._id);
        void flushCharacterSave(char).catch(error => setCharacterSaveStatus(char, error.message));
    }, 550));
    setCharacterSaveStatus(char, '待保存');
}

async function flushCharacterSave(char) {
    clearTimeout(characterSaveTimers.get(char._id));
    characterSaveTimers.delete(char._id);
    await characterSaves.get(char._id);
    if (characterSaves.has(char._id)) return flushCharacterSave(char);
    const fingerprint = recordFingerprint(char);
    if (savedRecords.get(char._id) === fingerprint) return;
    const operation = (async () => {
        setCharacterSaveStatus(char, '保存中…');
        await ApiService.saveCharacter(char);
        savedRecords.set(char._id, fingerprint);
        setCharacterSaveStatus(char, '草稿已保存');
    })();
    characterSaves.set(char._id, operation);
    try { await operation; } finally { characterSaves.delete(char._id); }
}

function bindHeaderName(heading, char) {
    let editing = false;
    function edit() {
        if (editing) return;
        editing = true;
        const input = document.createElement('input');
        input.value = char.data.name;
        input.className = 'w-48 max-w-full rounded border px-2 py-1 text-sm';
        input.setAttribute('aria-label', '角色名称');
        let cancel = false;
        heading.hidden = true;
        heading.after(input);
        input.onkeydown = event => {
            if (event.key !== 'Escape' && event.key !== 'Enter') return;
            event.preventDefault();
            cancel = event.key === 'Escape';
            input.blur();
        };
        input.onblur = () => {
            const name = input.value.trim();
            if (!cancel && name && name !== char.data.name) {
                char.data.name = name;
                heading.textContent = name;
                renderSidebar();
                renderRightSidebar();
                scheduleCharacterSave(char);
            }
            input.remove();
            heading.hidden = false;
            editing = false;
        };
        input.focus();
        input.select();
    }
    heading.ondblclick = edit;
    heading.onkeydown = event => {
        if (event.key === 'Enter') edit();
    };
}

let studioActionRunning = false;
async function runStudioAction(publish) {
    if (studioActionRunning) return;
    const char = getSelectedCharacter();
    const lore = getSelectedLorebook();
    const mode = state.mode;
    const status = document.getElementById('studio-status');
    document.activeElement?.blur();
    const invalid = document.querySelector('#char-settings :invalid');
    if (invalid) { invalid.reportValidity(); return; }
    if (publish && (mode !== 'characters' || !char || !ApiService.canPublish)) return;
    if (publish && !window.confirm('发布「' + char.data.name + '」当前草稿到 App 角色目录？发布后请重新核对攻略目标的版本绑定。')) return;
    studioActionRunning = true;
    for (const button of document.querySelectorAll('#studio-save, #studio-publish, #studio-save-lore')) button.disabled = true;
    status.textContent = publish ? '发布中…' : '保存中…';
    try {
        if (mode === 'characters' && char) {
            if (savedRecords.get(char._id) !== recordFingerprint(char)) {
                if (ApiService.isOfficial) {
                    await ApiService.saveCharacter(char);
                    markSaved(char);
                } else await flushCharacterSave(char);
            }
            if (publish) await ApiService.publishCharacter(char);
        } else if (mode === 'lorebooks' && lore && !publish) {
            await ApiService.saveLorebook(lore);
            markSaved(lore);
        }
        status.textContent = publish ? '已发布' : '已保存';
    } catch (error) {
        status.textContent = error.message;
        showToast(error.message, 'error');
    } finally {
        studioActionRunning = false;
        renderAll();
    }
}

function renderTopNav() {
    const navChars = document.getElementById('nav-chars');
    const navLore = document.getElementById('nav-lore');
    document.getElementById('badge-char-count').textContent = state.characters.length;
    document.getElementById('badge-lore-count').textContent = state.lorebooks.length;

    const activeCls = 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm';
    const idleCls = 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white';

    navChars.className = `flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all ${state.mode === 'characters' ? activeCls : idleCls}`;
    navLore.className = `flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all ${state.mode === 'lorebooks' ? activeCls : idleCls}`;
}

function renderSidebar() {
    const titleEl = document.getElementById('sidebar-title');
    const tagFiltersEl = document.getElementById('sidebar-tag-filters');
    const listEl = document.getElementById('sidebar-list');
    const searchEl = document.getElementById('sidebar-search');
    const countLabelEl = document.getElementById('sidebar-count-label');
    if (searchEl.value !== state.searchQuery) searchEl.value = state.searchQuery;

    document.querySelectorAll('[data-sidebar-view]').forEach(btn => {
        const active = btn.getAttribute('data-sidebar-view') === (state.sidebarView || 'grouped');
        btn.setAttribute('aria-pressed', String(active));
        btn.className = `px-2 py-1 rounded-md font-medium transition-colors ${active ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs' : 'text-slate-500 dark:text-slate-400 hover:text-slate-800'}`;
    });

    const q = (state.searchQuery || '').trim().toLowerCase();

    if (state.mode === 'characters') {
        const viewSwitch = document.getElementById('sidebar-view-switch');
        if (viewSwitch) viewSwitch.classList.remove('hidden');
        titleEl.textContent = state.sidebarView === 'worldbooks' ? '作品库' : '角色卡库';
        // Collect top tags
        const tagCounts = {};
        state.characters.forEach(c => (c.data.tags || []).forEach(t => { tagCounts[t] = (tagCounts[t] || 0) + 1; }));
        const allTags = Object.keys(tagCounts).slice(0, 10);
        const tagBtn = document.getElementById('btn-toggle-tag-drawer');
        const tagLbl = document.getElementById('tag-drawer-label');
        if (tagBtn && tagLbl) {
            tagBtn.classList.remove('hidden');
            if (state.activeTagFilter) {
                tagBtn.className = 'inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-indigo-600 text-white font-medium transition-colors';
                tagLbl.textContent = state.activeTagFilter;
            } else if (state.tagDrawerOpen) {
                tagBtn.className = 'inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 font-medium transition-colors';
                tagLbl.textContent = '收起';
            } else {
                tagBtn.className = 'inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 font-medium transition-colors';
                tagLbl.textContent = '筛选';
            }
        }
        if (state.tagDrawerOpen || state.activeTagFilter) {
            tagFiltersEl.innerHTML = allTags.map(t => {
                const active = state.activeTagFilter === t;
                return `<button type="button" data-tag-filter="${escapeHtml(t)}" class="px-2 py-0.5 rounded-md text-[11px] font-medium transition-colors ${active ? 'bg-indigo-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'}">#${escapeHtml(t)}</button>`;
            }).join('');
        } else {
            tagFiltersEl.innerHTML = '';
        }

        const filtered = state.characters.filter(c => {
            const d = c.data;
            const matchesQ = !q || getCharacterWorldGroup(c).name.toLowerCase().includes(q) || (d.name || '').toLowerCase().includes(q) || (d.tags || []).some(t => t.toLowerCase().includes(q));
            const matchesTag = !state.activeTagFilter || (d.tags || []).includes(state.activeTagFilter);
            return matchesQ && matchesTag;
        });

        if (filtered.length === 0) {
            listEl.innerHTML = '<div class="text-center py-10 px-4 text-xs text-slate-400">没有匹配的角色卡，点击右上角「新建」或「导入」</div>';
            return;
        }

        if (countLabelEl) countLabelEl.textContent = `${filtered.length} 张`;
        const sel = getSelectedCharacter();
        const renderCharCardItem = (c) => {
            const isSel = !activeWork && sel && sel._id === c._id;
            const d = c.data;
            const tokens = estimateTokens(d.description) + estimateTokens(d.personality) + estimateTokens(d.scenario) + estimateTokens(d.first_mes) + estimateTokens(d.mes_example);
            const bookStats = getCharacterTotalBookEntries(c);
            const avatarHtml = c._avatar
                ? `<img src="${escapeHtml(c._avatar)}" alt="${escapeHtml(d.name)}" class="w-11 h-11 rounded-xl object-cover shrink-0 border border-slate-200 dark:border-slate-700" />`
                : `<div class="w-11 h-11 rounded-xl bg-gradient-to-br from-indigo-500/20 to-purple-500/20 border border-indigo-500/30 flex items-center justify-center text-indigo-600 dark:text-indigo-300 font-bold text-sm shrink-0">${escapeHtml((d.name || '?').slice(0, 2))}</div>`;
            return `
            <div data-select-char="${escapeHtml(c._id)}" class="group cursor-pointer rounded-xl p-2.5 border transition-all flex items-center gap-3 ${isSel ? 'bg-indigo-50/80 dark:bg-indigo-950/40 border-indigo-500/60 shadow-xs' : 'bg-transparent border-transparent hover:bg-slate-100/80 dark:hover:bg-slate-800/60'}">
              ${avatarHtml}
              <div class="min-w-0 flex-1">
                <div class="flex items-center justify-between gap-1">
                  <h4 class="text-sm font-semibold truncate text-slate-900 dark:text-slate-100">${escapeHtml(d.name || '未命名')}</h4>
                  <span class="text-[10px] font-mono text-slate-400 shrink-0">~${tokens}t</span>
                </div>
                <div class="flex items-center justify-between gap-1 mt-0.5">
                  <p class="text-[11px] text-slate-500 dark:text-slate-400 truncate">${escapeHtml((d.tags || []).slice(0, 2).map(t => '#' + t).join(' ') || '无标签')}</p>
                  ${bookStats.total > 0 ? `<span class="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded text-[10px] bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-mono shrink-0" title="已绑定世界书条目"><i data-lucide="book-open" class="w-2.5 h-2.5"></i>${bookStats.total}</span>` : ''}
                </div>
              </div>
            </div>
          `;
        };

        if (state.sidebarView !== 'list') {
            const groups = new Map();
            for (const char of filtered) {
                const collection = getCharacterCollection(char);
                const { key, name } = state.sidebarView === 'worldbooks' ? {key: workKey(char),name: getCharacterWorldGroup(char).key === 'no-worldbook' ? char.data.name : getCharacterWorldGroup(char).name}
                    : { key: collection, name: collection };
                if (!groups.has(key)) groups.set(key, { name, characters: [] });
                groups.get(key).characters.push(char);
            }
            listEl.innerHTML = [...groups.values()].map(({ name, characters }) => `
            ${state.sidebarView === 'worldbooks' && ApiService.workInfo ? workTree(name,characters,renderCharCardItem) : `<div class="space-y-1 pb-2">
              <div class="px-2 pt-1.5 pb-0.5 flex items-center justify-between text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                <span>${escapeHtml(name)}</span>
                <span class="font-mono">${characters.length}</span>
              </div>
              ${characters.map(renderCharCardItem).join('')}
            </div>`}
          `).join('');
        } else {
            listEl.innerHTML = filtered.map(renderCharCardItem).join('');
        }
    } else {
        titleEl.textContent = '世界书库';
        tagFiltersEl.innerHTML = '';
        const viewSwitch = document.getElementById('sidebar-view-switch');
        if (viewSwitch) viewSwitch.classList.add('hidden');
        const tagBtn = document.getElementById('btn-toggle-tag-drawer');
        if (tagBtn) tagBtn.classList.add('hidden');
        const filtered = state.lorebooks.filter(l => !q || (l.name || '').toLowerCase().includes(q) || (l.description || '').toLowerCase().includes(q));
        if (countLabelEl) countLabelEl.textContent = `${filtered.length} 本`;
        if (filtered.length === 0) {
            listEl.innerHTML = '<div class="text-center py-10 px-4 text-xs text-slate-400">没有匹配的世界书</div>';
            return;
        }
        const sel = getSelectedLorebook();
        listEl.innerHTML = filtered.map(l => {
            const isSel = sel && sel._id === l._id;
            const entries = Object.values(l.entries || {});
            const activeCount = entries.filter(e => !e.disable).length;
            const backlinks = state.characters.flatMap(char => {
                if (char._linkedLoreIds?.includes(l._id)) return [{ char, embedded: false }];
                if (findSharedWorldBook(char.data.character_book?.name, state.lorebooks) === l) {
                    return [{ char, embedded: true }];
                }
                return [];
            });
            return `
            <div data-select-lore="${escapeHtml(l._id)}" class="cursor-pointer rounded-xl p-3 border transition-all ${isSel ? 'bg-emerald-50/80 dark:bg-emerald-950/30 border-emerald-500/60 shadow-xs' : 'bg-transparent border-transparent hover:bg-slate-100/80 dark:hover:bg-slate-800/60'}">
              <div class="flex items-center justify-between gap-2">
                <div class="flex items-center gap-2 min-w-0">
                  <div class="w-7 h-7 rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                    <i data-lucide="book-marked" class="w-4 h-4"></i>
                  </div>
                  <h4 class="text-sm font-semibold truncate">${escapeHtml(l.name || '未命名世界书')}</h4>
                </div>
                <span class="text-[10px] px-1.5 py-0.5 rounded bg-slate-200/70 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-mono shrink-0">${activeCount}/${entries.length}</span>
              </div>
              <p class="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2 mt-1.5">${escapeHtml(l.description || '暂无简介')}</p>
              ${backlinks.length > 0 ? `
                <div class="mt-2 flex items-center gap-1 flex-wrap">
                  <span class="text-[10px] text-slate-400">关联:</span>
                  ${backlinks.map(({ char, embedded }) => `<span class="px-1.5 py-0.5 rounded bg-indigo-500/10 text-indigo-600 dark:text-indigo-300 text-[10px] font-medium">${escapeHtml(char.data.name)}${embedded ? '（内嵌）' : ''}</span>`).join('')}
                </div>
              ` : ''}
            </div>
          `;
        }).join('');
    }
}

function renderMainEditor() {
    const main = document.getElementById('main-editor');
    if (activeWork && state.mode === 'characters') return renderWorkPage(main);
    activeWork = null;
    if (state.mode === 'characters') {
        const char = getSelectedCharacter();
        if (!char) {
            main.innerHTML = '<div class="flex-1 flex flex-col items-center justify-center text-slate-400 p-8"><i data-lucide="user-plus" class="w-12 h-12 mb-3 opacity-40"></i><p class="text-sm">请选择或新建一张角色卡</p></div>';
            return;
        }
        renderCharacterEditor(main, char);
    } else {
        const selChar = getSelectedCharacter();
        const lore = getSelectedLorebook();
        if (!lore) {
            const charName = selChar ? selChar.data.name : '当前角色';
            main.innerHTML = `
            <div class="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-4">
              <div class="w-14 h-14 rounded-2xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
                <i data-lucide="book-plus" class="w-7 h-7"></i>
              </div>
              <div class="space-y-1">
                <h3 class="text-base font-semibold">「${escapeHtml(charName)}」暂未关联独立世界书</h3>
                <p class="text-xs text-slate-500 dark:text-slate-400">你可以直接为该角色新建世界书，或从已有世界书库中关联。</p>
              </div>
              <div class="flex flex-wrap items-center justify-center gap-2">
                <button id="btn-empty-new-lore" type="button" class="px-4 py-2 rounded-xl text-xs font-medium bg-emerald-600 hover:bg-emerald-500 text-white">为「${escapeHtml(charName)}」新建世界书</button>
                ${state.lorebooks.length > 0 ? `
                  <select id="sel-empty-link-lore" class="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs">
                    ${state.lorebooks.map(l => `<option value="${escapeHtml(l._id)}">${escapeHtml(l.name)}</option>`).join('')}
                  </select>
                  <button id="btn-empty-link-lore" type="button" class="px-3.5 py-2 rounded-xl text-xs font-medium bg-indigo-600 hover:bg-indigo-500 text-white">关联已有</button>
                  <button id="btn-empty-show-all-lore" type="button" class="px-3.5 py-2 rounded-xl text-xs font-medium bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700">浏览全部 (${state.lorebooks.length})</button>
                ` : ''}
              </div>
            </div>
          `;
            document.getElementById('btn-empty-new-lore').addEventListener('click', () => {
                const newLore = {
                    _id: uidGen('lore'),
                    _updatedAt: Date.now(),
                    name: `${charName} 世界书`,
                    description: '',
                    scanDepth: 4,
                    tokenBudget: 512,
                    recursiveScanning: true,
                    extensions: {},
                    entries: { '0': normalizeLoreEntry({ comment: '核心设定', key: ['世界观'], content: '' }, 0) },
                };
                state.lorebooks.unshift(newLore);
                if (selChar) {
                    selChar._linkedLoreIds = selChar._linkedLoreIds || [];
                    selChar._linkedLoreIds = [newLore._id];
                }
                state.selectedLoreId = newLore._id;
                saveState();
                renderAll();
            });
            const linkBtn = document.getElementById('btn-empty-link-lore');
            if (linkBtn) {
                linkBtn.addEventListener('click', () => {
                    const lid = document.getElementById('sel-empty-link-lore').value;
                    if (selChar && lid) {
                        selChar._linkedLoreIds = selChar._linkedLoreIds || [];
                        selChar._linkedLoreIds = [lid];
                        state.selectedLoreId = lid;
                        saveState();
                        renderAll();
                    }
                });
            }
            const allBtn = document.getElementById('btn-empty-show-all-lore');
            if (allBtn) {
                allBtn.addEventListener('click', () => {
                    state.loreScopeToChar = false;
                    saveState();
                    renderAll();
                });
            }
            return;
        }
        renderLorebookEditor(main, lore);
    }
}

// =========================================================================
// 8. Character Card Editor View
// =========================================================================
function renderCharacterEditor(container, char) {
    const d = char.data;
    const coreTokens = estimateTokens(d.description) + estimateTokens(d.personality) + estimateTokens(d.scenario) + estimateTokens(d.first_mes) + estimateTokens(d.mes_example);
    const promptTokens = estimateTokens(d.system_prompt) + estimateTokens(d.post_history_instructions);
    const totalTokens = coreTokens + promptTokens;

    if (state.charTab === 'media') state.charTab = 'unlocks';
    const tabs = [
        { id: 'basic', label: '基础设定', icon: 'user' },
        { id: 'dialogue', label: '开场与对话', icon: 'message-square' },
        { id: 'prompts', label: '提示词', icon: 'terminal' },
        { id: 'book', label: '世界书', icon: 'book' },
        ...(!ApiService.isOfficial ? [{ id: 'objectives', label: '攻略目标', icon: 'flag' }, { id: 'unlocks', label: '剧情解锁', icon: 'lock-open' }] : []),
        ...(!ApiService.isOfficial ? [{ id: 'settings', label: '角色配置', icon: 'sliders-horizontal' }] : []),
        { id: 'export', label: '导出', icon: 'download' },
    ];

    const avatarImg = char._avatar
        ? `<img src="${escapeHtml(char._avatar)}" alt="${escapeHtml(d.name)}" class="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl object-cover border border-slate-200 dark:border-slate-700 shadow-sm" />`
        : `<div class="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white font-bold text-lg shadow-sm">${escapeHtml((d.name || '?').slice(0, 2))}</div>`;

    container.innerHTML = `
        <!-- Character Header -->
        <div class="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 pt-4 pb-0 shrink-0">
          <div class="flex flex-wrap items-center justify-between gap-3 pb-4">
            <div class="flex items-center gap-3.5 min-w-0">
              <div class="relative group cursor-pointer shrink-0" id="btn-change-avatar" title="${ApiService.isOfficial ? '点击更换头像' : '点击更换封面'}">
                ${avatarImg}
                <div class="absolute inset-0 rounded-2xl bg-slate-950/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                  <i data-lucide="camera" class="w-5 h-5"></i>
                </div>
              </div>
              <div class="min-w-0">
                <div class="flex items-center gap-2 flex-wrap">
                  <h2 id="char-header-name" class="text-lg sm:text-xl font-bold truncate" ${ApiService.isOfficial ? '' : 'tabindex="0" title="双击编辑角色名称"'}>${escapeHtml(d.name || '未命名角色')}</h2>
                  <span class="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 border border-indigo-500/20">V2 Spec</span>
                </div>
                <div class="flex items-center gap-3 mt-1 text-xs text-slate-500 dark:text-slate-400">
                  <span>作者: <strong class="text-slate-700 dark:text-slate-200 font-medium">${escapeHtml(d.creator || '未知')}</strong></span>
                  <span>•</span>
                  <span>总估算: <strong id="char-total-tokens" class="font-mono text-indigo-600 dark:text-indigo-400">${totalTokens}</strong> tokens</span>
                </div>
              </div>
            </div>

            <div class="flex items-center gap-1.5 flex-wrap">
              ${ApiService.isOfficial ? `<button id="studio-save" type="button" class="p-2 text-xs text-indigo-600 dark:text-indigo-400" ${studioActionRunning ? 'disabled' : ''}>保存角色</button>` : `
                <button id="studio-save" type="button" class="studio-save" ${studioActionRunning ? 'disabled' : ''}>保存草稿</button>
                <span id="studio-draft-status" class="text-xs text-slate-500" aria-live="polite"></span>
                <select id="f-char-version" aria-label="发布版本" class="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1.5 text-xs" ${ApiService.canPublish && char._aita?.releases?.length && !studioActionRunning ? '' : 'disabled'}>
                  ${(char._aita?.releases ?? []).map(release => `<option value="${escapeHtml(release.release_id)}" ${release.release_id === char._aita.active_release ? 'selected' : ''}>v${escapeHtml(String(release.version))}${release.release_id === char._aita.active_release ? ' · 生效中' : ''}</option>`).join('') || '<option>尚未发布</option>'}
                </select>
              `}
              ${ApiService.canPublish ? `<button id="studio-publish" type="button" class="px-2 py-1.5 text-xs bg-indigo-600 text-white rounded-lg disabled:opacity-50" ${studioActionRunning ? 'disabled' : ''}>发布角色</button>` : ''}
              <button id="btn-open-lore-drawer" type="button" class="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 transition-colors" title="随时对照当前角色的世界书条目">
                <i data-lucide="book-open" class="w-3.5 h-3.5"></i>
                <span>世界书速览 (${getCharacterTotalBookEntries(char).total})</span>
              </button>
              <button id="btn-char-export-png" title="导出 PNG" aria-label="导出 PNG" type="button" class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-indigo-600 hover:bg-indigo-500 text-white shadow-xs transition-colors">
                <i data-lucide="image-down" class="w-3.5 h-3.5"></i>
                <span>导出 PNG</span>
              </button>
              <button id="btn-char-export-json" title="导出 JSON" aria-label="导出 JSON" type="button" class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 transition-colors">
                <i data-lucide="file-json" class="w-3.5 h-3.5"></i>
                <span>导出 JSON</span>
              </button>
              <button id="btn-char-duplicate" type="button" class="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 transition-colors" title="复制角色卡">
                <i data-lucide="copy" class="w-4 h-4"></i>
              </button>
              <button id="btn-char-delete" type="button" class="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 border border-slate-200 dark:border-slate-700 transition-colors" title="删除角色卡">
                <i data-lucide="trash-2" class="w-4 h-4"></i>
              </button>
            </div>
          </div>

          <!-- Tabs -->
          <div class="flex items-center gap-1 overflow-x-auto no-scrollbar">
            ${tabs.map(t => {
        const active = state.charTab === t.id;
        return `<button type="button" data-char-tab="${t.id}" class="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs sm:text-sm font-medium border-b-2 whitespace-nowrap transition-colors ${active ? 'border-indigo-600 text-indigo-600 dark:border-indigo-400 dark:text-indigo-400' : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'}"><i data-lucide="${t.icon}" class="w-3.5 h-3.5"></i><span>${escapeHtml(t.label)}</span></button>`;
    }).join('')}
          </div>
        </div>

        <!-- Tab Content -->
        <div id="char-tab-body" class="flex-1 overflow-y-auto p-4 sm:p-6"></div>
      `;

    const body = document.getElementById('char-tab-body');
    container.dataset.section = state.charTab;
    const save = container.querySelector('#studio-save');
    if (save) save.onclick = () => runStudioAction(false);
    if (state.charTab === 'objectives') {
        for (const item of container.querySelectorAll('#studio-save,#studio-publish,#f-char-version')) item.hidden = true;
    }
    if (!ApiService.isOfficial) {
        bindHeaderName(container.querySelector('#char-header-name'), char);
        bindReleaseSwitch(container, char, '#f-char-version');
        if (state.charTab !== 'objectives') {
            body.addEventListener('input', () => scheduleCharacterSave(char));
            body.addEventListener('change', () => scheduleCharacterSave(char));
        }
    }
    const publish = document.querySelector('#studio-publish');
    if (publish) publish.onclick = () => runStudioAction(true);
    if (state.charTab === 'settings' && !ApiService.isOfficial) renderCharSettingsTab(body, char);
    else if (state.charTab === 'basic' || state.charTab === 'settings') renderCharBasicTab(body, char);
    else if (state.charTab === 'dialogue') renderCharDialogueTab(body, char);
    else if (state.charTab === 'prompts') renderCharPromptsTab(body, char);
    else if (state.charTab === 'book') renderCharBookTab(body, char);
    else if (state.charTab === 'objectives' && !ApiService.isOfficial) renderWorkObjectives(body, char, ensureCharChatTree(char).greetingIdx);
    else if (state.charTab === 'unlocks' && !ApiService.isOfficial) renderCharacterUnlocksTab(body, char);
    else if (state.charTab === 'export') renderCharExportTab(body, char);

    wireCharHeaderEvents(char);
}

function wireCharHeaderEvents(char) {
    const drawerBtn = document.getElementById('btn-open-lore-drawer');
    if (drawerBtn) drawerBtn.addEventListener('click', () => openLoreDrawer(char));
    document.getElementById('btn-change-avatar').addEventListener('click', () => {
        document.getElementById('avatar-upload-input').click();
    });
    document.querySelectorAll('[data-char-tab]').forEach(btn => {
        btn.addEventListener('click', () => {
            state.charTab = btn.getAttribute('data-char-tab');
            saveState();
            renderMainEditor();
            activateDblClickFields(document.getElementById('main-editor'));
            if (window.lucide) lucide.createIcons();
        });
    });
    document.getElementById('btn-char-export-json').addEventListener('click', () => {
        const v2 = buildCleanV2Json(char);
        const blob = new Blob([JSON.stringify(v2, null, 2)], { type: 'application/json' });
        const safeName = (char.data.name || 'character').replace(/[\\/:*?"<>|]/g, '_');
        downloadBlob(blob, `${safeName}.json`);
        showToast('已导出 V2 角色卡 JSON', 'success');
    });
    document.getElementById('btn-char-export-png').addEventListener('click', async () => {
        try {
            const pngBuf = await renderAvatarToPngBuffer(char._avatar, char.data.name);
            const v2 = buildCleanV2Json(char);
            const embeddedBuf = injectCharaFromBufferSafe(pngBuf, v2);
            const blob = new Blob([embeddedBuf], { type: 'image/png' });
            const safeName = (char.data.name || 'character').replace(/[\\/:*?"<>|]/g, '_');
            downloadBlob(blob, `${safeName}.png`);
            showToast('已生成并导出含 V2 元数据的 PNG 角色卡', 'success');
        } catch (err) {
            showToast('导出 PNG 失败: ' + err.message, 'error');
        }
    });
    document.getElementById('btn-char-duplicate').addEventListener('click', () => {
        const copy = JSON.parse(JSON.stringify(char));
        copy._id = 'char-' + crypto.randomUUID();
        delete copy._aita;
        delete copy._avatarId;
        delete copy._originalFile;
        copy._updatedAt = Date.now();
        copy.data.name = (copy.data.name || '角色') + ' (副本)';
        state.characters.unshift(copy);
        state.selectedCharId = copy._id;
        saveState();
        renderAll();
        showToast('已复制角色卡', 'success');
    });
    document.getElementById('btn-char-delete').addEventListener('click', () => {
        if (studioActionRunning) return;
        openModal({
            title: '删除角色卡',
            bodyHtml: `确定要删除角色卡 <strong class="text-slate-900 dark:text-white">${escapeHtml(char.data.name)}</strong> 吗？${char._aita?.active_release ? '角色将从发布目录下架，已有故事仍可继续。' : ''}此操作无法撤销。`,
            confirmText: '确认删除',
            confirmClass: 'bg-rose-600 hover:bg-rose-500 text-white',
            onConfirm: async () => {
                if (studioActionRunning) return;
                studioActionRunning = true;
                clearTimeout(characterSaveTimers.get(char._id));
                characterSaveTimers.delete(char._id);
                try {
                    await characterSaves.get(char._id);
                    await ApiService.deleteCharacter?.(char);
                    clearTimeout(characterSaveTimers.get(char._id));
                    characterSaveTimers.delete(char._id);
                    savedRecords.delete(char._id);
                    state.characters = state.characters.filter(c => c._id !== char._id);
                    if (state.selectedCharId === char._id) state.selectedCharId = state.characters[0]?._id || null;
                    showToast('角色卡已删除');
                } catch (error) {
                    showToast(error.message, 'error');
                } finally {
                    studioActionRunning = false;
                    renderAll();
                }
            },
        });
    });
}

function injectCharaFromBufferSafe(pngBuf, v2) {
    return injectCharaIntoPngBuffer(pngBuf, v2);
}

function autoResizeTextarea(ta) {
    if (!ta) return;
    ta.style.height = 'auto';
    ta.style.height = Math.max(72, ta.scrollHeight + 4) + 'px';
}

function activateDblClickFields(root) {
    if (!root) return;
    root.querySelectorAll('[data-dbl-display]').forEach(disp => {
        const targetId = disp.getAttribute('data-dbl-display');
        const ta = root.querySelector(`[data-dbl-input="${targetId}"]`) || document.getElementById(targetId);
        if (!ta) return;
        disp.addEventListener('dblclick', () => {
            disp.classList.add('hidden');
            ta.classList.remove('hidden');
            autoResizeTextarea(ta);
            ta.focus();
        });
        ta.addEventListener('input', () => {
            autoResizeTextarea(ta);
        });
        ta.addEventListener('blur', () => {
            const val = ta.value;
            const textNode = disp.querySelector('[data-dbl-text]');
            if (textNode) {
                textNode.textContent = val || '（暂无内容，双击此处进入编辑）';
                textNode.classList.toggle('text-slate-400', !val);
            }
            ta.classList.add('hidden');
            disp.classList.remove('hidden');
        });
        ta.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') ta.blur();
        });
    });
}

function fieldTextarea(id, label, value, hint, rows = 5, mono = false) {
    const tokens = estimateTokens(value);
    const isEmpty = !value;
    return `
        <div class="space-y-1.5">
          <div class="flex items-center justify-between gap-2">
            <label for="${id}" class="text-xs font-semibold text-slate-700 dark:text-slate-200">${escapeHtml(label)}</label>
            <div class="flex items-center gap-2">
              <span class="text-[10px] text-slate-400">双击内容编辑</span>
              <span id="${id}-tokens" class="text-[11px] font-mono text-slate-400">~${tokens} tokens</span>
            </div>
          </div>
          <div data-dbl-display="${id}" class="group relative w-full rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap break-words cursor-text hover:border-indigo-400/70 transition-colors ${mono ? 'font-mono' : ''}" title="双击进入编辑"><span data-dbl-text class="${isEmpty ? 'text-slate-400' : ''}">${escapeHtml(value || '（暂无内容，双击此处进入编辑）')}</span></div>
          <textarea id="${id}" data-dbl-input="${id}" rows="${rows}" class="hidden w-full rounded-xl bg-white dark:bg-slate-900 border border-indigo-500 ring-2 ring-indigo-500/20 px-3.5 py-2.5 text-sm leading-relaxed focus:outline-none resize-none overflow-hidden ${mono ? 'font-mono' : ''}">${escapeHtml(value || '')}</textarea>
          ${hint ? `<p class="text-[11px] text-slate-400">${escapeHtml(hint)}</p>` : ''}
        </div>
      `;
}

// ST message placements: 1 is user input, 2 is character output.
async function applyPlaytestRegex(char, messages, channel, { sample = false } = {}) {
    const rules = char.data.extensions?.regex_scripts ?? [];
    if (!rules.some(rule => !rule.disabled && rule.findRegex)) return messages;
    const worker = new Worker('/scripts/aita-regex-preview.js');
    try {
        const output = [];
        for (const [index, message] of messages.entries()) {
            const source = message.source ?? message.content;
            let content = source;
            const depth = messages.length - 1 - index;
            const placement = message.role === 'user' ? 1 : 2;
            for (const rule of rules) {
                if (rule.disabled || !rule.findRegex || (!sample && (
                    !rule.placement?.includes(placement) ||
                    (channel === 'display' && rule.promptOnly && !rule.markdownOnly) ||
                    (channel === 'prompt' && rule.markdownOnly && !rule.promptOnly) ||
                    (rule.minDepth >= 0 && rule.minDepth != null && depth < rule.minDepth) ||
                    (rule.maxDepth >= 0 && rule.maxDepth != null && depth > rule.maxDepth)
                ))) continue;

                const pattern = rule.substituteRegex
                    ? rule.findRegex.replace(/\{\{(char|user)\}\}/gi, (_, macro) => {
                        const value = macro.toLowerCase() === 'char' ? char.data.name : (state.userName || '你');
                        return rule.substituteRegex === 2 ? value.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&') : value;
                    }) : rule.findRegex;
                content = await new Promise((resolve, reject) => {
                    const timeout = setTimeout(() => reject(new Error('正则测试超时。')), 300);
                    worker.onmessage = ({ data }) => {
                        clearTimeout(timeout);
                        if (data.error) reject(new Error(data.error));
                        else resolve(data.output);
                    };
                    worker.postMessage({ pattern, replacement: formatMacros(rule.replaceString ?? '', char.data.name),
                        input: content, trimStrings: rule.trimStrings });
                });
            }
            output.push({ ...message, content: content === source ? message.content : content });
        }
        return output;
    } finally {
        worker.terminate();
    }
}

function playtestMessageHtml(content, char, isUser) {
    const text = formatMacros(content, char.data.name);
    if (!isUser && globalThis.DOMPurify && /<(?:div|span|p|table|details|summary|style)\b/i.test(text)) {
        return DOMPurify.sanitize(text, {
            ALLOWED_TAGS: ['div', 'span', 'p', 'br', 'em', 'strong', 'table', 'thead', 'tbody', 'tr', 'th', 'td', 'details', 'summary', 'ul', 'ol', 'li', 'blockquote'],
            ALLOWED_ATTR: ['open', 'colspan', 'rowspan'], ALLOW_DATA_ATTR: false,
        });
    }
    return escapeHtml(text).replace(/\*([^*]+)\*/g, '<em class="text-slate-500 dark:text-slate-400">$1</em>').replace(/\n/g, '<br>');
}

function renderCharSettingsTab(body, char) {
    const saved = char._aita?.draft;
    const settings = char._settings ??= { voice: saved?.voice, preset: structuredClone(saved?.preset) };
    const releases = char._aita?.releases ?? [];
    const field = 'w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm';
    body.innerHTML = `
      <div id="char-settings" class="space-y-4">
        <label class="block text-xs font-medium">Fish Audio 音色 ID
          <input id="char-voice" class="${field}" value="${escapeHtml(settings.voice ?? '')}">
        </label>
        <button id="char-voice-preview" type="button" class="p-2 text-xs text-indigo-600 dark:text-indigo-400">试听音色</button>
        <audio id="char-voice-player" controls hidden></audio>
        <h3 class="text-sm font-medium">角色卡扩展</h3>
        <section id="char-card-extensions" class="grid sm:grid-cols-2 gap-2"></section>
        <label class="block text-xs font-medium">关联世界书
          <select id="char-world-link" class="${field}"></select>
        </label>
        <section id="char-regex" class="space-y-2"></section>
        <div class="space-y-2">
          <label class="block text-xs font-medium">正则测试文本
            <textarea id="char-regex-sample" rows="2" class="${field}"></textarea>
          </label>
          <button id="char-regex-test" type="button" class="p-2 text-xs text-indigo-600 dark:text-indigo-400">测试已启用规则</button>
          <pre id="char-regex-result" class="text-xs whitespace-pre-wrap" role="status"></pre>
        </div>
        <h3 class="text-sm font-medium">对话预设</h3>
        <label class="block text-xs font-medium">导入 ST 预设 JSON
          <input id="char-import-preset" type="file" accept=".json,application/json" class="${field}">
        </label>
        <section id="char-preset" class="grid sm:grid-cols-2 gap-2"></section>
        <section id="char-preset-prompts" class="space-y-2"></section>
        <section id="char-preset-order" class="space-y-2"></section>
        ${ApiService.canPublish ? `<div class="flex items-center gap-2 flex-wrap">
          <label class="text-xs font-medium">发布历史
            <select id="char-release" class="${field}" ${releases.length ? '' : 'disabled'}>
              ${releases.map(release => `<option value="${escapeHtml(release.release_id)}" ${release.release_id === char._aita.active_release ? 'selected' : ''}>v${escapeHtml(String(release.version))} · ${escapeHtml(new Date(release.published_at).toLocaleString())}${release.release_id === char._aita.active_release ? ' · 生效中' : ''}</option>`).join('') || '<option>尚无发布记录</option>'}
            </select>
          </label>
        </div>` : ''}
      </div>`;
    const voice = body.querySelector('#char-voice');
    voice.oninput = () => {
        char._settings.voice = voice.value.trim() || undefined;
    };

    const listEditor = (host, records, label, create, render, limit, defaultRow = () => ({})) => {
        let index = 0;
        const draw = () => {
            const rows = records();
            host.innerHTML = `
              <div class="flex flex-wrap items-center gap-2">
                <h3 class="text-sm font-medium">${label}（${rows.length}）</h3>
                <select aria-label="${label}" class="${field}" ${rows.length ? '' : 'disabled'}>
                  ${rows.map((row, i) => `<option value="${i}">${escapeHtml(row.scriptName || row.name || row.identifier || String(row.character_id ?? i + 1))}</option>`).join('')}
                </select>
                <button type="button" data-action="add" ${rows.length >= limit ? 'disabled' : ''}>新增</button>
                ${rows.length ? '<button type="button" data-action="up">上移</button><button type="button" data-action="down">下移</button><button type="button" data-action="remove">移除</button>' : ''}
              </div><div class="grid sm:grid-cols-2 gap-2"></div>`;
            for (const button of host.querySelectorAll('[data-action]')) button.className = 'p-2 text-xs text-indigo-600 dark:text-indigo-400 disabled:opacity-50';
            const select = host.querySelector('select');
            select.value = String(index);
            select.onchange = () => { index = Number(select.value); draw(); };
            host.querySelector('[data-action="add"]').onclick = () => {
                const items = create();
                items.push(defaultRow());
                index = items.length - 1;
                draw();
            };
            if (!rows.length) return;
            for (const [action, offset] of [['up', -1], ['down', 1]]) {
                const button = host.querySelector('[data-action="' + action + '"]');
                button.disabled = index + offset < 0 || index + offset >= rows.length;
                button.onclick = () => {
                    [rows[index], rows[index + offset]] = [rows[index + offset], rows[index]];
                    index += offset;
                    draw();
                };
            }
            host.querySelector('[data-action="remove"]').onclick = () => {
                rows.splice(index, 1);
                index = Math.max(0, Math.min(index, rows.length - 1));
                draw();
            };
            render(host.lastElementChild, rows[index], () => {
                const row = rows[index];
                select.options[index].textContent = row.scriptName || row.name || row.identifier || String(row.character_id ?? index + 1);
            });
        };
        draw();
    };

    const fields = (host, read, write, definitions, changed = () => {}) => {
        for (const [key, label, type, options] of definitions) {
            const wrap = document.createElement('label');
            wrap.className = 'block text-xs font-medium';
            wrap.textContent = label;
            if (type === 'positions') {
                wrap.className = 'block text-xs font-medium sm:col-span-2';
                for (const [id, title] of options) {
                    const label = document.createElement('label');
                    label.className = 'inline-flex items-center gap-1 ml-3';
                    const box = document.createElement('input');
                    box.type = 'checkbox';
                    box.checked = read()[key]?.includes(id) ?? false;
                    box.onchange = () => {
                        const target = write();
                        const selected = target[key] ?? [];
                        target[key] = box.checked ? [...selected, id] : selected.filter(value => value !== id);
                    };
                    label.append(box, title);
                    wrap.append(label);
                }
                host.append(wrap);
                continue;
            }
            const input = document.createElement(type === 'textarea' || type === 'lines' ? 'textarea' : type === 'select' ? 'select' : 'input');
            input.className = type === 'boolean' || type === 'inverted' ? 'ml-2' : field;
            const value = read()[key];
            if (type === 'select') {
                const choices = typeof options[0][0] === 'number' ? [['', '默认'], ...options] : options;
                for (const [id, title] of choices) {
                    const option = document.createElement('option');
                    option.value = String(id);
                    option.textContent = title;
                    input.append(option);
                }
            } else if (type === 'boolean' || type === 'inverted') {
                input.type = 'checkbox';
                input.checked = type === 'inverted' ? !value : value ?? options ?? false;
            } else if (type === 'number') {
                input.type = 'number';
                if (options) [input.min, input.max, input.step] = options.map(String);
            }
            if (type === 'lines') input.value = (value ?? []).join('\n');
            else if (type !== 'boolean' && type !== 'inverted') input.value = value ?? (type === 'select' && typeof options[0][0] === 'string' ? options[0][0] : '');
            input.oninput = () => {
                if (!input.checkValidity()) return;
                const target = write();
                if (type === 'boolean' || type === 'inverted') target[key] = type === 'inverted' ? !input.checked : input.checked;
                else if (type === 'lines') target[key] = input.value.split('\n').filter(Boolean);
                else if (type === 'number' || (type === 'select' && typeof options[0][0] === 'number')) {
                    if (input.value === '') delete target[key];
                    else target[key] = Number(input.value);
                } else target[key] = input.value;
                changed();
            };
            wrap.append(input);
            host.append(wrap);
        }
    };

    const extensions = () => char.data.extensions ?? {};
    const editExtensions = () => char.data.extensions ??= {};
    const extensionFields = body.querySelector('#char-card-extensions');
    fields(extensionFields, extensions, editExtensions, [['talkativeness', '群聊发言权重', 'number', [0, 1, 'any']]]);
    fields(extensionFields, () => extensions().depth_prompt ?? {}, () => editExtensions().depth_prompt ??= {}, [
        ['prompt', '深度提示词', 'textarea'], ['depth', '注入深度', 'number', [0, 64, 1]],
        ['role', '注入角色', 'select', [[0, '系统'], [1, '用户'], [2, '助手']]],
    ]);
    const world = body.querySelector('#char-world-link');
    const linked = extensions().world;
    for (const [id, label] of [['', '无独立世界书'], ...state.lorebooks.filter(book => book._stFileId)
        .map(book => [book._stFileId, book.name])]) {
        const option = document.createElement('option');
        option.value = id;
        option.textContent = label;
        world.append(option);
    }
    if (linked && ![...world.options].some(option => option.value === linked)) {
        const option = document.createElement('option');
        option.value = linked;
        option.textContent = linked + '（未找到）';
        world.append(option);
    }
    world.value = linked ?? '';
    world.onchange = () => {
        const book = state.lorebooks.find(book => book._stFileId === world.value);
        char._linkedLoreIds = book ? [book._id] : [];
        if (book) editExtensions().world = book._stFileId;
        else delete editExtensions().world;
        renderAll();
    };

    const rules = () => char.data.extensions?.regex_scripts ?? [];
    listEditor(body.querySelector('#char-regex'), rules, '正则规则', () => {
        char.data.extensions ??= {};
        return char.data.extensions.regex_scripts ??= [];
    }, (host, rule, changed) => fields(host, () => rule, () => rule, [
        ['scriptName', '规则名称', 'text'], ['disabled', '启用', 'inverted'],
        ['findRegex', '查找正则', 'textarea'], ['replaceString', '替换内容', 'textarea'],
        ['trimStrings', '裁掉文字（每行一个）', 'lines'], ['placement', '应用位置', 'positions', [[1, '用户输入'], [2, '角色输出'], [3, '斜杠命令'], [5, '世界书'], [6, '推理内容']]],
        ['minDepth', '最小深度', 'number', [-1, 9999, 1]], ['maxDepth', '最大深度', 'number', [-1, 9999, 1]],
        ['substituteRegex', '查找宏模式', 'select', [[0, '不替换'], [1, '原样替换'], [2, '转义替换']]],
        ['markdownOnly', '仅显示', 'boolean'], ['promptOnly', '仅送模', 'boolean'],
        ['runOnEdit', '编辑时运行', 'boolean'], ['aita_display', '用于 aita 正文', 'boolean'],
    ], changed), 160, () => ({ id: crypto.randomUUID(), scriptName: '新规则', findRegex: '', replaceString: '', placement: [], disabled: true }));

    const preset = () => settings.preset ?? {};
    const editPreset = () => settings.preset ??= {};
    body.querySelector('#char-import-preset').onchange = async event => {
        const file = event.target.files[0];
        if (!file) return;
        try {
            if (file.size > 500_000) throw new Error('预设文件过大。');
            const source = JSON.parse(await file.text());
            if (!source || typeof source !== 'object' || Array.isArray(source)) throw new Error('请选择 ST 对话预设 JSON。');
            const aliases = {
                temperature: 'temp_openai', top_p: 'top_p_openai', max_tokens: 'openai_max_tokens', context_tokens: 'openai_max_context',
            };
            const imported = { name: source.name ?? file.name.replace(/\.json$/i, '') };
            for (const key of ['temperature', 'top_p', 'max_tokens', 'context_tokens', 'frequency_penalty', 'presence_penalty', 'prompts', 'prompt_order']) {
                const value = source[key] ?? source[aliases[key]];
                if (value !== undefined) imported[key] = value;
            }
            settings.preset = await ApiService.validatePreset(imported);
            if (getSelectedCharacter() === char) renderAll();
        } catch (error) {
            showToast(error.message, 'error');
        }
    };
    fields(body.querySelector('#char-preset'), preset, editPreset, [
        ['name', '预设名称', 'text'], ['temperature', '温度 temperature', 'number', [0, 5, 'any']],
        ['top_p', '累计概率 top_p', 'number', [0, 1, 'any']],
        ['max_tokens', '回复 Token 上限', 'number', [64, 4096, 1]], ['context_tokens', '上下文 Token 上限', 'number', [1024, 32768, 1]],
        ['frequency_penalty', '频率惩罚', 'number', [-2, 2, 'any']], ['presence_penalty', '存在惩罚', 'number', [-2, 2, 'any']],
    ]);
    listEditor(body.querySelector('#char-preset-prompts'), () => preset().prompts ?? [], '提示词',
        () => editPreset().prompts ??= [], (host, row, changed) => fields(host, () => row, () => row, [
            ['identifier', '提示词 ID', 'text'], ['name', '名称', 'text'],
            ['role', '消息角色', 'select', [['system', '系统'], ['user', '用户'], ['assistant', '助手']]],
            ['content', '内容', 'textarea'], ['enabled', '启用', 'boolean', true], ['marker', '占位标记', 'boolean'],
            ['injection_position', '插入位置', 'select', [[0, '相对位置'], [1, '指定深度']]],
            ['injection_depth', '插入深度', 'number', [0, 64, 1]], ['injection_order', '插入顺序', 'number'],
        ], changed), 64);
    listEditor(body.querySelector('#char-preset-order'), () => preset().prompt_order ?? [], '提示词顺序组',
        () => editPreset().prompt_order ??= [], (host, row, changed) => {
            fields(host, () => row, () => row, [['character_id', 'ST 角色 ID', 'number']], changed);
            const entries = document.createElement('div');
            entries.className = 'sm:col-span-2 space-y-2';
            host.append(entries);
            listEditor(entries, () => row.order ?? [], '顺序条目', () => row.order ??= [], (panel, item, onChange) => {
                fields(panel, () => item, () => item, [['identifier', '提示词 ID', 'text'], ['enabled', '启用', 'boolean', true]], onChange);
            }, 64, () => ({ identifier: '' }));
        }, 40, () => ({ order: [] }));

    const regexTest = body.querySelector('#char-regex-test');
    regexTest.onclick = async () => {
        const invalid = body.querySelector('#char-regex :invalid');
        if (invalid) { invalid.reportValidity(); return; }
        const result = body.querySelector('#char-regex-result');
        regexTest.disabled = true;
        try {
            const content = body.querySelector('#char-regex-sample').value;
            const [message] = await applyPlaytestRegex(char, [{ role: 'assistant', content }], 'display', { sample: true });
            result.textContent = message.content;
        } catch (error) {
            result.textContent = error.message;
        } finally {
            regexTest.disabled = false;
        }
    };

    const preview = body.querySelector('#char-voice-preview');
    preview.onclick = async () => {
        preview.disabled = true;
        try {
            const blob = await ApiService.previewVoice(voice.value.trim(), char.data.name);
            const player = body.querySelector('#char-voice-player');
            if (!player?.isConnected) return;
            if (player.src) URL.revokeObjectURL(player.src);
            player.src = URL.createObjectURL(blob);
            player.hidden = false;
        } catch (error) {
            showToast(error.message, 'error');
        } finally {
            preview.disabled = false;
        }
    };
    bindReleaseSwitch(body, char, '#char-release');
}

function bindReleaseSwitch(body, char, selectSelector) {
    const select = body.querySelector(selectSelector);
    if (!select || !ApiService.canPublish) return;
    select.onchange = async () => {
        const release = select.value;
        if (!release || release === char._aita.active_release || studioActionRunning) {
            select.value = char._aita.active_release;
            return;
        }
        studioActionRunning = true;
        select.disabled = true;
        for (const control of document.querySelectorAll('#studio-save, #studio-publish, #f-char-version, #char-release')) {
            control.disabled = true;
        }
        try {
            await ApiService.restoreCharacter(char, release);
            showToast('已切换发布版本。');
        } catch (error) {
            showToast(error.message, 'error');
        } finally {
            studioActionRunning = false;
            renderAll();
        }
    };
}

function renderCharBasicTab(body, char) {
    const d = char.data;
    body.innerHTML = `
        <div class="w-full space-y-5">
          ${ApiService.isOfficial ? `<div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div class="sm:col-span-2 space-y-1.5">
              <label for="f-char-name" class="text-xs font-semibold text-slate-700 dark:text-slate-200">角色名称 (name)</label>
              <input id="f-char-name" type="text" value="${escapeHtml(d.name)}" class="w-full rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none" />
            </div>
            <div class="space-y-1.5">
              <label for="f-char-version" class="text-xs font-semibold text-slate-700 dark:text-slate-200">版本号 (character_version)</label>
              <input id="f-char-version" type="text" value="${escapeHtml(d.character_version)}" placeholder="1.0.0" class="w-full rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none" />
            </div>
          </div>` : ''}

          ${ApiService.isOfficial ? '' : `<div class="${mediaSlotsClass}">
            <section class="space-y-1.5">
              <h4 class="text-xs font-semibold text-slate-700 dark:text-slate-200">角色封面</h4>
              <div data-cover-slot></div>
            </section>
            <div data-basic-media></div>
          </div>`}

          <!-- Tags -->
          <div class="space-y-2">
            <label class="text-xs font-semibold text-slate-700 dark:text-slate-200">标签 (tags)</label>
            <div class="flex flex-wrap items-center gap-1.5 p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              ${(d.tags || []).map((tag, idx) => `
                <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-indigo-500/10 text-indigo-600 dark:text-indigo-300 border border-indigo-500/20">
                  #${escapeHtml(tag)}
                  <button type="button" data-remove-tag="${idx}" class="hover:text-rose-500"><i data-lucide="x" class="w-3 h-3"></i></button>
                </span>
              `).join('')}
              <input id="f-add-tag" type="text" placeholder="输入标签后按 Enter 添加..." class="flex-1 min-w-[140px] bg-transparent text-xs px-1.5 py-1 focus:outline-none" />
            </div>
          </div>

          ${fieldTextarea('f-char-desc', '角色描述 (description)', d.description, '支持 {{char}} 与 {{user}} 占位符，包含外貌、身世、能力与核心设定。', 7)}
          ${fieldTextarea('f-char-pers', '性格特征 (personality)', d.personality, '简述角色的性格、说话习惯与行为准则。', 3)}
          ${fieldTextarea('f-char-scen', '场景设定 (scenario)', d.scenario, '描述当前对话发生的地点、时间与双方关系背景。', 3)}
        </div>
      `;

    if (!ApiService.isOfficial) renderBasicMedia(body, char);

    const bindField = (id, key) => {
        const el = document.getElementById(id);
        el.addEventListener('input', () => {
            char.data[key] = el.value;
            saveState();
            const tokEl = document.getElementById(id + '-tokens');
            if (tokEl) tokEl.textContent = `~${estimateTokens(el.value)} tokens`;
            if (key === 'name') {
                const hName = document.getElementById('char-header-name');
                if (hName) hName.textContent = el.value || '未命名角色';
                renderSidebar();
            }
            updateCharTotalTokens(char);
        });
    };

    if (ApiService.isOfficial) {
        bindField('f-char-name', 'name');
        bindField('f-char-version', 'character_version');
    }
    bindField('f-char-desc', 'description');
    bindField('f-char-pers', 'personality');
    bindField('f-char-scen', 'scenario');

    document.querySelectorAll('[data-remove-tag]').forEach(btn => {
        btn.addEventListener('click', () => {
            const idx = Number(btn.getAttribute('data-remove-tag'));
            char.data.tags.splice(idx, 1);
            saveState();
            renderAll();
        });
    });

    const tagInput = document.getElementById('f-add-tag');
    tagInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            const val = tagInput.value.trim();
            if (val && !(char.data.tags || []).includes(val)) {
                char.data.tags = char.data.tags || [];
                char.data.tags.push(val);
                saveState();
                renderAll();
            } else {
                tagInput.value = '';
            }
        }
    });
}

function updateCharTotalTokens(char) {
    const d = char.data;
    const total = estimateTokens(d.description) + estimateTokens(d.personality) + estimateTokens(d.scenario) + estimateTokens(d.first_mes) + estimateTokens(d.mes_example) + estimateTokens(d.system_prompt) + estimateTokens(d.post_history_instructions);
    const el = document.getElementById('char-total-tokens');
    if (el) el.textContent = total;
}

const characterMediaKinds = {
    vlog: ['Vlog', 'video/webm,.webm'], avatar: ['头像', 'image/jpeg,image/png'], card: ['卡牌', 'image/jpeg,image/png'],
    scene_idle: ['场景待机', 'video/webm,.webm'], opening_video: ['开场视频', 'video/webm,.webm'], node_video: ['节点视频', 'video/webm,.webm'],
    opening_image: ['场景图', 'image/jpeg,image/png'], achievement_badge: ['成就展示图', 'image/jpeg,image/png'], reward_card: ['专属收藏卡', 'image/jpeg,image/png'],
    reward_video: ['专属视频', 'video/webm,.webm'], reward_voice: ['专属语音', 'audio/mpeg,.mp3'],
};
const storyRewardKinds = new Set(['reward_video', 'reward_voice', 'reward_card']);

const characterVideoUploadHelp = 'WebM · VP8 · 有声使用 Opus · 最大 24 MiB';

function ensureCharacterMedia(char) {
    const extensions = char.data.extensions ??= {};
    return extensions.aita_media ??= { assets: [], openings: {} };
}

// Work-level drafts are kept outside character state and the card autosave path.
const objectiveDrafts = new Map();
window.addEventListener('beforeunload', event => {
    if ([...objectiveDrafts.values()].some(draft => draft.dirty || draft.pending)) {
        event.preventDefault();
        event.returnValue = '';
    }
});

function openingCards(host, char, index) {
    const cards = document.createElement('div');
    cards.className = 'studio-openings';
    const greetings = [char.data.first_mes, ...(char.data.alternate_greetings || [])];
    const media = char.data.extensions?.aita_media?.openings;
    greetings.forEach((text, i) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.setAttribute('aria-pressed', String(i === index));
        const [place, time, mood] = /^\s*<场景>([^<]+)<\/场景>/u.exec(text)?.[1].split(/[|｜]/u) ?? [];
        const id = media?.[i]?.image_asset;
        button.innerHTML = (id ? '<img alt="" src="' + escapeHtml(ApiService.characterMediaPath('opening_image',id)) + '">' : '')
            + '<span>' + (i ? '备选 ' + i : '主开场') + '</span><strong>' + escapeHtml(place || '未设置场景')
            + '</strong><small>' + escapeHtml([time,mood].filter(Boolean).join(' · ') || '待填写') + '</small><em></em>';
        button.onclick = () => switchOpening(char, i);
        cards.append(button);
    });
    host.prepend(cards);
    return plans => {
        Array.from(cards.children).forEach((button,i) => {
            const plan = plans.find(p => p.character_id === char._id && p.opening_id === String(i));
            const badge = button.querySelector('em');
            badge.textContent = !plan ? '' : plan.release_id !== char._aita?.active_release ? '版本待核对'
                : plan.achievements?.[0]?.name || plan.steps.length + ' 个里程碑';
        });
    };
}

function workKey(char) {
    const group = getCharacterWorldGroup(char);
    return group.key === 'no-worldbook' ? char._id : group.key;
}

function renderWorkObjectives(body, char, index = 0) {
    const group = getCharacterWorldGroup(char);
    const members = state.characters.filter(c => group.key === 'no-worldbook'
        ? c._id === char._id : getCharacterWorldGroup(c).key === group.key);
    const key = group.key === 'no-worldbook' ? char._id : group.key;
    const field = 'w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1.5';
    const panel = document.createElement('section');
    panel.className = 'rounded-xl border border-slate-200 dark:border-slate-700 p-4 space-y-3 text-sm';
    panel.innerHTML = `
      <h3 class="font-semibold">攻略目标 · ${escapeHtml(char.data.name)}</h3>
      <p class="text-xs text-slate-500">目标按角色与开场绑定。发布会同步本作品所有已保存的攻略目标，仅新故事生效。</p>
      <div class="grid grid-cols-2 gap-3">
        <label hidden>角色入口<select disabled data-entry class="${field}"></select></label>
        <label hidden>开场<select disabled data-opening class="${field}"></select></label>
        <label>里程碑<input data-title class="${field}" maxlength="80" placeholder="与师姐一起抵达山门"></label>
        <label>目的地<input data-place class="${field}" maxlength="80" placeholder="山门"></label>
        <label>地点别名<input data-alias class="${field}" placeholder="多个名称用逗号隔开"></label>
        <label>成就名称<input data-award class="${field}" maxlength="80" placeholder="可选，填写后请上传奖励"></label>
        <label>奖励类型<select data-kind class="${field}"><option value="reward_card">专属卡牌</option><option value="reward_voice">专属语音</option><option value="reward_video">专属视频</option></select></label>
        <label>奖励文件<input data-asset type="file" class="${field}"></label>
      </div>
      <fieldset><legend>本轮知情角色（精确匹配）</legend><div data-cast class="flex flex-wrap gap-3"></div></fieldset>
      <button data-add type="button" class="rounded-lg bg-indigo-600 text-white px-3 py-2">添加里程碑并上传所选文件</button>
      <div data-list class="space-y-2"></div>
      <div class="flex gap-3 items-center flex-wrap">
        <button data-save type="button" class="rounded-lg border px-3 py-2 disabled:opacity-40">保存目标草稿</button>
        <button data-publish type="button" class="rounded-lg bg-indigo-600 text-white px-3 py-2 disabled:opacity-40">发布攻略目标</button>
        <span data-version class="text-xs text-slate-500"></span>
      </div>
      <button data-export type="button" class="text-indigo-600 font-semibold">导出本作品全部攻略目标 JSON</button>
      <p data-note role="status" class="text-xs text-slate-500"></p>`;
    body.append(panel);
    const el = name => panel.querySelector('[data-' + name + ']');
    const draft = objectiveDrafts.get(key) ?? { plans:[], revision:0, published:0, dirty:false };
    objectiveDrafts.set(key, draft);
    const plans = draft.plans;
    const badges = openingCards(body, char, index);
    if (draft.pending) {
        panel.textContent = '正在同步攻略目标…';
        void draft.pending.then(() => {
            if (!panel.isConnected) return;
            body.replaceChildren();
            renderWorkObjectives(body, char, index);
        });
        return;
    }
    let busy = false;
    function lock() {
        busy = true;
        let finish;
        draft.pending = new Promise(resolve => { finish = resolve; });
        controls();
        return () => {
            busy = false;
            delete draft.pending;
            finish();
        };
    }
    el('publish').hidden = !ApiService.canPublish;
    const controls = () => {
        for (const control of panel.querySelectorAll('input,select:not([data-opening],[data-entry])')) control.disabled = busy;
        el('save').disabled = busy || !draft.dirty;
        el('publish').disabled = busy || draft.dirty || draft.revision === draft.published;
        el('add').disabled = busy;
        el('version').textContent = '草稿 v' + draft.revision + ' · ' + (draft.published ? '已发布 v' + draft.published : '未发布') + (draft.dirty ? ' · 有未保存修改' : '');
        for (const b of el('list').querySelectorAll('button')) b.disabled = busy;
    };
    const selected = () => char;
    const update = () => {
        const c = selected();
        el('opening').replaceChildren(...[c.data.first_mes, ...(c.data.alternate_greetings ?? [])].map((text,i) =>
            new Option((i ? '备选 ' + i : '主开场') + ' · ' + text.slice(0,30), String(i))));
        el('opening').value = String(index);
        el('cast').replaceChildren();
        for (const member of members) {
            const label = document.createElement('label');
            const box = document.createElement('input');
            box.type = 'checkbox'; box.value = member._id; box.checked = member === c;
            label.append(box, ' ' + member.data.name);
            el('cast').append(label);
        }
    };
    const render = () => {
        el('list').replaceChildren();
        for (const plan of plans) for (const step of plan.steps) {
            if (plan.character_id !== char._id || plan.opening_id !== String(index)) continue;
            const row = document.createElement('div');
            const remove = document.createElement('button');
            remove.type = 'button'; remove.textContent = '移除'; remove.className = 'ml-3 text-red-500';
            remove.onclick = () => {
                draft.dirty = true;
                plan.steps = plan.steps.filter(item => item !== step);
                plan.achievements = plan.achievements.filter(a => a.id !== step.achievement_id);
                if (!plan.steps.length) plans.splice(plans.indexOf(plan),1);
                render();
            };
            const who = members.find(c => c._id === plan.character_id)?.data.name ?? plan.character_id;
            const award = plan.achievements.find(a => a.id === step.achievement_id);
            const reward = { reward_voice:'专属语音', reward_video:'专属视频', reward_card:'专属卡牌' }[award?.rewards?.[0]?.kind];
            row.append(who + ' · ' + (index ? '备选 ' + index : '主开场') + ' · ' + step.name + ' → ' + step.trigger.scene
                + (award ? ' · ' + award.name + ' ' + (reward || '') : '') + (plan.release_id !== char._aita?.active_release ? '（角色版本已变更）' : ''), remove);
            el('list').append(row);
        }
        badges(plans);
        if (!el('list').children.length) el('list').textContent = '当前开场未配置攻略目标';
        el('export').disabled = !plans.length;
        controls();
    };
    for (const member of members) el('entry').add(new Option(member.data.name,member._id));
    el('entry').value = char._id;
    el('entry').onchange = update;
    update(); render();
    const sync = async mode => {
        if (busy) return;
        const note = el('note');
        const unlock = lock();
        try {
            note.textContent = '正在同步攻略目标…';
            const result = await ApiService.workObjectives(key, mode === 'read' ? undefined :
                {revision:draft.revision,...(mode === 'save' && {plans})},mode === 'publish');
            if (mode === 'read') plans.splice(0,plans.length,...result.plans);
            draft.revision = result.revision ?? draft.revision;
            draft.published = result.published_revision ?? draft.published;
            draft.dirty = false;
            note.textContent = mode === 'read' ? '' : mode === 'save' ? '目标草稿已保存。' : '发布成功，新故事将使用当前方案。';
        } catch (error) { note.textContent = error.message; }
        finally { unlock(); render(); }
    };
    el('save').onclick = () => sync('save');
    el('publish').onclick = () => {
        const scope = plans.map(p => {
            const c = members.find(m => m._id === p.character_id);
            if (!c || p.release_id !== c._aita?.active_release ||
                ![c.data.first_mes, ...(c.data.alternate_greetings ?? [])][Number(p.opening_id)]) return null;
            return c.data.name + ' · ' + (p.opening_id === '0' ? '主开场' : '备选 ' + p.opening_id) + ' · ' + p.steps.map(v => v.name).join('、');
        });
        if (scope.includes(null)) {
            el('note').textContent = '存在失效开场或角色版本，请处理后再发布。';
            return;
        }
        if (window.confirm('发布「' + group.name + '」全部攻略目标？未列出的旧目标将停用。已有故事不变。\\n'
            + (scope.join('\\n') || '停用全部目标'))) return sync('publish');
    };
    if (!draft.dirty) void sync('read');
    el('add').onclick = async () => {
        const c = selected();
        const release = c._aita?.active_release;
        const opening = String(index);
        const name = el('title').value.trim();
        const scene = el('place').value.trim();
        const aliases = el('alias').value.split(/[,，]/u).map(v => v.trim()).filter(Boolean);
        const award = el('award').value.trim();
        const file = el('asset').files[0];
        const observers = Array.from(el('cast').querySelectorAll(':checked'),box => box.value);
        const note = el('note');
        if (!release || !name || !scene || /[<>|｜]/u.test(scene) || !observers.includes(c._id)
            || aliases.length > 16 || aliases.some(v => v.length > 80) || Boolean(award) !== Boolean(file)) {
            note.textContent = '请选已发布入口，填写里程碑和地点，勾选入口角色。成就和奖励文件需同时填写。'; return;
        }
        const unlock = lock();
        try {
            const id = crypto.randomUUID();
            let plan = plans.find(p => p.character_id === c._id && p.opening_id === opening);
            if (plan && (plan.steps.length >= 32 || plan.release_id !== release)) throw new Error('请检查发布版本和里程碑数量。');
            const asset = file && await ApiService.uploadCharacterMedia(el('kind').value, file);
            if (!plan) {
                plan = {id:crypto.randomUUID(),active:true,dynamic:true,character_id:c._id,release_id:release,
                    opening_id:opening,steps:[],achievements:[]};
                plans.push(plan);
            }
            const step = {id,name,observers,aliases,trigger:{type:'enter_scene',scene}};
            if (asset) {
                step.achievement_id = 'obj-' + id;
                plan.achievements.push({id:step.achievement_id,name:award,description:name,
                    rewards:[{kind:asset.kind,asset:asset.id,name:award}]});
            }
            plan.steps.push(step);
            draft.dirty = true;
            for (const fieldName of ['title','place','alias','award','asset']) el(fieldName).value = '';
            note.textContent = '已添加，请保存目标草稿。';
            render();
        } catch (error) { note.textContent = error.message; }
        finally { unlock(); controls(); }
    };
    el('export').onclick = () => downloadBlob(new Blob([JSON.stringify(plans,null,2)],{type:'application/json'}),'objectives.json');
}

function renderStoryNodeEditor(body, char) {
    const media = char.data.extensions?.aita_media;
    const nodes = media?.nodes ?? [];
    const achievements = media?.achievements ?? [];
    const greetings = [char.data.first_mes, ...(char.data.alternate_greetings ?? [])];
    const panel = document.createElement('section');
    panel.className = 'rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3.5 space-y-3 text-xs';
    const control = 'rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1.5 text-xs';
    panel.innerHTML = `
        <div class="flex flex-wrap items-center gap-3">
            <h3 class="font-semibold text-slate-700 dark:text-slate-200">剧情节点</h3>
            <button type="button" data-new-story-node class="text-indigo-600 dark:text-indigo-400" ${nodes.length >= 32 ? 'disabled' : ''}>新增节点</button>
        </div>
        <p class="text-slate-500">从续写已保存的地点或好感变化判定，每个故事只触发一次。触发地点须与剧情的场景地点一致。</p>
        ${nodes.map((node, index) => `<div class="flex items-center gap-3 border-t border-slate-200 dark:border-slate-700 pt-2">
            <button type="button" data-edit-story-node="${index}" class="text-indigo-600 dark:text-indigo-400">${escapeHtml(node.name)}</button>
            <span class="text-slate-500">${node.trigger.type === 'enter_scene'
        ? escapeHtml('进入 ' + node.trigger.scene) : '好感达到 ' + node.trigger.threshold}</span>
            ${node.achievement_id ? `<span class="text-slate-500">${escapeHtml(achievements.find(item => item.id === node.achievement_id)?.name ?? '')}</span>` : ''}
        </div>`).join('')}
        <div data-node-media></div>
        <form hidden class="space-y-3">
            <div class="flex flex-wrap items-center gap-3">
                <label>节点名称 <input name="node_name" class="${control}" required maxlength="80"></label>
                <label>适用开场 <select name="opening" class="${control}"><option value="">全部开场</option>
                    ${greetings.map((text, index) => `<option value="${index}">${escapeHtml(
        (index ? '备用开场 ' + index : '默认开场') + (openingSceneName(text) ? ' · ' + openingSceneName(text) : ''),
    )}</option>`).join('')}
                </select></label>
                <label>触发条件 <select name="trigger" class="${control}">
                    <option value="enter_scene">首次进入场景</option>
                    <option value="affinity_crosses">好感跨过阈值</option>
                </select></label>
                <label>目标地点 <input name="scene" class="${control}" maxlength="80"></label>
                <label>好感阈值 <input type="number" name="threshold" class="${control}" min="1" max="100" step="1"></label>
            </div>
            <div class="flex flex-wrap items-center gap-3">
                <label>解锁视频 <select name="video" class="${control}"></select></label>
                <label><input type="checkbox" name="autoplay"> 达成时自动播放</label>
                <label>关联成就 <select name="achievement" class="${control}"><option value="">无</option>
                    ${achievements.map(item => `<option value="${escapeHtml(item.id)}">${escapeHtml(item.name)}</option>`).join('')}
                </select></label>
                <button type="submit" class="text-indigo-600 dark:text-indigo-400">保存节点</button>
                <button type="button" data-delete-story-node class="text-rose-500">删除节点</button>
                <button type="button" data-cancel-story-node>取消</button>
            </div>
            <p role="status" class="text-slate-500"></p>
        </form>`;
    body.firstElementChild.append(panel);
    const form = panel.querySelector('form');
    const fields = Object.fromEntries([...form.elements].filter(element => element.name).map(element => [element.name, element]));
    const remove = form.querySelector('[data-delete-story-node]');
    const status = form.querySelector('[role="status"]');
    let editing = null;
    function updateFields() {
        const isScene = fields.trigger.value === 'enter_scene';
        for (const [input, active] of [[fields.scene, isScene], [fields.threshold, !isScene]]) {
            input.parentElement.hidden = !active;
            input.required = active;
        }
        fields.autoplay.disabled = !fields.video.value;
    }
    function refreshVideos() {
        const assets = char.data.extensions?.aita_media?.assets.filter(asset => asset.kind === 'node_video') ?? [];
        updateMediaSelect(fields.video, assets);
        updateFields();
    }
    renderMediaCollection(panel.querySelector('[data-node-media]'), char, ['node_video'], refreshVideos);
    refreshVideos();
    function edit(node) {
        editing = node;
        form.hidden = false;
        status.textContent = '';
        fields.node_name.value = node?.name ?? '';
        fields.opening.value = node?.opening_id ?? '';
        fields.trigger.value = node?.trigger.type ?? 'enter_scene';
        fields.scene.value = node?.trigger.scene ?? '';
        fields.threshold.value = node?.trigger.threshold ?? '';
        fields.video.value = node?.video?.asset ?? '';
        fields.achievement.value = node?.achievement_id ?? '';
        fields.autoplay.checked = node?.video?.autoplay ?? false;
        remove.hidden = !node;
        updateFields();
        fields.node_name.focus();
    }
    async function save(next) {
        const target = ensureCharacterMedia(char);
        const original = target.nodes;
        const buttons = panel.querySelectorAll('button:not([disabled])');
        buttons.forEach(button => { button.disabled = true; });
        target.nodes = next;
        try {
            await flushCharacterSave(char);
            saveState();
            if (panel.isConnected) renderCharacterUnlocksTab(body, char);
        } catch (error) {
            target.nodes = original;
            status.textContent = error.message;
        } finally {
            buttons.forEach(button => { button.disabled = false; });
        }
    }
    panel.querySelector('[data-new-story-node]').onclick = () => edit(null);
    panel.querySelectorAll('[data-edit-story-node]').forEach(button => {
        button.onclick = () => edit(nodes[Number(button.dataset.editStoryNode)]);
    });
    fields.trigger.onchange = fields.video.onchange = updateFields;
    form.querySelector('[data-cancel-story-node]').onclick = () => { form.hidden = true; };
    remove.onclick = () => void save(nodes.filter(node => node !== editing));
    form.onsubmit = event => {
        event.preventDefault();
        const node = {
            id: editing?.id ?? crypto.randomUUID(), name: fields.node_name.value.trim(),
            ...(fields.opening.value && { opening_id: fields.opening.value }),
            ...(fields.achievement.value && { achievement_id: fields.achievement.value }),
            trigger: fields.trigger.value === 'enter_scene'
                ? { type: 'enter_scene', scene: fields.scene.value.trim() }
                : { type: 'affinity_crosses', threshold: fields.threshold.valueAsNumber },
            ...(fields.video.value && { video: { asset: fields.video.value, autoplay: fields.autoplay.checked } }),
        };
        void save(editing ? nodes.map(item => item === editing ? node : item) : [...nodes, node]);
    };
}

function renderAchievementEditor(body, char) {
    const media = char.data.extensions?.aita_media;
    const achievements = media?.achievements ?? [];
    const panel = document.createElement('section');
    panel.className = 'rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3.5 space-y-3 text-xs';
    const control = 'rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1.5 text-xs';
    panel.innerHTML = `
        <div class="flex flex-wrap items-center gap-3">
            <h3 class="font-semibold text-slate-700 dark:text-slate-200">成就与奖励</h3>
            <button type="button" data-new-achievement class="text-indigo-600 dark:text-indigo-400" ${achievements.length >= 32 ? 'disabled' : ''}>新增成就</button>
        </div>
        <p class="text-slate-500">保存成就后，在剧情节点中关联。玩家首次达成时获得成就，领取后可打开专属奖励。</p>
        ${achievements.map((item, index) => {
        const matching = (media.nodes ?? []).filter(node => node.achievement_id === item.id).map(node => node.name);
        return `<div class="flex items-center gap-3 border-t border-slate-200 dark:border-slate-700 pt-2">
                <button type="button" data-edit-achievement="${index}" class="text-indigo-600 dark:text-indigo-400">${escapeHtml(item.name)}</button>
                <span class="text-slate-500">${escapeHtml(matching.join('、') || '尚未关联节点')}</span>
                <span class="text-slate-500">${item.rewards.length} 件奖励</span>
            </div>`;
    }).join('')}
        <div data-achievement-media></div>
        <form hidden class="space-y-3">
            <div class="flex flex-wrap items-center gap-3">
                <label>成就名称 <input name="achievement_name" class="${control}" maxlength="80" required></label>
                <label>展示图 <select name="badge" class="${control}"></select></label>
            </div>
            <label class="block">成就说明 <textarea name="description" maxlength="400" rows="2" class="${control} w-full"></textarea></label>
            <fieldset class="max-h-60 overflow-y-auto space-y-2">
                <legend>专属奖励</legend>
                <div data-achievement-rewards class="space-y-2"></div>
            </fieldset>
            <div class="flex items-center gap-3">
                <button type="submit" class="text-indigo-600 dark:text-indigo-400">保存成就</button>
                <button type="button" data-delete-achievement class="text-rose-500">删除成就</button>
                <button type="button" data-cancel-achievement>取消</button>
            </div>
            <p role="status" class="text-slate-500"></p>
        </form>`;
    body.firstElementChild.append(panel);
    const form = panel.querySelector('form');
    const remove = form.querySelector('[data-delete-achievement]');
    const status = form.querySelector('[role="status"]');
    let editing = null;
    let rows = [];
    function refreshRewards() {
        const assets = char.data.extensions?.aita_media?.assets ?? [];
        updateMediaSelect(form.elements.badge, assets.filter(asset => asset.kind === 'achievement_badge'));
        const previous = new Map(rows.map(row => [row.asset.kind + '/' + row.asset.id, row]));
        const list = form.querySelector('[data-achievement-rewards]');
        list.replaceChildren();
        rows = assets.filter(asset => storyRewardKinds.has(asset.kind)).map(asset => {
            const key = asset.kind + '/' + asset.id;
            const existing = previous.get(key);
            if (existing) {
                list.append(existing.row);
                return existing;
            }
            const row = document.createElement('div');
            row.className = 'flex flex-wrap items-center gap-3';
            row.innerHTML = `<label><input type="checkbox"> ${escapeHtml(characterMediaKinds[asset.kind][0] + ' · ' + asset.name)}</label>
                <label>奖励名称 <input type="text" class="${control}" maxlength="80" disabled></label>`;
            const [checkbox, name] = row.querySelectorAll('input');
            name.value = asset.name.slice(0, 80);
            checkbox.onchange = () => {
                name.required = checkbox.checked;
                name.disabled = !checkbox.checked;
            };
            list.append(row);
            return { row, checkbox, name, asset };
        });
    }
    renderMediaCollection(panel.querySelector('[data-achievement-media]'), char,
        ['achievement_badge', ...storyRewardKinds], refreshRewards);
    refreshRewards();
    function edit(item) {
        editing = item;
        form.hidden = false;
        status.textContent = '';
        form.elements.achievement_name.value = item?.name ?? '';
        form.elements.description.value = item?.description ?? '';
        form.elements.badge.value = item?.badge ?? '';
        for (const { checkbox, name, asset } of rows) {
            const saved = item?.rewards.find(reward => reward.kind === asset.kind && reward.asset === asset.id);
            checkbox.checked = Boolean(saved);
            name.value = saved?.name ?? asset.name.slice(0, 80);
            checkbox.onchange();
        }
        remove.hidden = !item;
        form.elements.achievement_name.focus();
    }
    async function save(next) {
        const target = ensureCharacterMedia(char);
        const original = target.achievements;
        const buttons = panel.querySelectorAll('button:not([disabled])');
        buttons.forEach(button => { button.disabled = true; });
        target.achievements = next;
        try {
            await flushCharacterSave(char);
            saveState();
            if (panel.isConnected) renderCharacterUnlocksTab(body, char);
        } catch (error) {
            target.achievements = original;
            status.textContent = error.message;
        } finally {
            buttons.forEach(button => { button.disabled = false; });
        }
    }
    panel.querySelector('[data-new-achievement]').onclick = () => edit(null);
    panel.querySelectorAll('[data-edit-achievement]').forEach(button => {
        button.onclick = () => edit(achievements[Number(button.dataset.editAchievement)]);
    });
    form.querySelector('[data-cancel-achievement]').onclick = () => { form.hidden = true; };
    remove.onclick = () => {
        if (media?.nodes?.some(node => node.achievement_id === editing?.id)) {
            status.textContent = '请先解除剧情节点与该成就的关联。';
            return;
        }
        void save(achievements.filter(item => item !== editing));
    };
    form.onsubmit = event => {
        event.preventDefault();
        const rewards = rows.filter(row => row.checkbox.checked)
            .map(({ asset, name }) => ({ kind: asset.kind, asset: asset.id, name: name.value.trim() }));
        if (rewards.length > 8) {
            status.textContent = '每项成就最多绑定 8 件奖励。';
            return;
        }
        const badge = form.elements.badge.value;
        const item = { id: editing?.id ?? crypto.randomUUID(), name: form.elements.achievement_name.value.trim(),
            description: form.elements.description.value.trim(), ...(badge && { badge }), rewards };
        void save(editing ? achievements.map(value => value === editing ? item : value) : [...achievements, item]);
    };
}

const mediaLinkClass = 'text-xs text-indigo-600 dark:text-indigo-400 disabled:opacity-50';
const mediaSlotsClass = 'flex flex-wrap items-start gap-3';
const mediaSlotClass = 'relative flex h-32 w-24 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-indigo-500 focus-visible:outline-indigo-500';

function mediaTile(title, label, asset, cover) {
    const image = cover || (asset && characterMediaKinds[asset.kind][1].startsWith('image/')
        ? ApiService.characterMediaPath(asset.kind, asset.id) : '');
    return `<button type="button" class="${mediaSlotClass}${asset || cover ? '' : ' border-dashed'}"
        aria-label="${escapeHtml(label)}" title="${escapeHtml(title)}">${image
    ? `<img src="${escapeHtml(image)}" alt="" class="absolute inset-0 h-full w-full object-cover${asset?.kind === 'opening_image' ? ' object-top' : ''}" loading="lazy">`
    : `<span aria-hidden="true" class="text-xl text-indigo-600 dark:text-indigo-400">${asset ? '▷' : '+'}</span>`}</button>`;
}

function showMediaPicker(kind, label, selected, apply, clear) {
    const [, accept] = characterMediaKinds[kind];
    const image = accept.startsWith('image/');
    const audio = kind === 'reward_voice';
    const format = image ? 'JPEG 或 PNG · 最大 5 MiB' : audio ? 'MP3 · 最大 8 MiB'
        : kind === 'scene_idle' ? 'WebM · VP8 · 无音轨 · 最大 24 MiB' : characterVideoUploadHelp;
    const dialog = document.createElement('dialog');
    dialog.className = 'w-[min(32rem,90vw)] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 text-slate-900 dark:text-slate-100 backdrop:bg-slate-950/50';
    dialog.setAttribute('aria-label', label);
    dialog.innerHTML = `
      <div class="space-y-3">
        <div class="flex items-center justify-between">
          <h3 class="text-sm font-semibold">${escapeHtml(label)}</h3>
          <button type="button" data-media-close class="${mediaLinkClass}">关闭</button>
        </div>
        <div data-media-preview></div>
        <div class="flex flex-wrap gap-3">
          <button type="button" data-media-upload class="${mediaLinkClass}">上传文件</button>
          <button type="button" data-media-library class="${mediaLinkClass}">选择已有素材</button>
          ${clear ? '<button type="button" data-media-clear class="text-xs text-rose-500">移除</button>' : ''}
          <input type="file" accept="${accept}" hidden>
        </div>
        <p class="text-xs text-slate-500">${format}</p>
        <div data-media-results class="space-y-2"></div>
        <p role="status" class="text-xs text-slate-500"></p>
      </div>`;
    const file = dialog.querySelector('input');
    const status = dialog.querySelector('[role="status"]');
    const results = dialog.querySelector('[data-media-results]');
    if (selected) {
        const player = document.createElement(image ? 'img' : audio ? 'audio' : 'video');
        player.className = 'max-w-full max-h-72 rounded-lg';
        if (image) player.alt = selected.name;
        else {
            player.controls = true;
            player.preload = 'metadata';
            player.playsInline = !audio;
            player.setAttribute('aria-label', selected.name);
        }
        player.src = ApiService.characterMediaPath(kind, selected.id);
        dialog.querySelector('[data-media-preview]').append(player);
    }
    let busy = false;
    async function change(run) {
        if (busy) return;
        busy = true;
        const controls = [...dialog.querySelectorAll('button:not(:disabled), select:not(:disabled)')];
        controls.forEach(control => { control.disabled = true; });
        status.textContent = '正在保存…';
        try {
            await run();
            dialog.close();
        } catch (error) {
            status.textContent = error.message;
        } finally {
            busy = false;
            controls.forEach(control => { control.disabled = false; });
        }
    }
    async function load(cursor = '') {
        if (busy) return;
        const button = dialog.querySelector('[data-media-library]');
        button.disabled = true;
        results.textContent = '正在读取素材…';
        try {
            const available = await ApiService.listCharacterMedia(kind, cursor);
            results.replaceChildren();
            if (available.assets.length) {
                const picker = document.createElement('select');
                picker.className = 'max-w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1.5 text-xs';
                picker.setAttribute('aria-label', '已有素材');
                available.assets.forEach(asset => picker.add(new Option(asset.name, asset.id)));
                const choose = document.createElement('button');
                choose.type = 'button';
                choose.className = mediaLinkClass;
                choose.textContent = '使用选中素材';
                choose.onclick = () => void change(() => apply(available.assets[picker.selectedIndex]));
                results.append(picker, ' ', choose);
            } else results.textContent = '此类型暂无已有素材。';
            if (available.cursor) {
                const next = document.createElement('button');
                next.type = 'button';
                next.className = mediaLinkClass;
                next.textContent = '下一页';
                next.onclick = () => void load(available.cursor);
                results.append(' ', next);
            }
        } catch (error) { results.textContent = error.message; } finally { button.disabled = false; }
    }
    dialog.querySelector('[data-media-close]').onclick = () => dialog.close();
    dialog.querySelector('[data-media-upload]').onclick = () => file.click();
    dialog.querySelector('[data-media-library]').onclick = () => void load();
    if (clear) dialog.querySelector('[data-media-clear]').onclick = () => void change(clear);
    file.onchange = () => {
        const selection = file.files[0];
        if (selection) void change(async () => apply(await ApiService.uploadCharacterMedia(kind, selection)));
        file.value = '';
    };
    dialog.oncancel = event => { if (busy) event.preventDefault(); };
    dialog.onclose = () => dialog.remove();
    document.body.append(dialog);
    dialog.showModal();
}

function mediaAssetIsUsed(media, { kind, id }) {
    if (kind === 'opening_image') return Object.values(media.openings).some(opening => opening.image_asset === id);
    if (kind === 'opening_video') return Object.values(media.openings).some(opening => opening.asset === id);
    if (kind === 'scene_idle') return Object.values(media.scenes ?? {}).includes(id)
        || Object.values(media.openings).some(opening => opening.idle_asset === id);
    if (kind === 'node_video') return media.nodes?.some(node => node.video?.asset === id);
    return media.achievements?.some(item => (kind === 'achievement_badge' && item.badge === id)
        || item.rewards.some(reward => reward.kind === kind && reward.asset === id));
}

async function editCharacterMedia(char, edit) {
    const extensions = char.data.extensions ??= {};
    const previous = extensions.aita_media;
    const next = structuredClone(previous ?? { assets: [], openings: {} });
    edit(next);
    if (next.assets.length > 64) throw new Error('每个角色最多登记 64 份素材。');
    extensions.aita_media = next;
    try {
        await flushCharacterSave(char);
        saveState();
    } catch (error) {
        if (previous) extensions.aita_media = previous;
        else delete extensions.aita_media;
        throw error;
    }
}

function registerMediaAsset(media, asset) {
    if (!media.assets.some(item => item.kind === asset.kind && item.id === asset.id)) media.assets.push(asset);
}

function updateMediaSelect(select, assets) {
    const selected = select.value;
    select.replaceChildren(new Option('无', ''), ...assets.map(asset => new Option(asset.name, asset.id)));
    if (assets.some(asset => asset.id === selected)) select.value = selected;
}

function renderMediaCollection(host, char, kinds, onchange = () => {}) {
    host.className = mediaSlotsClass;
    host.replaceChildren();
    for (const kind of kinds) {
        const [label] = characterMediaKinds[kind];
        const group = document.createElement('section');
        group.className = 'space-y-1.5';
        group.setAttribute('aria-label', label);
        const assets = char.data.extensions?.aita_media?.assets.filter(asset => asset.kind === kind) ?? [];
        group.innerHTML = `<h4 class="text-xs font-semibold text-slate-700 dark:text-slate-200">${label}</h4>
          <div class="${mediaSlotsClass}">${assets.map(asset => `<div class="space-y-1">
            ${mediaTile(asset.name, '预览' + label + ' ' + asset.name, asset)}
            <p class="w-24 truncate text-xs text-slate-500" title="${escapeHtml(asset.name)}">${escapeHtml(asset.name)}</p>
          </div>`).join('')}
          ${mediaTile('添加' + label, '添加' + label)}</div>`;
        const refresh = () => {
            if (host.isConnected) {
                renderMediaCollection(host, char, kinds, onchange);
                onchange();
            }
        };
        const add = async asset => {
            await editCharacterMedia(char, media => registerMediaAsset(media, asset));
            refresh();
        };
        group.querySelectorAll('button').forEach((button, index) => {
            const asset = assets[index];
            const remove = asset && (async () => {
                await editCharacterMedia(char, media => {
                    if (mediaAssetIsUsed(media, asset)) throw new Error('请先解除该素材的绑定。');
                    media.assets = media.assets.filter(item => item.kind !== kind || item.id !== asset.id);
                });
                refresh();
            });
            button.onclick = () => showMediaPicker(kind, asset?.name ?? '添加' + label, asset, add, remove);
        });
        host.append(group);
    }
}

function renderBasicMedia(body, char) {
    const cover = body.querySelector('[data-cover-slot]');
    cover.innerHTML = mediaTile('角色封面', char._avatar ? '更换角色封面' : '添加角色封面', undefined, char._avatar);
    cover.querySelector('button').onclick = () => document.getElementById('avatar-upload-input').click();
    renderMediaCollection(body.querySelector('[data-basic-media]'), char, ['avatar', 'vlog', 'card']);
}

function renderCharacterUnlocksTab(body, char) {
    body.innerHTML = '<div class="space-y-5"></div>';
    renderStoryNodeEditor(body, char);
    renderAchievementEditor(body, char);
}

function renderOpeningMedia(row, char) {
    const index = Number(row.dataset.openingMedia);
    const media = char.data.extensions?.aita_media;
    const binding = media?.openings?.[index];
    const greeting = [char.data.first_mes, ...(char.data.alternate_greetings ?? [])][index];
    const inherited = media?.scenes?.[openingSceneName(greeting)];
    row.className = mediaSlotsClass;
    row.innerHTML = '';
    const slots = [
        ['opening_image', 'image_asset', '场景图'],
        ['scene_idle', 'idle_asset', '循环待机视频'],
        ['opening_video', 'asset', '开场视频'],
    ];
    for (const [kind, field, label] of slots) {
        const id = binding?.[field];
        const asset = media?.assets.find(item => item.kind === kind && item.id === (id ?? (kind === 'scene_idle' ? inherited : undefined)));
        const group = document.createElement('section');
        group.className = 'space-y-1.5';
        group.setAttribute('aria-label', label);
        group.innerHTML = `<h4 class="text-xs font-semibold text-slate-700 dark:text-slate-200">${label}</h4>
          ${mediaTile(asset?.name ?? label, (asset ? '更换' : '添加') + label, asset)}
          ${asset ? `<p class="w-24 truncate text-xs text-slate-500" title="${escapeHtml(asset.name)}">${!id ? '继承 · ' : ''}${escapeHtml(asset.name)}</p>` : ''}
          ${field === 'asset' && id ? '<p class="text-xs text-slate-500">新开场自动播放</p>' : ''}`;
        async function update(selected) {
            await editCharacterMedia(char, target => {
                const opening = target.openings[index] ??= {};
                const previousId = opening[field];
                if (selected) {
                    registerMediaAsset(target, selected);
                    opening[field] = selected.id;
                    if (field === 'asset') opening.autoplay = true;
                } else {
                    delete opening[field];
                    if (field === 'asset') delete opening.autoplay;
                    if (!opening.asset && !opening.idle_asset && !opening.image_asset) delete target.openings[index];
                }
                if (previousId && previousId !== selected?.id && !mediaAssetIsUsed(target, { kind, id: previousId })) {
                    target.assets = target.assets.filter(item => item.kind !== kind || item.id !== previousId);
                }
            });
            if (row.isConnected) {
                renderOpeningMedia(row, char);
                renderRightSidebar();
            }
        }
        group.querySelector('button').onclick = () => showMediaPicker(kind, label, asset, update,
            id ? () => update(undefined) : undefined);
        row.append(group);
    }
}

function renderSharedIdleMedia(host, char) {
    const media = char.data.extensions?.aita_media;
    const locations = new Set([char.data.first_mes, ...(char.data.alternate_greetings ?? [])].map(openingSceneName).filter(Boolean));
    Object.keys(media?.scenes ?? {}).forEach(location => locations.add(location));
    if (!locations.size) return;
    host.innerHTML = `<details class="space-y-2">
      <summary class="cursor-pointer text-xs font-semibold text-slate-700 dark:text-slate-200">按地点共用的待机视频</summary>
      <div class="${mediaSlotsClass}"></div></details>`;
    const slots = host.querySelector('div');
    for (const location of locations) {
        const id = media?.scenes?.[location];
        const asset = media?.assets.find(item => item.kind === 'scene_idle' && item.id === id);
        const group = document.createElement('section');
        group.className = 'space-y-1.5';
        group.innerHTML = `<h4 class="text-xs text-slate-700 dark:text-slate-200">${escapeHtml(location)}</h4>
          ${mediaTile(asset?.name ?? location, (asset ? '更换' : '添加') + location + '共用待机', asset)}`;
        const update = async selected => {
            await editCharacterMedia(char, target => {
                if (selected) {
                    registerMediaAsset(target, selected);
                    target.scenes = { ...target.scenes, [location]: selected.id };
                } else delete target.scenes[location];
                if (id && !mediaAssetIsUsed(target, { kind: 'scene_idle', id })) {
                    target.assets = target.assets.filter(item => item.kind !== 'scene_idle' || item.id !== id);
                }
            });
            if (host.isConnected) {
                host.replaceChildren();
                renderSharedIdleMedia(host, char);
                if (host.firstElementChild) host.firstElementChild.open = true;
                host.parentElement.querySelectorAll('[data-opening-media]').forEach(row => renderOpeningMedia(row, char));
                renderRightSidebar();
            }
        };
        group.querySelector('button').onclick = () => showMediaPicker('scene_idle', location, asset, update, id ? () => update(undefined) : undefined);
        slots.append(group);
    }
}

function mountOpeningWorkspace(body, char, first) {
    const tree = ensureCharChatTree(char);
    const index = tree.greetingIdx;
    const layout = body.firstElementChild;
    const primary = layout.firstElementChild;
    const media = body.querySelector('[data-opening-media="0"]');
    const alternatives = media.nextElementSibling;
    const add = body.querySelector('#btn-add-alt-greeting');
    const header = document.createElement('div');
    header.className = 'studio-opening-header';
    header.innerHTML = '<h3>开场选择</h3><button type="button">攻略目标</button>';
    header.querySelector('button').onclick = () => document.querySelector('[data-char-tab="objectives"]').click();
    header.append(add);
    const badges = openingCards(layout, char, index);
    layout.prepend(header);
    const key = workKey(char);
    const cached = objectiveDrafts.get(key);
    if (cached?.pending) void cached.pending.then(() => badges(cached.plans));
    else if (cached?.dirty) badges(cached.plans);
    else void ApiService.workObjectives(key).then(result => {
        if (body.isConnected && header.isConnected) badges(result.plans);
    }).catch(() => { header.querySelector('button').textContent = '攻略目标 · 同步失败'; });
    primary.hidden = media.hidden = index !== 0;
    alternatives.hidden = index === 0;
    alternatives.firstElementChild.hidden = true;
    const entries = [...body.querySelectorAll('[data-alt-idx]')];
    for (const [i, el] of entries.entries()) el.parentElement.hidden = i + 1 !== index;
    const field = index ? entries[index - 1] : first;
    if (!field) return;
    const display = body.querySelector('[data-dbl-display="' + field.id + '"]');
    const scene = /^\s*<场景>([^<]+)<\/场景>/u.exec(field.value)?.[1];
    const status = /<状态>([^<]+)<\/状态>/u.exec(field.value)?.[1];
    if (display && scene && status) {
        const details = document.createElement('div');
        details.className = 'studio-metadata';
        // Edit only the matched field. Keep the author's tag order, separators and untouched body.
        const pattern = /<(场景|状态)>([^<>\n]*)<\/\1>/gu;
        const matches = [...field.value.matchAll(pattern)];
        if (matches.length === 2 && matches.every(m => m[2].split(/[|｜]/u).length === 3)) {
            display.before(details);
            const controls = [];
            for (const tag of ['场景', '状态']) {
                const names = tag === '场景' ? ['地点','时间','氛围'] : ['好感','心情','心声'];
                const row = document.createElement('div');
                details.append(row);
                names.forEach((name,i) => {
                    const label = document.createElement('label');
                    const input = document.createElement('input');
                    label.append(name,input);
                    row.append(label);
                    controls.push({tag, i, input});
                    input.onchange = () => {
                        if (!input.value.trim() || /[|｜<>]/u.test(input.value) ||
                            (name === '好感' && !/^(?:100|[1-9]?\d)$/u.test(input.value))) {
                            showToast('请填写有效的' + name, 'error');
                            refresh();
                            return;
                        }
                        field.value = field.value.replace(pattern, (raw,t,inner) => {
                            if (tag !== t) return raw;
                            const parts = inner.split(/([|｜])/u);
                            parts[2*i] = input.value.trim();
                            return '<' + t + '>' + parts.join('') + '</' + t + '>';
                        });
                        display.querySelector('[data-dbl-text]').textContent = field.value;
                        field.dispatchEvent(new Event('input', {bubbles:true}));
                    };
                });
            }
            function refresh() {
                const tags = [...field.value.matchAll(pattern)];
                details.hidden = tags.length !== 2 || tags[0][1] === tags[1][1] ||
                    tags.some(m => m[2].split(/[|｜]/u).length !== 3);
                if (details.hidden) return;
                for (const {tag,i,input} of controls) {
                    input.value = tags.find(m => m[1] === tag)[2].split(/[|｜]/u)[i];
                }
                const active = layout.querySelector('[aria-pressed=true]');
                active.querySelector('strong').textContent = controls[0].input.value;
                active.querySelector('small').textContent = controls[1].input.value + ' · ' + controls[2].input.value;
            }
            refresh();
            field.addEventListener('input', refresh);
        }
    }
    field.addEventListener('input', () => {
        const branch = tree.branches[tree.activeBranchId];
        if (!branch || branch.nodes.length !== 1 || branch.draftRevision || branch.publishedSession) return;
        branch.nodes[0].content = field.value;
        clearTimeout(branch.refresh);
        branch.refresh = setTimeout(() => {
            if (getSelectedCharacter() === char && tree.activeBranchId === branch.id && branch.nodes.length === 1) renderRightSidebar();
        }, 350);
    });
}

function renderCharDialogueTab(body, char) {
    const d = char.data;
    const alts = d.alternate_greetings || [];
    body.innerHTML = `
        <div class="w-full space-y-6">
          ${fieldTextarea('f-char-first', '主开场白 (first_mes)', d.first_mes, '对话开始时角色发送的第一条消息。', 6)}
          ${ApiService.isOfficial ? '' : '<div data-opening-media="0"></div>'}

          <!-- Alternate Greetings -->
          <div class="space-y-3">
            <div class="flex items-center justify-between">
              <div>
                <h3 class="text-xs font-semibold text-slate-700 dark:text-slate-200">备选开场白 (alternate_greetings / Swipes)</h3>
                <p class="text-[11px] text-slate-400">在 SillyTavern 中可通过左右滑动切换不同的开场剧情。</p>
              </div>
              <button id="btn-add-alt-greeting" type="button" class="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-indigo-600 hover:bg-indigo-500 text-white transition-colors">
                <i data-lucide="plus" class="w-3.5 h-3.5"></i>
                <span>添加开场白</span>
              </button>
            </div>

            <div class="space-y-3">
              ${alts.length === 0 ? '<div class="p-4 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-center text-xs text-slate-400">暂无备选开场白</div>' : alts.map((g, i) => `
                <div class="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3.5 space-y-2">
                  <div class="flex items-center justify-between">
                    <span class="text-xs font-semibold text-indigo-600 dark:text-indigo-400">备选 #${i + 1}</span>
                    <div class="flex items-center gap-2">
                      <span class="text-[11px] font-mono text-slate-400">~${estimateTokens(g)} tokens</span>
                      <button type="button" data-del-alt="${i}" class="text-rose-500 hover:text-rose-400 p-1"><i data-lucide="trash-2" class="w-3.5 h-3.5"></i></button>
                    </div>
                  </div>
                  <div data-dbl-display="alt-g-${i}" class="w-full rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 px-3 py-2 text-sm leading-relaxed whitespace-pre-wrap break-words cursor-text hover:border-indigo-400/70" title="双击进入编辑"><span data-dbl-text class="${!g ? 'text-slate-400' : ''}">${escapeHtml(g || '（暂无内容，双击此处进入编辑）')}</span></div>
                  <textarea id="alt-g-${i}" data-dbl-input="alt-g-${i}" data-alt-idx="${i}" rows="3" class="hidden w-full rounded-lg bg-slate-50 dark:bg-slate-950 border border-indigo-500 ring-2 ring-indigo-500/20 px-3 py-2 text-sm leading-relaxed focus:outline-none resize-none overflow-hidden">${escapeHtml(g)}</textarea>
                  ${ApiService.isOfficial ? '' : `<div data-opening-media="${i + 1}"></div>`}
                </div>
              `).join('')}
            </div>
          </div>

          ${ApiService.isOfficial ? '' : '<div data-shared-idle></div>'}

          <!-- Example Dialogue -->
          <div class="space-y-2">
            <div class="flex items-center justify-between">
              <label for="f-char-mesex" class="text-xs font-semibold text-slate-700 dark:text-slate-200">对话示例 (mes_example)</label>
              <button id="btn-insert-start-tpl" type="button" class="text-xs text-indigo-600 dark:text-indigo-400 hover:underline">+ 插入 &lt;START&gt; 模板</button>
            </div>
            <div data-dbl-display="f-char-mesex" class="w-full rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-3.5 py-2.5 text-sm font-mono leading-relaxed whitespace-pre-wrap break-words cursor-text hover:border-indigo-400/70" title="双击进入编辑"><span data-dbl-text class="${!d.mes_example ? 'text-slate-400' : ''}">${escapeHtml(d.mes_example || '（暂无内容，双击此处进入编辑）')}</span></div>
            <textarea id="f-char-mesex" data-dbl-input="f-char-mesex" rows="4" class="hidden w-full rounded-xl bg-white dark:bg-slate-900 border border-indigo-500 ring-2 ring-indigo-500/20 px-3.5 py-2.5 text-sm font-mono leading-relaxed focus:outline-none resize-none overflow-hidden">${escapeHtml(d.mes_example || '')}</textarea>
            <p class="text-[11px] text-slate-400">使用 &lt;START&gt; 分隔不同示例片段，用 {{user}} 和 {{char}} 示范语气。</p>
          </div>
        </div>
      `;

    const firstEl = document.getElementById('f-char-first');
    if (!ApiService.isOfficial) mountOpeningWorkspace(body, char, firstEl);
    if (!ApiService.isOfficial) {
        body.querySelectorAll('[data-opening-media]').forEach(row => renderOpeningMedia(row, char));
        renderSharedIdleMedia(body.querySelector('[data-shared-idle]'), char);
    }
    firstEl.addEventListener('input', () => {
        char.data.first_mes = firstEl.value;
        saveState();
        document.getElementById('f-char-first-tokens').textContent = `~${estimateTokens(firstEl.value)} tokens`;
        updateCharTotalTokens(char);
    });

    const mesExEl = document.getElementById('f-char-mesex');
    mesExEl.addEventListener('input', () => {
        char.data.mes_example = mesExEl.value;
        saveState();
        updateCharTotalTokens(char);
    });

    document.getElementById('btn-insert-start-tpl').addEventListener('click', () => {
        const tpl = '\n<START>\n{{user}}: \n{{char}}: ';
        mesExEl.value = (mesExEl.value || '') + tpl;
        char.data.mes_example = mesExEl.value;
        saveState();
    });

    document.getElementById('btn-add-alt-greeting').addEventListener('click', () => {
        char.data.alternate_greetings = char.data.alternate_greetings || [];
        char.data.alternate_greetings.push('');
        if (!ApiService.isOfficial) activateOpening(ensureCharChatTree(char), char.data.alternate_greetings.length, '');
        saveState();
        renderRightSidebar();
        renderMainEditor();
        activateDblClickFields(document.getElementById('main-editor'));
        if (window.lucide) lucide.createIcons();
    });

    document.querySelectorAll('[data-alt-idx]').forEach(ta => {
        ta.addEventListener('input', () => {
            const i = Number(ta.getAttribute('data-alt-idx'));
            char.data.alternate_greetings[i] = ta.value;
            saveState();
        });
    });

    document.querySelectorAll('[data-del-alt]').forEach(btn => {
        btn.addEventListener('click', async () => {
            const i = Number(btn.getAttribute('data-del-alt'));
            if (!ApiService.isOfficial) {
                const key = workKey(char);
                try {
                    const remote = await ApiService.workObjectives(key);
                    if (!btn.isConnected) return;
                    if ([...remote.plans,...(objectiveDrafts.get(key)?.plans ?? [])].some(plan => plan.character_id === char._id && Number(plan.opening_id) >= i + 1)) {
                        showToast('请先处理受开场顺序影响的攻略目标。','error');
                        return;
                    }
                } catch (error) { showToast(error.message,'error'); return; }
            }
            const media = char.data.extensions?.aita_media;
            if (media?.nodes?.some(node => node.opening_id === String(i + 1))) {
                showToast('请先调整引用此开场的剧情节点。', 'error');
                return;
            }
            char.data.alternate_greetings.splice(i, 1);
            delete state.chatTrees[char._id];
            renderRightSidebar();
            for (const node of media?.nodes ?? []) {
                if (Number(node.opening_id) > i + 1) node.opening_id = String(Number(node.opening_id) - 1);
            }
            if (media) media.openings = Object.fromEntries(Object.entries(media.openings)
                .filter(([key]) => Number(key) !== i + 1)
                .map(([key, video]) => [Number(key) > i + 1 ? Number(key) - 1 : key, video]));
            saveState();
            renderMainEditor();
            activateDblClickFields(document.getElementById('main-editor'));
            if (window.lucide) lucide.createIcons();
        });
    });
}

function renderCharPromptsTab(body, char) {
    const d = char.data;
    body.innerHTML = `
        <div class="w-full space-y-5">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div class="space-y-1.5">
              <label for="f-char-creator" class="text-xs font-semibold text-slate-700 dark:text-slate-200">作者署名 (creator)</label>
              <input id="f-char-creator" type="text" value="${escapeHtml(d.creator)}" class="w-full rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none" />
            </div>
            <div class="flex items-end pb-1">
              <div class="flex items-center gap-1.5 flex-wrap">
                <span class="text-[11px] text-slate-400">快捷宏:</span>
                <button type="button" data-macro="{{original}}" class="px-2 py-1 rounded bg-slate-200/70 dark:bg-slate-800 text-xs font-mono hover:bg-indigo-500/20">{{original}}</button>
                <button type="button" data-macro="{{char}}" class="px-2 py-1 rounded bg-slate-200/70 dark:bg-slate-800 text-xs font-mono hover:bg-indigo-500/20">{{char}}</button>
                <button type="button" data-macro="{{user}}" class="px-2 py-1 rounded bg-slate-200/70 dark:bg-slate-800 text-xs font-mono hover:bg-indigo-500/20">{{user}}</button>
              </div>
            </div>
          </div>

          ${fieldTextarea('f-char-sys', '系统提示词覆盖 (system_prompt)', d.system_prompt, '留空则使用 SillyTavern 全局系统提示；包含 {{original}} 可在保留全局提示的基础上追加指令。', 4)}
          ${fieldTextarea('f-char-phi', '历史后指令 / 越狱提示 (post_history_instructions)', d.post_history_instructions, '插入在对话历史末尾的强约束指令，同样支持 {{original}}。', 4)}
          ${fieldTextarea('f-char-notes', '创作者注释 (creator_notes)', d.creator_notes, '仅展示给使用者阅读的说明，不会注入到模型上下文中。', 4)}
        </div>
      `;

    let lastFocused = document.getElementById('f-char-sys');
    ['f-char-sys', 'f-char-phi'].forEach(id => {
        const el = document.getElementById(id);
        el.addEventListener('focus', () => { lastFocused = el; });
    });

    document.querySelectorAll('[data-macro]').forEach(btn => {
        btn.addEventListener('click', () => {
            const macro = btn.getAttribute('data-macro');
            if (!lastFocused) return;
            const start = lastFocused.selectionStart || lastFocused.value.length;
            lastFocused.value = lastFocused.value.slice(0, start) + macro + lastFocused.value.slice(lastFocused.selectionEnd || start);
            lastFocused.dispatchEvent(new Event('input'));
            lastFocused.focus();
        });
    });

    const bind = (id, key) => {
        const el = document.getElementById(id);
        el.addEventListener('input', () => {
            char.data[key] = el.value;
            saveState();
            const tok = document.getElementById(id + '-tokens');
            if (tok) tok.textContent = `~${estimateTokens(el.value)} tokens`;
            updateCharTotalTokens(char);
        });
    };
    bind('f-char-creator', 'creator');
    bind('f-char-sys', 'system_prompt');
    bind('f-char-phi', 'post_history_instructions');
    bind('f-char-notes', 'creator_notes');
}

function renderCharBookTab(body, char) {
    const book = char.data.character_book;
    const linkedIds = char._linkedLoreIds || [];
    const linkedBooks = linkedIds.map(id => state.lorebooks.find(l => l._id === id)).filter(Boolean);
    const unlinkedBooks = state.lorebooks.filter(l => !linkedIds.includes(l._id));

    const entries = (book && Array.isArray(book.entries)) ? book.entries : [];
    entries.forEach((e, idx) => { if (e.uid === undefined || e.uid === null) e.uid = idx; });
    if (entries.length > 0 && !entries.some(e => Number(e.uid) === Number(state.selectedCharBookEntryUid))) {
        state.selectedCharBookEntryUid = Number(entries[0].uid);
    }
    const selectedEntry = entries.find(e => Number(e.uid) === Number(state.selectedCharBookEntryUid)) || entries[0] || null;

    body.innerHTML = `
        <div class="w-full space-y-5">
          <!-- Linked Shared Worldbooks Bar -->
          <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 class="text-xs font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                  <i data-lucide="link-2" class="w-3.5 h-3.5 text-emerald-500"></i>
                  <span>关联共享世界书 (${linkedBooks.length})</span>
                </h3>
                <p class="text-[11px] text-slate-400 mt-0.5">多角色可共用同一本独立世界书；导出角色卡时可自动合并进内嵌 character_book。</p>
              </div>
              <label class="inline-flex items-center gap-1.5 text-xs cursor-pointer">
                <input id="chk-merge-linked-export" type="checkbox" ${state.mergeLinkedOnExport ? 'checked' : ''} class="rounded text-emerald-600" />
                <span>导出时自动合并关联世界书</span>
              </label>
            </div>

            <div class="flex flex-wrap items-center gap-2">
              ${linkedBooks.length === 0 ? '<span class="text-xs text-slate-400">暂未关联独立世界书</span>' : linkedBooks.map(lb => `
                <div class="inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-700 dark:text-emerald-300">
                  <button type="button" data-open-linked-lore="${escapeHtml(lb._id)}" class="font-medium hover:underline">${escapeHtml(lb.name)} (${Object.keys(lb.entries || {}).length})</button>
                  <button type="button" data-unlink-lore="${escapeHtml(lb._id)}" class="p-0.5 rounded hover:bg-rose-500/20 hover:text-rose-500" title="取消关联"><i data-lucide="x" class="w-3 h-3"></i></button>
                </div>
              `).join('')}

              ${unlinkedBooks.length > 0 ? `
                <div class="inline-flex items-center gap-1.5 ml-auto">
                  <select id="sel-link-lore" class="rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-xs">
                    ${unlinkedBooks.map(lb => `<option value="${escapeHtml(lb._id)}">${escapeHtml(lb.name)}</option>`).join('')}
                  </select>
                  <button id="btn-link-lore" type="button" class="px-2.5 py-1 rounded-lg text-xs font-medium bg-emerald-600 hover:bg-emerald-500 text-white">+ 关联</button>
                </div>
              ` : ''}
            </div>
          </div>

          <!-- Embedded Character Book Workbench -->
          ${!book ? `
            <div class="bg-white dark:bg-slate-900 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center space-y-3">
              <p class="text-xs text-slate-500 dark:text-slate-400">此角色卡尚未创建内嵌专属角色书 (character_book)</p>
              <div class="flex items-center justify-center gap-2 flex-wrap">
                <button id="btn-init-char-book" type="button" class="px-4 py-2 rounded-xl text-xs font-medium bg-indigo-600 hover:bg-indigo-500 text-white">创建内嵌专属角色书</button>
                ${state.lorebooks.length > 0 ? `
                  <select id="sel-import-lore-to-char" class="rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs">
                    ${state.lorebooks.map(l => `<option value="${escapeHtml(l._id)}">${escapeHtml(l.name)}</option>`).join('')}
                  </select>
                  <button id="btn-clone-lore-to-char" type="button" class="px-3.5 py-2 rounded-xl text-xs font-medium bg-emerald-600 hover:bg-emerald-500 text-white">从世界书复制导入</button>
                ` : ''}
              </div>
            </div>
          ` : `
            <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
              <div class="px-4 py-3 border-b border-slate-200 dark:border-slate-800 space-y-2.5">
                <div class="flex flex-wrap items-center justify-between gap-3">
                <div class="flex items-center gap-3 flex-1 min-w-[200px]">
                  <i data-lucide="book-marked" class="w-4 h-4 text-indigo-500 shrink-0"></i>
                  <input id="f-cb-name" type="text" value="${escapeHtml(book.name || '')}" class="text-sm font-semibold bg-transparent focus:outline-none border-b border-transparent focus:border-indigo-500 flex-1" />
                </div>
                <div class="flex items-center gap-2">
                  <div class="inline-flex rounded-lg bg-slate-100 dark:bg-slate-800 p-0.5 text-xs">
                    <button type="button" data-cb-subtab="entries" class="px-2.5 py-1 rounded-md font-medium ${state.charBookSubTab !== 'simulator' ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs' : 'text-slate-500'}">条目编辑 (${entries.length})</button>
                    <button type="button" data-cb-subtab="simulator" class="px-2.5 py-1 rounded-md font-medium ${state.charBookSubTab === 'simulator' ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs' : 'text-slate-500'}">触发模拟</button>
                  </div>
                  <button id="btn-cb-add-entry" type="button" class="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-indigo-600 hover:bg-indigo-500 text-white">
                    <i data-lucide="plus" class="w-3.5 h-3.5"></i><span>新增</span>
                  </button>
                  <button id="btn-cb-unlink" type="button" class="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30" title="移除内嵌角色书">
                    <i data-lucide="trash-2" class="w-4 h-4"></i>
                  </button>
                </div>
                </div>
                <div class="flex flex-wrap items-center gap-4 text-[11px] text-slate-500 dark:text-slate-400">
                  <label class="inline-flex items-center gap-1">
                    <span>扫描深度 (scan_depth):</span>
                    <input id="f-cb-scandepth" type="number" min="1" max="50" value="${Number(book.scan_depth ?? 4)}" class="w-12 rounded bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 font-mono text-slate-800 dark:text-slate-200 focus:outline-none" />
                  </label>
                  <label class="inline-flex items-center gap-1">
                    <span>Token 预算 (token_budget):</span>
                    <input id="f-cb-budget" type="number" min="64" step="64" value="${Number(book.token_budget ?? 512)}" class="w-16 rounded bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 font-mono text-slate-800 dark:text-slate-200 focus:outline-none" />
                  </label>
                  <label class="inline-flex items-center gap-1 cursor-pointer">
                    <input id="f-cb-recursive" type="checkbox" ${book.recursive_scanning !== false ? 'checked' : ''} class="rounded text-indigo-600" />
                    <span>递归扫描 (recursive_scanning)</span>
                  </label>
                </div>
              </div>

              ${state.charBookSubTab === 'simulator' ? `
                <div class="p-4 space-y-4">
                  <textarea id="cb-sim-input" rows="3" placeholder="输入测试对话，同时测试内嵌角色书与关联世界书的触发效果..." class="w-full rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none">${escapeHtml(state.simulatorInput)}</textarea>
                  <div id="cb-sim-results" class="space-y-2.5"></div>
                </div>
              ` : `
                <div class="flex flex-col md:flex-row min-h-[380px]">
                  <!-- Left Entry List -->
                  <div class="w-full md:w-64 shrink-0 border-b md:border-b-0 md:border-r border-slate-200 dark:border-slate-800 p-2 space-y-1 max-h-72 md:max-h-none">
                    ${entries.length === 0 ? '<div class="p-6 text-center text-xs text-slate-400">暂无条目，点击上方「新增」</div>' : entries.map(e => {
        const isSel = selectedEntry && Number(selectedEntry.uid) === Number(e.uid);
        const dotColor = e.disable ? 'bg-slate-400' : (e.constant ? 'bg-sky-500' : 'bg-emerald-500');
        return `
                        <div data-cb-sel-entry="${e.uid}" class="cursor-pointer rounded-xl p-2.5 border transition-all ${isSel ? 'bg-indigo-50/90 dark:bg-indigo-950/40 border-indigo-500/60' : 'border-transparent hover:bg-slate-100 dark:hover:bg-slate-800/60'}">
                          <div class="flex items-center justify-between gap-2">
                            <div class="flex items-center gap-2 min-w-0">
                              <span class="w-2 h-2 rounded-full shrink-0 ${dotColor}"></span>
                              <span class="text-xs font-semibold truncate">${escapeHtml(e.comment || '未命名条目')}</span>
                            </div>
                            <span class="text-[10px] font-mono text-slate-400">#${e.order ?? 100}</span>
                          </div>
                          <div class="mt-1 text-[10px] text-slate-400 truncate">${e.constant ? '常驻 (Constant)' : ((e.key || e.keys || []).slice(0, 3).join(', ') || '无关键词')}</div>
                        </div>
                      `;
    }).join('')}
                  </div>
                  <!-- Right Entry Form -->
                  <div class="flex-1 p-4 space-y-4 overflow-y-auto">
                    ${selectedEntry ? `
                      <div class="flex flex-wrap items-center justify-between gap-2">
                        <input id="cb-e-comment" type="text" value="${escapeHtml(selectedEntry.comment || '')}" placeholder="条目备注名" class="flex-1 min-w-[180px] rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 px-3 py-1.5 text-sm font-semibold focus:border-indigo-500 focus:outline-none" />
                        <div class="flex items-center gap-2">
                          <div class="inline-flex items-center gap-1.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 pl-2.5 pr-1 py-1">
                            <span class="w-2 h-2 rounded-full shrink-0 ${selectedEntry.disable ? 'bg-slate-400' : (selectedEntry.constant ? 'bg-sky-500' : 'bg-emerald-500')}"></span>
                            <select id="cb-e-mode" class="bg-transparent text-xs font-medium pr-1 focus:outline-none">
                              <option value="keyword" ${!selectedEntry.disable && !selectedEntry.constant ? 'selected' : ''}>关键词触发 (Normal)</option>
                              <option value="constant" ${!selectedEntry.disable && selectedEntry.constant ? 'selected' : ''}>常驻 (Constant)</option>
                              <option value="disabled" ${selectedEntry.disable ? 'selected' : ''}>已禁用 (Disable)</option>
                            </select>
                          </div>
                          <button id="cb-e-del" type="button" class="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30"><i data-lucide="trash-2" class="w-4 h-4"></i></button>
                        </div>
                      </div>
                      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label class="text-[11px] text-slate-400">主关键词 (key)</label>
                          <input id="cb-e-key" type="text" value="${escapeHtml((selectedEntry.key || selectedEntry.keys || []).join(', '))}" class="w-full mt-1 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 px-3 py-1.5 text-xs focus:border-indigo-500 focus:outline-none" />
                        </div>
                        <div>
                          <label class="text-[11px] text-slate-400">次要关键词 (keysecondary)</label>
                          <input id="cb-e-keysec" type="text" value="${escapeHtml((selectedEntry.keysecondary || selectedEntry.secondary_keys || []).join(', '))}" class="w-full mt-1 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 px-3 py-1.5 text-xs focus:border-indigo-500 focus:outline-none" />
                        </div>
                      </div>
                      <div>
                        <div class="flex items-center justify-between">
                          <label class="text-[11px] text-slate-400">注入正文 (content)</label>
                          <span id="cb-e-tok" class="text-[11px] font-mono text-slate-400">~${estimateTokens(selectedEntry.content)} tokens</span>
                        </div>
                        <div data-dbl-display="cb-e-content" class="w-full mt-1 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 px-3 py-2 text-sm leading-relaxed whitespace-pre-wrap break-words cursor-text hover:border-indigo-400/70" title="双击进入编辑"><span data-dbl-text class="${!selectedEntry.content ? 'text-slate-400' : ''}">${escapeHtml(selectedEntry.content || '（暂无内容，双击此处进入编辑）')}</span></div>
                        <textarea id="cb-e-content" data-dbl-input="cb-e-content" rows="4" class="hidden w-full mt-1 rounded-xl bg-slate-50 dark:bg-slate-950 border border-indigo-500 ring-2 ring-indigo-500/20 px-3 py-2 text-sm leading-relaxed focus:outline-none resize-none overflow-hidden">${escapeHtml(selectedEntry.content || '')}</textarea>
                      </div>
                      <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                        <div>
                          <label class="text-[11px] text-slate-400">插入位置 (position)</label>
                          <select id="cb-e-pos" class="w-full mt-1 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 px-2 py-1 text-xs">
                            <option value="0" ${(selectedEntry.position === 0 || selectedEntry.position === 'before_char') ? 'selected' : ''}>0 · 角色定义前</option>
                            <option value="1" ${(selectedEntry.position === 1 || selectedEntry.position === 'after_char') ? 'selected' : ''}>1 · 角色定义后</option>
                            <option value="2" ${(selectedEntry.position === 2 || selectedEntry.position === 'before_an') ? 'selected' : ''}>2 · 作者注释前</option>
                            <option value="3" ${(selectedEntry.position === 3 || selectedEntry.position === 'after_an') ? 'selected' : ''}>3 · 作者注释后</option>
                            <option value="4" ${(selectedEntry.position === 4 || selectedEntry.position === 'at_depth') ? 'selected' : ''}>4 · 指定深度 @D</option>
                          </select>
                        </div>
                        <div>
                          <label class="text-[11px] text-slate-400">注入角色 (role)</label>
                          <select id="cb-e-role" class="w-full mt-1 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 px-2 py-1 text-xs">
                            <option value="0" ${Number(selectedEntry.role ?? 0) === 0 ? 'selected' : ''}>0 · System</option>
                            <option value="1" ${Number(selectedEntry.role ?? 0) === 1 ? 'selected' : ''}>1 · User</option>
                            <option value="2" ${Number(selectedEntry.role ?? 0) === 2 ? 'selected' : ''}>2 · Assistant</option>
                          </select>
                        </div>
                        <div>
                          <label class="text-[11px] text-slate-400">优先级 (order)</label>
                          <input id="cb-e-order" type="number" value="${Number(selectedEntry.order ?? selectedEntry.insertion_order ?? 100)}" class="w-full mt-1 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 px-2.5 py-1 font-mono" />
                        </div>
                        <div>
                          <label class="text-[11px] text-slate-400">深度 (depth)</label>
                          <input id="cb-e-depth" type="number" value="${Number(selectedEntry.depth ?? 4)}" class="w-full mt-1 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 px-2.5 py-1 font-mono" />
                        </div>
                        <div>
                          <label class="text-[11px] text-slate-400">粘性 (sticky)</label>
                          <input id="cb-e-sticky" type="number" min="0" value="${Number(selectedEntry.sticky ?? 0)}" class="w-full mt-1 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 px-2.5 py-1 font-mono" />
                        </div>
                        <div>
                          <label class="text-[11px] text-slate-400">冷却 (cooldown)</label>
                          <input id="cb-e-cooldown" type="number" min="0" value="${Number(selectedEntry.cooldown ?? 0)}" class="w-full mt-1 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 px-2.5 py-1 font-mono" />
                        </div>
                        <div>
                          <label class="text-[11px] text-slate-400">延迟 (delay)</label>
                          <input id="cb-e-delay" type="number" min="0" value="${Number(selectedEntry.delay ?? 0)}" class="w-full mt-1 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 px-2.5 py-1 font-mono" />
                        </div>
                        <div>
                          <label class="text-[11px] text-slate-400">概率 (%)</label>
                          <input id="cb-e-prob" type="number" min="0" max="100" value="${Number(selectedEntry.probability ?? 100)}" class="w-full mt-1 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 px-2.5 py-1 font-mono" />
                        </div>
                      </div>
                      <div class="flex flex-wrap items-center gap-4 text-xs pt-1">
                        <label class="inline-flex items-center gap-1.5 cursor-pointer">
                          <input id="cb-e-sel" type="checkbox" ${selectedEntry.selective ? 'checked' : ''} class="rounded text-indigo-600" />
                          <span>选择性 (selective)</span>
                        </label>
                        <label class="inline-flex items-center gap-1.5 cursor-pointer">
                          <input id="cb-e-case" type="checkbox" ${(selectedEntry.caseSensitive ?? selectedEntry.case_sensitive) ? 'checked' : ''} class="rounded text-indigo-600" />
                          <span>区分大小写</span>
                        </label>
                      </div>
                    ` : '<div class="py-12 text-center text-xs text-slate-400">请选择或新增一个条目</div>'}
                  </div>
                </div>
              `}
            </div>
          `}
        </div>
      `;

    // Wire Linked Worldbook events
    document.getElementById('chk-merge-linked-export').addEventListener('change', (ev) => {
        state.mergeLinkedOnExport = ev.target.checked;
        saveState();
    });
    const linkBtn = document.getElementById('btn-link-lore');
    if (linkBtn) {
        linkBtn.addEventListener('click', () => {
            const lid = document.getElementById('sel-link-lore').value;
            char._linkedLoreIds = char._linkedLoreIds || [];
            if (lid && !char._linkedLoreIds.includes(lid)) {
                char._linkedLoreIds = [lid];
                saveState();
                renderAll();
                showToast('已关联共享世界书', 'success');
            }
        });
    }
    body.querySelectorAll('[data-unlink-lore]').forEach(btn => {
        btn.addEventListener('click', () => {
            const lid = btn.getAttribute('data-unlink-lore');
            char._linkedLoreIds = (char._linkedLoreIds || []).filter(x => x !== lid);
            saveState();
            renderAll();
        });
    });
    body.querySelectorAll('[data-open-linked-lore]').forEach(btn => {
        btn.addEventListener('click', () => {
            state.mode = 'lorebooks';
            state.selectedLoreId = btn.getAttribute('data-open-linked-lore');
            saveState();
            renderAll();
        });
    });

    if (!book) {
        document.getElementById('btn-init-char-book').addEventListener('click', () => {
            char.data.character_book = {
                name: (char.data.name || '角色') + ' 专属世界书',
                description: '',
                scan_depth: 4,
                token_budget: 512,
                recursive_scanning: true,
                extensions: {},
                entries: [],
            };
            saveState();
            renderAll();
        });
        const cloneBtn = document.getElementById('btn-clone-lore-to-char');
        if (cloneBtn) {
            cloneBtn.addEventListener('click', () => {
                const loreId = document.getElementById('sel-import-lore-to-char').value;
                const lore = state.lorebooks.find(l => l._id === loreId);
                if (!lore) return;
                char.data.character_book = {
                    name: lore.name,
                    description: lore.description || '',
                    scan_depth: lore.scanDepth,
                    token_budget: lore.tokenBudget,
                    recursive_scanning: lore.recursiveScanning,
                    extensions: {},
                    entries: Object.values(lore.entries || {}).map(e => JSON.parse(JSON.stringify(e))),
                };
                saveState();
                renderAll();
                showToast(`已将「${lore.name}」嵌入角色卡`, 'success');
            });
        }
        return;
    }

    document.getElementById('f-cb-name').addEventListener('input', (ev) => { book.name = ev.target.value; saveState(); });
    document.getElementById('f-cb-scandepth').addEventListener('input', (ev) => { book.scan_depth = Number(ev.target.value || 4); saveState(); });
    document.getElementById('f-cb-budget').addEventListener('input', (ev) => { book.token_budget = Number(ev.target.value || 512); saveState(); });
    document.getElementById('f-cb-recursive').addEventListener('change', (ev) => { book.recursive_scanning = ev.target.checked; saveState(); });
    body.querySelectorAll('[data-cb-subtab]').forEach(b => {
        b.addEventListener('click', () => {
            state.charBookSubTab = b.getAttribute('data-cb-subtab');
            renderMainEditor();
            activateDblClickFields(document.getElementById('main-editor'));
            if (window.lucide) lucide.createIcons();
        });
    });
    document.getElementById('btn-cb-add-entry').addEventListener('click', () => {
        const nextUid = entries.reduce((m, x) => Math.max(m, Number(x.uid || 0)), -1) + 1;
        book.entries.push(normalizeLoreEntry({ comment: '新条目', key: [], content: '' }, nextUid));
        state.selectedCharBookEntryUid = nextUid;
        state.charBookSubTab = 'entries';
        saveState();
        renderAll();
    });
    document.getElementById('btn-cb-unlink').addEventListener('click', () => {
        openModal({
            title: '移除内嵌角色书',
            bodyHtml: '确定要移除此角色卡的内嵌角色书吗？',
            confirmText: '移除',
            confirmClass: 'bg-rose-600 hover:bg-rose-500 text-white',
            onConfirm: () => {
                char.data.character_book = undefined;
                saveState();
                renderAll();
            },
        });
    });

    if (state.charBookSubTab === 'simulator') {
        const runCbSim = () => {
            const combinedEntries = {};
            let idx = 0;
            entries.forEach(e => { combinedEntries[String(idx++)] = normalizeLoreEntry(e, idx); });
            linkedBooks.forEach(lb => Object.values(lb.entries || {}).forEach(le => { combinedEntries[String(idx++)] = normalizeLoreEntry(le, idx); }));
            const sim = simulateLorebookTriggers({ entries: combinedEntries, recursiveScanning: true, tokenBudget: 512 }, state.simulatorInput);
            const resBox = document.getElementById('cb-sim-results');
            if (resBox) {
                resBox.innerHTML = sim.activated.length === 0
                    ? '<div class="p-4 text-center text-xs text-slate-400">未命中任何内嵌或关联世界书条目</div>'
                    : sim.activated.map(item => `
                <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-emerald-500/30 space-y-1">
                  <div class="flex items-center justify-between text-xs">
                    <span class="font-semibold">${escapeHtml(item.entry.comment)}</span>
                    <span class="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 text-[10px]">${escapeHtml(item.reason)}</span>
                  </div>
                  <p class="text-xs text-slate-600 dark:text-slate-300">${escapeHtml(item.entry.content)}</p>
                </div>
              `).join('');
            }
        };
        runCbSim();
        document.getElementById('cb-sim-input').addEventListener('input', (ev) => {
            state.simulatorInput = ev.target.value;
            saveState();
            runCbSim();
        });
    } else {
        body.querySelectorAll('[data-cb-sel-entry]').forEach(el => {
            el.addEventListener('click', () => {
                state.selectedCharBookEntryUid = Number(el.getAttribute('data-cb-sel-entry'));
                renderMainEditor();
                activateDblClickFields(document.getElementById('main-editor'));
                if (window.lucide) lucide.createIcons();
            });
        });
        if (selectedEntry) {
            document.getElementById('cb-e-comment').addEventListener('input', (ev) => { selectedEntry.comment = ev.target.value; saveState(); });
            document.getElementById('cb-e-mode').addEventListener('change', (ev) => {
                selectedEntry.disable = ev.target.value === 'disabled';
                selectedEntry.constant = ev.target.value === 'constant';
                saveState();
                renderMainEditor();
                activateDblClickFields(document.getElementById('main-editor'));
                if (window.lucide) lucide.createIcons();
            });
            document.getElementById('cb-e-key').addEventListener('input', (ev) => {
                const arr = ev.target.value.split(/[,，]/).map(s => s.trim()).filter(Boolean);
                selectedEntry.key = arr;
                selectedEntry.keys = arr;
                saveState();
            });
            document.getElementById('cb-e-keysec').addEventListener('input', (ev) => {
                const arr = ev.target.value.split(/[,，]/).map(s => s.trim()).filter(Boolean);
                selectedEntry.keysecondary = arr;
                selectedEntry.secondary_keys = arr;
                saveState();
            });
            document.getElementById('cb-e-content').addEventListener('input', (ev) => {
                selectedEntry.content = ev.target.value;
                saveState();
                document.getElementById('cb-e-tok').textContent = `~${estimateTokens(ev.target.value)} tokens`;
            });
            document.getElementById('cb-e-pos').addEventListener('change', (ev) => { selectedEntry.position = Number(ev.target.value); saveState(); });
            document.getElementById('cb-e-role').addEventListener('change', (ev) => { selectedEntry.role = Number(ev.target.value); saveState(); });
            document.getElementById('cb-e-order').addEventListener('input', (ev) => { selectedEntry.order = Number(ev.target.value || 0); selectedEntry.insertion_order = selectedEntry.order; saveState(); });
            document.getElementById('cb-e-sticky').addEventListener('input', (ev) => { selectedEntry.sticky = Number(ev.target.value || 0); saveState(); });
            document.getElementById('cb-e-cooldown').addEventListener('input', (ev) => { selectedEntry.cooldown = Number(ev.target.value || 0); saveState(); });
            document.getElementById('cb-e-delay').addEventListener('input', (ev) => { selectedEntry.delay = Number(ev.target.value || 0); saveState(); });
            document.getElementById('cb-e-prob').addEventListener('input', (ev) => { selectedEntry.probability = Math.max(0, Math.min(100, Number(ev.target.value || 100))); saveState(); });
            document.getElementById('cb-e-depth').addEventListener('input', (ev) => { selectedEntry.depth = Number(ev.target.value || 4); saveState(); });
            document.getElementById('cb-e-sel').addEventListener('change', (ev) => { selectedEntry.selective = ev.target.checked; saveState(); });
            document.getElementById('cb-e-case').addEventListener('change', (ev) => { selectedEntry.caseSensitive = ev.target.checked; saveState(); });
            document.getElementById('cb-e-del').addEventListener('click', () => {
                book.entries = book.entries.filter(x => Number(x.uid) !== Number(selectedEntry.uid));
                saveState();
                renderAll();
            });
        }
    }
}

function renderCharExportTab(body, char) {
    const jsonStr = JSON.stringify(buildCleanV2Json(char), null, 2);
    body.innerHTML = `
        <div class="w-full space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 class="text-sm font-semibold">SillyTavern Character Card V2 实时 JSON</h3>
              <p class="text-xs text-slate-500 dark:text-slate-400">完全符合 chara_card_v2 (2.0) 规范，可直接导入 SillyTavern、RisuAI 或 Agnai。</p>
            </div>
            <button id="btn-copy-char-json" type="button" class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-800 dark:bg-slate-700 text-white hover:bg-slate-700">
              <i data-lucide="copy" class="w-3.5 h-3.5"></i>
              <span>复制 JSON</span>
            </button>
          </div>
          <pre class="p-4 rounded-xl bg-slate-900 text-slate-100 text-xs font-mono overflow-x-auto  border border-slate-800 leading-relaxed">${escapeHtml(jsonStr)}</pre>
        </div>
      `;
    document.getElementById('btn-copy-char-json').addEventListener('click', () => copyToClipboard(jsonStr));
}

// =========================================================================
// 9. Lorebook / World Info Editor View
// =========================================================================
function renderLorebookEditor(container, lore) {
    const entries = Object.values(lore.entries || {}).sort((a, b) => (b.order || 0) - (a.order || 0) || a.uid - b.uid);
    if (entries.length > 0 && !entries.some(e => e.uid === state.selectedLoreEntryUid)) {
        state.selectedLoreEntryUid = entries[0].uid;
    }

    const tabs = [
        { id: 'entries', label: `条目管理 (${entries.length})`, icon: 'list' },
        { id: 'simulator', label: '触发模拟器', icon: 'play-circle' },
        { id: 'json', label: 'JSON 预览', icon: 'code-2' },
    ];

    container.innerHTML = `
        <!-- Lorebook Header -->
        <div class="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 pt-3 pb-0 shrink-0">
          <div id="lore-scope-bar" class="flex flex-wrap items-center justify-between gap-2 pb-2.5 mb-2.5 border-b border-slate-100 dark:border-slate-800/80 text-xs"></div>
          <div class="flex flex-wrap items-center justify-between gap-3 pb-3">
            <div class="flex-1 min-w-[200px]">
              <input id="f-lore-name" type="text" value="${escapeHtml(lore.name)}" class="text-lg sm:text-xl font-bold bg-transparent w-full focus:outline-none border-b border-transparent focus:border-emerald-500" />
              <input id="f-lore-desc" type="text" value="${escapeHtml(lore.description || '')}" placeholder="添加世界书简介..." class="text-xs text-slate-500 dark:text-slate-400 bg-transparent w-full mt-1 focus:outline-none border-b border-transparent focus:border-emerald-500" />
            </div>
            <div class="flex items-center gap-1.5 flex-wrap">
              <button id="studio-save-lore" type="button" class="p-2 text-xs text-emerald-600 dark:text-emerald-400" ${studioActionRunning ? 'disabled' : ''}>保存世界书</button>
              <button id="btn-lore-export-json" type="button" class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-emerald-600 hover:bg-emerald-500 text-white shadow-xs transition-colors">
                <i data-lucide="download" class="w-3.5 h-3.5"></i>
                <span>导出世界书 JSON</span>
              </button>
              <button id="btn-lore-duplicate" type="button" class="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700" title="复制世界书">
                <i data-lucide="copy" class="w-4 h-4"></i>
              </button>
              <button id="btn-lore-delete" type="button" class="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 border border-slate-200 dark:border-slate-700" title="删除世界书">
                <i data-lucide="trash-2" class="w-4 h-4"></i>
              </button>
            </div>
          </div>

          <!-- Global Lorebook Settings Bar -->
          <div class="flex flex-wrap items-center gap-4 pb-3 text-xs text-slate-600 dark:text-slate-300">
            <label class="inline-flex items-center gap-1.5">
              <span>扫描深度 (scanDepth):</span>
              <input id="f-lore-scandepth" type="number" min="1" max="50" value="${lore.scanDepth}" class="w-14 rounded-md bg-slate-100 dark:bg-slate-800 px-2 py-1 text-xs font-mono focus:outline-none" />
            </label>
            <label class="inline-flex items-center gap-1.5">
              <span>Token 预算 (tokenBudget):</span>
              <input id="f-lore-budget" type="number" min="64" step="64" value="${lore.tokenBudget}" class="w-20 rounded-md bg-slate-100 dark:bg-slate-800 px-2 py-1 text-xs font-mono focus:outline-none" />
            </label>
            <label class="inline-flex items-center gap-1.5 cursor-pointer">
              <input id="f-lore-recursive" type="checkbox" ${lore.recursiveScanning ? 'checked' : ''} class="rounded text-emerald-600" />
              <span>递归扫描 (recursiveScanning)</span>
            </label>
          </div>

          <!-- Tabs -->
          <div class="flex items-center gap-1 overflow-x-auto">
            ${tabs.map(t => {
        const active = state.loreTab === t.id;
        return `<button type="button" data-lore-tab="${t.id}" class="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs sm:text-sm font-medium border-b-2 whitespace-nowrap transition-colors ${active ? 'border-emerald-600 text-emerald-600 dark:border-emerald-400 dark:text-emerald-400' : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'}"><i data-lucide="${t.icon}" class="w-3.5 h-3.5"></i><span>${escapeHtml(t.label)}</span></button>`;
    }).join('')}
          </div>
        </div>

        <!-- Tab Body -->
        <div id="lore-tab-body" class="flex-1 min-h-0 overflow-hidden flex flex-col"></div>
      `;

    document.querySelector('#studio-save-lore').onclick = () => runStudioAction(false);
    renderLoreScopeBar(lore);
    wireLoreHeaderEvents(lore);

    const body = document.getElementById('lore-tab-body');
    if (state.loreTab === 'entries') renderLoreEntriesTab(body, lore, entries);
    else if (state.loreTab === 'simulator') renderLoreSimulatorTab(body, lore);
    else renderLoreJsonTab(body, lore);
}

function renderLoreScopeBar(currentLore) {
    const bar = document.getElementById('lore-scope-bar');
    if (!bar) return;
    const selChar = getSelectedCharacter();
    const charLores = getCharacterLorebooks(selChar);
    const isScoped = Boolean(state.loreScopeToChar && selChar);
    const pool = isScoped ? charLores : state.lorebooks;

    bar.innerHTML = `
        <div class="flex items-center gap-2 flex-wrap">
          <span class="px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-medium">
            ${isScoped ? `当前角色：${escapeHtml(selChar.data.name)} (${charLores.length})` : `全库世界书 (${state.lorebooks.length})`}
          </span>
          ${pool.length > 1 ? `
            <select id="sel-switch-lore" class="rounded-lg bg-slate-100 dark:bg-slate-800 px-2.5 py-1 text-xs font-medium focus:outline-none">
              ${pool.map(l => `<option value="${escapeHtml(l._id)}" ${l._id === currentLore._id ? 'selected' : ''}>${escapeHtml(l.name)}</option>`).join('')}
            </select>
          ` : ''}
        </div>
        <div class="flex items-center gap-2">
          <button id="btn-lore-new-for-char" type="button" class="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-medium">
            <i data-lucide="plus" class="w-3 h-3"></i><span>新建世界书</span>
          </button>
          ${selChar ? `
            <button id="btn-toggle-lore-scope" type="button" class="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 font-medium">
              ${isScoped ? `查看全部 (${state.lorebooks.length})` : `仅看 ${escapeHtml(selChar.data.name)}`}
            </button>
          ` : ''}
        </div>
      `;

    const selEl = document.getElementById('sel-switch-lore');
    if (selEl) {
        selEl.addEventListener('change', (ev) => {
            state.selectedLoreId = ev.target.value;
            saveState();
            renderAll();
        });
    }
    const toggleBtn = document.getElementById('btn-toggle-lore-scope');
    if (toggleBtn) {
        toggleBtn.addEventListener('click', () => {
            state.loreScopeToChar = !state.loreScopeToChar;
            if (state.loreScopeToChar && charLores.length > 0 && !charLores.some(l => l._id === state.selectedLoreId)) {
                state.selectedLoreId = charLores[0]._id;
            }
            saveState();
            renderAll();
        });
    }
    document.getElementById('btn-lore-new-for-char').addEventListener('click', () => {
        const newLore = {
            _id: uidGen('lore'),
            _updatedAt: Date.now(),
            name: selChar ? `${selChar.data.name} 世界书` : '新世界书',
            description: '',
            scanDepth: 4,
            tokenBudget: 512,
            recursiveScanning: true,
            extensions: {},
            entries: { '0': normalizeLoreEntry({ comment: '核心设定', key: ['世界观'], content: '' }, 0) },
        };
        state.lorebooks.unshift(newLore);
        if (selChar) {
            selChar._linkedLoreIds = selChar._linkedLoreIds || [];
            selChar._linkedLoreIds = [newLore._id];
        }
        state.selectedLoreId = newLore._id;
        saveState();
        renderAll();
        showToast('已新建世界书', 'success');
    });
}

function wireLoreHeaderEvents(lore) {
    document.getElementById('f-lore-name').addEventListener('input', (e) => {
        lore.name = e.target.value;
        saveState();
        renderSidebar();
    });
    document.getElementById('f-lore-desc').addEventListener('input', (e) => {
        lore.description = e.target.value;
        saveState();
        renderSidebar();
    });
    document.getElementById('f-lore-scandepth').addEventListener('input', (e) => {
        lore.scanDepth = Number(e.target.value || 4);
        saveState();
    });
    document.getElementById('f-lore-budget').addEventListener('input', (e) => {
        lore.tokenBudget = Number(e.target.value || 512);
        saveState();
    });
    document.getElementById('f-lore-recursive').addEventListener('change', (e) => {
        lore.recursiveScanning = e.target.checked;
        saveState();
    });
    document.querySelectorAll('[data-lore-tab]').forEach(btn => {
        btn.addEventListener('click', () => {
            state.loreTab = btn.getAttribute('data-lore-tab');
            saveState();
            renderMainEditor();
            activateDblClickFields(document.getElementById('main-editor'));
            if (window.lucide) lucide.createIcons();
        });
    });
    document.getElementById('btn-lore-export-json').addEventListener('click', () => {
        const clean = buildCleanLorebookJson(lore);
        const blob = new Blob([JSON.stringify(clean, null, 2)], { type: 'application/json' });
        const safeName = (lore.name || 'worldbook').replace(/[\\/:*?"<>|]/g, '_');
        downloadBlob(blob, `${safeName}.json`);
        showToast('已导出世界书 JSON', 'success');
    });
    document.getElementById('btn-lore-duplicate').addEventListener('click', () => {
        const copy = JSON.parse(JSON.stringify(lore));
        copy._id = uidGen('lore');
        delete copy._stFileId;
        copy.name = (copy.name || '世界书') + ' (副本)';
        state.lorebooks.unshift(copy);
        state.selectedLoreId = copy._id;
        saveState();
        renderAll();
        showToast('已复制世界书', 'success');
    });
    document.getElementById('btn-lore-delete').addEventListener('click', () => {
        if (state.characters.some(char => char._linkedLoreIds?.includes(lore._id))) {
            showToast('请先解除角色与这本世界书的关联。', 'error');
            return;
        }
        openModal({
            title: '删除世界书',
            bodyHtml: `确定要删除世界书 <strong class="text-slate-900 dark:text-white">${escapeHtml(lore.name)}</strong> 吗？`,
            confirmText: '确认删除',
            confirmClass: 'bg-rose-600 hover:bg-rose-500 text-white',
            onConfirm: async () => {
                try { await ApiService.deleteLorebook(lore); } catch (error) { showToast(error.message, 'error'); return; }
                state.lorebooks = state.lorebooks.filter(l => l._id !== lore._id);
                state.selectedLoreId = state.lorebooks[0]?._id || null;

                renderAll();
                showToast('世界书已删除');
            },
        });
    });
}

function renderLoreEntriesTab(body, lore, entries) {
    const filteredEntries = entries.filter(e => {
        if (state.loreFilter === 'constant') return !e.disable && e.constant;
        if (state.loreFilter === 'keyword') return !e.disable && !e.constant;
        if (state.loreFilter === 'disabled') return e.disable;
        return true;
    });
    const selectedEntry = entries.find(e => e.uid === state.selectedLoreEntryUid) || filteredEntries[0] || null;

    body.innerHTML = `
        <div class="flex-1 flex flex-col md:flex-row min-h-0 overflow-hidden">
          <!-- Entry List Column -->
          <div class="w-full md:w-72 lg:w-80 shrink-0 border-b md:border-b-0 md:border-r border-slate-200 dark:border-slate-800 bg-white/60 dark:bg-slate-900/50 flex flex-col max-h-64 md:max-h-none">
            <div class="p-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
              <div class="flex items-center gap-1 text-[11px]">
                ${[
        { id: 'all', label: '全部' },
        { id: 'constant', label: '常驻' },
        { id: 'keyword', label: '关键词' },
        { id: 'disabled', label: '禁用' },
    ].map(f => `<button type="button" data-lore-filter="${f.id}" class="px-2 py-1 rounded-md font-medium ${state.loreFilter === f.id ? 'bg-emerald-600 text-white' : 'text-slate-500 hover:bg-slate-200/70 dark:hover:bg-slate-800'}">${f.label}</button>`).join('')}
              </div>
              <button id="btn-add-lore-entry" type="button" class="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-emerald-600 hover:bg-emerald-500 text-white shrink-0">
                <i data-lucide="plus" class="w-3.5 h-3.5"></i><span>条目</span>
              </button>
            </div>
            <div class="flex-1 overflow-y-auto p-2 space-y-1">
              ${filteredEntries.length === 0 ? '<div class="p-6 text-center text-xs text-slate-400">暂无条目</div>' : filteredEntries.map(e => {
        const isSel = selectedEntry && selectedEntry.uid === e.uid;
        const dotColor = e.disable ? 'bg-slate-400' : (e.constant ? 'bg-sky-500' : 'bg-emerald-500');
        return `
                  <div data-sel-entry="${e.uid}" class="cursor-pointer rounded-xl p-2.5 border transition-all ${isSel ? 'bg-emerald-50/90 dark:bg-emerald-950/40 border-emerald-500/60' : 'border-transparent hover:bg-slate-100 dark:hover:bg-slate-800/70'}">
                    <div class="flex items-center justify-between gap-2">
                      <div class="flex items-center gap-2 min-w-0">
                        <span class="w-2.5 h-2.5 rounded-full shrink-0 ${dotColor}"></span>
                        <span class="text-xs font-semibold truncate">${escapeHtml(e.comment || '未命名条目')}</span>
                      </div>
                      <span class="text-[10px] font-mono text-slate-400 shrink-0">#${e.order}</span>
                    </div>
                    <div class="mt-1 flex items-center justify-between gap-2 text-[10px] text-slate-500 dark:text-slate-400">
                      <span class="truncate">${e.constant ? '常驻 (Constant)' : ((e.key || []).slice(0, 3).join(', ') || '无关键词')}</span>
                      <span class="font-mono shrink-0">~${estimateTokens(e.content)}t</span>
                    </div>
                  </div>
                `;
    }).join('')}
            </div>
          </div>

          <!-- Entry Detail Editor -->
          <div class="flex-1 overflow-y-auto p-4 sm:p-6">
            ${selectedEntry ? renderLoreEntryFormHtml(selectedEntry) : '<div class="text-center py-16 text-xs text-slate-400">请选择或新建一个世界书条目</div>'}
          </div>
        </div>
      `;

    document.querySelectorAll('[data-lore-filter]').forEach(btn => {
        btn.addEventListener('click', () => {
            state.loreFilter = btn.getAttribute('data-lore-filter');
            renderMainEditor();
            activateDblClickFields(document.getElementById('main-editor'));
            if (window.lucide) lucide.createIcons();
        });
    });

    document.getElementById('btn-add-lore-entry').addEventListener('click', () => {
        const maxUid = Object.values(lore.entries || {}).reduce((m, x) => Math.max(m, Number(x.uid || 0)), -1);
        const newUid = maxUid + 1;
        lore.entries[String(newUid)] = normalizeLoreEntry({ comment: '新世界书条目', key: [], content: '' }, newUid);
        state.selectedLoreEntryUid = newUid;
        state.loreFilter = 'all';
        saveState();
        renderAll();
    });

    document.querySelectorAll('[data-sel-entry]').forEach(el => {
        el.addEventListener('click', () => {
            state.selectedLoreEntryUid = Number(el.getAttribute('data-sel-entry'));
            renderMainEditor();
            activateDblClickFields(document.getElementById('main-editor'));
            if (window.lucide) lucide.createIcons();
        });
    });

    if (selectedEntry) wireLoreEntryFormEvents(lore, selectedEntry);
}

function renderLoreEntryFormHtml(e) {
    const statusMode = e.disable ? 'disabled' : (e.constant ? 'constant' : 'keyword');
    return `
        <div class="w-full space-y-5">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div class="flex-1 min-w-[200px]">
              <label class="text-[11px] font-semibold text-slate-400">条目备注 / 标题 (comment)</label>
              <input id="e-comment" type="text" value="${escapeHtml(e.comment)}" class="w-full mt-1 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-3.5 py-2 text-sm font-semibold focus:border-emerald-500 focus:outline-none" />
            </div>
            <div class="flex items-center gap-2 pt-4">
              <div class="inline-flex items-center gap-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 pl-3 pr-1.5 py-1.5">
                <span class="w-2.5 h-2.5 rounded-full shrink-0 ${statusMode === 'disabled' ? 'bg-slate-400' : (statusMode === 'constant' ? 'bg-sky-500' : 'bg-emerald-500')}"></span>
                <select id="e-status-mode" class="bg-transparent text-xs font-medium pr-1 focus:outline-none">
                  <option value="keyword" ${statusMode === 'keyword' ? 'selected' : ''}>关键词触发 (Normal)</option>
                  <option value="constant" ${statusMode === 'constant' ? 'selected' : ''}>常驻 (Constant)</option>
                  <option value="disabled" ${statusMode === 'disabled' ? 'selected' : ''}>已禁用 (Disable)</option>
                </select>
              </div>
              <button id="btn-del-lore-entry" type="button" class="p-2 rounded-xl text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 border border-slate-200 dark:border-slate-800" title="删除此条目">
                <i data-lucide="trash-2" class="w-4 h-4"></i>
              </button>
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div class="space-y-1.5">
              <label for="e-key" class="text-xs font-semibold text-slate-700 dark:text-slate-200">主关键词 (key，逗号分隔)</label>
              <input id="e-key" type="text" value="${escapeHtml((e.key || []).join(', '))}" placeholder="例如: 银翼财团, 清道夫" class="w-full rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-3.5 py-2 text-xs focus:border-emerald-500 focus:outline-none" />
            </div>
            <div class="space-y-1.5">
              <label for="e-keysec" class="text-xs font-semibold text-slate-700 dark:text-slate-200">次要关键词 (keysecondary)</label>
              <input id="e-keysec" type="text" value="${escapeHtml((e.keysecondary || []).join(', '))}" placeholder="开启 selective 时需同时命中" class="w-full rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-3.5 py-2 text-xs focus:border-emerald-500 focus:outline-none" />
            </div>
          </div>

          <div class="space-y-1.5">
            <div class="flex items-center justify-between">
              <label for="e-content" class="text-xs font-semibold text-slate-700 dark:text-slate-200">注入正文 (content)</label>
              <span id="e-content-tokens" class="text-[11px] font-mono text-slate-400">~${estimateTokens(e.content)} tokens</span>
            </div>
            <div data-dbl-display="e-content" class="w-full rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap break-words cursor-text hover:border-emerald-400/70" title="双击进入编辑"><span data-dbl-text class="${!e.content ? 'text-slate-400' : ''}">${escapeHtml(e.content || '（暂无内容，双击此处进入编辑）')}</span></div>
            <textarea id="e-content" data-dbl-input="e-content" rows="4" class="hidden w-full rounded-xl bg-white dark:bg-slate-900 border border-emerald-500 ring-2 ring-emerald-500/20 px-3.5 py-2.5 text-sm leading-relaxed focus:outline-none resize-none overflow-hidden">${escapeHtml(e.content)}</textarea>
          </div>

          <!-- Position, Order & Timing -->
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800">
            <div class="col-span-2 sm:col-span-1 space-y-1">
              <label class="text-[11px] text-slate-400">插入位置 (position)</label>
              <select id="e-position" class="w-full rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 px-2.5 py-1.5 text-xs">
                <option value="0" ${e.position === 0 ? 'selected' : ''}>0 · 角色定义前</option>
                <option value="1" ${e.position === 1 ? 'selected' : ''}>1 · 角色定义后</option>
                <option value="2" ${e.position === 2 ? 'selected' : ''}>2 · 作者注释前</option>
                <option value="3" ${e.position === 3 ? 'selected' : ''}>3 · 作者注释后</option>
                <option value="4" ${e.position === 4 ? 'selected' : ''}>4 · 指定深度 @D</option>
              </select>
            </div>
            <div class="space-y-1">
              <label class="text-[11px] text-slate-400">注入角色 (role)</label>
              <select id="e-role" class="w-full rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 px-2.5 py-1.5 text-xs">
                <option value="0" ${Number(e.role ?? 0) === 0 ? 'selected' : ''}>0 · System</option>
                <option value="1" ${Number(e.role ?? 0) === 1 ? 'selected' : ''}>1 · User</option>
                <option value="2" ${Number(e.role ?? 0) === 2 ? 'selected' : ''}>2 · Assistant</option>
              </select>
            </div>
            <div class="space-y-1">
              <label class="text-[11px] text-slate-400">优先级 (order)</label>
              <input id="e-order" type="number" value="${e.order}" class="w-full rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 px-2.5 py-1.5 text-xs font-mono" />
            </div>
            <div class="space-y-1">
              <label class="text-[11px] text-slate-400">深度 (depth)</label>
              <input id="e-depth" type="number" min="0" value="${e.depth}" class="w-full rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 px-2.5 py-1.5 text-xs font-mono" />
            </div>
            <div class="space-y-1">
              <label class="text-[11px] text-slate-400">概率 (%)</label>
              <input id="e-prob" type="number" min="0" max="100" value="${e.probability}" class="w-full rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 px-2.5 py-1.5 text-xs font-mono" />
            </div>
            <div class="space-y-1">
              <label class="text-[11px] text-slate-400">粘性 (sticky)</label>
              <input id="e-sticky" type="number" min="0" value="${Number(e.sticky ?? 0)}" class="w-full rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 px-2.5 py-1.5 text-xs font-mono" />
            </div>
            <div class="space-y-1">
              <label class="text-[11px] text-slate-400">冷却 (cooldown)</label>
              <input id="e-cooldown" type="number" min="0" value="${Number(e.cooldown ?? 0)}" class="w-full rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 px-2.5 py-1.5 text-xs font-mono" />
            </div>
            <div class="space-y-1">
              <label class="text-[11px] text-slate-400">延迟 (delay)</label>
              <input id="e-delay" type="number" min="0" value="${Number(e.delay ?? 0)}" class="w-full rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 px-2.5 py-1.5 text-xs font-mono" />
            </div>
            <div class="col-span-2 space-y-1">
              <label class="text-[11px] text-slate-400">选择性逻辑 (selectiveLogic)</label>
              <select id="e-sel-logic" class="w-full rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 px-2.5 py-1.5 text-xs">
                <option value="0" ${Number(e.selectiveLogic ?? 0) === 0 ? 'selected' : ''}>0 · AND ANY (命中任一次要词)</option>
                <option value="1" ${Number(e.selectiveLogic ?? 0) === 1 ? 'selected' : ''}>1 · NOT ALL (未命中全部次要词)</option>
                <option value="2" ${Number(e.selectiveLogic ?? 0) === 2 ? 'selected' : ''}>2 · NOT ANY (未命中任一次要词)</option>
                <option value="3" ${Number(e.selectiveLogic ?? 0) === 3 ? 'selected' : ''}>3 · AND ALL (命中全部次要词)</option>
              </select>
            </div>
            <div class="col-span-2 space-y-1">
              <label class="text-[11px] text-slate-400">单条扫描深度覆盖 (scanDepth，留空用全局)</label>
              <input id="e-scandepth" type="number" min="0" value="${e.scanDepth ?? ''}" placeholder="跟随全局" class="w-full rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 px-2.5 py-1.5 text-xs font-mono" />
            </div>
          </div>

          <!-- Advanced Flags -->
          <div class="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
            <label class="flex items-center gap-2 p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 cursor-pointer">
              <input id="e-selective" type="checkbox" ${e.selective ? 'checked' : ''} class="rounded text-emerald-600" />
              <span>选择性逻辑 (selective)</span>
            </label>
            <label class="flex items-center gap-2 p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 cursor-pointer">
              <input id="e-case" type="checkbox" ${e.caseSensitive ? 'checked' : ''} class="rounded text-emerald-600" />
              <span>区分大小写</span>
            </label>
            <label class="flex items-center gap-2 p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 cursor-pointer">
              <input id="e-whole" type="checkbox" ${e.matchWholeWords ? 'checked' : ''} class="rounded text-emerald-600" />
              <span>全词匹配</span>
            </label>
            <label class="flex items-center gap-2 p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 cursor-pointer">
              <input id="e-exrec" type="checkbox" ${e.excludeRecursion ? 'checked' : ''} class="rounded text-emerald-600" />
              <span>排除递归扫描</span>
            </label>
            <label class="flex items-center gap-2 p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 cursor-pointer">
              <input id="e-useprob" type="checkbox" ${e.useProbability ? 'checked' : ''} class="rounded text-emerald-600" />
              <span>启用触发概率</span>
            </label>
            <div class="flex items-center gap-2 p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <span class="text-slate-400 shrink-0">分组:</span>
              <input id="e-group" type="text" value="${escapeHtml(e.group || '')}" placeholder="group" class="w-full bg-transparent text-xs focus:outline-none" />
            </div>
          </div>
        </div>
      `;
}

function wireLoreEntryFormEvents(lore, e) {
    document.getElementById('e-comment').addEventListener('input', (ev) => {
        e.comment = ev.target.value;
        saveState();
        const item = document.querySelector(`[data-sel-entry="${e.uid}"] span.truncate`);
        if (item) item.textContent = e.comment || '未命名条目';
    });
    document.getElementById('e-status-mode').addEventListener('change', (ev) => {
        const v = ev.target.value;
        e.disable = v === 'disabled';
        e.constant = v === 'constant';
        saveState();
        renderMainEditor();
        activateDblClickFields(document.getElementById('main-editor'));
        if (window.lucide) lucide.createIcons();
    });
    document.getElementById('e-key').addEventListener('input', (ev) => {
        e.key = ev.target.value.split(/[,，]/).map(s => s.trim()).filter(Boolean);
        saveState();
    });
    document.getElementById('e-keysec').addEventListener('input', (ev) => {
        e.keysecondary = ev.target.value.split(/[,，]/).map(s => s.trim()).filter(Boolean);
        saveState();
    });
    document.getElementById('e-content').addEventListener('input', (ev) => {
        e.content = ev.target.value;
        saveState();
        document.getElementById('e-content-tokens').textContent = `~${estimateTokens(e.content)} tokens`;
    });
    document.getElementById('e-role').addEventListener('change', (ev) => { e.role = Number(ev.target.value); saveState(); });
    document.getElementById('e-sticky').addEventListener('input', (ev) => { e.sticky = Number(ev.target.value || 0); saveState(); });
    document.getElementById('e-cooldown').addEventListener('input', (ev) => { e.cooldown = Number(ev.target.value || 0); saveState(); });
    document.getElementById('e-delay').addEventListener('input', (ev) => { e.delay = Number(ev.target.value || 0); saveState(); });
    document.getElementById('e-sel-logic').addEventListener('change', (ev) => { e.selectiveLogic = Number(ev.target.value); saveState(); });
    document.getElementById('e-scandepth').addEventListener('input', (ev) => { e.scanDepth = ev.target.value === '' ? null : Number(ev.target.value); saveState(); });
    document.getElementById('e-position').addEventListener('change', (ev) => {
        e.position = Number(ev.target.value);
        saveState();
    });
    document.getElementById('e-order').addEventListener('input', (ev) => {
        e.order = Number(ev.target.value || 0);
        saveState();
    });
    document.getElementById('e-depth').addEventListener('input', (ev) => {
        e.depth = Number(ev.target.value || 4);
        saveState();
    });
    document.getElementById('e-prob').addEventListener('input', (ev) => {
        e.probability = Math.max(0, Math.min(100, Number(ev.target.value || 100)));
        saveState();
    });
    document.getElementById('e-selective').addEventListener('change', (ev) => { e.selective = ev.target.checked; saveState(); });
    document.getElementById('e-case').addEventListener('change', (ev) => { e.caseSensitive = ev.target.checked; saveState(); });
    document.getElementById('e-whole').addEventListener('change', (ev) => { e.matchWholeWords = ev.target.checked; saveState(); });
    document.getElementById('e-exrec').addEventListener('change', (ev) => { e.excludeRecursion = ev.target.checked; saveState(); });
    document.getElementById('e-useprob').addEventListener('change', (ev) => { e.useProbability = ev.target.checked; saveState(); });
    document.getElementById('e-group').addEventListener('input', (ev) => { e.group = ev.target.value; saveState(); });

    document.getElementById('btn-del-lore-entry').addEventListener('click', () => {
        delete lore.entries[String(e.uid)];
        saveState();
        renderAll();
        showToast('已删除世界书条目');
    });
}

function renderLoreSimulatorTab(body, lore) {
    const sim = simulateLorebookTriggers(lore, state.simulatorInput);
    const budget = Math.max(1, Number(lore.tokenBudget || 512));
    const pct = Math.min(100, Math.round((sim.totalTokens / budget) * 100));
    const overBudget = sim.totalTokens > budget;

    body.innerHTML = `
        <div class="flex-1 overflow-y-auto p-4 sm:p-6">
          <div class="w-full space-y-5">
            <div class="space-y-2">
              <label for="sim-input" class="text-xs font-semibold text-slate-700 dark:text-slate-200">模拟对话输入 (测试关键词匹配、选择性触发与递归扫描)</label>
              <textarea id="sim-input" rows="4" placeholder="输入一段模拟聊天记录，实时查看哪些世界书条目会被激活..." class="w-full rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none">${escapeHtml(state.simulatorInput)}</textarea>
            </div>

            <!-- Budget Bar -->
            <div class="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
              <div class="flex items-center justify-between text-xs">
                <span class="font-semibold">已触发 <strong class="text-emerald-600 dark:text-emerald-400">${sim.activated.length}</strong> 个条目</span>
                <span class="font-mono ${overBudget ? 'text-rose-500 font-semibold' : 'text-slate-500 dark:text-slate-400'}">${sim.totalTokens} / ${budget} tokens (${pct}%)</span>
              </div>
              <div class="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div class="h-full transition-all duration-300 ${overBudget ? 'bg-rose-500' : 'bg-emerald-500'}" style="width: ${pct}%"></div>
              </div>
            </div>

            <!-- Activated List -->
            <div class="space-y-2.5">
              ${sim.activated.length === 0 ? '<div class="p-6 text-center text-xs text-slate-400 border border-dashed border-slate-300 dark:border-slate-700 rounded-xl">当前输入未命中任何条目</div>' : sim.activated.map(item => `
                <div class="bg-white dark:bg-slate-900 border border-emerald-500/30 rounded-xl p-4 space-y-2">
                  <div class="flex flex-wrap items-center justify-between gap-2">
                    <div class="flex items-center gap-2">
                      <span class="px-2 py-0.5 rounded-md text-[10px] font-semibold ${item.entry.constant ? 'bg-sky-500/15 text-sky-600 dark:text-sky-300' : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'}">${escapeHtml(item.reason)}</span>
                      <span class="text-sm font-semibold">${escapeHtml(item.entry.comment)}</span>
                    </div>
                    <span class="text-xs font-mono text-slate-400">order: ${item.entry.order} · ~${item.tokens}t</span>
                  </div>
                  <p class="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">${escapeHtml(item.entry.content)}</p>
                </div>
              `).join('')}
            </div>
          </div>
        </div>
      `;

    document.getElementById('sim-input').addEventListener('input', (ev) => {
        state.simulatorInput = ev.target.value;
        saveState();
        // Update results without losing textarea focus
        const simRes = simulateLorebookTriggers(lore, state.simulatorInput);
        renderLoreSimulatorResultsOnly(body, lore, simRes);
    });
}

function renderLoreSimulatorResultsOnly(body, lore, sim) {
    const budget = Math.max(1, Number(lore.tokenBudget || 512));
    const pct = Math.min(100, Math.round((sim.totalTokens / budget) * 100));
    const overBudget = sim.totalTokens > budget;
    const barWrap = body.querySelector('.bg-white.dark\\:bg-slate-900.p-4');
    const listWrap = body.querySelector('.space-y-2\\.5');
    if (barWrap) {
        barWrap.innerHTML = `
          <div class="flex items-center justify-between text-xs">
            <span class="font-semibold">已触发 <strong class="text-emerald-600 dark:text-emerald-400">${sim.activated.length}</strong> 个条目</span>
            <span class="font-mono ${overBudget ? 'text-rose-500 font-semibold' : 'text-slate-500 dark:text-slate-400'}">${sim.totalTokens} / ${budget} tokens (${pct}%)</span>
          </div>
          <div class="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div class="h-full transition-all duration-300 ${overBudget ? 'bg-rose-500' : 'bg-emerald-500'}" style="width: ${pct}%"></div>
          </div>
        `;
    }
    if (listWrap) {
        listWrap.innerHTML = sim.activated.length === 0 ? '<div class="p-6 text-center text-xs text-slate-400 border border-dashed border-slate-300 dark:border-slate-700 rounded-xl">当前输入未命中任何条目</div>' : sim.activated.map(item => `
          <div class="bg-white dark:bg-slate-900 border border-emerald-500/30 rounded-xl p-4 space-y-2">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div class="flex items-center gap-2">
                <span class="px-2 py-0.5 rounded-md text-[10px] font-semibold ${item.entry.constant ? 'bg-sky-500/15 text-sky-600 dark:text-sky-300' : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'}">${escapeHtml(item.reason)}</span>
                <span class="text-sm font-semibold">${escapeHtml(item.entry.comment)}</span>
              </div>
              <span class="text-xs font-mono text-slate-400">order: ${item.entry.order} · ~${item.tokens}t</span>
            </div>
            <p class="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">${escapeHtml(item.entry.content)}</p>
          </div>
        `).join('');
    }
}

function renderLoreJsonTab(body, lore) {
    const jsonStr = JSON.stringify(buildCleanLorebookJson(lore), null, 2);
    body.innerHTML = `
        <div class="flex-1 overflow-y-auto p-4 sm:p-6">
          <div class="w-full space-y-4">
            <div class="flex items-center justify-between">
              <h3 class="text-sm font-semibold">SillyTavern World Info JSON</h3>
              <button id="btn-copy-lore-json" type="button" class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-800 dark:bg-slate-700 text-white">
                <i data-lucide="copy" class="w-3.5 h-3.5"></i><span>复制 JSON</span>
              </button>
            </div>
            <pre class="p-4 rounded-xl bg-slate-900 text-slate-100 text-xs font-mono overflow-x-auto  border border-slate-800 leading-relaxed">${escapeHtml(jsonStr)}</pre>
          </div>
        </div>
      `;
    document.getElementById('btn-copy-lore-json').addEventListener('click', () => copyToClipboard(jsonStr));
}

// =========================================================================
// 10. Event Delegation & File Handlers
// =========================================================================
document.addEventListener('DOMContentLoaded', async () => {
    if (ApiService.isOfficial) {
        document.getElementById('studio-system-link').hidden = true;
    }
    const status = document.getElementById('studio-status');
    try {
        await ApiService.init();
        [...state.characters, ...state.lorebooks].forEach(markSaved);
        status.textContent = '';
    } catch (error) {
        status.textContent = error.message;
        status.setAttribute('role', 'alert');
        return;
    }
    if (window.innerWidth < 1280) state.rightSidebarOpen = false;
    if (!ApiService.isOfficial) mountStudioSystemSettings(ApiService);
    if (!ApiService.isOfficial && location.pathname === '/') {
        void ApiService.readSession().then(session => {
            const email = document.getElementById('studio-account-email');
            email.textContent = session.email;
            email.title = session.email;
            document.querySelector('#studio-account button').setAttribute('aria-label', `退出登录（${session.email}）`);
            document.getElementById('studio-account').hidden = false;
        }).catch(error => showToast(error.message, 'error'));
    }
    document.getElementById('nav-chars').addEventListener('click', () => {
        activeWork = null;
        state.mode = 'characters';
        state.searchQuery = '';
        saveState();
        renderAll();
    });

    document.getElementById('nav-lore').addEventListener('click', () => {
        state.mode = 'lorebooks';
        state.loreScopeToChar = false;
        state.searchQuery = '';
        saveState();
        renderAll();
    });

    document.getElementById('btn-theme-toggle').addEventListener('click', () => {
        state.theme = state.theme === 'dark' ? 'light' : 'dark';
        saveState();
        applyTheme();
    });

    document.getElementById('btn-mobile-sidebar').addEventListener('click', () => toggleMobileSidebar(true));
    document.getElementById('btn-toggle-right-sidebar').addEventListener('click', () => {
        state.rightSidebarOpen = !state.rightSidebarOpen;
        saveState();
        renderRightSidebar();
    });
    document.getElementById('sidebar-backdrop').addEventListener('click', () => toggleMobileSidebar(false));
    document.getElementById('modal-close').addEventListener('click', closeModal);
    document.getElementById('btn-toggle-tag-drawer').addEventListener('click', () => {
        if (state.activeTagFilter) {
            state.activeTagFilter = '';
            state.tagDrawerOpen = false;
        } else {
            state.tagDrawerOpen = !state.tagDrawerOpen;
        }
        renderSidebar();
        if (window.lucide) lucide.createIcons();
    });
    document.getElementById('btn-close-lore-drawer').addEventListener('click', closeLoreDrawer);
    document.getElementById('lore-drawer-backdrop').addEventListener('click', closeLoreDrawer);
    document.querySelectorAll('[data-sidebar-view]').forEach(btn => {
        btn.addEventListener('click', () => {
            activeWork = null;
            state.sidebarView = btn.getAttribute('data-sidebar-view');
            saveState();
            renderAll();
            if (window.lucide) lucide.createIcons();
        });
    });

    document.getElementById('sidebar-search').addEventListener('input', (e) => {
        state.searchQuery = e.target.value;
        renderSidebar();
        if (window.lucide) lucide.createIcons();
    });

    document.getElementById('sidebar-tag-filters').addEventListener('click', (e) => {
        const scopeBtn = e.target.closest('#btn-toggle-lore-scope');
        if (scopeBtn) {
            state.loreScopeToChar = !state.loreScopeToChar;
            const selChar = getSelectedCharacter();
            const charLores = getCharacterLorebooks(selChar);
            if (state.loreScopeToChar && charLores.length > 0 && !charLores.some(l => l._id === state.selectedLoreId)) {
                state.selectedLoreId = charLores[0]._id;
            }
            saveState();
            renderAll();
            return;
        }
        const btn = e.target.closest('[data-tag-filter]');
        if (!btn) return;
        const tag = btn.getAttribute('data-tag-filter');
        state.activeTagFilter = state.activeTagFilter === tag ? '' : tag;
        renderSidebar();
        if (window.lucide) lucide.createIcons();
    });

    document.getElementById('sidebar-list').addEventListener('click', (e) => {
        const page = e.target.closest('[data-work-page]');
        const book = e.target.closest('[data-work-book]');
        if (page || book) {
            activeWork = page?.dataset.workPage || null;
            if (book) {
                state.mode = 'lorebooks';
                state.selectedLoreId = book.dataset.workBook;
                state.loreScopeToChar = false;
            }
            toggleMobileSidebar(false);
            renderAll();
            return;
        }
        const charEl = e.target.closest('[data-select-char]');
        if (charEl) {
            activeWork = null;
            state.selectedCharId = charEl.getAttribute('data-select-char');
            const newChar = getSelectedCharacter();
            const charLores = getCharacterLorebooks(newChar);
            if (charLores.length > 0) {
                state.selectedLoreId = charLores[0]._id;
            }
            saveState();
            toggleMobileSidebar(false);
            renderAll();
            return;
        }
        const loreEl = e.target.closest('[data-select-lore]');
        if (loreEl) {
            state.selectedLoreId = loreEl.getAttribute('data-select-lore');
            saveState();
            toggleMobileSidebar(false);
            renderAll();
        }
    });

    document.getElementById('btn-create-new').addEventListener('click', () => {
        if (state.mode === 'characters') {
            const newChar = normalizeImportedCharacter({
                spec: 'chara_card_v2',
                spec_version: '2.0',
                data: {
                    name: '新角色',
                    description: '',
                    personality: '',
                    scenario: '',
                    first_mes: '',
                    mes_example: '',
                    tags: ['原创'],
                    creator: '',
                    character_version: '1.0.0',
                },
            });
            state.characters.unshift(newChar);
            state.selectedCharId = newChar._id;
            state.charTab = 'basic';
        } else {
            const newLore = {
                _id: uidGen('lore'),
                _updatedAt: Date.now(),
                name: '新世界书',
                description: '',
                scanDepth: 4,
                tokenBudget: 512,
                recursiveScanning: true,
                extensions: {},
                entries: {
                    '0': normalizeLoreEntry({ comment: '核心设定', key: ['世界观'], content: '' }, 0),
                },
            };
            state.lorebooks.unshift(newLore);
            state.selectedLoreId = newLore._id;
            state.selectedLoreEntryUid = 0;
            state.loreTab = 'entries';
        }
        saveState();
        toggleMobileSidebar(false);
        renderAll();
        showToast('已新建', 'success');
    });

    // File Import (PNG / JSON)
    const fileInput = document.getElementById('file-import-input');
    document.getElementById('btn-import-file').addEventListener('click', () => fileInput.click());
    function addImportedCharacter(char, file) {
        const book = findSharedWorldBook(char.data.extensions?.world, state.lorebooks);
        if (book) char._linkedLoreIds = [book._id];
        state.mode = 'characters';
        char._originalFile = file;
        state.characters.unshift(char);
        state.selectedCharId = char._id;
        saveState();
        renderAll();
    }
    fileInput.addEventListener('change', async (e) => {
        const file = e.target.files[0];
        fileInput.value = '';
        if (!file) return;
        try {
            if (file.name.toLowerCase().endsWith('.png')) {
                const buf = await file.arrayBuffer();
                const parsed = extractCharaFromPngBuffer(buf);
                const dataUrl = await new Promise((res) => {
                    const r = new FileReader();
                    r.onload = () => res(r.result);
                    r.readAsDataURL(file);
                });
                const char = normalizeImportedCharacter(parsed, dataUrl);
                addImportedCharacter(char, file);
                showToast(`成功从 PNG 导入角色「${char.data.name}」`, 'success');
            } else {
                const text = await file.text();
                const json = JSON.parse(text);
                if (json.entries && !json.spec && !json.first_mes) {
                    const lore = normalizeImportedLorebook(json, file.name.replace(/\.json$/i, ''));
                    state.mode = 'lorebooks';
                    state.lorebooks.unshift(lore);
                    state.selectedLoreId = lore._id;
                    saveState();
                    renderAll();
                    showToast(`成功导入世界书「${lore.name}」`, 'success');
                } else {
                    const char = normalizeImportedCharacter(json, '');
                    addImportedCharacter(char, file);
                    showToast(`成功导入角色卡「${char.data.name}」`, 'success');
                }
            }
        } catch (err) {
            showToast('导入失败: ' + err.message, 'error');
        }
    });

    // Avatar Upload
    const avatarInput = document.getElementById('avatar-upload-input');
    avatarInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        avatarInput.value = '';
        if (!file) return;
        const char = getSelectedCharacter();
        if (!char) return;
        const reader = new FileReader();
        reader.onload = () => {
            char._avatar = reader.result;
            char._updatedAt = Date.now();
            saveState();
            renderAll();
            showToast(ApiService.isOfficial ? '头像已更新' : '封面已更新', 'success');
        };
        reader.readAsDataURL(file);
    });

    renderAll();
});

// Work pages are edited outside the ST card and lorebook autosave paths.
function workTree(name, characters, card) {
    const key = workKey(characters[0]);
    const book = state.lorebooks.find(b => b._id === key);
    const attr = escapeHtml(key);
    return `<details class="work-tree" ${state.searchQuery || activeWork === key || (!activeWork && characters.includes(getSelectedCharacter())) ? 'open' : ''}>
      <summary><i data-lucide="folder"></i>${escapeHtml(name.replace(/\s*·\s*系列世界书$/u,""))}<i data-lucide="chevron-down"></i></summary>
      <div><button type="button" data-work-page="${attr}" aria-pressed="${activeWork===key}"><i data-lucide="panels-top-left"></i>作品信息</button>
      ${book ? `<button type="button" data-work-book="${attr}"><i data-lucide="book-open"></i>共享世界书</button>` : ''}
      <small>角色入口　${characters.length}</small>${characters.map(card).join('')}</div></details>`;
}

async function renderWorkPage(main) {
    const work = activeWork;
    const group = state.characters.filter(c => workKey(c) === work);
    if (!group.length) { activeWork = null; return renderAll(); }
    const page = document.createElement('section');
    page.className = 'work-page';
    main.replaceChildren(page);
    page.textContent = '正在读取作品信息…';
    let model = pageEdits.get(work);
    try {
        if (!model || (!model.dirty && !model.pending)) {
            const [saved, catalog] = await Promise.all([ApiService.workInfo(work), ApiService.publicDirectory()]);
            if (!page.isConnected) return;
            const source = getCharacterWorldGroup(group[0]);
            const entries = catalog.characters.filter(c => group.some(g => g._id === c.id));
            const draft = saved.draft || {
                title:source.key === 'no-worldbook' ? group[0].data.name : source.name.replace(/\s*·\s*系列世界书$/u,''),
                work_summary:'', description:'', tags:[], poster:'', trailer:'', members:entries.map(c=>({id:c.id,release_id:c.release_id,public_bio:'',banner:'',previews:{}}))
            };
            model = {...saved, draft, entries, dirty:false, pending:0};
            pageEdits.set(work,model);
        }
    } catch (error) { page.textContent = error.message; return; }
    const {draft,entries} = model;
    const esc = escapeHtml;
    const get = s => page.querySelector(s);
    const members = entries.map(c=>draft.members.find(m=>m.id===c.id) ||
        {id:c.id, release_id:c.release_id, public_bio:'', banner:'', previews:{}});
    const slot = (kind, name, index = -1) => `<div class="work-asset" data-kind="${kind}" data-index="${index}">
        <label><span></span>${name}<input type="file" accept="${kind==='work_trailer'?'video/webm':'image/jpeg,image/png'}"></label>
        <button type="button">移除</button></div>`;
    page.innerHTML = `<header><div><h2>作品信息</h2><small></small></div>
        <button data-save>保存草稿</button><button data-live>发布作品信息</button></header>
        <div class="work-layout"><section><fieldset>
        <h3>作品展示</h3><div class="work-art">${slot('work_poster','作品海报 · 3:4')}${slot('work_trailer','预告片 · WebM')}</div>
        <label>作品名<input data-field="title" maxlength="100"></label>
        <label>一句话简介<input data-field="work_summary" maxlength="240" placeholder="用一句话告诉玩家故事从哪里开始"></label>
        <label>作品介绍<textarea data-field="description" rows="5" maxlength="6000" placeholder="支持分段。仅填写可公开的剧情背景。"></textarea></label>
        <label>标签<input data-field="tags" placeholder="以逗号分隔，最多 16 个"></label>
        <h3>同行角色 · ${entries.length}</h3><p>勾选要展示的已发布角色。攻略目标在对应角色的开场下编辑。</p>
        <label>首位展示角色<select data-lead></select></label><div data-members></div></fieldset></section>
        <aside><h3>作品详情预览 · H5</h3><iframe title="H5 作品详情预览"></iframe>
        <small>选择开场可定位到对应文案，不会创建故事。</small></aside></div>`;
    const fieldset=get('fieldset');
    const status=get('header small');
    // Keep edits in memory across Studio navigation, including a pending remove.
    if (!model.revision && !model.dirty) model.dirty=true;
    function refresh(message) {
        if (!page.isConnected && work===activeWork && !model.pending) { renderAll(); return; }
        const stale = draft.members.some(m=>!entries.some(c=>c.id===m.id && c.release_id===m.release_id));
        status.textContent = message || (model.pending ? '正在处理…' : stale ? '角色版本有变化，请核对后再发布' :
            (model.dirty ? '未保存 · ' : '')+'草稿 v'+model.revision+' · '+(model.published_revision?'已发布 v'+model.published_revision:'未发布'));
        get('[data-save]').disabled = !!model.pending || !model.dirty;
        get('[data-live]').disabled = !!model.pending || stale || !ApiService.canPublish || model.dirty || !model.revision || model.revision===model.published_revision;
        fieldset.disabled = !!model.pending;
    }
    function media(kind,id) {
        if (!id) return '';
        const url = esc(ApiService.characterMediaPath(kind,id));
        return kind==='work_trailer' ? `<video controls playsinline src="${url}"></video>` : `<img alt="" src="${url}">`;
    }
    // Run the real H5 components in their own viewport, with Studio assets and read-only navigation.
    const frame=get('iframe');
    const doc=frame.contentDocument;
    doc.documentElement.lang='zh-CN';
    doc.body.style.margin='0';
    doc.body.id='root';
    const styles=doc.createElement('link');
    styles.rel='stylesheet';
    styles.href='/css/aita-tavernforge-h5.css';
    const client=doc.createElement('script');
    client.src='/scripts/aita-tavernforge-h5.js';
    client.onload=()=>{ if(page.isConnected) preview(); };
    client.onerror=()=>{ doc.body.textContent='H5 预览加载失败，请检查工作台资源。'; };
    doc.head.append(styles,client);
    const targets=new Map();
    function preview() {
        const lead=get('[data-lead]');
        lead.replaceChildren(...draft.members.map(m=>new Option(entries.find(c=>c.id===m.id)?.name||'已下架',m.id)));
        lead.disabled=!draft.members.length;
        lead.onchange=()=>{
            const index=draft.members.findIndex(m=>m.id===lead.value);
            if(index>0) draft.members.unshift(...draft.members.splice(index,1));
            dirty();
        };
        if (!frame.contentWindow?.renderStudioWork) return;
        const rows=draft.members.flatMap((member,i)=>{
            const entry=entries.find(c=>c.id===member.id);
            if (!entry) return [];
            return [{
                ...entry,work_id:work,work_title:draft.title,work_summary:draft.work_summary,work_lead:i===0,
                public_bio:member.public_bio,
                openings:entry.openings.map(o=>({...o,preview:member.release_id===entry.release_id ? member.previews[o.id] : undefined})),
            }];
        });
        frame.contentWindow.renderStudioWork({
            rows, cover:draft.poster ? ApiService.characterMediaPath('work_poster',draft.poster) : undefined,
            back:()=>get('[data-field="title"]').focus(),
            pick:(id,opening)=>{
                const item=targets.get(id);
                if (!item) return;
                item.open=true;
                const input=[...item.querySelectorAll('[data-opening-id]')].find(el=>el.dataset.openingId===opening);
                const target=input||item.querySelector('[data-openings] button');
                target?.scrollIntoView({block:'center'});
                target?.focus({preventScroll:true});
            },
        });
    }
    function dirty(){ model.dirty=true; refresh(); preview(); }
    for (const input of page.querySelectorAll('[data-field]')) {
        const key=input.dataset.field;
        input.value=key==='tags'?draft.tags.join('，'):draft[key];
        input.oninput=()=>{
            draft[key]=key==='tags'?input.value.split(/[,，]/u).map(s=>s.trim()).filter(Boolean):input.value;
            dirty();
        };
    }
    entries.forEach((c,i)=>{
        const m=members[i];
        const item=document.createElement('details');
        targets.set(c.id,item);
        item.open = entries.length === 1;
        item.innerHTML=`<summary>${esc(c.name)} · ${c.openings.length} 个开场</summary>
            <label><input type="checkbox">在作品页展示</label>
            <p>${esc(c.subtitle||'暂无一句简介')}</p>
            <div class="work-art">${slot('character_banner','角色横图 · 16:9',i)}</div>
            <label>公开长介绍<textarea rows="4" maxlength="4000"></textarea></label>
            <div data-openings></div>`;
        const check=item.querySelector('input');
        check.checked=draft.members.includes(m);
        check.onchange=()=>{
            draft.members=draft.members.filter(other=>other.id!==m.id);
            if(check.checked) draft.members.push(m);
            dirty();
        };
        const bio=item.querySelector('textarea');
        bio.value=m.public_bio;
        function include(){ if(!check.checked) {check.checked=true; check.onchange();} dirty(); }
        bio.oninput=()=>{m.public_bio=bio.value;include();};
        const openings=item.querySelector('[data-openings]');
        function draw(){
            if (m.release_id!==c.release_id) {
                openings.innerHTML='<button type="button">核对新版本并重填开场预览</button>';
                openings.firstChild.onclick=()=>{
                    if(!confirm('清空此角色旧版预览并绑定新版本？保存发布后生效。')) return;
                    m.previews={};m.release_id=c.release_id;draw();dirty();
                };
                return;
            }
            openings.innerHTML='';
            for (const o of c.openings) {
                const label=document.createElement('label');
                label.textContent='开场 '+String(Number(o.id)+1).padStart(2,'0')+' · '+o.title+' · '+o.detail;
                const input=document.createElement('textarea');
                input.dataset.openingId=o.id;
                input.maxLength=300;input.placeholder='公开开场预览，留空则省略';
                input.value=m.previews[o.id]||'';
                input.oninput=()=>{m.previews[o.id]=input.value;include();};
                label.append(input);openings.append(label);
            }
        }
        draw();get('[data-members]').append(item);
    });
    if (!entries.length) get('[data-members]').textContent='暂无已发布角色';
    if(draft.members.some(m=>!entries.some(c=>c.id===m.id))){
        const btn=document.createElement('button');
        btn.textContent='移除已下架或移出作品的角色';
        btn.onclick=()=>{draft.members=draft.members.filter(m=>entries.some(c=>c.id===m.id));btn.remove();dirty();};
        get('[data-members]').append(btn);
    }
    for (const box of page.querySelectorAll('[data-kind]')) {
        const {kind,index}=box.dataset;
        const obj=members[index]||draft;
        const key=kind==='work_poster'?'poster':kind==='work_trailer'?'trailer':'banner';
        const draw=()=>{
            box.querySelector('span').innerHTML=media(kind,obj[key])||'+';
            box.querySelector('button').hidden=!obj[key];
        };
        draw();
        box.querySelector('button').onclick=()=>{obj[key]='';draw();dirty();};
        box.querySelector('input').onchange=async e=>{
            const file=e.target.files[0]; if (!file) return;
            model.pending++;refresh();
            let error;
            try {
                obj[key]=(await ApiService.uploadCharacterMedia(kind,file)).id;
                if(index!=='-1' && !draft.members.includes(obj)) itemCheck();
                draw();dirty();
            } catch(err){error=err.message;}
            finally {model.pending--;refresh(error);e.target.value='';}
            function itemCheck(){
                const check=box.closest('details').querySelector('input');
                check.checked=true;check.onchange();
            }
        };
    }
    async function sync(publish){
        if(model.pending) return;
        if(publish&&!confirm('公开发布「'+draft.title+'」的作品信息和 '+draft.members.length+' 位同行角色？角色卡和世界书保持原样。')) return;
        model.pending++;refresh(publish?'发布中…':'保存中…');
        let error;
        try {
            const result=await ApiService.workInfo(work,{revision:model.revision,...(!publish&&{draft})},publish);
            Object.assign(model,result);model.dirty=false;
        } catch(err){error=err.message;}
        finally {model.pending--;refresh(error);}
    }
    get('[data-save]').onclick=()=>sync(false);
    get('[data-live]').onclick=()=>sync(true);
    refresh();preview();
}
