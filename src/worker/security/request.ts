import { HttpError } from '../http';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

type RequestBoundaryEnv = Pick<Env, 'APP_ORIGIN' | 'TEST_BYPASS_ACCESS'> & {
    APP_ORIGIN_ALIAS?: string;
};

function configuredOrigin(value: string): string {
    const origin = new URL(value);
    if (origin.protocol !== 'https:' || origin.origin !== value) {
        throw new Error('Application origin must be an HTTPS origin');
    }
    return origin.origin;
}

/** Local wrangler remaps custom-domain routes onto request.url and Host. The var must stay false in production. */
export function isTestBypassRequest(request: Request, env: Pick<Env, 'TEST_BYPASS_ACCESS'>): boolean {
    void request;
    return String(env.TEST_BYPASS_ACCESS) === 'true';
}

export function validateRequestBoundary(request: Request, env: RequestBoundaryEnv): string {
    const primary = configuredOrigin(env.APP_ORIGIN);
    if (isTestBypassRequest(request, env)) return primary;
    const alias = env.APP_ORIGIN_ALIAS ? configuredOrigin(env.APP_ORIGIN_ALIAS) : undefined;
    const actual = new URL(request.url);
    if ((actual.origin !== primary && actual.origin !== alias) || request.headers.get('host') !== actual.host) {
        throw new HttpError(403, 'Request host is not allowed');
    }

    const fetchSite = request.headers.get('sec-fetch-site');
    if (fetchSite && fetchSite !== 'same-origin' && fetchSite !== 'none') {
        throw new HttpError(403, 'Cross-site requests are not allowed');
    }
    if (SAFE_METHODS.has(request.method)) return actual.origin;

    const origin = request.headers.get('origin');
    if (origin !== actual.origin) throw new HttpError(403, 'Request origin is not allowed');
    const fetchMode = request.headers.get('sec-fetch-mode');
    if (fetchMode && fetchMode !== 'cors' && fetchMode !== 'same-origin' && fetchMode !== 'navigate') {
        throw new HttpError(403, 'Request mode is not allowed');
    }
    return actual.origin;
}

export function optionsResponse(request: Request, env: Env): Response {
    const origin = validateRequestBoundary(request, env);
    return new Response(null, {
        status: 204,
        headers: {
            'access-control-allow-origin': origin,
            'access-control-allow-methods': 'GET, HEAD, POST, PUT, PATCH, DELETE, OPTIONS',
            'access-control-allow-headers': 'content-type, if-match, if-none-match',
            'access-control-max-age': '600',
            'vary': 'Origin',
        },
    });
}
