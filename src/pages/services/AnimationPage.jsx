import { servicePages } from '../../data/servicePages';
import { ServiceShell, H1, H2, Lead, BookCall, Facts, LoopVideo, Steps, Compare, Light, PriceNotes, wrap } from '../../components/service/blocks';
import wall from '../../../heroImages/service-pages/flavor-wall.mp4';
import wallPoster from '../../../heroImages/service-pages/flavor-wall-poster.webp';
import ring from '../../../heroImages/service-pages/flavor-ring.mp4';
import ringPoster from '../../../heroImages/service-pages/flavor-ring-poster.webp';

const page = servicePages.animation;

export default function AnimationPage() {
    return (
        <ServiceShell page={page}>
            <header className="pt-32 md:pt-40">
                <div className={`${wrap} grid items-center gap-14 lg:grid-cols-[1.25fr_1fr] lg:gap-20`}>
                    <div>
                        <H1 className="max-w-[9ch]">3D product animation</H1>
                        <Lead className="mt-8 max-w-[44ch] text-white/75 md:mt-10">Short films made from a 3D model of your product: loops for the product page, reveals for a launch, ads for social. No set, no crew, and every flavor gets the same treatment.</Lead>
                        <div className="mt-8"><BookCall /></div>
                        <Facts className="mt-14 md:mt-20" items={[['Starts at', '$4,500'], ['Ready in', '2 to 4 weeks'], ['You get', 'MP4, WebM and GIF']]} />
                    </div>
                    <LoopVideo src={wall} poster={wallPoster} label="A vape pen turns in front of a wall of flavor names. Each name lights up in its own color, then the boxes land." className="mx-auto aspect-[9/16] w-full max-w-[460px] rounded-[22px]" />
                </div>
            </header>

            <section className="py-24 md:py-40">
                <div className={`${wrap} grid items-center gap-14 lg:grid-cols-[1fr_1.25fr] lg:gap-20`}>
                    <LoopVideo src={ring} poster={ringPoster} label="Three products turn in turn while their flavor name circles them in glowing letters." className="order-2 mx-auto aspect-[9/16] w-full max-w-[460px] rounded-[22px] lg:order-1" />
                    <div className="order-1 space-y-16 lg:order-2">
                        <div>
                            <H2 className="max-w-[13ch] text-white">Seven flavors in fifteen seconds</H2>
                            <Lead className="mt-5 max-w-[42ch]">The film at the top does one thing. The pen turns, each flavor lights up in its own color, and the boxes land at the end. One idea is easier to remember than seven features.</Lead>
                        </div>
                        <div>
                            <H2 className="max-w-[13ch] text-white">Three products, one move</H2>
                            <Lead className="mt-5 max-w-[42ch]">A pen, a jar of pre-rolls and a cartridge, each with its flavor name circling it. Once a move works, the next product drops into it, so a whole launch looks like one campaign.</Lead>
                        </div>
                    </div>
                </div>
            </section>

            <Light>
                <H2 className="max-w-[16ch] text-gray-900">Start with where it will play</H2>
                <Lead className="mb-14 mt-6 max-w-[52ch]">The screen decides the length, the shape and the pace. This is where we usually begin.</Lead>
                <Compare
                    head={['', 'Product page', 'Paid social', 'Launch film']}
                    rows={[
                        ['Length', '4 to 8 seconds, looping', '6 to 15 seconds', '20 to 45 seconds'],
                        ['Shape', 'Square or 4:5', 'Vertical 9:16, with a 4:5 version', 'Wide 16:9, cut down for social'],
                        ['Job', 'Show the finish, the size and how it opens', 'Show the product in the first second', 'Introduce the product and one idea'],
                        ['Sound', 'Silent', 'Works on mute, better with sound', 'Built around the track'],
                        ['Watch out for', 'File size, because it loads with the page', 'Text sitting under the app’s buttons', 'Trying to say everything'],
                    ]}
                />
            </Light>

            <Steps
                title="You approve the timing before we polish it"
                items={[
                    ['Concept', 'We agree on the mood, the pace and the key moments before anything moves.'],
                    ['Rough motion', 'A plain version that locks timing and flow. Changes are cheap here, so this is the time to make them.'],
                    ['Polish', 'Light, materials, smooth movement and, if you want it, sound.'],
                    ['Export', 'Final files sized for each place you named at the start.'],
                ]}
            />

            <Light className="!pb-0">
                <PriceNotes
                    title="Why one film costs more than another"
                    intro="Animation starts at $4,500. These are the things that change it."
                    items={[
                        ['Shots, more than seconds', 'One long camera move can cost less than five quick cuts, because each new shot has to be set up and lit.'],
                        ['Liquid, smoke and cloth', 'Anything that flows has to be simulated, and that takes time to look right.'],
                        ['The model', 'If we already rendered your product, the model is done. If not, building it is the first step.'],
                        ['Versions', 'Swapping a flavor or a color inside a finished film is a small job. A new idea for each one is not.'],
                    ]}
                />
            </Light>
        </ServiceShell>
    );
}
