import { WorkerEntrypoint } from 'cloudflare:workers';
import { HttpError, json } from './http';
import { Router } from './router';
import { registerStoryRoutes } from './routes/story';

export default {
    fetch() { return new Response(null, { status: 404 }); },
} satisfies ExportedHandler<Env>;

const storyGateway = new Router();
registerStoryRoutes(storyGateway);

// The account Worker binds this entrypoint after authenticating the app session.
export class AitaStories extends WorkerEntrypoint<Env> {
    override async fetch(request: Request): Promise<Response> {
        return serveAitaStory(request, this.env, this.ctx);
    }
}

export async function serveAitaStory(request: Request, env: Env, execution: ExecutionContext): Promise<Response> {
    try {
        const url = new URL(request.url);
        const portrait = request.method === 'GET' && url.pathname.startsWith('/api/liveavatar/story/portrait/');
        if (request.method !== 'POST' && !portrait) throw new HttpError(405, 'Method not allowed');
        const account = request.headers.get('x-aita-account-id') ?? '';
        if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/u.test(account)) throw new HttpError(401, 'Sign in to aita');
        const identity = { subject: account, diagnosticId: `aita:${account}`, expiresAt: 0 };
        return await storyGateway.dispatch({ request, env: env, execution, url, identity })
            ?? json({ error: 'Not found' }, { status: 404 });
    } catch (error) {
        if (error instanceof HttpError) return json({ error: error.expose ? error.message : 'Internal server error' }, { status: error.status });
        console.error('Unhandled story Worker error', { name: error instanceof Error ? error.name : 'UnknownError' });
        return json({ error: 'Internal server error' }, { status: 500 });
    }
}
