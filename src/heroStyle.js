// Which hero carousel phones get. ?hero=wheel and ?hero=deck are the two new ones Sam is choosing between (2026-12-13); without the
// switch the old spinning ring and the old spacing stay. Wider screens are not affected.
const wanted = (() => {
    if (typeof window === 'undefined') return null;
    try {
        return new URLSearchParams(window.location.search).get('hero');
    } catch {
        return null;
    }
})();

export const HERO_CARDS = wanted === 'wheel' || wanted === 'deck' ? wanted : null;
