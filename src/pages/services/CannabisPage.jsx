import { Link } from 'react-router-dom';
import { servicePages } from '../../data/servicePages';
import { ServiceShell, H1, H2, Lead, BookCall, Facts, Picture, Compare, Light, wrap } from '../../components/service/blocks';
import gold from '../../../heroImages/service-pages/gold-liquid.webp';
import goldSmall from '../../../heroImages/service-pages/gold-liquid-720.webp';
import radial from '../../../heroImages/service-pages/radial.webp';
import radialSmall from '../../../heroImages/service-pages/radial-720.webp';
import diamonds from '../../../heroImages/service-pages/diamonds.webp';
import diamondsSmall from '../../../heroImages/service-pages/diamonds-720.webp';
import roses from '../../../heroImages/service-pages/jar-roses.webp';
import rosesSmall from '../../../heroImages/service-pages/jar-roses-720.webp';
import fur from '../../../heroImages/service-pages/jar-fur.webp';
import furSmall from '../../../heroImages/service-pages/jar-fur-720.webp';
import drink from '../../../heroImages/service-pages/drink-lime.webp';
import drinkSmall from '../../../heroImages/service-pages/drink-lime-720.webp';
import ice from '../../../heroImages/service-pages/ice.webp';
import iceSmall from '../../../heroImages/service-pages/ice-720.webp';

const page = servicePages.cannabis;
const source = 'text-gray-900 underline decoration-gray-300 underline-offset-4 hover:decoration-gray-900';

const Format = ({ name, children, className = '' }) => (
    <div className={className}>
        <H2 className="max-w-[12ch] text-white">{name}</H2>
        <Lead className="mt-5 max-w-[40ch]">{children}</Lead>
    </div>
);

const places = [
    ['Dispensary menus', 'Same angle, same light, plain background. Your whole line reads as one brand, even on a crowded menu.'],
    ['Your site and email', 'This is where the big scenes go. Your own channels give you the most room.'],
    ['Sales decks and stores', 'Sell sheets, shelf strips and in-store screens, ready before the packs come back from the printer.'],
    ['Paid ads', <>Check before you plan around them. <a className={source} href="https://transparency.meta.com/policies/ad-standards/restricted-goods-services/drugs-pharmaceuticals/" target="_blank" rel="noopener noreferrer">Meta</a> does not take ads for THC products, and <a className={source} href="https://support.google.com/adspolicy/answer/16489299?hl=en" target="_blank" rel="noopener noreferrer">Google</a> allows cannabis ads only in narrow cases.</>],
];

