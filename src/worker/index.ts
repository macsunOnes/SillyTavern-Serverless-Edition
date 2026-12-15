import { privateWorlds, scopedBucket } from './security/studio-scope';
import { processMemory } from './routes/story-memory';
import { processCampJobs } from './routes/story-camp-vectors';
import { HttpError, json, withSecurityHeaders } from './http';
import { Router } from './router';
import { requireAitaStoryAccount } from './security/aita-account';
import { studioResponse, requireStudioIdentity, studioDataPath } from './security/aita-studio';
import { requireAccess } from './security/access';
import { optionsResponse, validateRequestBoundary } from './security/request';
import { registerCharacterRoutes } from './routes/characters';
import { registerAssetRoutes } from './routes/assets';
import { registerBackupRoutes } from './routes/backups';
import { registerChatRoutes } from './routes/chats';
import { registerAiRoutes } from './routes/ai';
import { registerExtensionRoutes } from './routes/extensions';
import { registerJobRoutes } from './routes/jobs';
import { registerMediaRoutes } from './routes/media';
import { registerSpriteRoutes } from './routes/sprites';
import { registerStateRoutes } from './routes/state';
import { registerAitaContentRoutes } from './routes/aita-content';
import { registerStoryRoutes } from './routes/story';
import { registerSystemRoutes } from './routes/system';
import { registerVectorRoutes } from './routes/vectors';
export { MaintenanceWorkflow } from './workflows/maintenance';

const router = new Router();
const accountStories = new Router();
registerStoryRoutes(accountStories, '/v1/story');
registerSystemRoutes(router);
registerAssetRoutes(router);
registerBackupRoutes(router);
registerStateRoutes(router);
registerCharacterRoutes(router);
registerStoryRoutes(router);
registerAitaContentRoutes(router);
registerChatRoutes(router);
registerExtensionRoutes(router);
registerAiRoutes(router);
registerJobRoutes(router);
registerMediaRoutes(router);
registerSpriteRoutes(router);
registerVectorRoutes(router);

export function registeredRoutes(): ReadonlyArray<{ method: string; pattern: string }> {
    return router.registrations();
}

function errorResponse(error: unknown): Response {
    if (error instanceof HttpError) {
        return json({ error: error.expose ? error.message : 'Internal server error' }, { status: error.status });
    }
    console.error('Unhandled Worker error', {
        name: error instanceof Error ? error.name : 'UnknownError',
    });
    return json({ error: 'Internal server error' }, { status: 500 });
}

function aitaManagementPath(path: string): boolean {
    return path === '/api/aita-content' || path.startsWith('/api/aita-content/') ||
        path === '/aita/characters' || path.startsWith('/aita/characters/') ||
        path === '/aita-characters.html' || path === '/aita-tavernforge.html';
}

function mayFallBackToAssets(request: Request): boolean {
    if (request.method !== 'GET' && request.method !== 'HEAD') return false;
    return !new URL(request.url).pathname.startsWith('/api/');
}

