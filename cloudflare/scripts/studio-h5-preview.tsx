// App and its imports are taken from the same H5 commit as Reader.
const root = createRoot(document.getElementById('root')!)
window.addEventListener('pagehide', () => root.unmount(), {once:true})

function mount({story, rows, name = '你', fresh, pick, cover, actorId}) {
    const bridge = window.readerBridge ??= {assets: new Set()}
    if (cover) bridge.assets.add(cover)
    const works = worksOf(rows)
    const work = works[0]
    if (!work) {
        root.render(<main>选择已发布角色后可预览作品。</main>)
        return
    }
    if (cover) work.poster = cover
    const actor = work.cast.find(h => h.id === actorId) || work.cast[0]
    const history = story ? ['首页', '作品详情'] : ['首页']
    const account = async path => path === '/v1/account'
        ? Response.json({display_name:name}) : new Response(null, {status:403})
    window.studioPost = async (path, body, options) => {
        if (path === 'characters') return Response.json({characters:rows})
        if (path === 'list') return Response.json({sessions:[]})
        return bridge.post(path, body, options)
    }
    root.render(<App seed={{story,works,work,actor,history,name,account,fresh,pick}} />)
}
window.mountReader = mount
window.renderStudioWork = mount
