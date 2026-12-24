import { Suspense, lazy, useEffect, useState } from 'react';
import { servicePages } from '../../data/servicePages';
import { ServiceShell, H1, H2, Lead, BookCall, Facts, Steps, Compare, Light, PriceNotes, wrap } from '../../components/service/blocks';
import phonePoster from '../../components/ui/juxPhone/poster.webp';
import strawberry from '../../../heroImages/service-pages/strawberry-720.webp';
import citrus from '../../../heroImages/service-pages/citrus-720.webp';
import wall from '../../../heroImages/service-pages/flavor-wall.mp4';
import wallPoster from '../../../heroImages/service-pages/flavor-wall-poster.webp';

const JuxPhone3D = lazy(() => import('../../components/ui/JuxPhone3D'));
const page = servicePages.viewer;

const screens = [
    { name: 'Strawberry', image: strawberry },
    { name: 'Orange', image: citrus },
    { name: 'Video', video: wall, poster: wallPoster },
];

const PHONE_BOX = 'relative mx-auto w-full max-w-[430px]';
const PHONE_RATIO = { aspectRatio: '523 / 794' };

// The studio's own 3D phone (also on the home page), live. The still holds its place until the page has settled and the 3D is ready.
function LivePhone() {
    const [active, setActive] = useState(1);
    const [flipped, setFlipped] = useState(false);
    const [mounted, setMounted] = useState(false);
    useEffect(() => { setMounted(true); }, []);

    const still = (
        <div className={PHONE_BOX} style={PHONE_RATIO}>
            <img src={phonePoster} alt="3D model of a phone, shown from the front" className="absolute inset-0 h-full w-full" draggable={false} />
        </div>
    );

    return (
        <div>
            {mounted
                ? <Suspense fallback={still}><JuxPhone3D activeService={active} screenStyles={screens} stepTurn flipped={flipped} poster={phonePoster} className={PHONE_BOX} style={PHONE_RATIO} /></Suspense>
                : still}
            <div className="mt-6 flex flex-wrap items-center justify-center gap-2" role="group" aria-label="Change what the phone shows">
                {screens.map((screen, index) => (
                    <button key={screen.name} type="button" aria-pressed={active === index + 1} onClick={() => { setActive(index + 1); setFlipped(false); }}
                        className={`min-h-11 rounded-full px-5 text-sm font-medium transition-colors ${active === index + 1 ? 'bg-white text-black' : 'bg-white/10 text-white hover:bg-white/20'}`}>{screen.name}</button>
                ))}
                <button type="button" aria-pressed={flipped} onClick={() => setFlipped((now) => !now)} className="min-h-11 rounded-full bg-white/10 px-5 text-sm font-medium text-white transition-colors hover:bg-white/20 md:hidden">{flipped ? 'Front' : 'Turn it around'}</button>
            </div>
            <p className="mt-4 text-center text-white/50" style={{ fontSize: '0.9375rem' }}>
                <span className="md:hidden">This is live 3D. Change the screen or turn it around.</span>
                <span className="hidden md:inline">This is live 3D. Drag to turn it, or change the screen.</span>
            </p>
        </div>
    );
}

