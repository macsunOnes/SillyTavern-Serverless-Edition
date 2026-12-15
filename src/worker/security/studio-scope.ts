import { HttpError, json, maxJsonBytes, readJson, safeName } from '../http';

// The original single-admin namespace stays in place. Private IDs use a separator
// that is invalid in public character IDs. Only the server chooses the prefix.
export function scopedBucket(bucket: R2Bucket, scope: string): R2Bucket {
    const prefix = 'studio/' + scope + '/';
    return {
        get: (key: string, options?: R2GetOptions) => bucket.get(prefix + key, options),
        head: (key: string) => bucket.head(prefix + key),
        put: (key: string, value: ArrayBuffer, options?: R2PutOptions) => bucket.put(prefix + key, value, options),
        async list(options: R2ListOptions = {}) {
            const q = prefix + (options.prefix ?? '');
            const result = await bucket.list({ ...options, prefix:q });
            return { ...result, objects: result.objects.filter(o => o.key.startsWith(q)).map(o =>
                ({ key:o.key.slice(prefix.length), customMetadata:o.customMetadata })) };
        },
    } as unknown as R2Bucket;
}

export async function privateWorlds(req: Request, env: Env, owner: string) {
    const db = env.AITA_CONTENT!;
    const path = new URL(req.url).pathname;
    if (path === '/api/worldinfo/list') {
        const rows = await db.prepare(`SELECT file_id, COALESCE(json_extract(data,'$.name'),file_id) AS name
            FROM studio_worlds WHERE owner=? ORDER BY file_id`).bind(owner).all();
        return json(rows.results);
    }
    const { name, data } = await readJson(req, maxJsonBytes(env));
    const key = safeName(name);
    if (path === '/api/worldinfo/get') {
        const row = await db.prepare('SELECT data FROM studio_worlds WHERE owner=? AND file_id=?')
            .bind(owner,key).first<{data:string}>();
        if (!row) throw new HttpError(404,'世界书不存在。');
        return json(JSON.parse(row.data));
    }
    if (path !== '/api/worldinfo/edit' || !data || typeof data !== 'object' || !('entries' in data))
        throw new HttpError(400,'世界书格式无效。');
    await db.prepare(`INSERT INTO studio_worlds(owner,file_id,data) VALUES(?,?,?)
        ON CONFLICT(owner,file_id) DO UPDATE SET data=excluded.data`).bind(owner,key,JSON.stringify(data)).run();
    return json({ok:true});
}
