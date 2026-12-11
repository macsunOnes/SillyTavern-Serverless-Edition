import { HttpError, json, withSecurityHeaders } from './http';
import { Router } from './router';
import { requireAitaStoryAccount } from './security/aita-account';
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

function mayFallBackToAssets(request: Request): boolean {
    if (request.method !== 'GET' && request.method !== 'HEAD') return false;
    return !new URL(request.url).pathname.startsWith('/api/');
}

export default {
    async fetch(request, env, execution): Promise<Response> {
        const url = new URL(request.url);
        let origin: string | undefined;
        try {
            if (url.pathname.startsWith('/v1/story/')) {
                const account = await requireAitaStoryAccount(request, env);
                const identity = { subject: account, diagnosticId: `aita:${account}`, expiresAt: 0 };
                const response = await accountStories.dispatch({ request, env, execution, url, identity });
                return withSecurityHeaders(response ?? json({ error: 'Not found' }, { status: 404 }));
            }
            if (request.method === 'OPTIONS') return optionsResponse(request, env);
            origin = validateRequestBoundary(request, env);
            const identity = await requireAccess(request, env);
            const response = await router.dispatch({ request, env, execution, url, identity });
            if (response) return withSecurityHeaders(response, origin);
            if (mayFallBackToAssets(request)) return withSecurityHeaders(await env.ASSETS.fetch(request));
            return withSecurityHeaders(json({ error: 'Not found' }, { status: 404 }), origin);
        } catch (error) {
            return withSecurityHeaders(errorResponse(error), origin);
        }
    },
} satisfies ExportedHandler<Env>;
