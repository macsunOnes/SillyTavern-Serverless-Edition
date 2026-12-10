import { WorkerEntrypoint } from 'cloudflare:workers';
import { HttpError, json, withSecurityHeaders } from './http';
import { Router } from './router';
import { requireAccess, verifyAccessJwt } from './security/access';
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
import { registerStoryRoutes } from './routes/story';
import { registerSystemRoutes } from './routes/system';
import { registerVectorRoutes } from './routes/vectors';
export { MaintenanceWorkflow } from './workflows/maintenance';

const router = new Router();
registerSystemRoutes(router);
registerAssetRoutes(router);
registerBackupRoutes(router);
registerStateRoutes(router);
registerCharacterRoutes(router);
registerStoryRoutes(router);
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

const storyGateway = new Router();
registerStoryRoutes(storyGateway);

// Only the aita Worker binds this named entrypoint. The public endpoint still verifies Access.
export class AitaStories extends WorkerEntrypoint<Env> {
    override async fetch(request: Request): Promise<Response> {
        return serveAitaStory(request, this.env, this.ctx);
    }
}

export async function serveAitaStory(request: Request, env: Env, execution: ExecutionContext): Promise<Response> {
    try {
        if (request.method !== 'POST') throw new HttpError(405, 'Method not allowed');
        const account = request.headers.get('x-aita-account-id') ?? '';
        if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/u.test(account)) throw new HttpError(401, 'Sign in to aita');
        const url = new URL(request.url);
        const db = env.DB.withSession('first-primary');
        if (url.pathname === '/api/liveavatar/story/migrate') {
            const proof = request.headers.get('x-aita-legacy-proof');
            if (!proof || proof.length > 8192) throw new HttpError(400, 'Missing story migration proof');
            const legacy = await verifyAccessJwt(proof, {
                issuer: env.ACCESS_TEAM_DOMAIN, audience: env.ACCESS_AUD,
            });
            const linked = await db.prepare(`
                INSERT INTO aita_story_owners (account_id, legacy_owner) VALUES (?, ?)
                ON CONFLICT DO NOTHING RETURNING legacy_owner
            `).bind(account, legacy.diagnosticId).first();
            const current = linked ?? await db.prepare(
                'SELECT legacy_owner FROM aita_story_owners WHERE account_id = ?',
            ).bind(account).first();
            if (current?.legacy_owner !== legacy.diagnosticId) throw new HttpError(409, 'Story identity is already linked');
            return json({ linked: true });
        }
        const link = await db.prepare('SELECT legacy_owner FROM aita_story_owners WHERE account_id = ?')
            .bind(account).first<{ legacy_owner: string }>();
        const identity = {
            subject: account, diagnosticId: `aita:${account}`,
            ...(link ? { legacyStoryOwner: link.legacy_owner } : {}), expiresAt: 0,
        };
        return await storyGateway.dispatch({ request, env: env, execution, url, identity })
            ?? json({ error: 'Not found' }, { status: 404 });
    } catch (error) {
        return errorResponse(error);
    }
}
