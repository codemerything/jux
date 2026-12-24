import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import UnicornScene from '../ui/UnicornScene';
import VoidCard from '../ui/VoidCard';
import { playAiDots } from '../ui/aiDots';
import { TeamPrompt, OneLook } from '../ui/CardFronts';
import { afterBoot } from '../../boot';
import juxIdentPhone from '../../../heroImages/cardbacks/jux-ident.mp4';
import './VoidMatrix.css';

// Re-using the exact slide mapping from LaptopServices
const laptopWideSlides = Object.fromEntries(
    Object.entries(
        import.meta.glob('../../../heroImages/wideslides/*.{png,jpg,jpeg,webp,avif,mp4,webm,mov}', {
            eager: true,
            import: 'default',
        })
    ).map(([path, src]) => {
        const fileName = path.split('/').pop()?.replace(/\.[^.]+$/, '') ?? path;
        return [fileName, src];
    })
);

// Phone-size copies of the laptop slides, shown on the back of a picked-up card (the laptop itself
// is hidden on phones). Card 3's laptop slide is a live shader on desktop; its back uses the still.

const cardBacks = Object.fromEntries(
    Object.entries(
        import.meta.glob('../../../heroImages/cardbacks/*.webp', { eager: true, import: 'default' })
    ).map(([path, src]) => [path.split('/').pop().replace(/\.[^.]+$/, ''), src])
);

