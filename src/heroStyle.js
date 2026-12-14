// Which hero carousel phones get. The deck is the one Sam picked (2026-12-13: "Hero = deck is very cool push it").
// ?hero=wheel shows the other new one, ?hero=old the previous spinning ring with its old spacing. Wider screens are not affected.
const wanted = (() => {
    if (typeof window === 'undefined') return null;
    try {
        return new URLSearchParams(window.location.search).get('hero');
    } catch {
        return null;
    }
})();

export const HERO_CARDS = wanted === 'old' ? null : wanted === 'wheel' ? 'wheel' : 'deck';
