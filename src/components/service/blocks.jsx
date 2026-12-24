import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../layout/Navbar';
import Footer from '../layout/Footer';
import CTA from '../sections/CTA';
import { servicePages } from '../../data/servicePages';

// Shared parts for the service pages (src/pages/services/). Each page puts them in its own order around its own work.

export const wrap = 'mx-auto w-full max-w-[1400px] px-6 md:px-10 lg:px-16';

export function ServiceShell({ page, children }) {
    useEffect(() => {
        const before = document.title;
        document.title = page.title;
        return () => { document.title = before; };
    }, [page.title]);

    return (
        <div className="min-h-screen bg-black text-white/70">
            <Navbar />
            <main>
                {children}
                <div data-nav-light>
                    <CTA service items={page.faq} title={page.faqTitle} lead={page.faqLead} />
                </div>
                <Close page={page} />
            </main>
            <Footer />
        </div>
    );
}

export const H1 = ({ children, className = '' }) => (
    <h1 className={`text-balance text-white ${className}`} style={{ fontSize: 'clamp(2.9rem, 8.2vw, 7.5rem)', fontWeight: 500, letterSpacing: '-0.045em', lineHeight: 0.95 }}>{children}</h1>
);

export const H2 = ({ children, className = '' }) => (
    <h2 className={`text-balance ${className}`} style={{ fontSize: 'clamp(2rem, 4.6vw, 4rem)', fontWeight: 500, letterSpacing: '-0.035em', lineHeight: 1.02 }}>{children}</h2>
);

export const Lead = ({ children, className = '' }) => (
    <p className={`text-pretty ${className}`} style={{ fontSize: 'clamp(1.125rem, 1.5vw, 1.375rem)', lineHeight: 1.5 }}>{children}</p>
);

export function BookCall({ label = 'Book a free call' }) {
    return (
        <Link to="/contact" className="inline-flex items-center rounded-full bg-white px-7 py-3.5 font-medium text-black transition-opacity hover:opacity-85">{label}</Link>
    );
}

// Price, time, what is included: the three things people look for first
export function Facts({ items, className = '' }) {
    return (
        <dl className={`grid grid-cols-3 gap-x-5 sm:gap-x-10 ${className}`}>
            {items.map(([term, value]) => (
                <div key={term}>
                    <dt className="text-white/50" style={{ fontSize: '0.9375rem' }}>{term}</dt>
                    <dd className="m-0 mt-1 text-white" style={{ fontSize: 'clamp(1.0625rem, 1.7vw, 1.5rem)', fontWeight: 500, letterSpacing: '-0.02em', lineHeight: 1.25 }}>{value}</dd>
                </div>
            ))}
        </dl>
    );
}

export function Picture({ src, small, width, height, alt, eager = false, sizes = '100vw', className = '', imgClassName = '' }) {
    return (
        <div className={`overflow-hidden bg-neutral-900 ${className}`}>
            <img
                src={src}
                srcSet={small ? `${small} 720w, ${src} ${width}w` : undefined}
                sizes={small ? sizes : undefined}
                width={width}
                height={height}
                alt={alt}
                loading={eager ? 'eager' : 'lazy'}
                fetchPriority={eager ? 'high' : undefined}
                decoding="async"
                draggable={false}
                className={`block h-full w-full object-cover ${imgClassName}`}
            />
        </div>
    );
}

// A silent loop. It downloads and plays only while it is on screen, and it can be paused. With reduced motion on, it waits for a tap.
export function LoopVideo({ src, poster, label, className = '' }) {
    const ref = useRef(null);
    const [wanted, setWanted] = useState(true);
    const [playing, setPlaying] = useState(false);

    useEffect(() => {
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) setWanted(false);
    }, []);

    useEffect(() => {
        const video = ref.current;
        if (!video) return undefined;
        const observer = new IntersectionObserver(([entry]) => {
            if (entry.isIntersecting && wanted) video.play().catch(() => {});
            else video.pause();
        }, { threshold: 0.2 });
        observer.observe(video);
        return () => observer.disconnect();
    }, [wanted]);

    return (
        <div className={`relative overflow-hidden bg-neutral-950 ${className}`}>
            <video
                ref={ref}
                src={src}
                poster={poster}
                aria-label={label}
                muted
                loop
                playsInline
                preload="none"
                onPlay={() => setPlaying(true)}
                onPause={() => setPlaying(false)}
                className="block h-full w-full object-cover"
            />
            <button
                type="button"
                onClick={() => {
                    if (playing) { setWanted(false); return; }
                    setWanted(true);
                    ref.current?.play().catch(() => {});
                }}
                className="absolute bottom-4 right-4 min-h-11 rounded-full bg-black/55 px-5 text-sm font-medium text-white backdrop-blur-md transition-colors hover:bg-black/80"
            >
                {playing ? 'Pause' : 'Play'}
            </button>
        </div>
    );
}