export default function ViewerPage() {
    return (
        <ServiceShell page={page}>
            <header className="pt-32 md:pt-40">
                <div className={`${wrap} grid items-center gap-14 lg:grid-cols-[1.25fr_1fr] lg:gap-16`}>
                    <div>
                        <H1 className="max-w-[11ch]">3D product viewers for Shopify</H1>
                        <Lead className="mt-8 max-w-[44ch] text-white/75 md:mt-10">Let shoppers turn your product around, look closer and switch options, right on the product page. We build the 3D model and the code, so nothing gets lost between two studios.</Lead>
                        <div className="mt-8"><BookCall /></div>
                        <Facts className="mt-12 md:mt-20" items={[['Starts at', '$8,000'], ['Ready in', '3 to 5 weeks'], ['Works on', 'Shopify or your own site']]} />
                    </div>
                    <LivePhone />
                </div>
            </header>

            <section className="py-28 md:py-44">
                <div className={`${wrap} grid gap-8 lg:grid-cols-[1.1fr_1fr] lg:gap-24`}>
                    <H2 className="max-w-[13ch] text-white">That phone is a 1.4 MB file</H2>
                    <div className="space-y-6 lg:self-end">
                        <Lead className="max-w-[46ch]">We modeled it, wrote the code that runs it and use it on our own home page. A still picture holds its place while the 3D loads. Phones get a lighter 1 MB version, because that is where most shoppers are.</Lead>
                        <Lead className="max-w-[46ch]">Your product gets the same care. A viewer that makes the page crawl costs more sales than it wins.</Lead>
                    </div>
                </div>
            </section>

            <Light>
                <H2 className="max-w-[15ch] text-gray-900">You may not need a custom one</H2>
                <Lead className="mb-14 mt-6 max-w-[56ch]">Shopify shows 3D models in the product gallery by itself. If a simple spin is enough, we make the file and you are done. Here is where each option fits.</Lead>
                <Compare
                    head={['', 'Custom viewer', 'Shopify’s built-in viewer', 'Configurator']}
                    rows={[
                        ['What shoppers do', 'Turn it, zoom in, open hotspots, watch it move', 'Turn it, zoom in, place it in their room', 'Pick parts, colors and finishes, and see the result'],
                        ['Picking a color', 'The model changes with the variant', 'The model stays the same: variants only take a still image', 'Every choice updates the model'],
                        ['Look and controls', 'Yours: light, camera, buttons and motion', 'Shopify’s standard viewer', 'Yours, plus the option menus'],
                        ['What we make', 'The model and the viewer', 'The model', 'Every option as a model, tied to your variants'],
                        ['Choose it when', 'The finish or the mechanism is the reason to buy', 'You want 3D on many products quickly', 'People order combinations you cannot photograph'],
                    ]}
                />
                <p className="mt-10 max-w-[70ch] leading-relaxed">Shopify accepts 3D files (GLB and USDZ) up to 500 MB and shrinks anything over 15 MB automatically (<a href="https://help.shopify.com/en/manual/products/product-media/product-media-types" target="_blank" rel="noopener noreferrer" className="text-gray-900 underline decoration-gray-300 underline-offset-4 hover:decoration-gray-900">Shopify Help Center</a>). We aim far below that, so you decide what gets simplified. A 3D model <a href="https://help.shopify.com/en/manual/products/product-media/add-images-variants" target="_blank" rel="noopener noreferrer" className="text-gray-900 underline decoration-gray-300 underline-offset-4 hover:decoration-gray-900">cannot be assigned to a variant</a>, so a color change in 3D takes an app or custom code.</p>
            </Light>

            <Steps
                title="One team, from model to store"
                items={[
                    ['3D model', 'We start from your files, your existing renders or a sample, and build a model made for browsers.'],
                    ['The viewer', 'Camera, light, hotspots and controls, designed to match your store.'],
                    ['Your store', 'We put it into your Shopify theme or your own site, and test it there.'],
                    ['AR, if it helps', 'Shoppers can place the product in their room. Worth it for some products, a gimmick for others.'],
                ]}
            />

            <Light className="!pb-0">
                <PriceNotes
                    title="What you are paying for"
                    intro="Viewers start at $8,000. These are the things that change it."
                    items={[
                        ['Number of products', 'The viewer is built once. Each new product after that is mostly the cost of its model.'],
                        ['Options', 'Color swaps are light work. Parts that fit together in different ways are not.'],
                        ['Moving parts', 'Lids that open and boxes that unfold need animation as well as a model.'],
                        ['Your store', 'A standard theme is simple. A store with a lot of custom code needs more testing.'],
                    ]}
                />
            </Light>
        </ServiceShell>
    );
}
