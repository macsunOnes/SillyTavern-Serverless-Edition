// node cloudflare/scripts/sync-studio-reader.mjs /path/to/aita/web/client
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';

const cwd = resolve(process.argv[2] ?? '../aita/web/client');
const revision = 'fa0bb82a70b6145f6d3d6e34cebfe9849b08d566';
const { build } = createRequire(resolve(cwd, 'package.json'))('esbuild');
const source = file => execFileSync('git', ['show', revision + ':web/client/src/' + file], { cwd, encoding: 'utf8' });
const banner = '/* H5 Reader ' + revision + ' · sync-studio-reader.mjs */';
function adapt(code, match, replacement) {
    if (code.split(match).length !== 2) throw Error('Check H5 integration boundary: ' + match);
    return code.replace(match, replacement);
}
const result = await build({
    stdin: { contents: `
        import {createRoot} from 'react-dom/client'
        import Reader from './Reader'
        const root = createRoot(document.getElementById('root'))
        window.mountReader = props => root.render(<Reader {...props}/>)
        window.addEventListener('pagehide', () => root.unmount(), {once:true})
    `, resolveDir: cwd, loader: 'tsx' },
    bundle: true, jsx: 'automatic', write: false, minify: true, banner: {js: banner},
    define: {'process.env.NODE_ENV':'"production"'},
    plugins: [{name: 'studio-reader', setup(api) {
        api.onResolve({filter:/^\.\//}, args => {
            if (args.namespace === 'h5' || args.importer === '<stdin>') return {path: args.path.slice(2), namespace:'h5'};
        });
        api.onLoad({filter:/.*/, namespace:'h5'}, ({path}) => {
            if (path === 'scene.css?inline') return {contents: source('scene.css'), loader:'text'};
            const ext = ['story','voice','progress','host'].includes(path) ? 'ts' : 'tsx';
            let contents = source(path + '.' + ext);
            // Route only the Reader transport and Studio-controlled asset references.
            if (path === 'Reader') {
                contents = adapt(contents, "const [draft, setDraft] = useState(''),",
                    "const [draft, setDraft] = useState(window.readerBridge.draft),");
                contents = adapt(contents, 'const [voice, enable] = useState(false)',
                    'const [voice, enable] = useState(window.readerBridge.voice)\n  useEffect(() => window.readerBridge.remember(draft, voice), [draft, voice])');
            }
            if (path === 'story') {
                contents = adapt(contents, 'export function openingImage(h: Hero, o: Opening) {',
                    'export function openingImage(h: Hero, o: Opening) { if (!h.release_id) return media(o.image_path);');
                contents = adapt(contents, "fetch('/v1/story/' + path, {", "window.readerBridge.post(path, body, {");
                contents = adapt(contents, 'export function media(path?: string) {',
                    'export function media(path?: string) { if (path && window.readerBridge.assets.has(path)) return path;');
            }
            if (path === 'progress') contents = adapt(contents, "'/v1/story/node-video/' + session + '/' + node.id", 'window.readerBridge.nodeVideo(node.id)');
            return {contents, loader:ext, resolveDir:cwd};
        });
    }}],
});
writeFileSync('public/scripts/aita-tavernforge-reader.js', result.outputFiles[0].contents);
// Reader embeds scene.css. The home page stylesheet would turn pagination into a fixed tab bar.
