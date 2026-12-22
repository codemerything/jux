import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';

// Shown for any address that is not a real page. vercel.json sends the same addresses a 404 status,
// so the list of real pages lives in two places: the routes in src/App.jsx and the rule in vercel.json.
export default function NotFoundPage() {
    useEffect(() => {
        const before = document.title;
        document.title = 'Page not found | Jux Studio';
        const robots = document.createElement('meta');
        robots.name = 'robots';
        robots.content = 'noindex';
        document.head.appendChild(robots);
        return () => {
            document.title = before;
            robots.remove();
        };
    }, []);

    return (
        <div className="flex min-h-screen flex-col bg-black text-white/70">
            <Navbar />
            <main className="mx-auto flex w-full max-w-[720px] flex-1 flex-col justify-center px-6 pb-24 pt-36">
                <p className="mb-4 text-white/40" style={{ fontSize: 'var(--text-sm)' }}>404</p>
                <h1 className="mb-4 text-white" style={{ fontSize: 'var(--text-h3)', fontWeight: 500, letterSpacing: '-0.02em' }}>Page not found</h1>
                <p className="mb-10 leading-relaxed">That address doesn&rsquo;t lead anywhere on this site. It may have moved, or the link may be mistyped.</p>
                <div className="flex flex-wrap gap-3">
                    <Link to="/" className="rounded-full bg-white px-6 py-3 font-medium text-black transition-opacity hover:opacity-85">Back to home</Link>
                    <Link to="/contact" className="rounded-full border border-white/20 px-6 py-3 font-medium text-white transition-colors hover:border-white/50">Contact us</Link>
                </div>
            </main>
            <Footer />
        </div>
    );
}