export default {
    async scheduled(_event, env) {
        if (env.AITA_STORY_DATA) {
            const story = { ...env, DB: env.AITA_STORY_DATA };
            await Promise.all([processCampJobs(story), processMemory(story)]);
        }
    },
    async fetch(request, env, execution): Promise<Response> {
        const url = new URL(request.url);
        let origin: string | undefined;
        try {
            if (env.AITA_ST_WEB_DISABLED === 'true' && url.origin === env.AITA_STORY_ORIGIN &&
                ['/', '/index', '/index.html'].includes(url.pathname)) {
                return withSecurityHeaders(new Response(null, { status: 404, headers: { 'cache-control': 'no-store' } }));
            }
            if (url.pathname.startsWith('/v1/story/')) {
                const studio = url.origin === env.AITA_WORKBENCH_ORIGIN;
                const studioRead = request.method === 'GET' && (
                    /^\/v1\/story\/(?:portrait|voice|node-video)\/[^/]+\/[^/]+$/u.test(url.pathname)
                    || /^\/v1\/story\/(?:work-media|opening-video|opening-image|scene-video)\/[^/]+\/[^/]+\/[^/]+$/u.test(url.pathname));
                const studioPost = request.method === 'POST' &&
                    ['/v1/story/characters', '/v1/story/start', '/v1/story/list', '/v1/story/fork', '/v1/story/resume', '/v1/story/say', '/v1/story/suggestions', '/v1/story/transcribe', '/v1/story/voice/manifest'].includes(url.pathname);
                let identity;
                if (studio) {
                    await studioResponse(request, url, env);
                    if (!studioRead && !studioPost) throw new HttpError(404, 'Not found');
                    identity = await requireStudioIdentity(request, env);
                    if (identity.studioScope) {
                        if (url.pathname === '/v1/story/characters') return withSecurityHeaders(json({characters:[]}));
                        throw new HttpError(404, 'Not found');
                    }
                } else {
                    const account = await requireAitaStoryAccount(request, env);
                    identity = { subject: account, diagnosticId: `aita:${account}`, expiresAt: 0 };
                }
                const storyEnv = {
                    ...env,
                    DB: env.AITA_STORY_DATA ?? env.DB,
                    ...(env.AITA_CONTENT ? { STORY_CATALOG: env.AITA_CONTENT } : {}),
                    BUCKET: env.AITA_CONTENT_MEDIA ?? env.BUCKET,
                };
                const response = await accountStories.dispatch({ request, env: storyEnv, execution, url, identity });
                return withSecurityHeaders(response ?? json({ error: 'Not found' }, { status: 404 }));
            }
            if (env.AITA_WORKBENCH_ORIGIN && url.origin === env.AITA_WORKBENCH_ORIGIN) {
                const entry = await studioResponse(request, url, env);
                if (entry) return withSecurityHeaders(entry);
                const page = request.method === 'GET' && url.pathname === '/';
                const identity = await requireStudioIdentity(request, env).catch(error => {
                    if (page && error instanceof HttpError && error.status === 401) return null;
                    throw error;
                });
                if (!identity) return withSecurityHeaders(new Response(null, {
                    status: 303, headers: { location: '/aita/auth/sign-in', 'cache-control': 'no-store' },
                }));
                if (page) url.pathname = '/aita/characters';
                if (request.method === 'GET' && url.pathname === '/api/aita-content/session') {
                    return withSecurityHeaders(json({ email: identity.email,
                        role: 'creator', permissions: identity.permissions }, {
                        headers: { 'cache-control': 'no-store' },
                    }));
                }
                if (!studioDataPath(url.pathname)) throw new HttpError(404, 'Not found');
                if (identity.studioScope && url.pathname.startsWith('/api/worldinfo/'))
                    return withSecurityHeaders(await privateWorlds(request, env, identity.studioScope));
                const routeEnv = aitaManagementPath(url.pathname)
                    ? { ...env, DB: env.AITA_CONTENT ?? env.DB, BUCKET: env.AITA_CONTENT_MEDIA ?? env.BUCKET }
                    : env;
                if (identity.studioScope) routeEnv.BUCKET = scopedBucket(routeEnv.BUCKET, identity.studioScope);
                const response = await router.dispatch({ request, env: routeEnv, execution, url, identity });
                return withSecurityHeaders(response ?? json({ error: 'Not found' }, { status: 404 }));
            }
            if (request.method === 'OPTIONS') return optionsResponse(request, env);
            origin = validateRequestBoundary(request, env);
            const identity = await requireAccess(request, env);
            const routeEnv = aitaManagementPath(url.pathname)
                ? { ...env, DB: env.AITA_CONTENT ?? env.DB, BUCKET: env.AITA_CONTENT_MEDIA ?? env.BUCKET }
                : url.pathname.startsWith('/api/liveavatar/story/') && env.AITA_CONTENT
                    ? { ...env, STORY_CATALOG: env.AITA_CONTENT, BUCKET: env.AITA_CONTENT_MEDIA ?? env.BUCKET }
                    : env;
            const response = await router.dispatch({ request, env: routeEnv, execution, url, identity });
            if (response) return withSecurityHeaders(response, origin);
            if (mayFallBackToAssets(request)) return withSecurityHeaders(await env.ASSETS.fetch(request));
            return withSecurityHeaders(json({ error: 'Not found' }, { status: 404 }), origin);
        } catch (error) {
            return withSecurityHeaders(errorResponse(error), origin);
        }
    },
} satisfies ExportedHandler<Env>;
