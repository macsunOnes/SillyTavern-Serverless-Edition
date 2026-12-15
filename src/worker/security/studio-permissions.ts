type Grants = {studio_login:boolean; skill_upload:boolean; skill_update:boolean};

export async function grants(env: Env, account: string) {
    const row = await env.AITA_CONTENT?.prepare(
        "SELECT studio_login,skill_upload,skill_update,legacy_owner,display_email FROM studio_permissions WHERE account_id=? AND user_type='creator'"
    ).bind(account).first<{studio_login:number; skill_upload:number; skill_update:number; legacy_owner:number; display_email:string|null}>();
    return {
        permissions:{ studio_login:row?.studio_login===1, skill_upload:row?.skill_upload===1, skill_update:row?.skill_update===1 },
        legacy:row?.legacy_owner===1, email:row?.display_email || account,
    };
}

// Skill uploads store files. Editing shared content always requires skill_update.
export function permits(method: string, path: string, g: Grants, skill: boolean) {
    const upload = skill ? g.skill_upload : g.studio_login;
    const edit = skill ? g.skill_update : g.studio_login;
    if (!upload && !edit) return false;
    if (method === 'GET' && path === '/api/aita-content/session') return true;
    if (method === 'POST' && /^\/api\/aita-content\/(source|cover|media\/[^/]+)$/.test(path)) return upload;
    if (!edit) return false;
    if (!skill && method === 'GET' && (path === '/' || path === '/aita/auth/callback')) return true;
    if (!skill && /^\/api\/aita-content\/[a-z0-9-]+\/(draft-stories|plot-layout)(\/|$)/.test(path))
        return ['GET','PUT','POST'].includes(method);
    if (!skill && path.startsWith('/v1/story/')) return true;
    if (method === 'GET') return path === '/api/aita-content' ||
        /^\/api\/aita-content\/(choices|objectives|work-info|[a-z0-9-]+\/draft|(?:cover|media)\/.+)$/.test(path);
    if (method === 'POST' && /^\/api\/(worldinfo\/(get|list|edit)|aita-content\/(preview|presets\/validate))$/.test(path)) return true;
    if (method === 'PUT' && /^\/api\/aita-content\/(objectives|work-info|[a-z0-9-]+\/draft)$/.test(path)) return true;
    return !skill && method === 'POST' && ['/api/aita-content/voice','/api/aita-content/transcribe'].includes(path);
}
