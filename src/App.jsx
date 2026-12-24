import { Suspense, lazy, useEffect, useRef } from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import HomePage from './pages/HomePage';

// The contact page loads as its own chunk, warmed up shortly after the home page settles
const loadContactPage = () => import('./pages/ContactPage');
const ContactPage = lazy(loadContactPage);
const LegalPage = lazy(() => import('./pages/LegalPage'));
const RenderingPage = lazy(() => import('./pages/services/RenderingPage'));
const CannabisPage = lazy(() => import('./pages/services/CannabisPage'));
const AnimationPage = lazy(() => import('./pages/services/AnimationPage'));
const ViewerPage = lazy(() => import('./pages/services/ViewerPage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));

function ScrollToTop() {
    const location = useLocation();

    // Keep the canonical address (first set in index.html) pointing at the page now showing
    useEffect(() => {
        const link = document.querySelector('link[rel="canonical"]');
        if (link) {
            link.href = `https://www.juxstudio.com${location.pathname.replace(/\/+$/, '') || '/'}`;
        }
    }, [location.pathname]);

    const arrivedAt = useRef(null);

    useEffect(() => {
        const arriving = arrivedAt.current !== location.pathname;
        arrivedAt.current = location.pathname;

        if (location.hash) {
            // On a page already open the browser does the jump. Coming from another page, or from a shared link, the section
            // did not exist yet when the browser looked for it, so jump there once.
            if (arriving) {
                document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'instant', block: 'start' });
            }
            return;
        }

        // 'instant': 'auto' takes the CSS smooth scrolling, so a refresh half way down the page glided up through every section
        window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    }, [location.hash, location.pathname]);

    return null;
}

export default function App() {
    useEffect(() => {
        const warm = () => { loadContactPage().catch(() => {}); };
        if ('requestIdleCallback' in window) {
            const id = window.requestIdleCallback(warm, { timeout: 4000 });
            return () => window.cancelIdleCallback(id);
        }
        const id = window.setTimeout(warm, 2000);
        return () => window.clearTimeout(id);
    }, []);

    return (
        <>
            <ScrollToTop />
            <Suspense fallback={<div className="min-h-screen bg-black" />}>
                <Routes>
                    <Route path="/" element={<HomePage />} />
                    <Route path="/contact" element={<ContactPage />} />
                    <Route path="/3d-product-rendering" element={<RenderingPage />} />
                    <Route path="/cannabis-packaging-renders" element={<CannabisPage />} />
                    <Route path="/3d-product-animation" element={<AnimationPage />} />
                    <Route path="/shopify-3d-product-viewer" element={<ViewerPage />} />
                    <Route path="/privacy" element={<LegalPage doc="privacy" />} />
                    <Route path="/terms" element={<LegalPage doc="terms" />} />
                    <Route path="/cookies" element={<LegalPage doc="cookies" />} />
                    {/* Any other address: vercel.json answers these with a 404 status. A new page also needs a line in vercel.json and in scripts/prerender-plugin.js */}
                    <Route path="*" element={<NotFoundPage />} />
                </Routes>
            </Suspense>
        </>
    );
}
