globalThis.mountStudioSystemSettings = function (api) {
    const panel = document.getElementById('system-prompts');
    const field = id => panel.querySelector('#' + id);
    const status = field('suggestion-prompt-status');
    const save = field('save-suggestion-prompt');
    const reload = field('reload-system-prompts');
    const key = '#system-prompts';
    const texts = {
        prompt: field('suggestion-prompt'),
        personaPrompt: field('persona-prompt'),
        qwenPrompt: field('qwen-prompt'),
    };
    const sampling = Array.from(panel.querySelectorAll('[data-qwen-field]'), group => {
        const number = group.querySelector('input[type="number"]');
        const slider = group.querySelector('input[type="range"]');
        const reference = group.querySelector('.qwen-sampling-reference');
        const noteId = number.getAttribute('aria-describedby');
        function sync() {
            const inherited = number.value === '' && !number.validity.badInput;
            if (!number.validity.badInput) slider.value = inherited ? slider.defaultValue : number.value;
            reference.hidden = !inherited;
            number.setAttribute('aria-describedby', inherited ? reference.id + ' ' + noteId : noteId);
        }
        number.placeholder = slider.defaultValue;
        number.addEventListener('input', sync);
        slider.addEventListener('input', () => {
            number.value = slider.value;
            sync();
        });
        return { field: group.dataset.qwenField, number, slider, sync };
    });
    const fields = [...Object.values(texts), ...sampling.flatMap(({ number, slider }) => [number, slider])];
    let current;
    let busy = false;

    async function syncSettings(write = false) {
        if (busy || (write && (!api.canPublish || !current || !sampling.every(({ number }) => number.reportValidity())))) return;
        const proposed = write ? {
            ...Object.fromEntries(Object.entries(texts).map(([name, input]) => [name, input.value])),
            ...Object.fromEntries(sampling.map(({ field, number }) => [field, number.value === '' ? null : number.valueAsNumber])),
            version: current.version,
        } : null;
        busy = true;
        save.disabled = true;
        reload.hidden = true;
        fields.forEach(input => { input.disabled = true; });
        status.textContent = write ? '保存中…' : '读取中…';
        try {
            current = write ? await api.saveSystemSettings(proposed) : await api.readSystemSettings();
            field('story-model').textContent = current.model || '未配置';
            for (const [name, input] of Object.entries(texts)) input.value = current[name] ?? '';
            for (const { field: name, number, sync } of sampling) {
                number.value = current[name] ?? '';
                sync();
            }
            status.textContent = write ? '已保存' : api.canPublish ? '' : '当前账号可查看系统设置。';
        } catch (error) {
            if (!current) field('story-model').textContent = '读取失败';
            reload.hidden = false;
            status.textContent = error.message;
        } finally {
            busy = false;
            save.disabled = !current || !api.canPublish;
            fields.forEach(input => { input.disabled = save.disabled; });
        }
    }

    function updatePanel() {
        if (location.hash === key) {
            if (!panel.open) panel.showModal();
            if (!current) void syncSettings();
        } else if (panel.open) {
            panel.close();
        }
    }
    save.addEventListener('click', () => void syncSettings(true));
    reload.addEventListener('click', () => {
        if (!current || window.confirm('放弃面板里的修改，重新读取系统设置？')) void syncSettings();
    });
    panel.addEventListener('close', () => {
        if (location.hash === key) history.replaceState(history.state, '', location.pathname + location.search + '#characters');
    });
    window.addEventListener('hashchange', updatePanel);
    updatePanel();
};
