import { grants, permits } from './studio-permissions';
import { HttpError } from '../http';
import { aitaSessionDigest, requireAitaAccountToken } from './aita-account';

declare global {
    interface Env {
        AITA_WORKBENCH_ORIGIN?: string;
        AITA_WORKBENCH_ADMIN_EMAIL?: string;
        AITA_ACCOUNT_ORIGIN?: string;
        AITA_ACCOUNT_SERVICE?: Fetcher;
    }
}

const sessionName = '__Host-aita-studio-session';
const pendingName = '__Host-aita-studio-login';
const opaque = /^[A-Za-z0-9_-]{43}$/u;

function b64(bytes: Uint8Array) {
    return btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/u, '');
}

function cookie(request: Request, name: string) {
    return request.headers.get('cookie')?.split(';').map(value => value.trim())
        .find(value => value.startsWith(name + '='))?.slice(name.length + 1);
}

function setCookie(name: string, value: string, seconds: number) {
    return `${name}=${value}; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=${seconds}`;
}

function redirect(location: string, cookies: string[] = []) {
    const headers = new Headers({ location, 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' });
    for (const value of cookies) headers.append('set-cookie', value);
    return new Response(null, { status: 303, headers });
}

export async function requireStudioIdentity(request: Request, env: Env) {
    const skill = request.headers.has('authorization');
    const key = /^Bearer ask_([A-Za-z0-9_-]{43})$/u.exec(request.headers.get('authorization') ?? '')?.[1];
    const token = skill ? /^Bearer ([A-Za-z0-9_-]{43})$/u.exec(request.headers.get('authorization')!)?.[1]
        : cookie(request, sessionName);
    const account = key
        ? await env.AITA_CONTENT?.prepare('SELECT account_id FROM studio_skill_keys WHERE digest=? AND expires_at>unixepoch()')
            .bind(await aitaSessionDigest(key)).first<string>('account_id')
        : await requireAitaAccountToken(token && opaque.test(token) ? token : undefined, env);
    if (!account) throw new HttpError(401, '技能授权无效或已过期。');
    const {permissions, legacy, email} = await grants(env, account);
    if (!permits(request.method, new URL(request.url).pathname, permissions, skill))
        throw new HttpError(403, '该账号未获此项创作权限。');
    const studioScope = legacy ? '' : 'u:' + await aitaSessionDigest(account) + ':';
    return { email, studioScope, permissions, subject: 'aita-workbench:' + account, diagnosticId: 'aita-workbench:' + account, expiresAt: 0 };

}

export function studioDataPath(path: string) {
    return path === '/aita/characters' || path === '/aita/characters/' ||
        path === '/api/aita-content' || path.startsWith('/api/aita-content/') ||
        ['/api/worldinfo/list', '/api/worldinfo/get', '/api/worldinfo/edit', '/api/worldinfo/delete'].includes(path);
}

export async function studioResponse(request: Request, url: URL, env: Env): Promise<Response | undefined> {
    if (request.headers.get('host') !== url.host) throw new HttpError(404, 'Not found');
    if (request.method === 'GET') {
        if (['/aita', '/aita/', '/aita/characters', '/aita/characters/'].includes(url.pathname)) return redirect('/');
        if (url.pathname === '/' && !cookie(request, sessionName)) return redirect('/aita/auth/sign-in');
        if (url.pathname === '/aita/auth/sign-in') {
            return new Response('<!doctype html><html lang="zh-CN"><meta charset="utf-8"><title>aita 角色工作台</title><h1>aita 角色工作台</h1><a href="/aita/auth/start">使用 aita Google 账号登录</a></html>', {
                headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' },
            });
        }
        if (url.pathname === '/aita/auth/start') {
            if (!env.AITA_ACCOUNT_ORIGIN) throw new HttpError(503, '工作台登录未配置。');
            const state = 'aita-web-' + b64(crypto.getRandomValues(new Uint8Array(32)));
            const verifier = b64(crypto.getRandomValues(new Uint8Array(32)));
            const challenge = b64(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))));
            const target = new URL('/v1/auth/start', env.AITA_ACCOUNT_ORIGIN);
            target.search = new URLSearchParams({ provider: 'google', state, code_challenge: challenge, code_challenge_method: 'S256' }).toString();
            return redirect(target.href, [setCookie(pendingName, state + '.' + verifier, 600)]);
        }
        if (url.pathname === '/aita/auth/callback') {
            if (!env.AITA_ACCOUNT_ORIGIN) throw new HttpError(503, '工作台登录未配置。');
            const [state, verifier] = cookie(request, pendingName)?.split('.') ?? [];
            const code = url.searchParams.get('code');
            if (!state || url.searchParams.get('state') !== state || !verifier || !opaque.test(verifier) || !code || !opaque.test(code)) {
                throw new HttpError(401, '无法完成登录。请使用已授权创作的 Google 账号重试。');
            }
            if (!env.AITA_ACCOUNT_SERVICE) throw new HttpError(503, '工作台账号服务未配置。');
            let res: Response;
            try {
                res = await env.AITA_ACCOUNT_SERVICE.fetch(new Request(new URL('/v1/auth/exchange', env.AITA_ACCOUNT_ORIGIN), {
                    method: 'POST', headers: { 'content-type': 'application/json' }, redirect: 'manual',
                    body: JSON.stringify({ code, code_verifier: verifier }), signal: AbortSignal.timeout(12_000),
                }));
            } catch {
                throw new HttpError(502, '暂时无法连接 aita 账号服务，请重新登录。');
            }
            if (!res.ok) {
                if (res.status < 400 || res.status >= 500) throw new HttpError(502, 'aita 账号服务暂不可用，请重新登录。');
                throw new HttpError(401, '登录已过期，请重新登录。');
            }
            const session = await res.json<{ access_token?: string }>();
            if (!session.access_token || !opaque.test(session.access_token)) throw new HttpError(401, '登录无效。');
            const loginRequest = new Request(url, { headers: { cookie: sessionName + '=' + session.access_token } });
            await requireStudioIdentity(loginRequest, env);
            return redirect('/', [
                setCookie(pendingName, '', 0), setCookie(sessionName, session.access_token, 86400),
            ]);
        }
        if (
            /^\/(?:css|scripts)\/aita-(?:tavernforge(?:[\w-]*)|regex-preview)\.(?:css|js)$/u.test(url.pathname) ||
            url.pathname.startsWith('/vendor/aita-tavernforge/') ||
            url.pathname === '/img/aita-wordmark.svg'
        ) return env.ASSETS.fetch(request);
    }
    if (!['GET', 'HEAD'].includes(request.method) && request.headers.get('origin') !== url.origin) {
        throw new HttpError(403, '请求来源无效。');
    }
    if (request.method === 'POST' && url.pathname === '/aita/auth/session') {
        const token = /^Bearer ([A-Za-z0-9_-]{43})$/u.exec(request.headers.get('authorization') ?? '')?.[1];
        if (!token) throw new HttpError(401, '请先登录 aita');
        const login = new Request(new URL('/', url), { headers: { cookie: sessionName + '=' + token } });
        await requireStudioIdentity(login, env);
        return new Response(null, {status:204, headers:{'set-cookie':setCookie(sessionName,token,86400),'cache-control':'no-store'}});
    }
    if (request.method === 'POST' && url.pathname === '/aita/auth/sign-out') {
        const token = cookie(request, sessionName);
        if (token && opaque.test(token) && env.AITA_ACCOUNTS) {
            await env.AITA_ACCOUNTS.prepare('DELETE FROM sessions WHERE id = ?').bind(await aitaSessionDigest(token)).run();
        }
        return redirect('/aita/auth/sign-in', [setCookie(sessionName, '', 0), setCookie(pendingName, '', 0)]);
    }
    return undefined;
}