// The steps, as the home page's pop-ups describe them
export function Steps({ title, items }) {
    return (
        <section className="py-24 md:py-36">
            <div className={wrap}>
                <H2 className="max-w-[16ch] text-white">{title}</H2>
                <ol className="mt-14 grid grid-cols-1 gap-x-10 gap-y-12 p-0 sm:grid-cols-2 md:mt-20 lg:grid-cols-4">
                    {items.map(([name, text], index) => (
                        <li key={name} className="list-none">
                            <span aria-hidden="true" className="block text-white/25" style={{ fontSize: 'clamp(3.5rem, 6vw, 5.5rem)', fontWeight: 300, letterSpacing: '-0.05em', lineHeight: 1 }}>{index + 1}</span>
                            <h3 className="mt-5 text-white" style={{ fontSize: '1.375rem', fontWeight: 500, letterSpacing: '-0.02em', lineHeight: 1.2 }}>{name}</h3>
                            <p className="mt-3 leading-relaxed">{text}</p>
                        </li>
                    ))}
                </ol>
            </div>
        </section>
    );
}

// A comparison: a real table on wide screens, one card per column on phones (a table that scrolls sideways hides half the answer)
export function Compare({ head, rows }) {
    const [, ...columns] = head;
    return (
        <>
            <table className="hidden w-full table-fixed border-separate border-spacing-0 text-left md:table">
                <thead>
                    <tr>
                        {head.map((cell, i) => (
                            <th key={cell || 'blank'} scope="col" className={`px-4 pb-5 pt-7 align-bottom lg:px-7 ${i === 1 ? 'rounded-t-3xl bg-white text-gray-900' : 'text-gray-500'}`} style={{ fontSize: '1.375rem', fontWeight: 500, letterSpacing: '-0.02em' }}>{cell}</th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {rows.map((row, r) => (
                        <tr key={row[0]}>
                            {row.map((cell, i) => (i === 0
                                ? <th key={cell} scope="row" className="py-5 pr-7 align-top font-medium text-gray-900">{cell}</th>
                                : <td key={i} className={`px-4 py-5 align-top lg:px-7 leading-relaxed ${i === 1 ? `bg-white text-gray-900 ${r === rows.length - 1 ? 'rounded-b-3xl pb-8' : ''}` : 'text-gray-600'}`}>{cell}</td>
                            ))}
                        </tr>
                    ))}
                </tbody>
            </table>
            <div className="grid gap-4 md:hidden">
                {columns.map((name, c) => (
                    <div key={name} className={`rounded-3xl p-6 ${c === 0 ? 'bg-white' : 'bg-gray-100'}`}>
                        <h3 className="text-gray-900" style={{ fontSize: '1.375rem', fontWeight: 500, letterSpacing: '-0.02em' }}>{name}</h3>
                        <dl className="mt-4 space-y-4">
                            {rows.map((row) => (
                                <div key={row[0]}>
                                    <dt className="text-sm text-gray-500">{row[0]}</dt>
                                    <dd className="m-0 mt-0.5 leading-relaxed text-gray-900">{row[c + 1]}</dd>
                                </div>
                            ))}
                        </dl>
                    </div>
                ))}
            </div>
        </>
    );
}

export function Light({ children, className = '' }) {
    return <section data-nav-light className={`bg-[#fafafa] py-24 text-gray-600 md:py-36 ${className}`}><div className={wrap}>{children}</div></section>;
}

// What moves the price up or down
export function PriceNotes({ title, intro, items }) {
    return (
        <div className="grid gap-12 lg:grid-cols-[1fr_1.4fr] lg:gap-24">
            <div>
                <H2 className="text-gray-900">{title}</H2>
                <Lead className="mt-6 max-w-[34ch]">{intro}</Lead>
            </div>
            <dl className="grid gap-x-12 gap-y-10 sm:grid-cols-2">
                {items.map(([name, text]) => (
                    <div key={name}>
                        <dt className="text-gray-900" style={{ fontSize: '1.25rem', fontWeight: 500, letterSpacing: '-0.02em' }}>{name}</dt>
                        <dd className="m-0 mt-2 leading-relaxed">{text}</dd>
                    </div>
                ))}
            </dl>
        </div>
    );
}

function Close({ page }) {
    const others = Object.values(servicePages).filter((other) => other.url !== page.url);
    return (
        <section className="py-28 md:py-44">
            <div className={wrap}>
                <H2 className="max-w-[16ch] text-white">{page.close}</H2>
                <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-5">
                    <BookCall />
                    {others.map((other) => (
                        <Link key={other.url} to={other.url} className="py-2 text-white underline decoration-white/30 underline-offset-8 transition-colors hover:decoration-white">{other.name}</Link>
                    ))}
                </div>
            </div>
        </section>
    );
}
