import { Link } from 'react-router-dom';
import { servicePages } from '../../data/servicePages';

export default function Footer() {
    return (
        <footer className="bg-transparent border-t border-white/5 py-5">
            <div className="max-w-[1400px] mx-auto px-8 flex items-center justify-between gap-8 flex-wrap">
                <p className="text-white/30 whitespace-nowrap" style={{ fontSize: 'var(--text-xs)' }}>
                    &copy; 2026 Jux Studio
                </p>

                <nav className="flex flex-wrap items-center gap-x-6 gap-y-2">
                    {[...Object.values(servicePages).map(page => [page.name, page.url]), ['Terms & Conditions', '/terms'], ['Privacy Policy', '/privacy'], ['Cookies', '/cookies']].map(([item, to]) => (
                        <Link
                            key={item}
                            to={to}
                            className="text-white/30 hover:text-white/60 transition-colors whitespace-nowrap"
                            style={{ fontSize: 'var(--text-xs)' }}
                        >
                            {item}
                        </Link>
                    ))}
                    <a
                        href="/sitemap.xml"
                        className="text-white/30 hover:text-white/60 transition-colors whitespace-nowrap"
                        style={{ fontSize: 'var(--text-xs)' }}
                    >
                        Sitemap
                    </a>
                </nav>
            </div>
        </footer>
    );
}
