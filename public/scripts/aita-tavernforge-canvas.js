// One write queue per opening. Rebuilding the inspector must not race an in-flight PUT.
(() => {
    const sessions = new Map();
    function session(api, char, index) {
        const key = char._id + '/' + index;
        if (sessions.has(key)) return sessions.get(key);
        const state = {};
        state.ready = api.plotLayout(char, index).then(data => {
            Object.assign(state, data);
        }).catch(err => {
            sessions.delete(key);
            throw err;
        });
        state.save = async layout => {
            state.layout = layout;
            state.report('保存布局中…');
            if (state.busy) return;
            state.busy = true;
            try {
                let snapshot;
                do {
                    snapshot = state.layout;
                    const result = await api.plotLayout(char, index, { layout: snapshot, version: state.version });
                    state.version = result.version;
                } while (snapshot !== state.layout);
                state.report('布局已保存');
            } catch (err) {
                state.report('未保存 · ' + err.message);
            } finally {
                state.busy = false;
            }
        };
        sessions.set(key, state);
        return state;
    }

    globalThis.aitaPlotBoard = function ({ graph, char, index, start, slots, links, draft, plan, modify, refresh, make, button, api, picker, kinds, selectAsset, toast }) {
        const store = session(api, char, index);
        const toolbar = make(graph, 'div', 'flow-tools');
        const view = make(graph, 'div', 'flow-view');
        const stage = make(view, 'div', 'flow-stage');
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        stage.append(svg);
        const status = make(toolbar, 'output', '', store.status || '读取布局…');
        store.report = message => { status.textContent = store.status = message; };
        const nodes = new Map(), wires = [];
        const camera = { x: 0, y: 0, zoom: 1 };
        let gesture, suppress, timer, ready = false;
        function node(key, tile, x, y, type, link) {
            if (nodes.has(key)) return nodes.get(key);
            const box = make(stage, 'div', 'flow-node flow-' + type);
            box.dataset.key = key;
            tile.draggable = false;
            if (type !== 'asset') tile.ondragstart = tile.ondragover = tile.ondrop = null;
            if (type === 'asset') {
                box.classList.add('flow-' + tile.dataset.kind);
            } else tile.title = '拖动移动 · 点击编辑';
            box.append(tile);
            const item = { key, box, tile, type, link, x, y, baseX: x, baseY: y };
            nodes.set(key, item);
            item.edit = tile.onclick;
            tile.onclick = () => inspect(item);
            for (const side of ['in', 'out']) {
                if (side === 'in' ? type === 'start' : type === 'asset') continue;
                const port = make(box, 'span', 'flow-port flow-' + side);
                port.dataset.side = side;
                port.title = side === 'in' ? '输入 · 拖向上游节点' : '输出 · 拖向下游节点';
            }
            return item;
        }
        function path() {
            const p = document.createElementNS(svg.namespaceURI, 'path');
            svg.append(p);
            return p;
        }
        function wire(from, to) {
            const p = path();
            p.style.stroke = getComputedStyle(to.box).getPropertyValue('--flow-color');
            if (to.tile.classList.contains('pc-empty')) p.setAttribute('stroke-dasharray', '5 6');
            wires.push({ from, to, p });
        }
        const origin = node('opening', start, 0, 40, 'start');
        const slotMap = new Map();
        Array.from(slots.children).forEach((tile, i) => {
            slotMap.set(tile.dataset.kind, tile);
            wire(origin, node('slot.' + tile.dataset.kind, tile, 240 + i * 232, 0, 'asset'));
        });
        let previous = origin, row = 200;
        for (const link of links) {
            const { line, goal, rule, award } = link;
            const entry = node((goal ? 'step.' : 'event.') + rule.id, line.querySelector('.pc-tile'), goal ? 236 : 0, row, goal ? 'step' : 'event', link);
            entry.box.dataset.rule = rule.id;
            link.line = entry.box;
            const add = line.querySelector('.pc-insert');
            if (add) entry.box.append(add);
            wire(goal ? previous : origin, entry);
            if (goal) previous = entry;
            const video = line.querySelector('[data-kind=node_video]');
            if (video) {
                entry.video = video;
                wire(entry, node('clip.' + rule.id, video, 236, row - 30, 'asset'));
            }
            const rewards = Array.from(line.querySelectorAll('.pc-rewards .pc-asset'));
            if (award) {
                const id = (goal ? 'objective.' : 'award.') + award.id;
                const target = node(id, line.querySelector('.pc-award'), 468, row, 'award', link);
                wire(entry, target);
                if (target.link === link) rewards.forEach((tile, i) => {
                    wire(target, node(id + '.' + tile.dataset.kind + '.' + tile.dataset.asset, tile, 700, row - 30 + 170 * i, 'asset'));
                });
            } else {
                const action = line.querySelector('.pc-tool');
                if (action) entry.box.append(action);
            }
            row += Math.max(1, rewards.length) * 170 + 36;
        }
        graph.querySelectorAll('.pc-lane').forEach(lane => lane.remove());
        const preview = path();
        preview.classList.add('flow-preview');
        const clamp = zoom => Math.min(3, Math.max(0.05, zoom));
        const move = item => { item.box.style.transform = 'translate(' + item.x + 'px,' + item.y + 'px)'; };
        const port = (item, out) => ({ x: item.x + (out ? item.box.offsetWidth : 0), y: item.y + item.box.offsetHeight / 2 });
        function curve(p, a, b) {
            const dx = Math.max(46, Math.abs(b.x - a.x) * 0.46);
            p.setAttribute('d', 'M' + a.x + ' ' + a.y + ' C' + (a.x + dx) + ' ' + a.y + ' ' + (b.x - dx) + ' ' + b.y + ' ' + b.x + ' ' + b.y);
        }
        function paint() {
            const { x, y, zoom } = camera;
            stage.style.transform = 'translate(' + x + 'px,' + y + 'px) scale(' + zoom + ')';
            view.style.backgroundPosition = x + 'px ' + y + 'px';
            view.style.backgroundSize = 22 * zoom + 'px ' + 22 * zoom + 'px';
            percent.textContent = Math.round(zoom * 100) + '%';
        }
        function draw() {
            nodes.forEach(move);
            wires.forEach(({ from, to, p }) => {
                const a = port(from, true), b = port(to, false);
                // Route parallel bindings around intervening tiles.
                if (b.x - a.x > 215 && Math.abs(a.y - b.y) < 100) {
                    const y = Math.min(a.y, b.y) - 88 - (to.key === 'slot.opening_video' ? 10 : 0);
                    p.setAttribute('d', 'M' + a.x + ' ' + a.y + ' C' + (a.x + 36) + ' ' + a.y + ' ' + a.x + ' ' + y + ' ' + (a.x + 52) + ' ' + y +
                        ' H' + (b.x - 52) + ' C' + b.x + ' ' + y + ' ' + (b.x - 36) + ' ' + b.y + ' ' + b.x + ' ' + b.y);
                } else curve(p, a, b);
            });
            paint();
        }
        function fit() {
            const all = [...nodes.values()];
            const left = Math.min(...all.map(n => n.x)), top = Math.min(...all.map(n => n.y)) - 28;
            const width = Math.max(...all.map(n => n.x + n.box.offsetWidth)) - left;
            const height = Math.max(...all.map(n => n.y + n.box.offsetHeight)) - top;
            camera.zoom = clamp(Math.min(1, (view.clientWidth - 48) / width, (view.clientHeight - 48) / height));
            camera.x = (view.clientWidth - width * camera.zoom) / 2 - left * camera.zoom;
            camera.y = (view.clientHeight - height * camera.zoom) / 2 - top * camera.zoom;
            draw();
        }
        function save() {
            clearTimeout(timer);
            if (ready) store.save({ ...camera, nodes: Array.from(nodes.values(), ({ key, x, y, prompt }) => ({ key, x, y, prompt })) });
        }
        function zoomAt(value, x = view.clientWidth / 2, y = view.clientHeight / 2) {
            const zoom = clamp(value);
            camera.x = x - (x - camera.x) * zoom / camera.zoom;
            camera.y = y - (y - camera.y) * zoom / camera.zoom;
            camera.zoom = zoom;
            paint();
        }
        button(toolbar, '−', () => { zoomAt(camera.zoom / 1.2); save(); });
        const percent = button(toolbar, '100%', () => { zoomAt(1); save(); });
        button(toolbar, '＋', () => { zoomAt(camera.zoom * 1.2); save(); });
        button(toolbar, '适应', () => { fit(); save(); });
        button(toolbar, '自动排版', () => {
            nodes.forEach(n => { n.x = n.baseX; n.y = n.baseY; });
            fit(); save();
        });
        const kindsList = make(toolbar, 'select', 'pc-tool');
        kindsList.setAttribute('aria-label', '素材类型');
        for (const kind of [...slotMap.keys(), 'node_video', 'reward_card', 'reward_voice', 'reward_video', 'achievement_badge'])
            kindsList.add(new Option(kinds[kind][0], kind));
        function loose(asset, x, y) {
            const key = 'loose.' + asset.kind + '.' + asset.id;
            if (nodes.has(key)) return;
            const holder = document.createElement('div');
            selectAsset(holder, asset.kind, asset.id, '待连线 · ' + kinds[asset.kind][0], next => {
                remove(); loose(next, item.x, item.y); draw(); save();
            }, remove, asset.name);
            const item = node(key, holder.firstChild, x, y, 'asset');
            item.loose = true;
            item.tile.assetInfo = asset;
            function remove() {
                nodes.delete(key); item.box.remove(); closePanel(); save();
            }
        }
        button(toolbar, '＋ 素材', () => {
            const kind = kindsList.value;
            picker(kind, kinds[kind][0], null, asset => {
                if (!view.isConnected) return;
                if (nodes.has('loose.' + asset.kind + '.' + asset.id)) throw new Error('此素材已在画布上等待连线。');
                loose(asset, (view.clientWidth / 2 - camera.x) / camera.zoom, (view.clientHeight / 2 - camera.y) / camera.zoom);
                draw(); save();
            });
        });
        button(toolbar, '保存布局', save);
        make(graph, 'div', 'flow-hint', '拖空白平移 · 滚轮缩放 · 从圆点拖到目标节点连线 · 点击节点编辑 · 虚线为待补素材');
        view.inert = toolbar.inert = true;
        store.ready.then(() => {
            if (!view.isConnected) return;
            const layout = store.layout;
            if (layout) {
                for (const { key, x, y, prompt } of layout.nodes) {
                    const match = /^loose\.(\w+)\.([a-f0-9]{64})$/u.exec(key);
                    if (match && Array.from(kindsList.options).some(o => o.value === match[1]))
                        loose({ kind: match[1], id: match[2], name: match[2].slice(0, 12) }, x, y);
                    const item = nodes.get(key);
                    if (item) Object.assign(item, { x, y, prompt });
                }
                Object.assign(camera, { x: layout.x, y: layout.y, zoom: layout.zoom });
                draw();
            } else fit();
            ready = true;
            view.inert = toolbar.inert = false;
            status.textContent = store.status || (layout ? '已恢复布局' : '默认布局');
        }).catch(err => { status.textContent = err.message; fit(); view.inert = false; });

        const panel = make(graph, 'section', 'flow-panel');
        panel.hidden = true;
        graph.insertBefore(panel, view);
        function closePanel() {
            panel.hidden = true;
            nodes.forEach(n => n.box.classList.remove('flow-selected'));
        }
        function inspect(item) {
            closePanel();
            item.box.classList.add('flow-selected');
            panel.replaceChildren();
            panel.hidden = false;
            const { tile, type, link } = item;
            const title = tile.querySelector('.pc-label').textContent;
            const head = make(panel, 'div', 'flow-head');
            make(head, 'strong', '', title + ' · ' + tile.querySelector('strong').textContent);
            button(head, type === 'asset' ? '预览与更换' : '编辑参数', () => {
                if (type === 'start') document.querySelector('[data-char-tab="dialogue"]').click();
                else item.edit();
            });
            button(head, '关闭', closePanel);
            const info = [];
            if (type === 'asset') {
                const kind = tile.dataset.kind;
                info.push(kinds[kind][1].split(',')[0], tile.assetInfo?.name || '未绑定');
                if (kind === 'scene_idle') info.push('静音循环');
                if (kind === 'opening_video' && tile.assetInfo) info.push(char.data.extensions.aita_media.openings[index].autoplay ? '自动播放' : '手动播放');
                if (item.loose) info.push('将输入端拖到对应的开场、剧情节点或成就');
                const parents = wires.filter(w => w.to === item).map(w => w.from.tile.querySelector('strong').textContent);
                if (parents.length) info.push('关联 ' + parents.join('、'));
            } else if (type === 'start') {
                const text = [char.data.first_mes, ...(char.data.alternate_greetings ?? [])][index];
                info.push(...Array.from(text.matchAll(/<(场景|状态)>(.*?)<\/\1>/gu), m => m[2].replaceAll('|', ' · ')));
            } else if (type === 'award') {
                info.push(link.award.description, link.award.rewards.length + ' 件奖励');
            } else {
                info.push(...Array.from(tile.querySelectorAll('small'), s => s.textContent), link.award?.name);
                if (link.rule.aliases?.length) info.push('地点别名 ' + link.rule.aliases.join('、'));
            }
            make(panel, 'p', '', info.filter(Boolean).join('  /  '));
            if (type === 'asset') {
                const label = make(panel, 'label', '', tile.dataset.kind === 'reward_voice' ? '语音台词与情绪' : '素材提示词');
                const input = make(label, 'textarea', '');
                input.value = item.prompt || '';
                input.maxLength = 4000;
                input.placeholder = ({
                    scene_idle: '描述呼吸、眨眼、环境微动与首尾循环…',
                    reward_voice: '输入台词、语气、停顿…',
                    reward_card: '描述卡面主体、构图和光影…',
                })[tile.dataset.kind] || (tile.dataset.kind.endsWith('video') ? '描述动作、运镜、时长和结尾…' : '描述人物、构图、场景和光影…');
                input.oninput = () => {
                    item.prompt = input.value;
                    queueSave();
                };
                input.disabled = !ready;
                make(panel, 'small', '', '随个人布局保存，仅供创作参考。');
            }
            panel.scrollIntoView({ block: 'nearest' });
        }

        // Edges project existing Studio bindings. Never serialize a second story graph.
        function operation(from, to) {
            if (!from || !to || from === to || draft.pending) return;
            const asset = to.tile.assetInfo;
            const kind = to.tile.dataset.kind;
            if (to.type === 'step' && (from === origin || from.type === 'step')) {
                const step = to.link.rule;
                return () => {
                    plan.steps.splice(plan.steps.indexOf(step), 1);
                    plan.steps.splice(from === origin ? 0 : plan.steps.indexOf(from.link.rule) + 1, 0, step);
                    draft.dirty = true; refresh();
                };
            }
            if (from.type === 'event' && to.type === 'award' && !to.link.goal) {
                return () => modify(null, m => { m.nodes.find(n => n.id === from.link.rule.id).achievement_id = to.link.award.id; });
            }
            if (!asset) return;
            const binding = from === origin ? slotMap.get(kind) : from.video;
            if (binding?.dataset.kind === kind && binding.dataset.asset !== asset.id) return () => binding.applyAsset(asset);
            if (from.type !== 'award') return;
            const { award, goal } = from.link;
            if (kind === 'achievement_badge' && !goal && award.badge !== asset.id)
                return () => modify(asset, m => { m.achievements.find(a => a.id === award.id).badge = asset.id; });
            if (!kind.startsWith('reward_') || award.rewards.length >= 8 || award.rewards.some(r => r.kind === kind && r.asset === asset.id)) return;
            return () => {
                const reward = { kind, asset: asset.id, name: asset.name.slice(0, 80) };
                if (goal) {
                    award.rewards.push(reward);
                    draft.dirty = true; refresh();
                } else return modify(asset, m => { m.achievements.find(a => a.id === award.id).rewards.push(reward); });
            };
        }
        function pair(g, other) {
            return g.side === 'out' ? [g.item, other] : [other, g.item];
        }
        async function connect(g, other) {
            const [from, to] = pair(g, other);
            const run = operation(from, to);
            if (!run || wires.some(w => w.from === from && w.to === to)) return toast('不能连接这两个节点，或已存在关联。', 'error');
            const goal = to.type === 'step' || from.link?.goal;
            const desc = goal ? '修改攻略目标，需另存目标草稿。' : '更新关联并保存角色草稿。已有的单项绑定将被替换。';
            const scope = from.type === 'event' && from.link.rule.opening_id == null ? '该节点用于全部开场。' : '';
            if (!window.confirm(from.tile.innerText + ' → ' + to.tile.innerText + '\n' + desc + scope)) return;
            if (!view.isConnected) return;
            try {
                if (to.loose) {
                    const next = from === origin ? 'slot.' + to.tile.dataset.kind : from.type === 'event' ? 'clip.' + from.link.rule.id
                        : from.key + '.' + to.tile.dataset.kind + '.' + to.tile.dataset.asset;
                    nodes.delete(to.key);
                    const old = nodes.get(next);
                    nodes.set(next, { ...to, key: next });
                    save();
                    try { await run(); } catch (err) {
                        nodes.delete(next);
                        if (old) nodes.set(next, old);
                        nodes.set(to.key, to); save(); throw err;
                    }
                } else await run();
            } catch (err) { toast(err.message, 'error'); }
        }
        function queueSave() {
            clearTimeout(timer);
            store.layout = { ...camera, nodes: Array.from(nodes.values(), ({ key, x, y, prompt }) => ({ key, x, y, prompt })) };
            const snapshot = store.layout;
            store.report('布局待保存…');
            timer = setTimeout(() => { if (store.layout === snapshot) save(); }, 400);
        }
        function local(e) {
            const rect = view.getBoundingClientRect();
            return { x: e.clientX - rect.left, y: e.clientY - rect.top };
        }
        const find = el => nodes.get(el?.closest('.flow-node')?.dataset.key);
        view.onwheel = e => {
            e.preventDefault();
            if (gesture || !ready) return;
            const { x, y } = local(e);
            zoomAt(camera.zoom * Math.exp(-Math.sign(e.deltaY) * Math.min(0.3, Math.abs(e.deltaY) * 0.002)), x, y);
            queueSave();
        };
        view.ondragstart = e => e.preventDefault();
        view.addEventListener('click', e => {
            if (suppress) { e.stopPropagation(); e.preventDefault(); suppress = false; }
        }, true);
        view.onpointerdown = e => {
            if (gesture || !ready || e.button > 1 || e.target.closest('.pc-insert,.pc-tool')) return;
            suppress = false;
            const item = e.button === 1 ? null : find(e.target);
            const side = item && e.target.dataset.side;
            const subject = item || camera;
            gesture = { id: e.pointerId, item, side, subject, x: subject.x, y: subject.y, start: local(e) };
            if (side) nodes.forEach(n => {
                if (operation(...pair(gesture, n))) n.box.classList.add('flow-compatible');
            });
            if (item) item.box.style.zIndex = 2;
            e.target.setPointerCapture(e.pointerId);
        };
        view.onpointermove = e => {
            const g = gesture;
            if (!g || e.pointerId !== g.id) return;
            const { x, y } = local(e);
            const dx = x - g.start.x, dy = y - g.start.y;
            if (!suppress && Math.hypot(dx, dy) < 4) return;
            suppress = true;
            if (g.side) {
                const out = g.side === 'out';
                const fixed = port(g.item, out);
                const floating = { x: (x - camera.x) / camera.zoom, y: (y - camera.y) / camera.zoom };
                curve(preview, out ? fixed : floating, out ? floating : fixed);
                return;
            }
            g.subject.x = g.x + dx / (g.item ? camera.zoom : 1);
            g.subject.y = g.y + dy / (g.item ? camera.zoom : 1);
            if (g.item) draw();
            else paint();
        };
        view.onpointerup = view.onpointercancel = view.onlostpointercapture = e => {
            const g = gesture;
            if (!g || g.id !== e.pointerId) return;
            gesture = null;
            preview.removeAttribute('d');
            nodes.forEach(n => n.box.classList.remove('flow-compatible'));
            if (g.item) g.item.box.style.zIndex = '';
            if (e.type !== 'pointerup') {
                Object.assign(g.subject, { x: g.x, y: g.y }); draw(); return;
            }
            if (g.side) {
                const el = document.elementFromPoint(e.clientX, e.clientY);
                if (el && view.contains(el) && (!el.dataset.side || el.dataset.side !== g.side)) void connect(g, find(el));
            } else if (suppress) save();
            else if (!g.item) closePanel();
        };
    };
})();
