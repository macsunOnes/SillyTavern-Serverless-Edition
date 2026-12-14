globalThis.createAitaTavernForgeAdapter = function ({ state, normalizeImportedCharacter, normalizeImportedLorebook, toV2DualEntry, applyPlaytestRegex, findSharedWorldBook }) {
    const root = '/api/aita-content';

    async function request(path, body, method = body === undefined ? 'GET' : 'POST', headers = {}) {
        const raw = body instanceof Blob;
        const response = await fetch(path, {
            method,
            credentials: 'same-origin',
            headers: { ...(raw || body === undefined ? {} : { 'content-type': 'application/json' }), ...headers },
            ...(body === undefined ? {} : { body: raw ? body : JSON.stringify(body) }),
        });
        const result = response.headers.get('content-type')?.includes('application/json') ? await response.json() : null;
        if (!response.ok) {
            const errors = result?.openings?.flatMap(({ errors }, index) => errors.map(error => `开场 ${index + 1}：${error}`));
            throw new Error(errors?.length ? errors.join('；') : result?.error ?? `工作台请求失败（HTTP ${response.status}）`);
        }
        if (response.redirected) throw new Error('请重新登录角色工作台。');
        return result;
    }

    const rolePath = char => `${root}/${encodeURIComponent(char._id)}`;

    function draftPayload(char) {
        const linked = (char._linkedLoreIds ?? []).map(id => state().lorebooks.find(book => book._id === id)).filter(Boolean);
        if (linked.length > 1) throw new Error('角色可关联一本 ST 世界书。其余内容可放进卡内世界书。');
        if (linked.some(book => !book._stFileId)) throw new Error('请先保存关联的世界书。');
        const data = { ...char.data, extensions: { ...char.data.extensions } };
        if (linked.length) data.extensions.world = linked[0]._stFileId;
        else if (char._linkedLoreIds) delete data.extensions.world;

        const embedded = data.character_book ?? { entries: [] };
        const { entries, ...metadata } = embedded;
        const combined = [...Object.values(entries ?? {}), ...linked.flatMap(book => Object.values(book.entries))];
        const world = {
            ...metadata,
            ...(linked[0] && { name: linked[0].name, scan_depth: linked[0].scanDepth, token_budget: linked[0].tokenBudget,
                recursive_scanning: linked[0].recursiveScanning }),
            entries: combined.map((entry, index) => ({ ...toV2DualEntry(entry, index), uid: index })),
        };
        return {
            ...char._aita?.draft,
            ...char._settings,
            card: { ...(char._aita?.draft?.card ?? {}), spec: char.spec, spec_version: char.spec_version, data },
            world,
            provenance: { author: data.creator ?? '', ...char._aita?.draft?.provenance },
        };
    }

    async function* readStoryEvents(response) {
        if (!response.ok || !response.body) throw new Error('剧情请求失败，请重试。');
        let buffered = '';
        for await (const text of response.body.pipeThrough(new TextDecoderStream())) {
            const lines = (buffered + text).split('\n');
            buffered = lines.pop();
            for (const line of lines) if (line.trim()) yield JSON.parse(line);
        }
        if (buffered.trim()) yield JSON.parse(buffered);
    }

    async function storySuggestions(path, payload) {
        const response = await fetch(path, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify(payload),
        });
        const suggestions = [];
        for await (const event of readStoryEvents(response)) {
            if (event.type === 'error') throw new Error(event.error || '回复建议生成失败。');
            if (event.type === 'suggestion') suggestions.push({ label: event.label, text: event.text });
            if (event.type === 'done') return suggestions;
        }
        throw new Error('回复建议接收中断，请重试。');
    }

    function assistancePayload(char, branch, playerName, extras) {
        if (branch.publishedSession) return {
            path: '/v1/story/suggestions', payload: { session: branch.publishedSession, player_name: playerName, ...extras },
        };
        const [opening, ...nodes] = branch.nodes;
        const scene = nodes.findLast(node => node.role === 'char' && node.storyTurn?.scene)?.storyTurn.scene;
        return {
            path: root + '/preview',
            payload: { ...draftPayload(char), opening_id: branch.openingId ?? 0, prompt_opening: opening?.content,
                scene,
                player_name: playerName, history: nodes.slice(-24).map(node => ({
                    role: node.role === 'user' ? 'user' : 'assistant', content: (node.source ?? node.content).slice(0, 4000),
                })), ...extras },
        };
    }

    async function generatePublishedReply(session, text, playerName, voice, onUpdate) {
        const response = await fetch('/v1/story/say', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ session, text, voice, player_name: playerName }),
        });
        return readStoryReply(response, onUpdate);
    }

    async function readStoryReply(response, onUpdate) {
        if (!response.ok) {
            const result = await response.json().catch(() => null);
            throw new Error(result?.error || '续写失败，请重试。');
        }
        const segments = new Map();
        let turn, sequence, source, failure, preview;
        function readEvent(event) {
            if (event.type === 'final') {
                turn = event.turn;
                sequence = event.sequence;
                source = event.raw_reply;
            }
            if (event.type === 'error') failure = event.error;
            if (event.type === 'preview') preview = { blocks: event.blocks };
            if (event.type === 'voice.reset') {
                segments.clear();
                onUpdate?.({ reset: true });
            }
            if (event.type === 'voice.transcript') {
                segments.set(event.segment, { blocks: event.blocks, chunks: [], complete: false });
            }
            const segment = segments.get(event.segment);
            if (!segment) return;
            if (event.type === 'voice.chunk') {
                segment.chunks.push(Uint8Array.from(atob(event.audio), byte => byte.charCodeAt(0)));
            }
            if (event.type === 'voice.error') segment.complete = false;
            if (event.type === 'voice.end') {
                segment.complete = true;
                onUpdate?.({ segment: event.segment, blocks: segment.blocks,
                    audio: segment.chunks.length ? new Blob(segment.chunks, { type: 'audio/mpeg' }) : null });
            }
        }
        for await (const event of readStoryEvents(response)) {
            readEvent(event);
            if (event.type === 'preview') onUpdate?.({ preview });
        }
        if (!turn) throw new Error(failure || '发布版续写没有返回完整内容。');
        const voiceSegments = [...segments.entries()].sort(([a], [b]) => a - b).map(([, segment]) => ({
            blocks: segment.blocks,
            audio: segment.complete && segment.chunks.length ? new Blob(segment.chunks, { type: 'audio/mpeg' }) : null,
        }));
        return { turn, sequence, source, content: turn.blocks.map(block => block.speaker ? `${block.speaker}：「${block.text}」` : block.text).join('\n'), voiceSegments };
    }

    async function toJpeg(dataUrl) {
        const image = new Image();
        image.src = dataUrl;
        await image.decode();
        const scale = Math.min(1, 1440 / Math.max(image.width, image.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(image.width * scale));
        canvas.height = Math.max(1, Math.round(image.height * scale));
        canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
        const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.85));
        if (!blob) throw new Error('无法转换角色封面。');
        return blob;
    }

    return {
        canPublish: false,
        readSession() { return request(root + '/session'); },
        readSystemSettings() { return request(root + '/choices'); },
        saveSystemSettings(settings) { return request(root + '/choices', settings, 'PUT'); },
        async init() {
            const [catalog, books] = await Promise.all([
                request(root), request('/api/worldinfo/list', {}),
            ]);
            const [characters, lorebooks] = await Promise.all([
                Promise.all(catalog.characters.map(async ({ character_id }) => {
                    const metadata = await request(`${root}/${encodeURIComponent(character_id)}/draft`);
                    const draft = metadata.draft;
                    const char = normalizeImportedCharacter(draft.card, draft.cover ? `${root}/cover/${draft.cover}` : '');
                    char._id = character_id;
                    char._aita = metadata;
                    return char;
                })),
                Promise.all(books.map(async ({ file_id, name }) => {
                    const book = normalizeImportedLorebook(await request('/api/worldinfo/get', { name: file_id }), name);
                    book._id = 'world-' + encodeURIComponent(file_id);
                    book._stFileId = file_id;
                    return book;
                })),
            ]);
            for (const character of characters) {
                const world = findSharedWorldBook(character.data.extensions?.world, lorebooks);
                if (world) character._linkedLoreIds = [world._id];
                else character.data.character_book = structuredClone(character._aita.draft.world);
            }
            Object.assign(state(), { characters, lorebooks, selectedCharId: characters[0]?._id ?? null,
                selectedLoreId: lorebooks[0]?._id ?? null });
            this.canPublish = catalog.can_publish === true;
        },
        async saveCharacter(char, mediaOnly = false) {
            const payload = mediaOnly ? structuredClone(char._aita.draft) : draftPayload(char);
            if (mediaOnly) {
                payload.card.data.extensions ??= {};
                payload.card.data.extensions.aita_media = structuredClone(char.data.extensions.aita_media);
            }
            if (char._originalFile && !payload.source) {
                payload.source = await request(root + '/source', char._originalFile, 'POST',
                    { 'x-aita-source-name': encodeURIComponent(char._originalFile.name) });
            }
            if (char._avatar?.startsWith('data:image/')) {
                const { sha256 } = await request(root + '/cover', await toJpeg(char._avatar), 'POST', { 'content-type': 'image/jpeg' });
                payload.cover = sha256;
            }
            const metadata = char._aita ?? { revision: 0, active_release: null };
            const { revision } = await request(rolePath(char) + '/draft', { ...payload, revision: metadata.revision }, 'PUT');
            char._aita = { ...metadata, revision, draft: payload };
            if (payload.cover) char._avatar = `${root}/cover/${payload.cover}`;
            if (!metadata.active_release && payload.cover) {
                char._aita.preview_background_path = `${root}/cover/${payload.cover}`;
            }
            delete char._originalFile;
        },
        publicDirectory() { return request('/v1/story/characters', {}); },
        workInfo(work, body, publish = false) {
            const path = root + '/work-info' + (publish ? '/publish' : '') + '?work=' + encodeURIComponent(work);
            return request(path, body, publish ? 'POST' : body ? 'PUT' : 'GET');
        },
        workObjectives(work, body, publish = false) {
            const path = root + '/objectives' + (publish ? '/publish' : '') + '?work=' + encodeURIComponent(work);
            return request(path, body, publish ? 'POST' : body ? 'PUT' : 'GET');
        },
        uploadCharacterMedia(kind, file) {
            return request(root + '/media/' + encodeURIComponent(kind), new Blob([file], { type: file.type }), 'POST', {
                'content-type': file.type || 'application/octet-stream', 'x-aita-media-name': encodeURIComponent(file.name),
            });
        },
        characterMediaPath(kind, id) {
            return root + '/media/' + encodeURIComponent(kind) + '/' + encodeURIComponent(id);
        },
        listCharacterMedia(kind, cursor = '') {
            return request(root + '/media/' + encodeURIComponent(kind) + (cursor ? '?cursor=' + encodeURIComponent(cursor) : ''));
        },
        async publishCharacter(char) {
            const { revision, active_release } = char._aita;
            const release = await request(rolePath(char) + '/publish', { revision, active_release });
            char._aita.active_release = release.release_id;
            await this.refreshReleases(char);
        },
        async deleteCharacter(char) {
            if (!char._aita?.revision) return;
            const { revision, active_release } = char._aita;
            await request(rolePath(char) + '/draft', { revision, active_release }, 'DELETE');
        },
        async refreshReleases(char) {
            const { active_release, releases, preview_background_path } = await request(rolePath(char) + '/draft');
            Object.assign(char._aita, { active_release, releases, preview_background_path });
        },
        async restoreCharacter(char, release_id) {
            await request(rolePath(char) + '/restore', { release_id, active_release: char._aita.active_release });
            await this.refreshReleases(char);
        },
        validatePreset(preset) { return request(root + '/presets/validate', preset); },
        async previewVoice(voice, name, signal) {
            const response = await fetch(root + '/voice', {
                method: 'POST', signal, headers: { 'content-type': 'application/json' },
                body: JSON.stringify({ voice, text: ('你好，我是' + name + '。很高兴见到你。').slice(0, 120) }),
            });
            if (!response.ok || response.redirected || !response.headers.get('content-type')?.startsWith('audio/')) {
                throw new Error('音色试听失败。请检查登录状态和音色 ID。');
            }
            return response.blob();
        },
        async saveLorebook(book) {
            const data = { ...book };
            delete data._id;
            delete data._updatedAt;
            delete data._stFileId;
            // ST uses the file identity for edits, even after changing the display name.
            const name = book._stFileId ?? book._id;
            await request('/api/worldinfo/edit', { name, data });
            book._stFileId = name;
        },
        async deleteLorebook(book) {
            if (state().characters.some(char => char._linkedLoreIds?.includes(book._id))) {
                throw new Error('请先解除角色对这本世界书的关联，再删除。');
            }
            if (book._stFileId) await request('/api/worldinfo/delete', { name: book._stFileId });
        },
        plotLayout(char, index, body) {
            return request(rolePath(char) + '/plot-layout/' + index, body, body ? 'PUT' : 'GET');
        },
        listDraftStories(char) { return request(rolePath(char) + '/draft-stories'); },
        readDraftStory(char, id) {
            return request(rolePath(char) + '/draft-stories/' + encodeURIComponent(id));
        },
        async saveDraftStory(char, branch) {
            if (!branch.draftStoryId) branch.draftStoryId = crypto.randomUUID();
            const { revision } = await request(rolePath(char) + '/draft-stories/' + branch.draftStoryId, {
                name: branch.name, opening_id: branch.openingId ?? 0, nodes: branch.nodes, revision: branch.draftRevision ?? 0,
            }, 'PUT');
            branch.draftRevision = revision;
        },
        forkDraftStory(char, branch, nodeId) {
            return request(rolePath(char) + '/draft-stories/' + branch.draftStoryId + '/fork', {
                revision: branch.draftRevision, node_id: nodeId,
            });
        },
        startPublishedStory(char, openingId, playerName) {
            return request('/v1/story/start', { character_id: char._id, release_id: char._aita.active_release,
                opening_id: String(openingId), player_name: playerName });
        },
        listPublishedStories(char) {
            return request('/v1/story/list', { character_id: char._id });
        },
        forkPublishedStory(session, sequence, playerName) {
            return request('/v1/story/fork', { session, sequence, player_name: playerName });
        },
        publishedVoiceManifest(session) {
            return request('/v1/story/voice/manifest', { session });
        },
        resumePublishedStory(char, session) {
            return request('/v1/story/resume', { character_id: char._id, session });
        },
        generatePublishedReply,
        storySuggestions(char, branch, playerName, previous) {
            const { path, payload } = assistancePayload(char, branch, playerName, { mode: 'suggestions', previous });
            return storySuggestions(path, payload);
        },
        async transcribeRecording(session, clip, duration) {
            const { text } = await request(session ? '/v1/story/transcribe' : root + '/transcribe', clip, 'POST', {
                'content-type': 'audio/mp4',
                ...(session && { 'x-story-session': session }),
                'x-story-audio-duration': String(duration),
            });
            return text;
        },
        async storyPlayerDraft(char, branch, playerName) {
            const { path, payload } = assistancePayload(char, branch, playerName, { mode: 'impersonate' });
            const { draft } = await request(path, payload);
            return draft;
        },
        async previewOpening(char, openingId) {
            const { openings } = await request(root + '/preview', { ...draftPayload(char), opening_id: openingId });
            const opening = openings[openingId];
            if (!opening?.preview) throw new Error(opening?.errors.join('；') || '无法预览当前开场。');
            return opening.preview;
        },
        async generateReply({ char, branch, openingId, voice, onUpdate }) {
            const messages = await applyPlaytestRegex(char, branch.nodes, 'prompt');
            const nodes = messages.slice(1);
            const input = nodes.at(-1)?.content ?? '';
            const history = nodes.slice(0, -1).slice(-24).map(node => ({
                role: node.role === 'user' ? 'user' : 'assistant', content: node.content.slice(0, 4000),
            }));
            const priorTurns = branch.nodes.slice(0, -1).flatMap(node => node.storyTurn ? [node.storyTurn] : []);
            const prior = priorTurns.at(-1);
            const nodePreview = char.data.extensions?.aita_media?.nodes?.length ? {
                scene: prior?.scene, ...prior?.status,
                seen_ids: [...new Set(priorTurns.flatMap(turn => (turn.node_unlocks ?? []).map(node => node.id)))],
            } : undefined;
            const response = await fetch(root + '/preview', {
                method: 'POST',
                headers: { 'content-type': 'application/json' },
                body: JSON.stringify({
                    ...draftPayload(char), opening_id: String(openingId), input, history, run: true, stream: true, voice_reply: voice,
                    node_preview: nodePreview,
                    ...(messages[0]?.content !== branch.nodes[0]?.content && { prompt_opening: messages[0]?.content.slice(0, 12_000) }),
                }),
            });
            return readStoryReply(response, onUpdate);
        },
    };
};
