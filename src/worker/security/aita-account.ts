import { HttpError } from '../http';

declare global {
    interface Env {
        AITA_ACCOUNTS?: D1Database;
        AITA_STORY_DATA?: D1Database;
        AITA_CONTENT?: D1Database;
        AITA_CONTENT_MEDIA?: R2Bucket;
        AITA_STORY_ORIGIN?: string;
        AITA_ST_WEB_DISABLED?: string;
    }
}

export async function requireAitaStoryAccount(request: Request, env: Env): Promise<string> {
    const origin = new URL(request.url);
    if (!env.AITA_STORY_ORIGIN || origin.origin !== env.AITA_STORY_ORIGIN ||
        request.headers.get('host') !== origin.host) {
        throw new HttpError(404, 'Not found');
    }
    const presentedOrigin = request.headers.get('origin');
    if (presentedOrigin && presentedOrigin !== origin.origin) {
        throw new HttpError(403, 'Request origin is not allowed');
    }
    const token = /^Bearer ([A-Za-z0-9_-]{43})$/u.exec(request.headers.get('authorization') ?? '')?.[1];
    return requireAitaAccountToken(token, env);
}

export async function requireAitaAccountToken(token: string | undefined, env: Env): Promise<string> {
    if (!token) throw new HttpError(401, 'Sign in to aita');
    if (!env.AITA_ACCOUNTS) throw new HttpError(503, 'Aita account service is not configured');

    const id = await aitaSessionDigest(token);
    const row = await env.AITA_ACCOUNTS.prepare(`
        SELECT a.id, a.issuer,
            EXISTS(SELECT 1 FROM linked_identities WHERE account_id = a.id) AS linked,
            EXISTS(SELECT 1 FROM contacts WHERE account_id = a.id AND channel = 'phone') AS phone
        FROM sessions s JOIN accounts a ON a.id = s.account_id
        WHERE s.id = ? AND s.expires_at > ?
    `).bind(id, Math.floor(Date.now() / 1000)).first<{
        id: string;
        issuer: string;
        linked: number;
        phone: number;
    }>();
    if (!row) throw new HttpError(401, 'Sign in to aita');
    if (row.issuer === 'liveavatar-installation' && !row.linked && !row.phone) {
        throw new HttpError(403, 'A registered aita account is required');
    }
    return row.id;
}

export async function aitaSessionDigest(token: string) {
    // The account service stores the unpadded base64url SHA-256 digest of the session token.
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token));
    return btoa(String.fromCharCode(...new Uint8Array(digest)))
        .replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/u, '');
}
