import { Suspense, lazy, useEffect } from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import HomePage from './pages/HomePage';

// The contact page loads as its own chunk, warmed up shortly after the home page settles
const loadContactPage = () => import('./pages/ContactPage');
const ContactPage = lazy(loadContactPage);

function ScrollToTop() {
    const location = useLocation();

    useEffect(() => {
        if (location.hash) {
            return;
        }

        window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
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
                </Routes>
            </Suspense>
        </>
    );
}
