self.onmessage = ({ data: { pattern, replacement, input, trimStrings } }) => {
    try {
        if (pattern.length > 1600 || input.length > 8000 || replacement.length > 8000) {
            throw new Error('测试文本或规则过长。');
        }
        const match = /^\/([\s\S]*)\/([dgimsuvy]*)$/.exec(pattern);
        const regex = match ? new RegExp(match[1], match[2]) : new RegExp(pattern);
        const output = input.replace(regex, (...args) => {
            const named = typeof args.at(-1) === 'object' ? args.pop() : {};
            args.splice(-2);
            const trim = value => (trimStrings ?? []).filter(item => typeof item === 'string' && item)
                .reduce((text, item) => text.replaceAll(item, ''), value ?? '');
            return replacement.replace(/\{\{match\}\}|\$\$|\$&|\$<([^>]+)>|\$(\d{1,2})/g, (token, name, number) => {
                if (token === '$$') return '$';
                if (name) return trim(named[name]);
                if (!number) return trim(args[0]);
                const index = Number(number);
                if (index > 0 && index < args.length) return trim(args[index]);
                if (number.length === 2 && Number(number[0]) > 0 && Number(number[0]) < args.length) {
                    return trim(args[Number(number[0])]) + number[1];
                }
                return token;
            });
        });
        self.postMessage({ output: output.slice(0, 12000) });
    } catch (error) {
        self.postMessage({ error: error.message });
    }
};
