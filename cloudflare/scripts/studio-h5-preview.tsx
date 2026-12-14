import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ArrowLeft, ChevronRight, PencilLine } from 'lucide-react';
import WorkDetail, { FramedArt } from './WorkDetail';
import { media, openingImage, worksOf, type Hero, type Opening } from './story';

/* H5_CARD */

function Preview({ rows, cover, pick, back }) {
    const [work] = worksOf(rows);
    const [selected, select] = useState('');
    const [page, setPage] = useState('作品详情');
    const [name, setName] = useState('');
    const actor = work?.cast.find(h => h.id === selected) || work?.cast[0];
    if (!actor) return <main>选择已发布角色后可预览作品。</main>;
    const poster = () => cover || media(work.cast[0].portrait_path);
    const setActor = h => select(h.id);
    const go = value => { setPage(value); window.scrollTo(0,0); };
    const leave = () => page === '作品详情' ? back() : go('作品详情');
    const begin = o => pick(actor.id,o.id);
    const isRoot = false, busy = false, setError = () => {};
    return <main className={page === '作品详情' ? 'work-page' : undefined}>
        {/* H5_HEADER */}
        {/* H5_PAGES */}
    </main>;
}

const root = createRoot(document.getElementById('root')!);
window.renderStudioWork = props => root.render(<Preview {...props} />);
