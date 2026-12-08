import { applyD1Migrations, createExecutionContext, env, waitOnExecutionContext } from 'cloudflare:test';
import { beforeAll, expect, it, vi } from 'vitest';
import schema from '../../migrations/0001_single_instance.sql?raw';
import historySchema from '../../migrations/0003_liveavatar_story_history.sql?raw';
import storySchema from '../../migrations/0002_liveavatar_story.sql?raw';
import worker from '../../src/worker/index';
import { putState } from '../../src/worker/storage/state';

const opening = '<场景>小院|夜|静</场景>\n苏清漪：「师弟，进来吧。」\n<状态>30|平静|来得正好</状态>\n<选项>进屋|留在门口|向她问好</选项>';
const reply = '<场景>小院|深夜|灯火暖</场景>\n苏清漪：「赵乾炼气圆满。」\n<状态>31|平静|他记得赵乾</状态>\n<选项>问她原因|请她指点|暂时离开</选项>';

beforeAll(async () => {
    await applyD1Migrations(env.DB, [['0001_single_instance.sql', schema], ['0002_liveavatar_story.sql', storySchema], ['0003_liveavatar_story_history.sql', historySchema]].map(([name, sql]) => ({
        name: name!, queries: sql!.split(';').map(query => query.trim()).filter(Boolean),
    })));
    await putState(env, 'character', '苏清漪.png', {
        data: { name: '苏清漪', first_mes: opening, extensions: { world: 'story-test-world' } },
    });
    await putState(env, 'world', 'story-test-world', {
        entries: { '0': { key: ['赵乾'], content: '赵乾的修为是炼气圆满。' } },
    });
    await env.DB.prepare(`INSERT INTO ai_capability_profiles
        (capability, model_id, enabled, declarations_json, updated_at) VALUES ('chat', 'test-model', 1, '{}', 0)`).run();
});

it('loads the card, streams the next turn, and commits options to the same session', async () => {
    const run = vi.fn().mockImplementation(() => Promise.resolve(new Response(
        `data: ${JSON.stringify({ choices: [{ delta: { content: reply } }] })}\n\ndata: [DONE]\n\n`,
        { headers: { 'Content-Type': 'text/event-stream' } },
    )));
    const bindings = { ...env, AI: { run } as unknown as Ai };
    const send = (action: string, payload: object) => {
        const task = createExecutionContext();
        const response = worker.fetch(new Request(`https://sillytavern.test/api/liveavatar/story/${action}`, {
            method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
        }) as Parameters<typeof worker.fetch>[0], bindings, task);
        return { response, task };
    };

    const start = send('start', {});
    const startResponse = await start.response;
    expect(startResponse.status).toBe(200);
    const { session } = await startResponse.json<{ session: string }>();
    await waitOnExecutionContext(start.task);

    const say = send('say', { session, text: '赵乾现在是什么修为？' });
    const sayResponse = await say.response;
    expect(sayResponse.headers.get('content-type')).toContain('application/x-ndjson');
    const events = (await sayResponse.text()).trim().split('\n').map(line => JSON.parse(line));
    await waitOnExecutionContext(say.task);
    expect(events.at(-1)).toMatchObject({ type: 'final', session, turn: { options: ['问她原因', '请她指点', '暂时离开'] } });
    expect(run.mock.calls[0]?.[1].messages[0].content).toContain('赵乾的修为是炼气圆满。');

    const created = send('start', {});
    const second = await (await created.response).json<{ session: string }>();
    expect(second.session).not.toBe(session);
    const list = send('list', {});
    const summary = await (await list.response).json<{ sessions: { session: string; title: string }[] }>();
    expect(summary.sessions).toEqual(expect.arrayContaining([expect.objectContaining({ session, title: '赵乾现在是什么修为？' }),
        expect.objectContaining({ session: second.session, title: '' })]));
    const resume = send('resume', { session });
    const restored = await (await resume.response).json();
    expect(restored).toMatchObject({ session, history: [{ choice: null }, { choice: '赵乾现在是什么修为？' }],
        options: ['问她原因', '请她指点', '暂时离开'] });

    const stale = send('choose', { session, choice: '进屋' });
    expect((await stale.response).status).toBe(400);
});
