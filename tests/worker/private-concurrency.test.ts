import { applyD1Migrations, env, SELF } from 'cloudflare:test';
import { beforeAll, expect, it } from 'vitest';
import initialSql from '../../migrations/0001_single_instance.sql?raw';

function sqlQueries(source: string): string[] {
    return source.split(';').map(query => query.trim()).filter(Boolean);
}

async function request(path: string, body?: unknown, init: RequestInit = {}): Promise<Response> {
    const headers = new Headers(init.headers);
    if (body !== undefined) headers.set('content-type', 'application/json');
    const options: RequestInit = {
        ...init,
        method: init.method ?? (body === undefined ? 'GET' : 'POST'),
        headers,
    };
    if (body !== undefined) options.body = JSON.stringify(body);
    return SELF.fetch(`https://sillytavern.test${path}`, options);
}

beforeAll(async () => {
    await applyD1Migrations(env.DB, [{ name: '0001_single_instance.sql', queries: sqlQueries(initialSql) }]);
});

it('allows exactly one writer among 20 requests with the same chat revision', async () => {
    const name = 'qa-concurrent-write';
    const avatar = 'default_Seraphina.png';
    const base = [{ chat_metadata: {} }, { name: 'QA', mes: 'seed', is_user: false }];
    expect((await request('/api/chats/save', { avatar_url: avatar, file_name: name, chat: base, revision: 0 })).status).toBe(200);
    const packets = Array.from({length: 20}, (_, i) => [...base, { name: 'QA', mes: 'candidate-' + i, is_user: true }]);
    const replies = await Promise.all(packets.map(chat => request('/api/chats/save', { avatar_url: avatar, file_name: name, chat, revision: 1 })));
    const winners = replies.flatMap((r,i) => r.status === 200 ? [i] : []);
    expect(winners).toHaveLength(1);
    expect(replies.filter(r => r.status === 409)).toHaveLength(19);
    const reads = await Promise.all(Array.from({length: 32}, () => request('/api/chats/get', { avatar_url: avatar, file_name: name })));
    for (const r of reads) {
        expect(r.headers.get('x-chat-revision')).toBe('2');
        expect(await r.json()).toEqual(packets[winners[0]!]);
    }
    console.log('concurrency baseline: 20 same-revision writes, 1 accepted / 19 conflicts; 32 concurrent consistent reads');
});

it('returns a conflict to all but one of 20 concurrent first writes', async () => {
    const avatar_url = 'default_Seraphina.png';
    const file_name = 'qa-first-write';
    const variants = Array.from({length: 20}, (_, i) => [
        { chat_metadata: {} }, { name: 'QA', mes: 'candidate-' + i, is_user: true },
    ]);
    const results = await Promise.all(variants.map(chat => request('/api/chats/save', { avatar_url, file_name, chat, revision: 0 })));
    const winners = results.flatMap((res, i) => res.status === 200 ? [i] : []);
    expect(winners).toHaveLength(1);
    expect(results.filter(res => res.status === 409)).toHaveLength(19);
    const result = await request('/api/chats/get', { avatar_url, file_name });
    expect(result.headers.get('x-chat-revision')).toBe('1');
    expect(await result.json()).toEqual(variants[winners[0]!]);
});
