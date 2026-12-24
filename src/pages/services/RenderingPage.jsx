import { Link } from 'react-router-dom';
import { servicePages } from '../../data/servicePages';
import { ServiceShell, H1, H2, Lead, BookCall, Facts, Picture, Steps, Compare, Light, PriceNotes, wrap } from '../../components/service/blocks';
import range from '../../../heroImages/service-pages/color-range.webp';
import rangeSmall from '../../../heroImages/service-pages/color-range-720.webp';
import strawberry from '../../../heroImages/service-pages/strawberry.webp';
import strawberrySmall from '../../../heroImages/service-pages/strawberry-720.webp';
import smoke from '../../../heroImages/service-pages/strawberry-smoke.webp';
import smokeSmall from '../../../heroImages/service-pages/strawberry-smoke-720.webp';
import citrus from '../../../heroImages/service-pages/citrus.webp';
import citrusSmall from '../../../heroImages/service-pages/citrus-720.webp';
import grid from '../../../heroImages/service-pages/grid.webp';
import gridSmall from '../../../heroImages/service-pages/grid-720.webp';
import boxes from '../../../heroImages/service-pages/three-boxes.webp';
import boxesSmall from '../../../heroImages/service-pages/three-boxes-720.webp';
import carton from '../../../heroImages/service-pages/toothbrush-box.webp';
import cartonSmall from '../../../heroImages/service-pages/toothbrush-box-720.webp';

const page = servicePages.rendering;

const orders = [
    { name: 'Hero image', text: 'One product in a scene built for it. For launch pages, ads and covers.', price: 'From $2,500', src: citrus, small: citrusSmall, w: 1200, h: 1515, alt: 'Render of a black vape box and pen lying among backlit orange slices and leaves' },
    { name: 'Packshot sets', text: 'Every product at the same angle, in the same light, so the whole shop page lines up.', price: 'From $3,500', src: grid, small: gridSmall, w: 1600, h: 900, alt: 'Grid of matching vape boxes and pens, each in its own purple compartment' },
    { name: 'Packaging before print', text: 'Cartons, jars and labels rendered from your artwork while the real ones are still at the printer.', price: 'Quoted per job', src: carton, small: cartonSmall, w: 1100, h: 1100, alt: 'Render of a pink and grey toothbrush carton standing upright', contain: true },
];

