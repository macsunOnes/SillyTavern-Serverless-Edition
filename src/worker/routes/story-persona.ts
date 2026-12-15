import { HttpError } from '../http';
import { storyPlayerName } from './story-format';

export type Persona = { id:string; name:string; description:string };
export type Casting = { character_id:string; opening_id:string; sha256:string; persona_ids:string[] };
type Outfit = {name:string;description:string;image:string;expression:string};
type StudioPersona = Persona & {title?:string;extensions?:{aita_media:{outfits:Outfit[]}}};
export type Roles = { personas?:StudioPersona[]; casting?:Casting[] };

export function cleanRoles(p:Roles):Roles {
    if (p.personas === undefined && p.casting === undefined) return {};
    const fail = ():never => { throw new HttpError(422,'请核对玩家身份、开场及关联。'); };
    const valid = (id:string) => typeof id === 'string' && /^[a-z0-9][a-z0-9-]{0,47}$/u.test(id);
    const ids = new Set<string>(), names = new Set<string>(), slots = new Set<string>();
    const {personas,casting} = p;
    if (!Array.isArray(personas) || !Array.isArray(casting) || personas.length>48 || casting.length>1024) return fail();
    return {personas:personas.map(v=>{
        if (!v || !valid(v.id) || ids.has(v.id) || !v.name || storyPlayerName(v.name)!==v.name ||
            names.has(v.name) || [...v.name].length>24 || /[{}]/u.test(v.name) ||
            typeof v.description!=='string' || v.description.length>1200) return fail();
        ids.add(v.id); names.add(v.name);
        const role:StudioPersona={id:v.id,name:v.name,description:v.description.trim()};
        if (v.title!==undefined) {
            if (typeof v.title!=='string' || v.title.length>80) return fail();
            role.title=v.title.trim();
        }
        if (v.extensions!==undefined) {
            const outfits=v.extensions?.aita_media?.outfits;
            if (!Array.isArray(outfits) || outfits.length<1 || outfits.length>10) return fail();
            const mediaId=(id:string)=>typeof id==='string' && (id==='' || /^[a-f0-9]{64}$/u.test(id));
            role.extensions={aita_media:{outfits:outfits.map(o=>{
                if (!o || typeof o.name!=='string' || o.name.length>20 ||
                    typeof o.description!=='string' || o.description.length>60 ||
                    !mediaId(o.image) || !mediaId(o.expression)) return fail();
                return {name:o.name.trim(),description:o.description.trim(),image:o.image,expression:o.expression};
            })}};
        }
        return role;
    }),casting:casting.map(b=>{
        if (!b || !valid(b.character_id) || typeof b.opening_id!=='string' || !/^(0|[1-9]\d{0,3})$/u.test(b.opening_id)
            || typeof b.sha256!=='string' || !/^[a-f0-9]{64}$/u.test(b.sha256) || !Array.isArray(b.persona_ids)
            || !b.persona_ids.length || new Set(b.persona_ids).size!==b.persona_ids.length || b.persona_ids.some(id=>!ids.has(id))) return fail();
        const slot=b.character_id+':'+b.opening_id;
        if (slots.has(slot)) return fail();
        slots.add(slot);
        return {character_id:b.character_id,opening_id:b.opening_id,sha256:b.sha256,persona_ids:b.persona_ids};
    })};
}

export async function openingDigest(raw:string) {
    const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(raw));
    return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
}

export async function optionsFor(page:Roles, character:string, opening:string, raw:string) {
    const slot=page.casting?.find(b=>b.character_id===character && b.opening_id===opening);
    if (!slot) return undefined;
    if (await openingDigest(raw)!==slot.sha256) return [];
    // Studio artwork and editing metadata stay out of public openings and chat snapshots.
    return (page.personas??[]).filter(p=>slot.persona_ids.includes(p.id))
        .map(({id,name,description})=>({id,name,description}));
}

export function choosePersona(options:Persona[]|undefined,id:unknown) {
    if (!options && id===undefined) return;
    if (!options?.length) throw new HttpError(409,'身份配置已变化，请重新选择开场。');
    const selected=id===undefined && options.length===1 ? options[0] : options.find(p=>p.id===id);
    if (!selected) throw new HttpError(422,'请选择此开场可用的玩家身份。');
    return selected;
}

export async function lockedPersona(db:D1Database,session:string,owner:string):Promise<Persona|undefined> {
    const row=await db.prepare(`SELECT json_extract(t.turn_json,'$.player_persona') AS snapshot
        FROM liveavatar_story_transcript t JOIN liveavatar_story_turns s ON s.id=t.session_id
        WHERE t.session_id=? AND t.sequence=0 AND s.owner=?`).bind(session,owner).first<{snapshot:string|null}>();
    return row?.snapshot ? JSON.parse(row.snapshot) : undefined;
}
