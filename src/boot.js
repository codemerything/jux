import { useEffect, useState } from 'react';

// The short loading screen on the home page. The screen itself is in index.html, so it is there from the first paint; this file is how
// the page tells it what has arrived. Sam (2026-12-13): "If we need a 5 second loader screen that's fine. I just want to be able to go
// to the site and not see broken or not loaded assets."
// It waits for: fonts, hero (the moving background), cards (the hero pictures), phone (the 3D phone, drawn with its screen picture).
// It never stays longer than 5 s from the moment the page was opened (index.html), whatever is still missing.
const boot = () => (typeof window === 'undefined' ? undefined : window.__juxBoot);

export const isBooting = () => Boolean(boot()?.active);

export const bootDone = (name) => { boot()?.done(name); };

// Runs the callback when the loading screen lifts, or straight away when there is none. Returns a cleanup.
export const afterBoot = (callback) => {
    if (!isBooting()) {
        callback();
        return () => {};
    }
    window.addEventListener('jux:boot', callback, { once: true });
    return () => window.removeEventListener('jux:boot', callback);
};

export const useBooted = () => {
    const [booted, setBooted] = useState(() => !isBooting());
    useEffect(() => afterBoot(() => setBooted(true)), []);
    return booted;
};
