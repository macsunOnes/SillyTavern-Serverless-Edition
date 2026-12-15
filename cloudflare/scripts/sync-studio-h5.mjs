// node cloudflare/scripts/sync-studio-h5.mjs /path/to/aita/web/client
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';

const cwd = resolve(process.argv[2] ?? '../aita/web/client');
const revision = 'eb7eb175c4cc5410af7c565f68f5ae033a3398f4';
const { build } = createRequire(resolve(cwd, 'package.json'))('esbuild');
const source = file => execFileSync('git', ['show', revision + ':web/client/src/' + file], { cwd, encoding: 'utf8' });
const banner = '/* H5 Reader ' + revision + ' · sync-studio-h5.mjs */';
function adapt(code, match, replacement) {
    if (code.split(match).length !== 2) throw Error('Check H5 integration boundary: ' + match);
    return code.replace(match, replacement);
}

// Seed the Studio entry point. H5 owns the full navigation stack, including exitReader.
const main = source('main.tsx');
const entry = main.indexOf('const root = createRoot(');
if (entry < 0) throw Error('Review H5 startup boundary');
let app = main.slice(0, entry);
for (const [match, replacement] of [
    ["import '@fontsource-variable/noto-sans-sc'", ''],
    ['function App() {', 'function App({seed}) {'],
    ["useState<Page>('首页')", "useState<Page>(seed.story ? '阅读' : '作品详情')"],
    ['useState<Work[]>([])', 'useState<Work[]>(seed.works)'],
    ['useState<Work>()', 'useState<Work>(seed.work)'],
    ['useState<Hero>()', 'useState<Hero>(seed.actor)'],
    ['useState<Story>()', 'useState<Story>(seed.story)'],
    ["[readerName, setReaderName] = useState('')", '[readerName, setReaderName] = useState(seed.name)'],
    ["[accountName, setAccountName] = useState('')", '[accountName, setAccountName] = useState(seed.name)'],
    ['\n        begin={begin}', '\n        begin={(opening, hero) => seed.pick(hero.id ?? seed.actor.id, opening.id)}'],
    ['\n          begin={begin}', '\n          begin={opening => seed.pick(actor.id, opening.id)}'],
    ['const userName = userDraft ?? accountName', `useEffect(() => {
      setWork(seed.work)
      setWorks(seed.works)
      setActor(current => seed.work.cast.find(h => h.id === current?.id) || seed.actor)
    }, [seed.work])
    const userName = userDraft ?? accountName`],
    ['useRef<Page[]>([])', 'useRef<Page[]>(seed.history)'],
    ["fresh={back.current.at(-1) === '选择开场'}", 'fresh={seed.fresh}'],
    ["fetch('/v1/account',", "seed.account('/v1/account',"],
    ["fetch('/v1/account/profile',", "seed.account('/v1/account/profile',"],
]) app = adapt(app, match, replacement);
const bootstrap = readFileSync(new URL('./studio-h5-preview.tsx', import.meta.url), 'utf8');
const result = await build({
    stdin: { contents: app + '\n' + bootstrap, resolveDir: cwd, loader: 'tsx' },
    bundle: true, jsx: 'automatic', write: false, minify: true, banner: {js: banner},
    define: {'import.meta.env.PROD':'false', 'process.env.NODE_ENV':'"production"'},
    plugins: [{name: 'studio-reader', setup(api) {
        api.onResolve({filter:/^\.\//}, args => {
            if (args.namespace === 'h5' || args.importer === '<stdin>') return {path: args.path.slice(2), namespace:'h5'};
        });
        api.onLoad({filter:/.*/, namespace:'h5'}, ({path}) => {
            if (path === 'style.css?inline' || path === 'scene.css?inline') {
                // Vite inlines this import in H5. Resolve it from the same pinned revision here.
                const css = source(path.split('?')[0]);
                return {contents: adapt(css, "@import './brand.css';", source('brand.css')), loader:'text'};
            }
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
                contents = adapt(contents, "fetch('/v1/story/' + path, {", "window.studioPost(path, body, {");
                contents = adapt(contents, 'export function media(path?: string) {',
                    'export function media(path?: string) { if (path && window.readerBridge.assets.has(path)) return path;');
            }
            if (path === 'progress') contents = adapt(contents, "'/v1/story/node-video/' + session + '/' + node.id", 'window.readerBridge.nodeVideo(node.id)');
            return {contents, loader:ext, resolveDir:cwd};
        });
    }}],
});
writeFileSync('public/scripts/aita-tavernforge-reader.js', result.outputFiles[0].contents);
const licenses = ['react','react-dom','scheduler','lucide-react'].map(name =>
    name+'\n'+readFileSync(resolve(cwd,'node_modules',name,'LICENSE'),'utf8'));
writeFileSync('public/vendor/aita-tavernforge/h5.LICENSE',licenses.join('\n'));