// The whole JUX ident (20 s, silent) on the Rebrands laptop. Until it has a frame, its first frame stands in as a picture. It
// downloads and plays only while the laptop is on screen; with reduced motion on, it stays on the plain logo.
function LaptopFilm({ src, poster }) {
    const ref = useRef(null);

    useEffect(() => {
        const video = ref.current;
        if (!video || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
        const observer = new IntersectionObserver(([entry]) => {
            if (entry.isIntersecting) video.play().catch(() => {});
            else video.pause();
        }, { threshold: 0.2 });
        observer.observe(video);
        return () => observer.disconnect();
    }, []);

    return (
        <video ref={ref} src={src} poster={poster} width={1120} height={630} muted loop playsInline preload="none" aria-hidden="true" className="h-full w-full object-cover" />
    );
}

// The dot swarm on the AI Consulting & Training laptop: Claude, ChatGPT, Gemini, Midjourney. It runs only while the laptop is on
// screen; with reduced motion on, the still with all four logos stays.
function LaptopDots({ still }) {
    const ref = useRef(null);

    useEffect(() => {
        const canvas = ref.current;
        if (!canvas || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
        const swarm = playAiDots(canvas);
        swarm.pause();
        const observer = new IntersectionObserver(([entry]) => {
            if (entry.isIntersecting) swarm.play();
            else swarm.pause();
        }, { rootMargin: '100px 0px' });
        observer.observe(canvas);
        return () => {
            observer.disconnect();
            swarm.stop();
        };
    }, []);

    return (
        <div className="relative h-full w-full bg-black">
            <img src={still} alt="" className="absolute inset-0 h-full w-full object-cover" />
            <canvas ref={ref} aria-hidden="true" className="absolute inset-0 h-full w-full object-cover opacity-0 [&.is-playing]:opacity-100" />
        </div>
    );
}

export default function VoidMatrixSection() {
    const [activeService, setActiveService] = useState(0);
    const cardRefs = useRef([]);
    const sectionRef = useRef(null);
    // The laptop column is display:none below 1024px (VoidMatrix.css), so its shader is only mounted when it can be seen
    const [isLaptopVisible, setIsLaptopVisible] = useState(() => (
        typeof window === 'undefined' ? true : window.matchMedia('(min-width: 1024px)').matches
    ));

    useEffect(() => {
        const query = window.matchMedia('(min-width: 1024px)');
        const sync = () => setIsLaptopVisible(query.matches);

        sync();
        query.addEventListener('change', sync);

        return () => query.removeEventListener('change', sync);
    }, []);

    // The pictures further down (laptop slides, card backs) come in as soon as the loading screen is gone, not when they are first needed
    useEffect(() => afterBoot(() => {
        const later = [cardBacks['ai-tools'], cardBacks.back2, cardBacks.back3, cardBacks['jux-ident']]
            .concat(isLaptopVisible ? [laptopWideSlides.wideslide2, laptopWideSlides['jux-ident-start']] : []);
        later.filter(Boolean).forEach((src) => { new Image().src = src; });
    }), [isLaptopVisible]);

    // Pause looping CSS and SVG animations for whatever is off screen: the whole section, and each
    // card on its own (the section is several screens tall). They resume from the same point when
    // they come back into view, so nothing looks different on screen.
    useEffect(() => {
        const section = sectionRef.current;
        if (!section || typeof IntersectionObserver === 'undefined') return undefined;

        const cards = cardRefs.current.filter(Boolean);
        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    const isOffscreen = !entry.isIntersecting;
                    entry.target.classList.toggle('is-offscreen', isOffscreen);

                    if (entry.target === section) return;

                    entry.target.querySelectorAll('svg').forEach((svg) => {
                        if (isOffscreen) {
                            svg.pauseAnimations?.();
                        } else {
                            svg.unpauseAnimations?.();
                        }
                    });
                });
            },
            { rootMargin: '150px 0px' }
        );

        observer.observe(section);
        cards.forEach((card) => observer.observe(card));

        return () => {
            observer.disconnect();
            [section, ...cards].forEach((el) => el.classList.remove('is-offscreen'));
            cards.forEach((card) => card.querySelectorAll('svg').forEach((svg) => svg.unpauseAnimations?.()));
        };
    }, []);

    // Scroll mapping logic lifted exactly from Legacy LaptopServices
    useEffect(() => {
        let frameId = null;

        const syncActiveCard = () => {
            const cards = cardRefs.current.filter(Boolean);
            if (!cards.length) {
                frameId = null;
                return;
            }

            const triggerLine = 96;
            let nextActive = 0;
            let minDistance = Infinity;

            cards.forEach((card, index) => {
                const distance = Math.abs(card.getBoundingClientRect().top - triggerLine);

                if (distance < minDistance) {
                    minDistance = distance;
                    nextActive = index;
                }
            });

            setActiveService((current) => (current === nextActive ? current : nextActive));
            frameId = null;
        };

        const requestSync = () => {
            if (frameId !== null) return;
            frameId = window.requestAnimationFrame(syncActiveCard);
        };

        requestSync();
        window.addEventListener('scroll', requestSync, { passive: true });
        window.addEventListener('resize', requestSync);

        return () => {
            window.removeEventListener('scroll', requestSync);
            window.removeEventListener('resize', requestSync);

            if (frameId !== null) {
                window.cancelAnimationFrame(frameId);
            }
        };
    }, []);

    const slideKey = `laptop-slide-${activeService}`;

    return (
        <section id="void-matrix" ref={sectionRef} className="void-matrix-bg relative pt-[150px] pb-[150px]">
            <div className="void-matrix-container layout-grid relative z-10 px-6 lg:px-0">
                
                {/* Left Column: Primary Interaction Cards */}
                <div className="cards-stack">
                    
                    {/* Card 1: AI Consulting & Training */}
                    <div id="service-ai-consulting" ref={(el) => (cardRefs.current[0] = el)} style={{ scrollMarginTop: '7rem' }}>
                        <VoidCard
                            id="tilt-card-1"
                            backImage={cardBacks['ai-tools']}
                            backMotion={playAiDots}
                            title={<>AI Consulting<br/>&amp; Training</>}
                            subtitle="We set up the tools and train your team to use them."
                            statusText="System Live"
                            statusColor="red"
                            tag1="Tools" tag2="Setup" tag3="Training"
                            footerTitle="Get your whole team using AI the same way."
                            footerDesc="We look at the work you do each week, set up the tools worth paying for, and teach your team on your own projects."
                        >
                            <div className="visual-container">
                                <div className="grid-overlay"></div>
                                <TeamPrompt />
                            </div>
                        </VoidCard>
                    </div>

                    {/* Card 2: Creative Direction */}
                    <div id="service-creative-direction" ref={(el) => (cardRefs.current[1] = el)} style={{ scrollMarginTop: '7rem' }}>
                        <VoidCard
                            id="tilt-card-2"
                            backImage={cardBacks.back2}
                            title={<>Creative<br/>Direction</>}
                            subtitle="Reference drift gets tightened into a clear visual direction and execution track."
                            statusText="Strategic Orbit"
                            statusColor="amber"
                            tag1="Moodboard" tag2="Rules" tag3="Plan"
                            footerTitle="You know the work is off, but not why yet."
                            footerDesc="This is the strategy pass that turns scattered feedback into a clear visual direction, system, and execution plan."
                        >
                            <div className="visual-container">
                                <div className="grid-overlay"></div>
                                <OneLook />
                            </div>
                        </VoidCard>
                    </div>

                    {/* Card 3: Interactive Experiences */}
                    <div ref={(el) => (cardRefs.current[2] = el)} style={{ scrollMarginTop: '7rem' }}>
                        <VoidCard
                            id="tilt-card-3"
                            backImage={cardBacks.back3}
                            title={<>Interactive<br/>Experiences</>}
                            subtitle="Interfaces that answer product questions before the customer needs support."
                            statusText="Live Render"
                            statusColor="cyan"
                            tag1="Hotspots" tag2="3D UI" tag3="Motion"
                            footerTitle="Let customers interact before they commit."
                            footerDesc="Use 3D, configurators, and guided product views to answer questions earlier and raise buying confidence."
                        >
                            <div className="visual-container">
                                <div className="grid-overlay"></div>
                                <div className="interactive-scene">
                                    <div className="stacked-cards">
                                        <div className="pixel-mouse">
                                            <svg viewBox="0 0 24 24">
                                                <path d="M5,2 l14,8 l-6,2 l4,8 l-3,1 l-4,-8 l-4,4 z" stroke="rgba(0, 240, 255, 0.8)" strokeWidth="1.5" strokeLinejoin="round" />
                                            </svg>
                                        </div>
                                        <div className="stack-card card-1"><div className="card-ui"><div className="card-ui-line"></div><div className="card-ui-line short"></div></div></div>
                                        <div className="stack-card card-2"><div className="card-ui"><div className="card-ui-line"></div><div className="card-ui-line short"></div></div></div>
                                        <div className="stack-card card-3"><div className="card-ui"><div className="card-ui-line"></div><div className="card-ui-line short"></div></div></div>
                                        <div className="stack-card card-4"><div className="card-ui"><div className="card-ui-line"></div><div className="card-ui-line short"></div></div></div>
                                        <div className="stack-card card-5"><div className="card-ui"><div className="card-ui-line"></div><div className="card-ui-line short"></div></div></div>
                                    </div>
                                </div>
                            </div>
                        </VoidCard>
                    </div>

                    {/* Card 4: Rebrands */}
                    <div id="service-rebrands" ref={(el) => (cardRefs.current[3] = el)} style={{ scrollMarginTop: '7rem' }}>
                        <VoidCard
                            id="tilt-card-4"
                            backImage={cardBacks['jux-ident']}
                            backVideo={juxIdentPhone}
                            title="Rebrands"
                            subtitle="One look across your site, packaging, ads and social."
                            statusText="System Sync"
                            statusColor="violet"
                            tag1="Type" tag2="Tokens" tag3="Kits"
                            footerTitle="Give your brand a new look, then use it everywhere."
                            footerDesc="We set the colors, type and image style once, then apply them to everything your customers see."
                        >
                            <div className="visual-container">
                                <div className="grid-overlay"></div>
                                <div className="brand-sandbox">
                                    <div className="brand-module type-module">
                                       <div className="module-label">Headline</div>
                                       <div className="dynamic-type">Aa</div>
                                    </div>
                                    <div className="brand-module color-module">
                                       <div className="module-label">Primary</div>
                                       <div className="token-row">
                                         <div className="token-dot dynamic-bg"></div>
                                         <div className="token-hex dynamic-hex"></div>
                                       </div>
                                    </div>
                                    <div className="brand-module ui-module">
                                       <div className="module-label">Tertiary</div>
                                       <div className="token-row">
                                         <div className="token-dot dynamic-bg-alt"></div>
                                         <div className="token-hex dynamic-hex-alt"></div>
                                       </div>
                                    </div>
                                    <div className="brand-slider-container">
                                       <div className="slider-track">
                                          <div className="slider-thumb"></div>
                                       </div>
                                    </div>
                                </div>
                            </div>
                        </VoidCard>
                    </div>
                </div>

                {/* Right Column: Sticky Laptop Interface wired to AnimatePresence */}
                <aside className="laptop-container">
                    <div className="laptop-sticky-wrapper">
                        <div className="laptop-frame">
                            <div className="laptop-screen">
                                <div className="screen-content">
                                    <AnimatePresence mode="sync">
                                        <motion.div
                                            key={slideKey}
                                            className="absolute inset-0 flex h-full w-full items-center justify-center overflow-hidden"
                                            initial={{ opacity: 0 }}
                                            animate={{ opacity: 1 }}
                                            exit={{ opacity: 0 }}
                                            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                                        >
                                            {activeService === 0 ? (
                                                isLaptopVisible && <LaptopDots still={cardBacks['ai-tools']} />
                                            ) : activeService === 1 && laptopWideSlides.wideslide2 ? (
                                                <img src={isLaptopVisible ? laptopWideSlides.wideslide2 : undefined} alt="" className="h-full w-auto max-w-none" />
                                            ) : activeService === 2 ? (
                                                <div className="relative h-full w-full overflow-hidden bg-[#002440]">
                                                    {isLaptopVisible && <UnicornScene
                                                        filePath="/unicorn/laptop-creative-direction.json"
                                                        className="absolute inset-0"
                                                        scale={0.9}
                                                        dpi={1.25}
                                                        fps={60}
                                                        lazyLoad={false}
                                                        altText="Interactive aquatic shader inside the interactive product experiences laptop slide"
                                                        ariaLabel="Decorative Unicorn Studio shader inside the interactive product experiences laptop slide"
                                                        ariaHidden
                                                    />}
                                                </div>
                                            ) : activeService === 3 && laptopWideSlides['jux-ident'] ? (
                                                isLaptopVisible && <LaptopFilm src={laptopWideSlides['jux-ident']} poster={laptopWideSlides['jux-ident-start']} />
                                            ) : (
                                                <div className="p-8 text-center transition-all duration-500">
                                                    <div className="laptop-glow"></div>
                                                    <div className="laptop-message dot-matrix text-cyan">Awaiting Signal...</div>
                                                </div>
                                            )}
                                        </motion.div>
                                    </AnimatePresence>
                                </div>
                            </div>
                            <div className="laptop-base"></div>
                        </div>
                    </div>
                </aside>
            </div>
        </section>
    );
}