export default function CannabisPage() {
    return (
        <ServiceShell page={page}>
            <header>
                <div className="relative">
                    <Picture eager src={gold} small={goldSmall} width={1800} height={1012} alt="Render of black and gold vape cartons and cartridges in streams of golden oil" className="aspect-[4/5] sm:aspect-[16/10] lg:aspect-auto lg:h-[88svh]" />
                    <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-3/5 bg-gradient-to-t from-black via-black/70 to-transparent" />
                </div>
                <div className={`${wrap} relative -mt-32 md:-mt-52 lg:-mt-64`}>
                    <H1 className="max-w-[12ch]">Cannabis packaging renders</H1>
                    <div className="mt-8 grid gap-10 md:mt-12 lg:grid-cols-[1.1fr_1fr] lg:gap-24">
                        <div>
                            <Lead className="max-w-[46ch] text-white/75">Vapes, carts, jars, pre-rolls and drinks, built in 3D from your print files. Every strain gets the same angle and the same light, and you never ship us product.</Lead>
                            <div className="mt-8"><BookCall /></div>
                        </div>
                        <Facts className="lg:self-end" items={[['One render', 'From $2,500'], ['A matched set', 'From $3,500'], ['Ready in', '2 to 4 weeks']]} />
                    </div>
                </div>
            </header>

            <section className="space-y-28 py-28 md:space-y-44 md:py-44">
                <div className={`${wrap} grid gap-6 md:grid-cols-[5fr_7fr] md:gap-8`}>
                    <Picture src={radial} small={radialSmall} width={1200} height={1500} sizes="(min-width: 768px) 42vw, 100vw" alt="Three vape pens in the middle of rings of amber vape pods on cream fabric" className="aspect-[4/5] rounded-[22px]" />
                    <div className="flex flex-col gap-10 md:justify-between">
                        <Picture src={diamonds} small={diamondsSmall} width={1800} height={1012} sizes="(min-width: 768px) 58vw, 100vw" alt="Vape boxes and pens scattered with cut diamonds on red" className="aspect-[16/10] rounded-[22px]" />
                        <Format name="Vapes and carts">The oil is what people look at. We match its color and let the light pass through it, so a live resin and a distillate do not look like the same cart.</Format>
                    </div>
                </div>

                <div className={`${wrap} grid gap-6 md:grid-cols-[7fr_5fr] md:gap-8`}>
                    <div className="order-2 flex flex-col gap-10 md:order-1 md:justify-between">
                        <Format className="order-2 md:order-1" name="Jars and pre-rolls">Curved labels, foil and very small type. Your artwork goes onto the model straight from the print file, small warnings included.</Format>
                        <Picture src={fur} small={furSmall} width={1500} height={1066} sizes="(min-width: 768px) 58vw, 100vw" alt="A black jar of pre-rolls resting in deep blue fur" className="order-1 aspect-[3/2] rounded-[22px] md:order-2" />
                    </div>
                    <Picture src={roses} small={rosesSmall} width={1200} height={1680} sizes="(min-width: 768px) 42vw, 100vw" alt="The same jar among blue roses and smoke, with a pre-roll leaning on it" className="order-1 aspect-[5/7] rounded-[22px] md:order-2" />
                </div>

                <div className={wrap}>
                    <Picture src={drink} small={drinkSmall} width={1800} height={727} alt="A green cannabis drink bottle in a burst of lime slices and green fog" className="aspect-[4/3] rounded-[22px] sm:aspect-[1800/727]" />
                    <Format className="mt-10 grid gap-x-24 md:mt-14 lg:grid-cols-[1.1fr_1fr]" name="Drinks">Bottle, cap, liquid and label in one picture, with the fruit and fog built around it.</Format>
                </div>
            </section>

            <Light>
                <div className="grid gap-8 lg:grid-cols-[1.1fr_1fr] lg:gap-24">
                    <H2 className="max-w-[13ch] text-gray-900">One pack, a label for every state</H2>
                    <div className="space-y-6 lg:self-end">
                        <Lead className="max-w-[46ch]">Each state sets its own symbols, sizes and warnings. We keep one model of the pack and swap the artwork, so your jar in one state matches your jar in the next in everything but the label.</Lead>
                        <Lead className="max-w-[46ch]">When a rule changes, send the new label. The same pictures come back with the same angle and light.</Lead>
                    </div>
                </div>
            </Light>

            <Light className="-mt-px !pt-0">
                <H2 className="mb-14 max-w-[16ch] text-gray-900 md:mb-20">Mockup, render or photo shoot?</H2>
                <Compare
                    head={['', 'Custom render', 'Mockup template', 'Photo shoot']}
                    rows={[
                        ['The pack', 'Your exact box, jar, cap and window', 'A stock pack that looks close', 'The real one'],
                        ['Twenty strains', 'New artwork on the same model', 'New artwork on the same stock pack', 'Twenty finished packs and a long day'],
                        ['Before print', 'Yes, from the print file', 'Yes', 'No, it needs finished packs'],
                        ['Cost', 'From $2,500', 'Cheap or free', 'Crew, studio and props for the day'],
                        ['Use it for', 'Anything a customer will see', 'Checking a design', 'People, hands and real flower'],
                    ]}
                />
            </Light>

            <Picture src={ice} small={iceSmall} width={1800} height={1013} alt="Pre-roll jars and pre-rolls scattered through blue ice crystals" className="aspect-square sm:aspect-[16/9]" />

            <section className="py-24 md:py-36">
                <div className={`${wrap} grid gap-14 lg:grid-cols-[1.1fr_1fr] lg:gap-24`}>
                    <div>
                        <H2 className="max-w-[12ch] text-white">Four things get us started</H2>
                        <Lead className="mt-6 max-w-[40ch]">No finished product, and nothing with THC in it. Missing one of these? Tell us on the call and we will say if it holds things up.</Lead>
                    </div>
                    <ul className="m-0 list-none space-y-4 p-0 text-white md:space-y-6" style={{ fontSize: 'clamp(1.5rem, 2.9vw, 2.5rem)', fontWeight: 500, letterSpacing: '-0.03em', lineHeight: 1.12 }}>
                        <li>The dieline (the flat print template)</li>
                        <li>Label artwork for each strain</li>
                        <li>One empty box, jar or cart of each shape</li>
                        <li>The states you sell in</li>
                    </ul>
                </div>
            </section>

            <Light className="!pb-0">
                <H2 className="max-w-[14ch] text-gray-900">Where the pictures end up</H2>
                <dl className="mt-14 grid gap-x-16 gap-y-12 sm:grid-cols-2 md:mt-20">
                    {places.map(([name, text]) => (
                        <div key={name}>
                            <dt className="text-gray-900" style={{ fontSize: '1.5rem', fontWeight: 500, letterSpacing: '-0.025em' }}>{name}</dt>
                            <dd className="m-0 mt-3 max-w-[48ch] leading-relaxed">{text}</dd>
                        </div>
                    ))}
                </dl>
                <p className="mt-14 max-w-[60ch] leading-relaxed">Want the same packs moving? See <Link className={source} to={servicePages.animation.url}>3D product animation</Link>.</p>
            </Light>
        </ServiceShell>
    );
}
