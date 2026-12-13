import { createExecutionContext } from 'cloudflare:test';
import worker from '../../src/worker/index';
import { describe, expect, it, vi } from 'vitest';
import { requireStudioIdentity, studioDataPath, studioResponse } from '../../src/worker/security/aita-studio';

const url = 'https://studio.aita.life';
const env = {
    AITA_WORKBENCH_ADMIN_EMAIL: 'admin@example.test',
    AITA_ACCOUNT_ORIGIN: 'https://accounts.example.test',
} as Env;

function request(path: string, init?: RequestInit) {
    const headers = new Headers(init?.headers);
    headers.set('host', 'studio.aita.life');
    return new Request(url + path, { ...init, headers });
}

describe('aita workbench browser access', () => {
    it('routes the workbench to aita Google login and keeps a verifier in an HttpOnly cookie', async () => {
        const page = request('/');
        expect((await studioResponse(page, new URL(page.url), env))?.headers.get('location')).toBe('/aita/auth/sign-in');
        const start = request('/aita/auth/start');
        const response = (await studioResponse(start, new URL(start.url), env))!;
        const target = new URL(response.headers.get('location')!);
        expect(target.origin).toBe(env.AITA_ACCOUNT_ORIGIN);
        expect(target.searchParams.get('provider')).toBe('google');
        expect(target.searchParams.get('code_challenge_method')).toBe('S256');
        expect(response.headers.get('set-cookie')).toMatch(/__Host-aita-studio-login=.*HttpOnly/);
    });

    it('rejects callbacks without their own browser state and rejects cross-origin writes', async () => {
        const callback = request('/aita/auth/callback?state=unbound');
        await expect(studioResponse(callback, new URL(callback.url), env)).rejects.toMatchObject({ status: 401 });
        const edit = request('/api/worldinfo/edit', { method: 'POST', headers: { origin: 'https://story.aita.life' } });
        await expect(studioResponse(edit, new URL(edit.url), env)).rejects.toMatchObject({ status: 403 });
        expect(studioDataPath('/api/settings/get')).toBe(false);
        expect(studioDataPath('/api/worldinfo/edit')).toBe(true);
    });

    it('redirects the previous page to the studio root and revokes only the current browser session on logout', async () => {
        const old = request('/aita');
        expect((await studioResponse(old, new URL(old.url), env))?.headers.get('location')).toBe('/');
        const token = 'a'.repeat(43);
        const run = vi.fn(async () => ({}));
        const bind = vi.fn(() => ({ run }));
        const prepare = vi.fn(() => ({ bind }));
        const settings = { ...env, AITA_ACCOUNTS: { prepare } as unknown as D1Database };
        const logout = request('/aita/auth/sign-out', {
            method: 'POST', headers: { origin: url, cookie: '__Host-aita-studio-session=' + token },
        });
        const response = await studioResponse(logout, new URL(logout.url), settings);
        expect(response?.headers.get('location')).toBe('/aita/auth/sign-in');
        expect(response?.headers.get('set-cookie')).toContain('__Host-aita-studio-session=;');
        expect(prepare).toHaveBeenCalledWith('DELETE FROM sessions WHERE id = ?');
        expect(bind).toHaveBeenCalledOnce();
        expect(run).toHaveBeenCalledOnce();
    });

    it('exchanges an OAuth code through the account service binding and handles rejected codes', async () => {
        const state = 'aita-web-' + 'a'.repeat(43);
        const verifier = 'b'.repeat(43);
        const code = 'c'.repeat(43);
        const callback = request(`/aita/auth/callback?state=${state}&code=${code}`, {
            headers: { cookie: `__Host-aita-studio-login=${state}.${verifier}` },
        });
        const exchange = vi.fn(async (_sent: Request) => new Response(null, { status: 401 }));
        const settings = { ...env, AITA_ACCOUNT_SERVICE: { fetch: exchange } as unknown as Fetcher };
        await expect(studioResponse(callback, new URL(callback.url), settings)).rejects.toMatchObject({ status: 401 });
        expect(exchange).toHaveBeenCalledOnce();
        const sent = exchange.mock.calls[0]![0];
        expect(new URL(sent.url).pathname).toBe('/v1/auth/exchange');
        expect(await sent.json()).toEqual({ code, code_verifier: verifier });
    });

    it('requires a verified administrator identity even for a registered aita session', async () => {
        const prepare = vi.fn()
            .mockReturnValueOnce({ bind: () => ({ first: async () => ({ id: 'registered', issuer: 'https://accounts.google.com' }) }) })
            .mockReturnValueOnce({ bind: () => ({ first: async () => null }) });
        const session = request('/api/aita-content', { headers: { cookie: '__Host-aita-studio-session=' + 'a'.repeat(43) } });
        await expect(requireStudioIdentity(session, { ...env, AITA_ACCOUNTS: { prepare } as unknown as D1Database }))
            .rejects.toMatchObject({ status: 403 });
    });
});

it('closes only the ST homepage on the story origin', async () => {
    const storyOrigin = 'https://story.aita.life';
    const bindings = { ...env, AITA_WORKBENCH_ORIGIN: url, AITA_STORY_ORIGIN: storyOrigin,
        AITA_ST_WEB_DISABLED: 'true' };
    const send = (origin: string, path: string, method = 'GET') =>
        worker.fetch(new Request(origin + path, { method, headers: { host: new URL(origin).host,
            ...(method === 'POST' && { origin }),
        } }) as Parameters<typeof worker.fetch>[0],
            bindings, createExecutionContext());
    for (const path of ['/', '/index', '/index.html']) {
        expect((await send(storyOrigin, path)).status).toBe(404);
        expect((await send(storyOrigin, path, 'HEAD')).status).toBe(404);
    }
    expect((await send(storyOrigin, '/v1/story/characters', 'POST')).status).toBe(401);
    expect((await send(url, '/')).headers.get('location')).toBe('/aita/auth/sign-in');
    expect((await send(url, '/api/worldinfo/list', 'POST')).status).toBe(401);
    expect(studioDataPath('/api/worldinfo/list')).toBe(true);
});
