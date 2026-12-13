/* eslint-env browser */
/* global globalThis */
globalThis.createSillyTavernApiAdapter = function ({ state, normalizeImportedCharacter, normalizeImportedLorebook }) {
    let csrfToken;

    async function initCsrf() {
        const response = await fetch('/csrf-token', { credentials: 'same-origin' });
        if (!response.ok || response.redirected) throw new Error('请先登录 SillyTavern。');
        const data = await response.json();
        if (typeof data.token !== 'string' || !data.token) throw new Error('SillyTavern 未返回 CSRF 令牌。');
        csrfToken = data.token;
    }

    async function post(path, body = {}) {
        const form = body instanceof FormData;
        const response = await fetch(path, {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'X-CSRF-Token': csrfToken, ...(form ? {} : { 'Content-Type': 'application/json' }) },
            body: form ? body : JSON.stringify(body),
        });
        if (!response.ok || response.redirected) throw new Error(`SillyTavern 请求失败（HTTP ${response.status}）。请检查登录和服务配置。`);
        return response.headers.get('content-type')?.includes('application/json') ? response.json() : response.text();
    }

    function cardData(char) {
        const data = { ...char.data, extensions: { ...char.data.extensions } };
        const linkedBook = state().lorebooks.find(book => char._linkedLoreIds?.includes(book._id));
        if (linkedBook) {
            if (!linkedBook._stFileId) throw new Error('请先保存关联的世界书。');
            data.extensions.world = linkedBook._stFileId;
        } else if (char._linkedLoreIds) {
            delete data.extensions.world;
        }
        return data;
    }

    function avatarUrl(avatar) { return '/characters/' + encodeURIComponent(avatar); }
    function numericSetting(value) { return value === undefined ? undefined : Number(value); }

    return {
        isOfficial: true,
        canPublish: false,
        async init() {
            await initCsrf();
            const [cards, books] = await Promise.all([post('/api/characters/all'), post('/api/worldinfo/list')]);
            const [characters, lorebooks] = await Promise.all([
                Promise.all(cards.map(async ({ avatar }) => {
                    const raw = await post('/api/characters/get', { avatar_url: avatar });
                    const char = normalizeImportedCharacter(raw, avatarUrl(avatar));
                    char._avatarId = avatar;
                    char._id = 'st-' + encodeURIComponent(avatar);
                    return char;
                })),
                Promise.all(books.map(async ({ file_id, name }) => {
                    const book = normalizeImportedLorebook(await post('/api/worldinfo/get', { name: file_id }), name);
                    book._stFileId = file_id;
                    book._id = 'world-' + encodeURIComponent(file_id);
                    return book;
                })),
            ]);
            for (const char of characters) {
                const book = lorebooks.find(world => world._stFileId === char.data.extensions?.world);
                if (book) char._linkedLoreIds = [book._id];
            }
            Object.assign(state(), { characters, lorebooks, selectedCharId: characters[0]?._id ?? null,
                selectedLoreId: lorebooks[0]?._id ?? null });
        },
        async saveCharacter(char) {
            const data = cardData(char);
            if (!char._avatarId) {
                const form = new FormData();
                form.set('ch_name', data.name);
                form.set('json_data', JSON.stringify({ spec: char.spec, spec_version: char.spec_version, data }));
                if (char._avatar?.startsWith('data:image/')) {
                    form.set('avatar', await fetch(char._avatar).then(response => response.blob()), 'avatar.png');
                }
                const created = await post('/api/characters/create', form);
                const avatar = typeof created === 'string' ? created.trim() : created?.avatar;
                if (!avatar?.endsWith('.png')) throw new Error('SillyTavern 未返回新角色的头像标识。');
                char._avatarId = avatar;
                char._avatar = avatarUrl(avatar);
            }
            // A removed ST world link must be explicitly unset in the merge API.
            if (char._linkedLoreIds && !data.extensions.world) data.extensions.world = '__@@UNSET@@__';
            await post('/api/characters/merge-attributes', { avatar: char._avatarId, data });
            if (char._avatar?.startsWith('data:image/')) {
                const form = new FormData();
                form.set('avatar_url', char._avatarId);
                form.set('avatar', await fetch(char._avatar).then(response => response.blob()), 'avatar.png');
                await post('/api/characters/edit-avatar', form);
                char._avatar = avatarUrl(char._avatarId) + '?v=' + Date.now();
            }
            delete char._originalFile;
        },
        async deleteCharacter(char) {
            if (char._avatarId) await post('/api/characters/delete', { avatar_url: char._avatarId, delete_chats: false });
        },
        async saveLorebook(book) {
            const data = { ...book };
            delete data._id;
            delete data._updatedAt;
            delete data._stFileId;
            const name = book._stFileId ?? book._id;
            await post('/api/worldinfo/edit', { name, data });
            book._stFileId = name;
        },
        async deleteLorebook(book) {
            if (state().characters.some(char => char._linkedLoreIds?.includes(book._id))) throw new Error('请先解除角色关联。');
            if (book._stFileId) await post('/api/worldinfo/delete', { name: book._stFileId });
        },
        async generateReply({ char, branch, triggeredLore = [] }) {
            const config = await post('/api/settings/get');
            const settings = (typeof config.settings === 'string' ? JSON.parse(config.settings) : config.settings)?.oai_settings;
            const source = settings?.chat_completion_source;
            const modelKey = ({ makersuite: 'google_model', vertexai: 'vertexai_model', openai: 'openai_model' })[source] ?? `${source}_model`;
            const model = settings?.[modelKey];
            if (!source || !model) throw new Error('请先在 SillyTavern 中配置 Chat Completion 连接和模型。');
            const d = char.data;
            function format(text) {
                return String(text ?? '').replace(/\{\{(user|char)\}\}/giu, (_, macro) =>
                    macro.toLowerCase() === 'char' ? d.name : state().userName);
            }
            const lore = triggeredLore.map(({ entry }) => format(entry.content)).join('\n');
            const system = [d.system_prompt, d.name, d.description, d.personality, d.scenario, d.mes_example].map(format).filter(Boolean);
            if (lore) system.push(lore);
            const messages = [{ role: 'system', content: system.join('\n\n') },
                ...branch.nodes.slice(-24).map(node => ({ role: node.role === 'user' ? 'user' : 'assistant', content: format(node.content) }))];
            if (d.post_history_instructions) messages.splice(1, 0, { role: 'system', content: format(d.post_history_instructions) });
            const output = await post('/api/backends/chat-completions/generate', {
                chat_completion_source: source, model, stream: false, messages,
                max_tokens: numericSetting(settings.openai_max_tokens),
                temperature: numericSetting(settings.temp_openai),
                top_p: numericSetting(settings.top_p_openai),
                ...(source === 'custom' ? { custom_url: settings.custom_url } : {}),
            });
            const content = output?.choices?.[0]?.message?.content;
            if (typeof content !== 'string' || !content.trim()) throw new Error('SillyTavern 没有返回可显示的回复。');
            return content;
        },
    };
};
