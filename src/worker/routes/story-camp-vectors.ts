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

// Called only after D1 commits. No transcript, internal thoughts or account IDs in metadata.
export async function indexCampTurn(env: Env, scope: Scope, sequence: number, audience: Audience,
    input: string, blocks: StoryBlock[]) {
    if (!campVectorsEnabled(env) || sequence < 1) return;
    const namespace = await namespaceFor(scope, audience);
    const spoken = blocks.filter(b => b.speaker).map(b => b.speaker + '：' + b.text).join('\n');
    const [values] = await embedTexts(env, [(input.slice(0, 800) + '\n' + spoken.slice(0, 800)).trim()],
        AbortSignal.timeout(8000));
    await env.VECTOR_INDEX.upsert([{ id: namespace + '-' + sequence, namespace, values: values! }]);
}

export async function recallCampTurns(env: Env, scope: Scope, alone: boolean, input: string): Promise<number[]> {
    if (!campVectorsEnabled(env)) return [];
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const search = async () => {
        const [values] = await embedTexts(env, [input.slice(0, 800)], controller.signal);
        const audiences: Audience[] = alone ? ['public', 'private'] : ['public'];
        const hits = await Promise.all(audiences.map(async audience => {
            const namespace = await namespaceFor(scope, audience);
            const { matches } = await env.VECTOR_INDEX.query(values!, { namespace, topK: 16, returnValues: false });
            return matches.flatMap(({ id, score }) => {
                const suffix = id.slice(namespace.length + 1);
                if (!id.startsWith(namespace + '-') || !/^[1-9]\d{0,9}$/u.test(suffix) || !(score >= 0.55)) return [];
                return [{ sequence: Number(suffix), score }];
            });
        }));
        return hits.flat().sort((a, b) => b.score - a.score).map(hit => hit.sequence);
    };
    try {
        return await Promise.race([search(), new Promise<number[]>(resolve => {
            timer = setTimeout(() => { controller.abort(); resolve([]); }, 1200);
        })]);
    } catch {
        console.warn('camp.vector.read_failed');
        return [];
    } finally {
        clearTimeout(timer);
    }
}
