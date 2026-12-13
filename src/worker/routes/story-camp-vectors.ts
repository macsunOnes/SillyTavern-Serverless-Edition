import type { StoryBlock } from './story-format';
import { embedTexts } from './vectors';

type Audience = 'public' | 'private';
type Scope = { owner: string; session: string };
export function campVectorsEnabled(env: Env) {
    return (env as Env & { AITA_CAMP_VECTORS?: string }).AITA_CAMP_VECTORS === '1';
}

// Forks get new session IDs. Do not search a parent whose history can change.
async function namespaceFor(scope: Scope, audience: Audience) {
    const bytes = new TextEncoder().encode(JSON.stringify(['camp-v1', scope.owner, scope.session, audience]));
    const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
    return 'camp-' + Array.from(digest.slice(0, 16), n => n.toString(16).padStart(2, '0')).join('');
}

type Turn = { scope: Scope; sequence: number; audience: Audience; input: string; blocks: StoryBlock[] };

// One mutation per scheduled batch. Each item retains its own namespace.
async function indexBatch(env: Env, turns: Turn[]) {
    const prepared = await Promise.all(turns.map(async ({ scope, sequence, audience, input, blocks }) => {
        const namespace = await namespaceFor(scope, audience);
        const spoken = blocks.filter(b => b.speaker).map(b => b.speaker + '：' + b.text).join('\n');
        const text = (input.slice(0, 800) + '\n' + spoken.slice(0, 800)).trim();
        return { id: namespace + '-' + sequence, namespace, text };
    }));
    const vectors = await embedTexts(env, prepared.map(row => row.text), AbortSignal.timeout(8000));
    await env.VECTOR_INDEX.upsert(prepared.map(({ id, namespace }, i) => ({ id, namespace, values: vectors[i]! })));
}

export async function recallCampTurns(env: Env, scope: Scope, alone: boolean, input: string): Promise<number[]> {
    if (!campVectorsEnabled(env)) return [];
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const hits: { sequence: number; score: number }[] = [];
    const search = async () => {
        const [values] = await embedTexts(env, [input.slice(0, 800)], controller.signal);
        const audiences: Audience[] = alone ? ['public', 'private'] : ['public'];
        const responses = await Promise.allSettled(audiences.map(async audience => {
            const namespace = await namespaceFor(scope, audience);
            const { matches } = await env.VECTOR_INDEX.query(values!, { namespace, topK: 16, returnValues: false });
            for (const { id, score } of matches) {
                const suffix = id.slice(namespace.length + 1);
                if (!id.startsWith(namespace + '-') || !/^[1-9]\d{0,9}$/u.test(suffix) || !(score >= 0.48)) continue;
                hits.push({ sequence: Number(suffix), score });
            }
        }));
        if (responses.some(r => r.status === 'rejected')) console.warn('camp.vector.scope_failed');
    };
    try {
        await Promise.race([search(), new Promise<void>(resolve => {
            timer = setTimeout(() => {
                console.warn('camp.vector.timeout');
                controller.abort();
                resolve();
            }, 2500);
        })]);
    } catch {
        console.warn('camp.vector.read_failed');
    } finally {
        clearTimeout(timer);
    }
    // A slow or unavailable namespace must not discard already returned authorized hits.
    return hits.sort((a, b) => b.score - a.score).map(hit => hit.sequence);
}

type Job = { session_id: string; sequence: number; audience: Audience; owner: string; indexed: number };

// A lease prevents a late upload from racing cleanup. An interrupted job can be
// reclaimed. Repeating either mutation uses exactly the same scoped vector ID.
export async function processCampJobs(env: Env, target?: { session: string; sequence: number }) {
    if (!campVectorsEnabled(env)) return;
    const now = Date.now();
    const lease = crypto.randomUUID();
    const selection = target ? 'session_id=?4 AND sequence=?5'
        : 'rowid IN (SELECT rowid FROM aita_camp_vector_jobs WHERE due<=?3 ORDER BY due LIMIT 8)';
    const { results } = await env.DB.prepare(`UPDATE aita_camp_vector_jobs SET lease=?1,due=?2
        WHERE due<=?3 AND ${selection}
        RETURNING session_id,sequence,owner,audience,indexed`)
        .bind(lease, now + 120000, now, ...(target ? [target.session, target.sequence] : [])).all<Job>();
    if (!results.length) return;
    const condition = 'session_id=? AND sequence=? AND lease=?';
    const key = (job: Job) => [job.session_id, job.sequence, lease];
    const rows = await env.DB.batch<{ choice: string; blocks: string; expires_at: number }>(results.map(job =>
        env.DB.prepare(`SELECT t.choice,json_extract(t.turn_json,'$.blocks') blocks,s.expires_at
            FROM liveavatar_story_transcript t JOIN liveavatar_story_turns s ON s.id=t.session_id
            WHERE t.session_id=? AND t.sequence=? AND s.owner=? AND json_extract(t.turn_json,'$.camp.audience')=?
            AND (s.expires_at=0 OR s.expires_at>?)`)
            .bind(job.session_id, job.sequence, job.owner, job.audience, now)));
    const pending: Turn[] = [];
    const removals: string[] = [];
    const statements: D1PreparedStatement[] = [];
    const retry = (job: Job) => env.DB.prepare('UPDATE aita_camp_vector_jobs SET lease=NULL,due=? WHERE ' + condition)
        .bind(now + 60000, ...key(job));
    for (const [i, job] of results.entries()) {
        const row = rows[i]?.results[0];
        const scope = { owner: job.owner, session: job.session_id };
        if (!row) {
            removals.push((await namespaceFor(scope, job.audience)) + '-' + job.sequence);
            statements.push(env.DB.prepare('DELETE FROM aita_camp_vector_jobs WHERE ' + condition).bind(...key(job)));
            continue;
        }
        if (!job.indexed) {
            const blocks = JSON.parse(row.blocks) as StoryBlock[];
            if (!Array.isArray(blocks) || !blocks.every(b => b && typeof b.text === 'string')) {
                statements.push(retry(job));
                continue;
            }
            pending.push({ scope, sequence: job.sequence, audience: job.audience, input: row.choice ?? '', blocks });
        }
        const due = Math.min(row.expires_at || Number.MAX_SAFE_INTEGER, now + 86400000);
        statements.push(env.DB.prepare(`UPDATE aita_camp_vector_jobs SET lease=NULL,indexed=1,due=CASE
            WHEN EXISTS(SELECT 1 FROM liveavatar_story_transcript WHERE session_id=? AND sequence=?)
            THEN ? ELSE 0 END WHERE ` + condition).bind(job.session_id, job.sequence, due, ...key(job)));
    }
    try {
        if (removals.length) await env.VECTOR_INDEX.deleteByIds(removals);
        if (pending.length) await indexBatch(env, pending);
        await env.DB.batch(statements);
    } catch {
        console.warn('camp.vector.retry');
        await env.DB.batch(results.map(retry));
    }
}