export default function RenderingPage() {
    return (
        <ServiceShell page={page}>
            <header className="pt-32 md:pt-40">
                <div className={wrap}>
                    <H1 className="max-w-[11ch]">3D product rendering</H1>
                    <div className="mt-10 grid gap-10 md:mt-14 lg:grid-cols-[1.1fr_1fr] lg:gap-24">
                        <div>
                            <Lead className="max-w-[46ch] text-white/75">We build your product as a 3D model, then light it and shoot it like a studio would. You get finished pictures for your store, ads and retail decks. We keep the model, ready to update when the packaging changes.</Lead>
                            <div className="mt-8"><BookCall /></div>
                        </div>
                        <Facts className="lg:self-end" items={[['Starts at', '$2,500'], ['Ready in', '2 to 3 weeks'], ['Included', 'Two revision rounds']]} />
                    </div>
                </div>
                <Picture eager src={range} small={rangeSmall} width={1800} height={1012} alt="Render of a full range of cannabis vape boxes and cartridges in splashes of colored liquid" className="mt-14 aspect-[4/5] sm:aspect-[16/9] md:mt-20" />
            </header>

            <section className="py-24 md:py-36">
                <div className={wrap}>
                    <div className="grid gap-6 md:grid-cols-[1fr_1fr] md:gap-8">
                        <Picture src={strawberry} small={strawberrySmall} width={1200} height={1680} sizes="(min-width: 768px) 50vw, 100vw" alt="Strawberry vape box, pen and pods floating with strawberries on bright pink" className="aspect-[5/7] rounded-[22px]" />
                        <Picture src={smoke} small={smokeSmall} width={1200} height={1680} sizes="(min-width: 768px) 50vw, 100vw" alt="The same strawberry box and pen in red smoke on black" className="aspect-[5/7] rounded-[22px] md:mt-28" />
                    </div>
                    <div className="mt-14 grid gap-6 md:mt-20 lg:grid-cols-[1.1fr_1fr] lg:gap-24">
                        <H2 className="text-white">Same box. Two campaigns.</H2>
                        <Lead className="max-w-[44ch] lg:self-end">The first picture pays for the model. After that the product is done, and the work goes into the next scene: new light, new color, new season.</Lead>
                    </div>
                </div>
            </section>

            <Light>
                <H2 className="max-w-[14ch] text-gray-900">What brands order</H2>
                <div className="mt-14 grid gap-x-8 gap-y-14 md:mt-20 md:grid-cols-3">
                    {orders.map((order) => (
                        <div key={order.name}>
                            <Picture src={order.src} small={order.small} width={order.w} height={order.h} sizes="(min-width: 768px) 33vw, 100vw" alt={order.alt} className={`aspect-[4/5] rounded-[22px] ${order.contain ? '!bg-[#ececea]' : ''}`} imgClassName={order.contain ? '!object-contain p-4' : ''} />
                            <h3 className="mt-6 text-gray-900" style={{ fontSize: '1.5rem', fontWeight: 500, letterSpacing: '-0.025em' }}>{order.name}</h3>
                            <p className="mt-2 max-w-[36ch] leading-relaxed">{order.text}</p>
                            <p className="mt-3 font-medium text-gray-900">{order.price}</p>
                        </div>
                    ))}
                </div>
                <p className="mt-16 leading-relaxed">Selling vapes, jars, pre-rolls or drinks? See <Link to={servicePages.cannabis.url} className="text-gray-900 underline decoration-gray-300 underline-offset-4 hover:decoration-gray-900">cannabis packaging renders</Link>.</p>
            </Light>

            <Light className="-mt-px !pt-0">
                <H2 className="max-w-[18ch] text-gray-900">3D, a photo shoot or AI?</H2>
                <Lead className="mb-14 mt-6 max-w-[52ch]">Use 3D for product lines, photography for people and food, and AI for early ideas.</Lead>
                <Compare
                    head={['', '3D rendering', 'Photography', 'AI images']}
                    rows={[
                        ['What it needs', 'A product file, artwork or one sample', 'Finished products, a studio and a date', 'A few reference pictures'],
                        ['Label accuracy', 'Your print artwork, placed on the model', 'The real label', 'Small text and proportions can drift'],
                        ['A new flavor or size', 'Update the file and render again', 'Book another shoot', 'Start over and check every word'],
                        ['A new angle later', 'Any angle, same product', 'Only what was shot that day', 'Hard to match the first picture'],
                        ['Best for', 'Ranges, changing packaging, scenes you could never build', 'People, food, fabric and real use', 'Mood boards and early ideas'],
                    ]}
                />
            </Light>

            <Steps
                title="From file to finished picture"
                items={[
                    ['File handoff', 'Send a product file or reference pictures, or ship us the real thing. We work out what is missing.'],
                    ['Materials and light', 'We match the plastic, glass, foil and ink, then set the light and camera for your brand.'],
                    ['Render and review', 'First renders go to you for notes. Two full revision rounds are in the starting price.'],
                    ['Delivery', 'Large PNG files for decks and print, light WebP files for the web, all named and sorted.'],
                ]}
            />

            <Picture src={boxes} small={boxesSmall} width={1600} height={1200} alt="Three vape boxes on blocks of blue, pink and orange, each block matched to the flavor color" className="aspect-square sm:aspect-[16/9]" />

            <Light className="!pb-0">
                <PriceNotes
                    title="What moves the price"
                    intro="Rendering starts at $2,500 and packshot sets at $3,500. These are the things that change it."
                    items={[
                        ['How many products', 'The first model takes the most work. More flavors of the same pack cost far less than new shapes.'],
                        ['Materials', 'Matte card is quick. Clear glass, liquid, foil and soft-touch finishes take longer to get right.'],
                        ['The scene', 'A clean backdrop is simple. Fruit, smoke, fabric and splashes are each built from scratch.'],
                        ['What you already have', 'A clean 3D or CAD file and print-ready artwork save us a step, and save you money.'],
                    ]}
                />
            </Light>
        </ServiceShell>
    );
}
