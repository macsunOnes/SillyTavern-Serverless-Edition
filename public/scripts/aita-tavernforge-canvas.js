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

    // Index the character's existing definitions without loading other canvases or media.
    function catalog(char, draft, kinds) {
        const media = char.data.extensions?.aita_media ?? {};
        const assets = new Map((media.assets || []).map(a => [a.kind + '.' + a.id, a.name]));
        const plans = new Map(draft.plans.filter(p => p.character_id === char._id).map(p => [p.opening_id, p]));
        const openings = [char.data.first_mes, ...(char.data.alternate_greetings ?? [])];
        const items = [];
        openings.forEach((text, index) => {
            const scene = text?.match(/<场景>(.*?)<\/场景>/u)?.[1] || '';
            const place = scene.split(/[|｜]/u)[0] || '未设置场景';
            const label = (index ? '备选 ' + index : '主开场') + ' · ' + place;
            const seen = new Set();
            function add(key, type, name, hint = '', extra = '', empty = false) {
                if (seen.has(key)) return;
                seen.add(key);
                const terms = [label, name, type, hint, extra].join(' ').toLowerCase();
                items.push({ index, label, key, type, name, hint, terms, empty });
            }
            function asset(key, kind, id, parent, name) {
                const title = kinds[kind]?.[0] || kind;
                const file = assets.get(kind + '.' + id);
                add(key, '素材', name || file || title, title + ' · ' + (id ? parent : '空位'), [parent, file, id].join(' '), !id);
            }
            add('opening', '开场', place, scene.split(/[|｜]/u).slice(1).join(' · '), text);
            const slot = media.openings?.[index] || {};
            asset('slot.opening_image', 'opening_image', slot.image_asset, place);
            asset('slot.scene_idle', 'scene_idle', slot.idle_asset || media.scenes?.[place], place);
            asset('slot.opening_video', 'opening_video', slot.asset, place);
            function ruleRow(rule, goal, awards) {
                const trigger = rule.trigger;
                const hint = trigger.type === 'enter_scene' ? '到达 ' + trigger.scene : '好感 ≥ ' + trigger.threshold;
                const award = awards?.find(a => a.id === rule.achievement_id);
                add((goal ? 'step.' : 'event.') + rule.id, goal ? '里程碑' : '剧情节点', rule.name, hint,
                    [rule.id, ...(rule.aliases || []), award?.name].join(' '));
                if (!goal) asset('clip.' + rule.id, 'node_video', rule.video?.asset, rule.name);
                if (!award) return;
                const key = (goal ? 'objective.' : 'award.') + award.id;
                add(key, '成就', award.name, award.rewards.length + ' 件奖励 · ' + rule.name, award.description);
                if (award.badge) asset(key + '.achievement_badge.' + award.badge, 'achievement_badge', award.badge, award.name);
                for (const r of award.rewards) asset(key + '.' + r.kind + '.' + r.asset, r.kind, r.asset, award.name, r.name);
            }
            const plan = plans.get(String(index));
            plan?.steps.forEach(step => ruleRow(step, true, plan.achievements));
            for (const n of media.nodes || []) if (n.opening_id == null || n.opening_id === String(index)) ruleRow(n, false, media.achievements);
        });
        return items;
    }

    const searches = new WeakMap();
    globalThis.aitaPlotBoard = function ({ showCasting, graph, char, index, start, slots, links, draft, plan, modify, refresh, make, button, newGoal, newNode, api, picker, kinds, selectAsset, toast }) {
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
            const item = { key, box, tile, type, link, x, y };
            nodes.set(key, item);
            item.edit = tile.onclick;
            tile.onclick = () => inspect(item);
            tile.ondblclick = () => panel.querySelector('.flow-head button')?.click();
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
        const scene = slotMap.get('opening_image')?.assetInfo;
        const poster = make(start, 'span', 'flow-poster', '暂无场景图');
        start.prepend(poster);
        if (scene) {
            const image = make(poster, 'img', '');
            image.alt = '';
            image.onload = () => poster.replaceChildren(image);
            image.onerror = () => { image.remove(); poster.textContent = '场景图不可用'; };
            image.src = api.characterMediaPath('opening_image', scene.id);
        }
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
            const grid = Math.max(18, 32 * zoom);
            view.style.backgroundSize = grid + 'px ' + grid + 'px';
            anchorPanel();
            percent.textContent = Math.round(zoom * 100) + '%';
        }
        function draw(changed) {
            if (changed) move(changed);
            else nodes.forEach(move);
            wires.forEach(({ from, to, p }) => {
                if (changed && from !== changed && to !== changed) return;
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
        // Pack siblings using the occupied height in each column. Shared nodes
        // have one layout parent, but keep every binding in the wire layer.
        function arrange() {
            const seen = new Set();
            const children = new Map();
            for (const { from, to } of wires) {
                if (!children.has(from)) children.set(from, []);
                children.get(from).push(to);
            }
            function branch(item, depth) {
                seen.add(item);
                const points = [], bottom = new Map(), centers = [];
                for (const next of children.get(item) || []) {
                    if (seen.has(next)) continue;
                    const group = branch(next, depth + 1);
                    let offset = 0;
                    for (const p of group) {
                        if (bottom.has(p.col)) offset = Math.max(offset, bottom.get(p.col) + 40 - p.y);
                    }
                    for (const p of group) {
                        p.y += offset;
                        bottom.set(p.col, Math.max(bottom.get(p.col) ?? 0, p.y + p.height));
                        points.push(p);
                    }
                    centers.push(group[0].y + group[0].height / 2);
                }
                const height = item.box.offsetHeight;
                const mid = centers.length ? (centers[0] + centers.at(-1)) / 2 : height / 2;
                return [{ item, col: depth, y: mid - height / 2, height }, ...points];
            }
            // The longest branches sit on opposite edges, leaving the middle
            // columns available for portrait previews.
            children.get(origin)?.sort((a, b) => Number(b.type === 'step') - Number(a.type === 'step'));
            const points = branch(origin, 0);
            let shelf = Math.max(...points.map(p => p.y + p.height)) + 64;
            for (const p of points) {
                p.item.x = p.col * 264;
                p.item.y = p.y;
            }
            for (const n of nodes.values()) if (!seen.has(n)) {
                n.x = 264;
                n.y = shelf;
                shelf += n.box.offsetHeight + 40;
            }
        }
        function fit(all = [...nodes.values()]) {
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
            if (ready) store.save({ ...(previousView || camera), nodes: Array.from(nodes.values(), ({ key, x, y, prompt }) => ({ key, x, y, prompt })) });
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
        button(toolbar, '适应', () => { exitFocus(); fit(); save(); });
        button(toolbar, '自动排版', () => {
            exitFocus(); closePanel(); dismissMenu(); arrange();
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
            exitFocus();
            picker(kind, kinds[kind][0], null, asset => {
                if (!view.isConnected) return;
                if (nodes.has('loose.' + asset.kind + '.' + asset.id)) throw new Error('此素材已在画布上等待连线。');
                loose(asset, (view.clientWidth / 2 - camera.x) / camera.zoom, (view.clientHeight / 2 - camera.y) / camera.zoom);
                draw(); save();
            });
        });
        button(toolbar, '保存布局', save);
        make(graph, 'div', 'flow-hint', '拖空白平移 · 滚轮缩放 · 拖线到空白处添加关联 · 单击查看参数 · 双击编辑 · 虚线为待补素材');
        view.inert = toolbar.inert = true;
        store.ready.then(() => {
            if (!view.isConnected) return;
            arrange();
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
            if (!draft.pending && search.target?.index === index) {
                const { key } = search.target;
                delete search.target;
                locate(key);
            }
            view.inert = toolbar.inert = false;
            status.textContent = store.status || (layout ? '已恢复布局' : '默认布局');
        }).catch(err => { status.textContent = err.message; fit(); view.inert = false; });

        const search = searches.get(char) || { query: '', type: '', scope: '', expanded: false };
        searches.set(char, search);
        const library = make(graph, 'section', 'flow-library');
        graph.insertBefore(library, toolbar);
        const bar = make(library, 'div', 'flow-head');
        const toggle = button(bar, '剧情目录', () => expand(!search.expanded));
        const input = make(bar, 'input', '');
        input.type = 'search';
        input.placeholder = '搜索开场、地点、条件、成就或素材';
        input.setAttribute('aria-label', '搜索当前角色剧情');
        input.value = search.query;
        const scope = make(bar, 'select', 'pc-tool');
        scope.setAttribute('aria-label', '开场范围');
        scope.add(new Option('全部开场', ''));
        scope.add(new Option('当前开场', 'current'));
        scope.value = search.scope;
        const filter = make(bar, 'select', 'pc-tool');
        filter.setAttribute('aria-label', '节点类型');
        filter.add(new Option('全部类型', ''));
        for (const t of ['开场', '里程碑', '剧情节点', '成就', '素材', '素材空位']) filter.add(new Option(t, t));
        filter.value = search.type;
        const count = make(bar, 'span', '');
        const results = make(library, 'div', 'flow-results');
        let entries, limit, previousView;
        const reset = button(bar, '返回全图', exitFocus);
        reset.hidden = true;
        function exitFocus() {
            if (!previousView) return;
            nodes.forEach(n => n.box.classList.remove('flow-excluded'));
            wires.forEach(w => w.p.classList.remove('flow-excluded'));
            Object.assign(camera, previousView);
            previousView = null;
            reset.hidden = true;
            dismissMenu(); closePanel(); draw();
        }
        function focusBranch(item) {
            exitFocus();
            dismissMenu(); closePanel();
            previousView = { ...camera };
            const keep = new Set([item]);
            const parents = target => wires.filter(w => w.to === target).map(w => w.from);
            const children = source => wires.filter(w => w.from === source).map(w => w.to);
            const owners = item.type === 'asset' ? parents(item) : [item];
            for (const owner of owners) {
                keep.add(owner);
                if (owner.type === 'award') parents(owner).forEach(n => keep.add(n));
            }
            for (const n of [...keep]) {
                if (n === origin && item !== origin) continue;
                for (const child of children(n)) {
                    if (child.type === 'step' && n !== origin) continue;
                    keep.add(child);
                    if (child.type === 'award') children(child).forEach(c => keep.add(c));
                }
            }
            if (item.type === 'step') parents(item).forEach(n => keep.add(n));
            if (item.type === 'event') keep.add(origin);
            nodes.forEach(n => n.box.classList.toggle('flow-excluded', !keep.has(n)));
            wires.forEach(w => w.p.classList.toggle('flow-excluded', !keep.has(w.from) || !keep.has(w.to)));
            reset.hidden = false;
            fit([...keep]);
            if (camera.zoom < 0.72) {
                camera.zoom = 1;
                camera.x = view.clientWidth / 2 - item.x - item.box.offsetWidth / 2;
                camera.y = view.clientHeight / 2 - item.y - item.box.offsetHeight / 2;
                paint();
            }
            inspect(item);
            bar.scrollIntoView?.({ block: 'nearest' });
        }
        function locate(key) {
            const item = nodes.get(key);
            if (item) focusBranch(item);
            else toast('该节点已变更，请重新检索。', 'error');
        }
        function jump(row) {
            if (!ready) return;
            expand(false);
            if (row.index === index) return locate(row.key);
            search.target = row;
            graph.closest('.plot-design').querySelector('.studio-openings').children[row.index].click();
        }
        function list() {
            entries ??= catalog(char, draft, kinds);
            const words = search.query.toLowerCase().trim().split(/\s+/u);
            const matches = entries.filter(r => (!search.scope || r.index === index)
                && (!search.type || (search.type === '素材空位' ? r.empty : r.type === search.type))
                && words.every(w => r.terms.includes(w)));
            count.textContent = matches.length + ' 项';
            results.replaceChildren();
            if (!matches.length) make(results, 'p', '', '没有匹配的剧情，试试缩短关键词或切换到全部开场。');
            for (const row of matches.slice(0, limit)) {
                const b = button(results, '', () => jump(row), 'flow-result');
                make(b, 'span', '', row.label);
                make(b, 'small', '', row.type);
                make(b, 'strong', '', row.name);
                make(b, 'span', '', row.hint);
                b.title = [row.label, row.name, row.hint].join(' · ');
            }
            if (matches.length > limit) button(results, '再显示 50 项', () => { limit += 50; list(); });
        }
        function expand(on) {
            search.expanded = on;
            toggle.setAttribute('aria-expanded', String(on));
            results.hidden = !on;
            if (on) { limit = 50; list(); results.scrollTop = 0; }
        }
        input.onfocus = () => expand(true);
        input.oninput = filter.onchange = scope.onchange = () => {
            Object.assign(search, { query: input.value, type: filter.value, scope: scope.value });
            expand(true);
        };
        input.onkeydown = e => {
            if (e.key === 'Enter' && !e.isComposing) results.querySelector('.flow-result')?.click();
            if (e.key === 'Escape') { expand(false); input.blur(); }
        };
        expand(search.expanded);
        const panel = make(view, 'section', 'flow-panel');
        panel.hidden = true;
        const menu = make(view, 'div', 'flow-menu');
        menu.hidden = true;
        let selected;
        const bound = (v, max) => Math.max(8, Math.min(v, max - 8));
        function anchorPanel() {
            if (!selected) return;
            const { x, y, zoom } = camera;
            const left = x + selected.x * zoom;
            const top = y + selected.y * zoom;
            const width = selected.box.offsetWidth * zoom, height = selected.box.offsetHeight * zoom;
            const w = panel.offsetWidth, h = panel.offsetHeight;
            const cx = left + (width - w) / 2, cy = top + (height - h) / 2;
            const candidates = [[cx, top - h - 14], [cx, top + height + 14], [left + width + 14, cy], [left - w - 14, cy],
                [0, 0], [view.clientWidth - w, 0], [0, view.clientHeight - h], [view.clientWidth - w, view.clientHeight - h]];
            const rects = Array.from(nodes.values(), n => ({
                left: x + n.x * zoom, top: y + n.y * zoom, width: n.box.offsetWidth * zoom, height: n.box.offsetHeight * zoom,
                weight: n === selected ? 1000 : 1,
            }));
            let min = Infinity;
            for (const [u, v] of candidates) {
                const a = bound(u, view.clientWidth - w), b = bound(v, view.clientHeight - h);
                let cost = Math.hypot(a - cx, b - cy);
                for (const r of rects) {
                    const dx = Math.min(a + w, r.left + r.width) - Math.max(a, r.left);
                    const dy = Math.min(b + h, r.top + r.height) - Math.max(b, r.top);
                    cost += Math.max(0, dx) * Math.max(0, dy) * r.weight;
                }
                if (cost >= min) continue;
                min = cost;
                panel.style.left = a + 'px';
                panel.style.top = b + 'px';
            }
        }
        function dismissMenu() {
            menu.hidden = true;
            preview.removeAttribute('d');
        }
        function offer(g, point) {
            closePanel();
            const source = g.item;
            const x = (point.x - camera.x) / camera.zoom, y = (point.y - camera.y) / camera.zoom;
            menu.replaceChildren();
            menu.scrollTop = 0;
            const header = make(menu, 'div', 'flow-head');
            make(header, 'strong', '', g.side === 'out' ? '从此节点连接' : '选择上游节点');
            button(header, '关闭', dismissMenu);
            function option(title, hint, run) {
                const btn = button(menu, '', () => { dismissMenu(); run(); }, 'flow-choice');
                make(btn, 'strong', '', title);
                make(btn, 'small', '', hint);
            }
            function slot(kind) {
                const dest = wires.find(w => w.from === source && w.to.tile.dataset.kind === kind)?.to;
                if (!dest) return;
                option(kinds[kind][0], dest.tile.assetInfo ? '查看或更换已绑定素材' : '从素材库选择或上传', () => {
                    dest.edit();
                });
            }
            if (g.side === 'out') {
                if (source === origin) {
                    slot('opening_image'); slot('scene_idle'); slot('opening_video');
                    option('攻略目标', '添加里程碑', () => newGoal());
                    option('好感节点', '按好感阈值触发', () => newNode('affinity_crosses'));
                    option('到达地点', '按地点触发', () => newNode('enter_scene'));
                } else if (source.type === 'step') {
                    option('下一里程碑', '插入当前目标之后', () => newGoal(source.link.rule.id));
                    option('目标成就', '编辑里程碑与奖励', source.edit);
                } else if (source.type === 'event') {
                    slot('node_video');
                    option('剧情成就', '在节点参数中设置关联', source.edit);
                } else if (source.type === 'award') {
                    const options = ['reward_card', 'reward_video', 'reward_voice'];
                    if (!source.link.goal) options.push('achievement_badge');
                    for (const kind of options) option(kinds[kind][0], kind === 'achievement_badge' ? '设置成就展示图' : '选取素材并关联奖励', () => {
                        picker(kind, kinds[kind][0], null, async asset => {
                            if (!view.isConnected) throw new Error('请重新选择开场。');
                            const key = 'loose.' + kind + '.' + asset.id;
                            const candidate = { type: 'asset', tile: { assetInfo: asset, dataset: { kind } } };
                            if (!operation(source, candidate)) throw new Error('该素材已关联或成就奖励已满。');
                            loose(asset, x, y);
                            draw(); save();
                            await connect(g, nodes.get(key));
                        });
                    });
                }
            }
            for (const other of nodes.values()) {
                if (other.box.classList.contains('flow-excluded')) continue;
                const [from, to] = pair(g, other);
                if (!operation(from, to) || wires.some(w => w.from === from && w.to === to)) continue;
                option(other.tile.querySelector('strong').textContent, '连接已有 · ' + other.tile.querySelector('.pc-label').textContent, () => void connect(g, other));
            }
            if (!menu.querySelector('.flow-choice')) option('查看节点', '当前没有其他兼容连接', () => inspect(source));
            menu.hidden = false;
            const left = bound(point.x + 10, view.clientWidth - menu.offsetWidth);
            const top = bound(point.y - 20, view.clientHeight - menu.offsetHeight);
            menu.style.left = left + 'px';
            menu.style.top = top + 'px';
            const fixed = port(source, g.side === 'out');
            const endpoint = { x: (left + (g.side === 'in' ? menu.offsetWidth : 0) - camera.x) / camera.zoom, y: (top + 24 - camera.y) / camera.zoom };
            if (g.side === 'out') curve(preview, fixed, endpoint);
            else curve(preview, endpoint, fixed);
            menu.querySelector('.flow-choice').focus({ preventScroll: true });
        }
        view.tabIndex = 0;
        view.onkeydown = e => {
            if (e.key !== 'Escape') return;
            if (menu.hidden && previousView) exitFocus();
            dismissMenu(); closePanel();
            view.focus({ preventScroll: true });
        };

        function closePanel() {
            selected = null;
            panel.hidden = true;
            nodes.forEach(n => n.box.classList.remove('flow-selected'));
        }
        function inspect(item) {
            closePanel();
            selected = item;
            item.box.classList.add('flow-selected');
            panel.replaceChildren();
            panel.hidden = false;
            const { tile, type, link } = item;
            const title = tile.querySelector('.pc-label').textContent;
            const head = make(panel, 'div', 'flow-head');
            make(head, 'strong', '', title + ' · ' + tile.querySelector('strong').textContent);
            button(head, type === 'asset' ? '预览与更换' : '编辑参数', () => {
                closePanel();
                if (type === 'start') document.querySelector('[data-char-tab="dialogue"]').click();
                else item.edit();
            });
            button(head, '关闭', closePanel);
            if (!previousView && item !== origin) button(head, '只看关联', () => focusBranch(item));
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
                showCasting?.(panel);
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
            anchorPanel();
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
            store.layout = { ...(previousView || camera), nodes: Array.from(nodes.values(), ({ key, x, y, prompt }) => ({ key, x, y, prompt })) };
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
            if (e.target.closest('.flow-panel,.flow-menu')) return;
            dismissMenu();
            e.preventDefault();
            if (gesture || !ready) return;
            const { x, y } = local(e);
            zoomAt(camera.zoom * Math.exp(-Math.sign(e.deltaY) * Math.min(0.3, Math.abs(e.deltaY) * 0.002)), x, y);
            queueSave();
        };
        view.ondragstart = e => e.preventDefault();
        view.addEventListener('click', e => {
            if (suppress && !e.target.closest('.flow-menu,.flow-panel')) { e.stopPropagation(); e.preventDefault(); suppress = false; }
        }, true);
        view.onpointerdown = e => {
            if (e.target.closest('.flow-panel,.flow-menu')) return;
            dismissMenu();
            if (gesture || !ready || e.button > 1 || e.target.closest('.pc-insert,.pc-tool')) return;
            suppress = false;
            const item = e.button === 1 ? null : find(e.target);
            const side = item && e.target.dataset.side;
            const subject = item || camera;
            gesture = { id: e.pointerId, item, side, subject, x: subject.x, y: subject.y, start: local(e) };
            if (side || !item || item !== selected) closePanel();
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
            if (!suppress && selected) closePanel();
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
            if (g.item) draw(g.item);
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
                if (!el || !view.contains(el)) return;
                if (!find(el)) offer(g, local(e));
                else if (!el.dataset.side || el.dataset.side !== g.side) void connect(g, find(el));
            } else if (suppress) save();
            else if (!g.item) closePanel();
        };
    };
})();
