import { json, withSecurityHeaders } from './http';
import { Router } from './router';
import { registerAitaContentRoutes } from './routes/aita-content';
import { serveAitaStory, AitaStories } from './aita-story';

export { AitaStories };

interface PreviewEnv extends Env {
    AITA_PREVIEW_ADMIN_PASSWORD?: string;
    AITA_PREVIEW_STORY_TOKEN?: string;
}

const admin = new Router();
registerAitaContentRoutes(admin);
const testAccount = '88395dea-5970-46ab-a339-dda214c0cb0e';
const encoder = new TextEncoder();

async function matches(value: string, expected: string | undefined): Promise<boolean> {
    if (!expected || !value || value.length > 512) return false;
    const [left, right] = await Promise.all([
        crypto.subtle.digest('SHA-256', encoder.encode(value)),
        crypto.subtle.digest('SHA-256', encoder.encode(expected)),
    ]);
    const first = new Uint8Array(left), second = new Uint8Array(right);
    let difference = 0;
    for (let index = 0; index < first.length; index++) difference |= first[index]! ^ second[index]!;
    return difference === 0;
}

function operatorPassword(request: Request) {
    const header = request.headers.get('authorization') ?? '';
    if (!header.startsWith('Basic ') || header.length > 512) return '';
    try {
        const decoded = atob(header.slice(6));
        return decoded.startsWith('operator:') ? decoded.slice(9) : '';
    } catch { return ''; }
}

export default {
    async fetch(request, env, execution) {
        const url = new URL(request.url);
        if (url.pathname.startsWith('/api/liveavatar/story/')) {
            // A single isolated QA identity can exercise the app contract on this preview deployment.
            const token = request.headers.get('authorization') ?? '';
            if (!await matches(token, env.AITA_PREVIEW_STORY_TOKEN && 'Bearer ' + env.AITA_PREVIEW_STORY_TOKEN)) {
                return json({ error: '联测凭据无效。' }, { status: 401 });
            }
            const authenticated = new Request(request);
            authenticated.headers.set('x-aita-account-id', testAccount);
            authenticated.headers.delete('authorization');
            return serveAitaStory(authenticated, env, execution);
        }
        if (!await matches(operatorPassword(request), env.AITA_PREVIEW_ADMIN_PASSWORD)) {
            return json({ error: '请登录 aita 角色管理联测站。' }, { status: 401,
                headers: { 'www-authenticate': 'Basic realm="aita staging", charset="UTF-8"' } });
        }
        if (!['GET', 'HEAD'].includes(request.method) && request.headers.get('origin') !== url.origin) {
            return json({ error: '请求来源不匹配。' }, { status: 403 });
        }
        if (url.pathname === '/') return Response.redirect(new URL('/aita/characters', url), 302);
        try {
            const response = await admin.dispatch({
                request, env: { ...env, AITA_CONTENT_PUBLISHERS: 'operator' }, execution, url,
                identity: { subject: 'operator', diagnosticId: 'staging-operator', expiresAt: 0 },
            });
            if (response) return withSecurityHeaders(response);
            if (url.pathname.startsWith('/api/')) return json({ error: '未找到接口。' }, { status: 404 });
            return withSecurityHeaders(await env.ASSETS.fetch(request));
        } catch (error) {
            if (error instanceof Error && 'status' in error && typeof error.status === 'number') {
                return json({ error: error.message }, { status: error.status });
            }
            console.error('aita content preview error', { name: error instanceof Error ? error.name : 'UnknownError' });
            return json({ error: '联测服务暂时无法处理请求。' }, { status: 500 });
        }
    },
} satisfies ExportedHandler<PreviewEnv>;
