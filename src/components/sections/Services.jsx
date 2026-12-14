import React, { Suspense, lazy, useRef, useEffect, useState } from 'react';
import { phoneServices } from '../../data/services';
import MediaLightbox from '../ui/MediaLightbox';
import { bootDone, isBooting } from '../../boot';

const loadWebGLPhone = () => import('../ui/WebGLPhone');
const WebGLPhone = lazy(loadWebGLPhone);

// Which phone slot CSS actually shows: the desktop one (lg and up) or the mobile one (below md).
// Between the two breakpoints both slots are display:none, so no phone is mounted at all.
const getPhoneSlot = () => {
    if (typeof window === 'undefined') return 'desktop';
    if (window.matchMedia('(min-width: 1024px)').matches) return 'desktop';
    if (window.matchMedia('(max-width: 767.98px)').matches) return 'mobile';
    return 'none';
};

const usePhoneSlot = () => {
    const [slot, setSlot] = useState(getPhoneSlot);

    useEffect(() => {
        const queries = [
            window.matchMedia('(min-width: 1024px)'),
            window.matchMedia('(max-width: 767.98px)'),
        ];
        const sync = () => setSlot(getPhoneSlot());

        sync();
        queries.forEach((query) => query.addEventListener('change', sync));

        return () => {
            queries.forEach((query) => query.removeEventListener('change', sync));
        };
    }, []);

    return slot;
};

const phoneSlideEntries = Object.entries(
    import.meta.glob('../../../heroImages/phoneslides/*.{jpg,jpeg,png,webp,avif,mp4,webm,mov}', {
        eager: true,
        import: 'default',
    })
)
    .sort(([leftPath], [rightPath]) => leftPath.localeCompare(rightPath))
    .map(([path, src]) => ({
        path,
        src,
    }));

const isVideoSlide = (path) => /\.(mp4|webm|mov)$/i.test(path);

const phoneSlideImages = phoneSlideEntries
    .filter(({ path }) => !isVideoSlide(path))
    .map(({ src }) => src);

const phoneSlideVideos = phoneSlideEntries
    .filter(({ path }) => isVideoSlide(path))
    .map(({ src }) => src);

const phonePreviewSlides = phoneSlideEntries
    .map(({ path, src }) => ({
        type: isVideoSlide(path) ? 'video' : 'image',
        src,
        alt: '',
    }))
    .filter(slide => Boolean(slide.src));

const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));

const getStaggeredProgress = (progress, delay = 0) => (
    clamp((progress - delay) / Math.max(0.0001, 1 - delay))
);

const getRevealStyle = (progress, distance = 28) => ({
    opacity: progress,
    transform: `translateY(${(1 - progress) * distance}px)`,
});

const getViewportHeight = () => {
    if (typeof window === 'undefined') {
        return 0;
    }

    return window.innerHeight || document.documentElement.clientHeight || 0;
};

// --- Phone "stage" (below md) ---
// The header, the service text and the 3D phone stay pinned while the page scrolls through an empty
// runway underneath. Scroll position only picks which service is showing; the text change itself runs
// on its own clock, so there is never a half-scrolled state on screen. No wheel or touch event is
// cancelled anywhere: the page always scrolls natively.
// Tuning from the URL while testing on a real phone: ?stagestep=90 (runway per service, in svh),
// ?stagesettle=0 (turn off the at-rest re-centre).
const readStageParam = (name) => {
    if (typeof window === 'undefined') return null;
    try {
        return new URLSearchParams(window.location.search).get(name);
    } catch {
        return null;
    }
};

// The Jux phone model is the phone on the page (Sam, 2026-12-13). ?phone=old brings back the previous 3D phone for comparison;
// each phone is its own chunk and only the one in use is downloaded.
const USE_JUX_PHONE = readStageParam('phone') !== 'old';
const loadJuxPhone = () => import('../ui/JuxPhone3D');
// A still of the new phone at rest (56 KB). It fills the slot from the first moment, so the section is never empty and there is no
// load wheel; the live 3D fades in over it in the same pose. Made by jux-lab/phone-web/tools/poster.mjs.
import juxPhonePoster from '../ui/juxPhone/poster.webp';
// The first frame of the phone's video (slide3), shown on its screen the moment a video stop is reached, until the video itself
// has a frame. Sam (2026-12-13): "The video flickers in the phone before it loads. Do we need a start frame?"
import juxVideoStart from '../ui/juxPhone/slide3-start.webp';
// The first and last stops' pictures at the exact size the phone's screen is drawn (690 x 1480): the originals weigh 1.4 MB together
import juxScreenFirst from '../ui/juxPhone/screen1.webp';
import juxScreenLast from '../ui/juxPhone/screen4.webp';
const JuxPhone3D = lazy(loadJuxPhone);
// Behind the loading screen there is nothing to disturb, so the phone starts at once instead of waiting for a quiet moment
const PHONE_AT_ONCE = isBooting() && getPhoneSlot() !== 'none';
if (PHONE_AT_ONCE && USE_JUX_PHONE) loadJuxPhone().then((m) => { m.warmJuxPhone(); }).catch(() => { bootDone('phone'); });
if (!USE_JUX_PHONE || !PHONE_AT_ONCE) bootDone('phone');

const STAGE_STEP_SVH = (() => {
    const value = Number.parseFloat(readStageParam('stagestep'));
    return Number.isFinite(value) && value >= 40 && value <= 160 ? value : 72;
})();
const STAGE_SETTLE_ENABLED = readStageParam('stagesettle') !== '0';
// Second mode, ?stage=pager: the service text is its own small scroller under the header with native
// CSS scroll snapping, so the browser itself pages one service per swipe (no script moves the text).
// ?stagepage=45 sets the page height in svh, ?stagealign=0 stops the stage lining itself up with the screen.
// The runway stage is the default on phones (Sam picked it on a real iPhone, 2026-12-11).
// ?stage=pager shows the other mode and ?stage=off the old card list, for comparison.
const STAGE_MODE = (() => {
    const value = readStageParam('stage');
    return value === 'pager' || value === 'off' ? value : 'runway';
})();
const STAGE_PAGE_SVH = (() => {
    const value = Number.parseFloat(readStageParam('stagepage'));
    return Number.isFinite(value) && value >= 30 && value <= 100 ? value : 40;
})();
const STAGE_PAGE_HEIGHT = `max(${STAGE_PAGE_SVH}svh, 240px)`;
const STAGE_ALIGN_ENABLED = readStageParam('stagealign') !== '0';
const STAGE_DEBUG = readStageParam('stagedebug') !== null;
// Never taller than the smallest screen: iOS 26 Safari shifts a pinned box that is taller than its space while you scroll (WebKit bug 301616)
const STAGE_HEIGHT = '100svh';
const STAGE_HEADER_PX = 155; // phone header block: 96 padding + two 20px lines + 16 gap + rule
const STAGE_HYSTERESIS = 0.04;
const STAGE_TITLE_OFFSET_PX = 24; // gap from the line to the service title (was 44; Sam 2026-12-13: "a bit too low")
const STAGE_EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';

const getStageTextStyle = (state, { delay = 0, distance = 30 } = {}) => {
    if (state === 'active') {
        return {
            opacity: 1,
            transform: 'translate3d(0, 0, 0)',
            transition: `opacity 420ms ${STAGE_EASE} ${delay}ms, transform 560ms ${STAGE_EASE} ${delay}ms`,
        };
    }

    return {
        opacity: 0,
        transform: `translate3d(0, ${state === 'past' ? -distance : distance}px, 0)`,
        transition: 'opacity 170ms ease-out, transform 240ms cubic-bezier(0.4, 0, 1, 1)',
    };
};

/**
 * Custom smooth scroll that uses requestAnimationFrame instead of
 * the browser's native smooth scrolling. This avoids the Chrome mobile
 * bug where address-bar show/hide triggers a viewport resize that
 * causes scrollTo({ behavior: 'smooth' }) to recalculate and "pop"
 * to a new position mid-animation.
 */
let _rafScrollId = null;
const cancelRafScroll = () => {
    if (_rafScrollId !== null) {
        cancelAnimationFrame(_rafScrollId);
        _rafScrollId = null;
    }
};
const rafSmoothScroll = (targetY, duration = 340) => {
    cancelRafScroll();

    const startY = window.scrollY;
    const distance = targetY - startY;
    if (Math.abs(distance) < 2) return;

    const startTime = performance.now();
    const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);

    const step = (now) => {
        const progress = Math.min((now - startTime) / duration, 1);
        // 'instant': the page's CSS has scroll-behavior: smooth, so a plain scrollTo here would start a second, native glide every frame
        window.scrollTo({ top: Math.round(startY + distance * easeOutCubic(progress)), behavior: 'instant' });

        if (progress < 1) {
            _rafScrollId = requestAnimationFrame(step);
        } else {
            _rafScrollId = null;
        }
    };

    _rafScrollId = requestAnimationFrame(step);
};

const whenPageIsIdle = (callback) => {
    const schedule = () => {
        if ('requestIdleCallback' in window) {
            window.requestIdleCallback(callback, { timeout: 1500 });
        } else {
            window.setTimeout(callback, 200);
        }
    };

    if (document.readyState === 'complete') {
        schedule();
    } else {
        window.addEventListener('load', schedule, { once: true });
    }
};

const subscribeViewportChanges = (callback) => {
    if (typeof window === 'undefined') {
        return () => {};
    }

    window.addEventListener('resize', callback);
    window.addEventListener('orientationchange', callback);

    return () => {
        window.removeEventListener('resize', callback);
        window.removeEventListener('orientationchange', callback);
    };
};

const useMobileRevealProgress = (targetRef, { start = 0.72, end = 0.42 } = {}) => {
    const [progress, setProgress] = useState(() => (
        typeof window === 'undefined' || window.innerWidth >= 768 ? 1 : 0
    ));

    useEffect(() => {
        let frameId = null;

        const syncProgress = () => {
            frameId = null;

            if (typeof window === 'undefined' || window.innerWidth >= 768) {
                setProgress(1);
                return;
            }

            const element = targetRef.current;
            if (!element) {
                setProgress(0);
                return;
            }

            const viewportHeight = getViewportHeight();
            const startLine = viewportHeight * start;
            const endLine = viewportHeight * end;
            const nextProgress = clamp(
                (startLine - element.getBoundingClientRect().top) / (startLine - endLine)
            );

            // Throttle rendering
            setProgress((current) => (
                Math.abs(current - nextProgress) < 0.05 ? current : nextProgress
            ));
        };

        const requestSync = () => {
            if (frameId !== null) {
                return;
            }

            frameId = window.requestAnimationFrame(syncProgress);
        };

        requestSync();
        window.addEventListener('scroll', requestSync, { passive: true });
        const unsubscribeViewportChanges = subscribeViewportChanges(requestSync);

        return () => {
            window.removeEventListener('scroll', requestSync);
            unsubscribeViewportChanges();

            if (frameId !== null) {
                window.cancelAnimationFrame(frameId);
            }
        };
    }, [end, start, targetRef]);

    return progress;
};

const useMobileRevealEffects = (targetRef, lineRefs, { start = 0.72, end = 0.42, oneShot = false, off = false } = {}) => {
    useEffect(() => {
        if (off) return undefined;
        let frameId = null;
        let revealed = false;

        const applyStyle = (el, progress, distance) => {
            if (!el) return;
            el.style.opacity = progress.toString();
            el.style.transform = `translateY(${(1 - progress) * distance}px)`;
        };

        // One-shot: the lines play in once on a timer when the header arrives, then stay put.
        // (Scrubbing them to the scroll position looked uneven on a real iPhone.)
        const playOnce = (el, delay) => {
            if (!el) return;
            el.style.transition = `opacity 480ms ease-out ${delay}ms, transform 620ms ${STAGE_EASE} ${delay}ms`;
            el.style.opacity = '1';
            el.style.transform = 'translateY(0px)';
        };

        const syncProgress = () => {
            frameId = null;

            if (oneShot) {
                if (revealed) return;
                const lines = [lineRefs.lineOne.current, lineRefs.lineTwo.current, lineRefs.rule.current];
                const isPhone = typeof window !== 'undefined' && window.innerWidth < 768 && targetRef.current;

                if (!isPhone) {
                    lines.forEach((el) => applyStyle(el, 1, 0));
                    return;
                }

                if (targetRef.current.getBoundingClientRect().top < getViewportHeight() * 0.66) {
                    revealed = true;
                    lines.forEach((el, i) => playOnce(el, i * 70));
                } else {
                    lines.forEach((el) => applyStyle(el, 0, 14));
                }
                return;
            }

            let nextProgress = 1;
            if (typeof window !== 'undefined' && window.innerWidth < 768 && targetRef.current) {
                const element = targetRef.current;
                const viewportHeight = getViewportHeight();
                const startLine = viewportHeight * start;
                const endLine = viewportHeight * end;
                nextProgress = clamp(
                    (startLine - element.getBoundingClientRect().top) / (startLine - endLine)
                );
            }

            const p1 = getStaggeredProgress(nextProgress, 0);
            const p2 = getStaggeredProgress(nextProgress, 0.18);
            const p3 = getStaggeredProgress(nextProgress, 0.32);

            applyStyle(lineRefs.lineOne.current, p1, 32);
            applyStyle(lineRefs.lineTwo.current, p2, 32);
            applyStyle(lineRefs.rule.current, p3, 20);
        };

        const requestSync = () => {
            if (frameId !== null) return;
            frameId = window.requestAnimationFrame(syncProgress);
        };

        requestSync();
        window.addEventListener('scroll', requestSync, { passive: true });
        const unsubscribeViewportChanges = subscribeViewportChanges(requestSync);

        return () => {
            window.removeEventListener('scroll', requestSync);
            unsubscribeViewportChanges();

            if (frameId !== null) {
                window.cancelAnimationFrame(frameId);
            }
        };
    }, [end, start, targetRef, lineRefs, oneShot, off]);
};

function EyeIcon() {
    return (
        <svg viewBox="0 0 20 20" className="h-[1.1rem] w-[1.1rem]" fill="none" aria-hidden="true">
            <path
                d="M1.75 10s3.05-5 8.25-5 8.25 5 8.25 5-3.05 5-8.25 5-8.25-5-8.25-5Z"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
            <circle cx="10" cy="10" r="2.35" fill="currentColor" />
        </svg>
    );
}

function PhonePreviewButton({ onClick, className = '', compact = false }) {
    return (
        <button
            type="button"
            onClick={onClick}
            aria-label="Open phone preview gallery"
            className={`flex items-center justify-center gap-2 rounded-full border border-gray-200 bg-white/92 text-gray-700 shadow-[0_16px_40px_rgba(15,23,42,0.12)] backdrop-blur-md transition-colors duration-300 hover:border-gray-300 hover:bg-white hover:text-gray-900 ${compact ? 'h-11 w-11' : 'h-11 px-4'} ${className}`}
        >
            <EyeIcon />
            {!compact && <span className="text-[12px] font-semibold tracking-[0.18em] uppercase">Preview</span>}
        </button>
    );
}

// Phones: turns the Jux phone round to show its back, and back again
function PhoneFlipButton({ pressed, onClick }) {
    return (
        <button
            type="button"
            onClick={onClick}
            aria-pressed={pressed}
            aria-label={pressed ? 'Turn the phone to its screen' : 'Turn the phone to its back'}
            className="flex h-11 w-11 items-center justify-center rounded-full border border-gray-200 bg-white/92 text-gray-700 shadow-[0_16px_40px_rgba(15,23,42,0.12)] backdrop-blur-md transition-colors duration-300 hover:border-gray-300 hover:bg-white hover:text-gray-900"
        >
            <svg viewBox="0 0 20 20" className="h-[1.1rem] w-[1.1rem]" fill="none" aria-hidden="true">
                <path d="M3.5 8.2A6.6 6.6 0 0 1 15.6 6.6M16.5 11.8A6.6 6.6 0 0 1 4.4 13.4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                <path d="M15.9 3.4v3.4h-3.4M4.1 16.6v-3.4h3.4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
        </button>
    );
}

export default function Services({ isPreviewOpen = false, onOpenPreview, onClosePreview }) {
    const [activeService, setActiveService] = useState(1);
    const [phoneFlipped, setPhoneFlipped] = useState(false);
    const [shouldLoadPhoneMedia, setShouldLoadPhoneMedia] = useState(PHONE_AT_ONCE);
    const [previewBounds, setPreviewBounds] = useState(null);
    const phoneSlot = usePhoneSlot();
    const isStage = phoneSlot === 'mobile' && STAGE_MODE !== 'off';
    const isPager = isStage && STAGE_MODE === 'pager';
    const isRunway = isStage && STAGE_MODE === 'runway';
    const stagePagerRef = useRef(null);
    // Runway: the heading and the first service are simply there from the start. They used to stay invisible until a script noticed the
    // section arriving; on a first load that script ran late and the section came up blank white (Sam, 2026-12-13).
    const [stageEntered, setStageEntered] = useState(STAGE_MODE === 'runway');
    const stageRunwayRef = useRef(null);
    const stageLineRef = useRef(null);
    const activeServiceRef = useRef(activeService);
    activeServiceRef.current = activeService;
    const cardsRef = useRef([]);
    const sectionRef = useRef(null);
    const headerRef = useRef(null);
    const ruleRef = useRef(null);
    const lastScrollYRef = useRef(0);
    const lastServiceChangeScrollYRef = useRef(0);
    const sectionSnapTimeoutRef = useRef(null);
    const serviceSnapTimeoutRef = useRef(null);
    const sectionSnapReleaseTimeoutRef = useRef(null);
    const sectionSnapSettleTimeoutRef = useRef(null);
    const sectionSnapStateRef = useRef({
        isProgrammaticScroll: false,
        lastObservedScrollY: 0,
        lastScrollDirection: 1,
        lastSnapScrollY: Number.NEGATIVE_INFINITY,
        lastSnapTimestamp: 0,
    });
    const lastServiceId = phoneServices[phoneServices.length - 1]?.id ?? 1;
    const headerLineOneRef = useRef(null);
    const headerLineTwoRef = useRef(null);
    const lineRefs = useRef({ lineOne: headerLineOneRef, lineTwo: headerLineTwoRef, rule: ruleRef });

    useMobileRevealEffects(headerRef, lineRefs.current, { start: 0.58, end: 0.18, oneShot: STAGE_MODE !== 'off', off: STAGE_MODE === 'runway' });

    const lockSectionSnap = (duration = 760) => {
        sectionSnapStateRef.current.isProgrammaticScroll = true;

        if (sectionSnapReleaseTimeoutRef.current !== null) {
            window.clearTimeout(sectionSnapReleaseTimeoutRef.current);
        }

        sectionSnapReleaseTimeoutRef.current = window.setTimeout(() => {
            sectionSnapStateRef.current.isProgrammaticScroll = false;
            sectionSnapReleaseTimeoutRef.current = null;
        }, duration);
    };

    const settleSectionScrollToTarget = (expectedScrollTop) => {
        if (sectionSnapSettleTimeoutRef.current !== null) {
            window.clearTimeout(sectionSnapSettleTimeoutRef.current);
        }

        sectionSnapSettleTimeoutRef.current = window.setTimeout(() => {
            if (typeof expectedScrollTop !== 'number') {
                sectionSnapSettleTimeoutRef.current = null;
                return;
            }

            const deltaToTarget = expectedScrollTop - window.scrollY;

            if (Math.abs(deltaToTarget) > 1.5) {
                window.scrollTo({ top: expectedScrollTop, behavior: 'instant' });
                sectionSnapStateRef.current.lastSnapScrollY = expectedScrollTop;
            } else {
                sectionSnapStateRef.current.lastSnapScrollY = expectedScrollTop;
            }

            sectionSnapSettleTimeoutRef.current = null;
        }, 420);
    };

    useEffect(() => {
        const section = sectionRef.current;
        if (!section || shouldLoadPhoneMedia) {
            return;
        }

        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        observer.disconnect();
                        // On phones this section sits just under the first screen, so this fires during
                        // page load. Wait for the load to finish and the page to go idle before building
                        // the 3D phone and fetching its videos, so they don't compete with first paint.
                        whenPageIsIdle(() => setShouldLoadPhoneMedia(true));
                    }
                });
            },
            {
                rootMargin: '320px 0px',
            }
        );

        observer.observe(section);

        return () => {
            observer.disconnect();
        };
    }, [shouldLoadPhoneMedia]);

    useEffect(() => {
        if (PHONE_AT_ONCE && USE_JUX_PHONE) return undefined; // already started, above
        // Between the phone and desktop layouts no phone is shown, so nothing is fetched ahead of time there
        if (USE_JUX_PHONE && getPhoneSlot() === 'none') return undefined;
        // Once its code is in, the phone starts loading in the background straight away (see warmJuxPhone)
        const warm = () => { (USE_JUX_PHONE ? loadJuxPhone().then((m) => { m.warmJuxPhone(); }) : loadWebGLPhone()).catch(() => {}); };
        if ('requestIdleCallback' in window) {
            const id = window.requestIdleCallback(warm, { timeout: USE_JUX_PHONE ? 800 : 2500 });
            return () => window.cancelIdleCallback(id);
        }
        const id = window.setTimeout(warm, USE_JUX_PHONE ? 400 : 1200);
        return () => window.clearTimeout(id);
    }, []);

    React.useLayoutEffect(() => {
        if (!isPreviewOpen) {
            setPreviewBounds(null);
            return undefined;
        }

        const syncPreviewBounds = () => {
            const section = sectionRef.current;
            if (!section) {
                return;
            }

            const rect = section.getBoundingClientRect();
            const top = Math.max(0, rect.top);
            const bottom = Math.min(window.innerHeight, rect.bottom);
            const height = Math.max(0, bottom - top);

            setPreviewBounds({
                top,
                left: Math.max(0, rect.left),
                width: Math.max(0, Math.min(window.innerWidth, rect.width)),
                height,
            });
        };

        syncPreviewBounds();
        window.addEventListener('resize', syncPreviewBounds);
        window.addEventListener('orientationchange', syncPreviewBounds);

        return () => {
            window.removeEventListener('resize', syncPreviewBounds);
            window.removeEventListener('orientationchange', syncPreviewBounds);
        };
    }, [isPreviewOpen]);

    useEffect(() => {
        if (typeof window === 'undefined') {
            return undefined;
        }

        // The phone stage pins itself; pulling the page to the section's top as well fought the stage's own re-centring
        // (the page went 51 px back, then 267 px forward after one swipe).
        if (isRunway) {
            return undefined;
        }

        const snapState = sectionSnapStateRef.current;
        snapState.lastObservedScrollY = window.scrollY;

        const maybeSnapSectionToTop = () => {

            const section = sectionRef.current;
            if (!section || isPreviewOpen) {
                return;
            }

            const viewportHeight = getViewportHeight();
            const currentScrollY = window.scrollY;
            const scrollingDown = snapState.lastScrollDirection >= 0;

            if (!scrollingDown || snapState.isProgrammaticScroll) {
                return;
            }

            const rect = section.getBoundingClientRect();
            const isMobileViewport = window.innerWidth < 768;
            const snapThreshold = isMobileViewport
                ? Math.min(420, viewportHeight * 0.46)
                : Math.min(360, viewportHeight * 0.38);
            const overshootAllowance = isMobileViewport
                ? Math.min(120, viewportHeight * 0.14)
                : Math.min(96, viewportHeight * 0.11);
            const snapCooldownElapsed = Date.now() - snapState.lastSnapTimestamp > 1200;
            const travelSinceLastSnap = Math.abs(currentScrollY - snapState.lastSnapScrollY);
            const isWithinSnapZone = rect.top <= snapThreshold && rect.top >= -overshootAllowance;

            if (isWithinSnapZone && snapCooldownElapsed && travelSinceLastSnap > 56) {
                const targetScrollTop = Math.max(0, Math.round(currentScrollY + rect.top));
                snapState.lastSnapScrollY = targetScrollTop;
                snapState.lastSnapTimestamp = Date.now();
                lockSectionSnap(680);
                rafSmoothScroll(targetScrollTop, 340);
                settleSectionScrollToTarget(targetScrollTop);
            }
        };

        const handleScroll = () => {
            const currentScrollY = window.scrollY;
            // the last pixel of a scroll up used to count as "down", and the page was pulled back into the section it had just left
            const moved = currentScrollY - snapState.lastObservedScrollY;
            if (Math.abs(moved) > 1) snapState.lastScrollDirection = moved > 0 ? 1 : -1;
            snapState.lastObservedScrollY = currentScrollY;

            if (sectionSnapTimeoutRef.current !== null) {
                window.clearTimeout(sectionSnapTimeoutRef.current);
            }

            sectionSnapTimeoutRef.current = window.setTimeout(() => {
                sectionSnapTimeoutRef.current = null;
                maybeSnapSectionToTop();
            }, 220);
        };

        // The visitor's hand always wins: any new wheel, touch or key stops the glide and its follow-up correction
        const handleInput = () => {
            cancelRafScroll();
            if (sectionSnapSettleTimeoutRef.current !== null) {
                window.clearTimeout(sectionSnapSettleTimeoutRef.current);
                sectionSnapSettleTimeoutRef.current = null;
            }
        };

        window.addEventListener('scroll', handleScroll, { passive: true });
        window.addEventListener('wheel', handleInput, { passive: true });
        window.addEventListener('touchstart', handleInput, { passive: true });
        window.addEventListener('keydown', handleInput);
        const unsubscribeViewportChanges = subscribeViewportChanges(handleScroll);

        return () => {
            window.removeEventListener('scroll', handleScroll);
            window.removeEventListener('wheel', handleInput);
            window.removeEventListener('touchstart', handleInput);
            window.removeEventListener('keydown', handleInput);
            unsubscribeViewportChanges();

            if (sectionSnapTimeoutRef.current !== null) {
                window.clearTimeout(sectionSnapTimeoutRef.current);
                sectionSnapTimeoutRef.current = null;
            }
        };
    }, [isPreviewOpen, isRunway]);

    useEffect(() => {
        if (typeof window === 'undefined') {
            return undefined;
        }

        const maybeSnapNearestServiceCard = () => {
            if (window.innerWidth >= 768 || isPreviewOpen || sectionSnapStateRef.current.isProgrammaticScroll) {
                return;
            }

            const section = sectionRef.current;
            const header = headerRef.current;
            const cards = cardsRef.current.filter(Boolean);
            if (!section || !header || !cards.length) {
                return;
            }

            const sectionRect = section.getBoundingClientRect();
            const headerRect = header.getBoundingClientRect();
            const viewportHeight = getViewportHeight();
            const sectionAtSetPoint = sectionRect.top <= 4;
            const headerIsPinned = headerRect.top <= 0.5;
            const sectionStillActive = sectionRect.bottom > viewportHeight * 0.38;

            if (!sectionAtSetPoint || !headerIsPinned || !sectionStillActive) {
                return;
            }

            const snapLine = ruleRef.current
                ? ruleRef.current.getBoundingClientRect().bottom + 44
                : viewportHeight * 0.56;
            const getCardTitleTop = (card) => {
                const title = card.querySelector('[data-service-title]');
                return title
                    ? title.getBoundingClientRect().top
                    : card.getBoundingClientRect().top;
            };

            let nearestCard = cards[0];
            let nearestDistance = Math.abs(getCardTitleTop(cards[0]) - snapLine);

            cards.forEach(card => {
                const distance = Math.abs(getCardTitleTop(card) - snapLine);
                if (distance < nearestDistance) {
                    nearestCard = card;
                    nearestDistance = distance;
                }
            });

            if (!nearestCard || nearestDistance < 16 || nearestDistance > viewportHeight * 0.34) {
                return;
            }

            if (nearestCard === cards[0]) {
                return;
            }

            const targetTitleTop = getCardTitleTop(nearestCard);
            const sectionTopAlignedScrollTop = Math.max(0, Math.round(window.scrollY + sectionRect.top));
            const rawTargetScrollTop = Math.max(0, Math.round(window.scrollY + targetTitleTop - snapLine));
            const targetScrollTop = Math.max(sectionTopAlignedScrollTop, rawTargetScrollTop);

            lockSectionSnap(400);
            rafSmoothScroll(targetScrollTop, 340);
        };

        const handleScroll = () => {
            if (serviceSnapTimeoutRef.current !== null) {
                window.clearTimeout(serviceSnapTimeoutRef.current);
            }

            serviceSnapTimeoutRef.current = window.setTimeout(() => {
                serviceSnapTimeoutRef.current = null;
                maybeSnapNearestServiceCard();
            }, 220);
        };

        window.addEventListener('scroll', handleScroll, { passive: true });
        const unsubscribeViewportChanges = subscribeViewportChanges(handleScroll);

        return () => {
            window.removeEventListener('scroll', handleScroll);
            unsubscribeViewportChanges();

            if (serviceSnapTimeoutRef.current !== null) {
                window.clearTimeout(serviceSnapTimeoutRef.current);
                serviceSnapTimeoutRef.current = null;
            }
        };
    }, [isPreviewOpen]);

    // Phone stage: scroll position picks the service; nothing here cancels or blocks scrolling.
    useEffect(() => {
        if (!isRunway || typeof window === 'undefined') {
            return undefined;
        }

        const stepCount = phoneServices.length;
        let frameId = null;
        let settleTimeoutId = null;
        let settleFrameId = null;
        let isTouching = false;
        let settling = false;
        let direction = 1;
        let lastY = window.scrollY;

        const measure = () => {
            const section = sectionRef.current;
            const runway = stageRunwayRef.current;
            if (!section || !runway) return null;

            const runwayPx = runway.offsetHeight;
            if (runwayPx <= 0) return null;

            const sectionTop = section.getBoundingClientRect().top;
            return { sectionTop, runwayPx, stepPx: runwayPx / stepCount };
        };

        const sync = () => {
            frameId = null;
            const metrics = measure();
            if (!metrics) return;

            const raw = -metrics.sectionTop / metrics.stepPx;
            const index = Math.min(stepCount - 1, Math.max(0, activeServiceRef.current - 1));
            let nextIndex = index;

            if (raw >= index + 1 + STAGE_HYSTERESIS) {
                nextIndex = Math.min(stepCount - 1, Math.floor(raw));
            } else if (raw < index - STAGE_HYSTERESIS) {
                nextIndex = Math.max(0, Math.floor(raw));
            }

            if (nextIndex !== index) {
                activeServiceRef.current = nextIndex + 1;
                setActiveService(nextIndex + 1);
            }

            // The line moves once per service (a timed step), written straight to the DOM. Nothing on the stage follows the
            // finger: Sam (2026-12-13) "Some unnecessary parallax with the phone and the text."
            if (stageLineRef.current) {
                stageLineRef.current.style.transform = `scaleX(${((nextIndex + 1) / stepCount).toFixed(4)})`;
            }
        };

        // Once scrolling has fully stopped, re-centre the scroll position inside the current step.
        // Everything on screen is pinned at that point, so nothing visibly moves; it only makes the
        // next swipe need the same travel in either direction.
        //
        // "Fully stopped" is checked over several drawn frames, not only by a timer: when the page is busy the scroll events come late,
        // the timer fires while the swipe is still coasting, and moving the page then kills the swipe (a jump on iPhones).
        const waitForRest = () => {
            settleTimeoutId = null;
            let lastY = window.scrollY;
            let still = 0;
            const check = () => {
                const y = window.scrollY;
                still = Math.abs(y - lastY) < 0.5 ? still + 1 : 0;
                lastY = y;
                if (still >= 8) {
                    settleFrameId = null;
                    settle();
                    return;
                }
                settleFrameId = window.requestAnimationFrame(check);
            };
            settleFrameId = window.requestAnimationFrame(check);
        };

        const settle = () => {
            if (!STAGE_SETTLE_ENABLED || isTouching || isPreviewOpen) return;

            if (sectionSnapStateRef.current.isProgrammaticScroll) {
                settleTimeoutId = window.setTimeout(waitForRest, 300);
                return;
            }

            const metrics = measure();
            if (!metrics) return;

            const progressPx = -metrics.sectionTop;
            if (progressPx < -1 || progressPx > metrics.runwayPx - 2) return;

            // Centre on the service that is showing, not on raw position, so a rest never flips the text
            const index = Math.min(stepCount - 1, Math.max(0, activeServiceRef.current - 1));
            const delta = (index + 0.5) * metrics.stepPx - progressPx;
            if (Math.abs(delta) < 2) return;
            // On the way out (up from the first service, down from the last) a short swipe counts: putting it back made the section feel sticky
            if (direction < 0 && index === 0 && delta > 0) return;
            if (direction > 0 && index === stepCount - 1 && delta < 0) return;

            const startY = window.scrollY;
            const startTime = performance.now();
            const duration = 380;
            settling = true;
            const step = (now) => {
                const t = Math.min(1, (now - startTime) / duration);
                const eased = 1 - Math.pow(1 - t, 3);
                window.scrollTo({ top: Math.round(startY + delta * eased), behavior: 'instant' });
                settleFrameId = t < 1 ? window.requestAnimationFrame(step) : null;
                if (t >= 1) settling = false;
            };
            settleFrameId = window.requestAnimationFrame(step);
        };

        const cancelSettle = () => {
            if (settleTimeoutId !== null) {
                window.clearTimeout(settleTimeoutId);
                settleTimeoutId = null;
            }
            if (settleFrameId !== null) {
                window.cancelAnimationFrame(settleFrameId);
                settleFrameId = null;
            }
            settling = false;
        };

        const scheduleSettle = () => {
            if (settleFrameId !== null) return; // our own settle scroll is running
            if (settleTimeoutId !== null) window.clearTimeout(settleTimeoutId);
            settleTimeoutId = window.setTimeout(waitForRest, 180);
        };

        const handleScroll = () => {
            const y = window.scrollY;
            if (!settling && Math.abs(y - lastY) > 1) direction = y > lastY ? 1 : -1;
            lastY = y;
            if (frameId === null) frameId = window.requestAnimationFrame(sync);
            scheduleSettle();
        };

        const handleTouchStart = () => {
            isTouching = true;
            cancelSettle(); // the finger always wins
        };

        const handleTouchEnd = () => {
            isTouching = false;
            scheduleSettle();
        };

        sync();
        window.addEventListener('scroll', handleScroll, { passive: true });
        window.addEventListener('touchstart', handleTouchStart, { passive: true });
        window.addEventListener('touchend', handleTouchEnd, { passive: true });
        window.addEventListener('touchcancel', handleTouchEnd, { passive: true });
        window.addEventListener('wheel', cancelSettle, { passive: true });
        const unsubscribeViewportChanges = subscribeViewportChanges(handleScroll);

        return () => {
            window.removeEventListener('scroll', handleScroll);
            window.removeEventListener('wheel', cancelSettle);
            window.removeEventListener('touchstart', handleTouchStart);
            window.removeEventListener('touchend', handleTouchEnd);
            window.removeEventListener('touchcancel', handleTouchEnd);
            unsubscribeViewportChanges();

            if (frameId !== null) window.cancelAnimationFrame(frameId);
            cancelSettle();
        };
    }, [isRunway, isPreviewOpen]);

    // Pager mode: the browser's own scroll snapping pages the text; this only reads the position
    // (counter, progress line, 3D phone) and lines the stage up with the screen when it is used.
    useEffect(() => {
        if (!isPager || typeof window === 'undefined') {
            return undefined;
        }

        const scroller = stagePagerRef.current;
        if (!scroller) return undefined;

        const stepCount = phoneServices.length;
        let frameId = null;
        let alignFrameId = null;
        let restTimeoutId = null;
        let lastWindowY = window.scrollY;
        let direction = 1;

        const sync = () => {
            frameId = null;
            const section = sectionRef.current;
            if (!section) return;

            const sectionTop = section.getBoundingClientRect().top;
            const viewportHeight = getViewportHeight();
            const entered = sectionTop < viewportHeight * 0.55;
            setStageEntered((current) => {
                if (entered) return true;
                if (sectionTop > viewportHeight * 0.9) return false;
                return current;
            });

            const pagePx = scroller.firstElementChild?.offsetHeight || 1;
            const raw = scroller.scrollTop / pagePx;
            const index = Math.min(stepCount - 1, Math.max(0, Math.round(raw)));
            if (index + 1 !== activeServiceRef.current) {
                activeServiceRef.current = index + 1;
                setActiveService(index + 1);
            }

            if (stageLineRef.current) {
                const fill = entered ? clamp((raw + 1) / stepCount) : 0;
                stageLineRef.current.style.transform = `scaleX(${fill.toFixed(4)})`;
            }
        };

        const requestSync = () => {
            if (frameId === null) frameId = window.requestAnimationFrame(sync);
        };

        const cancelAlign = () => {
            if (alignFrameId !== null) {
                window.cancelAnimationFrame(alignFrameId);
                alignFrameId = null;
            }
        };

        // Bring the section's top to the top of the screen (page scroll only, never the text scroller)
        const alignSection = () => {
            const section = sectionRef.current;
            if (!STAGE_ALIGN_ENABLED || !section || alignFrameId !== null || isPreviewOpen) return;

            const delta = section.getBoundingClientRect().top;
            if (Math.abs(delta) < 3 || Math.abs(delta) > getViewportHeight() * 0.6) return;

            lockSectionSnap(520);
            const startY = window.scrollY;
            const startTime = performance.now();
            const step = (now) => {
                const t = Math.min(1, (now - startTime) / 360);
                const eased = 1 - Math.pow(1 - t, 3);
                window.scrollTo({ top: Math.round(startY + delta * eased), behavior: 'instant' });
                alignFrameId = t < 1 ? window.requestAnimationFrame(step) : null;
            };
            alignFrameId = window.requestAnimationFrame(step);
        };

        const handlePagerScroll = () => {
            requestSync();
            alignSection();
        };

        const handleWindowScroll = () => {
            const y = window.scrollY;
            if (Math.abs(y - lastWindowY) > 1) direction = y > lastWindowY ? 1 : -1;
            lastWindowY = y;
            requestSync();

            if (restTimeoutId !== null) window.clearTimeout(restTimeoutId);
            restTimeoutId = window.setTimeout(() => {
                restTimeoutId = null;
                const section = sectionRef.current;
                if (!section || direction > 0 || sectionSnapStateRef.current.isProgrammaticScroll) return;

                // Coming back up from below: if the stage is mostly on screen at rest, line it up
                const sectionTop = section.getBoundingClientRect().top;
                if (sectionTop < -3 && sectionTop > -getViewportHeight() * 0.46) alignSection();
            }, 220);
        };

        sync();
        scroller.addEventListener('scroll', handlePagerScroll, { passive: true });
        window.addEventListener('scroll', handleWindowScroll, { passive: true });
        window.addEventListener('touchstart', cancelAlign, { passive: true });
        window.addEventListener('wheel', cancelAlign, { passive: true });
        const unsubscribeViewportChanges = subscribeViewportChanges(requestSync);

        return () => {
            scroller.removeEventListener('scroll', handlePagerScroll);
            window.removeEventListener('scroll', handleWindowScroll);
            window.removeEventListener('touchstart', cancelAlign);
            window.removeEventListener('wheel', cancelAlign);
            unsubscribeViewportChanges();

            if (frameId !== null) window.cancelAnimationFrame(frameId);
            if (restTimeoutId !== null) window.clearTimeout(restTimeoutId);
            cancelAlign();
        };
    }, [isPager, isPreviewOpen]);

    // ?stagedebug: read-only numbers on screen, for screenshots from a real phone. Changes nothing.
    useEffect(() => {
        if (!STAGE_DEBUG || !isStage || typeof window === 'undefined') return undefined;

        const box = document.createElement('div');
        box.style.cssText = 'position:fixed;left:6px;bottom:6px;z-index:99999;padding:6px 8px;border-radius:8px;'
            + 'background:rgba(0,0,0,0.78);color:#fff;font:11px/1.35 Menlo,Consolas,monospace;white-space:pre;pointer-events:none';
        document.body.appendChild(box);

        let frameId = null;
        let lastY = window.scrollY;
        let lastT = performance.now();
        let speed = 0;
        let peak = 0;
        let touches = 0;
        let lastEvent = '-';
        const onTouchStart = () => { touches += 1; peak = 0; lastEvent = 'touchstart'; };
        const onTouchEnd = () => { lastEvent = 'touchend'; };
        window.addEventListener('touchstart', onTouchStart, { passive: true });
        window.addEventListener('touchend', onTouchEnd, { passive: true });

        const tick = (now) => {
            frameId = window.requestAnimationFrame(tick);
            const y = window.scrollY;
            const dt = now - lastT;
            if (dt > 0) speed = Math.round(((y - lastY) / dt) * 1000);
            peak = Math.max(peak, Math.abs(speed));
            lastY = y;
            lastT = now;

            const section = sectionRef.current;
            const pager = stagePagerRef.current;
            const runway = stageRunwayRef.current;
            const top = section ? Math.round(section.getBoundingClientRect().top) : 0;
            const stepPx = runway ? runway.offsetHeight / phoneServices.length : 0;
            box.textContent = [
                `mode ${STAGE_MODE}  service ${activeServiceRef.current}/${phoneServices.length}`,
                `winY ${Math.round(y)}  secTop ${top}`,
                runway ? `step ${Math.round(stepPx)}px  pos ${(stepPx ? -top / stepPx : 0).toFixed(2)}` : '',
                pager ? `inner ${Math.round(pager.scrollTop)}  page ${pager.firstElementChild?.offsetHeight ?? 0}px` : '',
                `speed ${speed}px/s  peak ${peak}`,
                `inner ${window.innerHeight}  vv ${Math.round(window.visualViewport?.height ?? 0)}  touches ${touches} ${lastEvent}`,
            ].filter(Boolean).join('\n');
        };
        frameId = window.requestAnimationFrame(tick);

        return () => {
            window.cancelAnimationFrame(frameId);
            window.removeEventListener('touchstart', onTouchStart);
            window.removeEventListener('touchend', onTouchEnd);
            box.remove();
        };
    }, [isStage]);

    useEffect(() => {
        if (isStage) return undefined;

        const cards = cardsRef.current.filter(Boolean);
        if (!cards.length) return;

        lastScrollYRef.current = window.scrollY;
        lastServiceChangeScrollYRef.current = window.scrollY;

        const checkActiveCard = () => {
            const viewportHeight = getViewportHeight();
            const mobileTriggerLine = ruleRef.current
                ? Math.max(ruleRef.current.getBoundingClientRect().bottom + 44, viewportHeight * 0.56)
                : viewportHeight * 0.56;
            const triggerLine = window.innerWidth < 768
                ? mobileTriggerLine
                : window.innerHeight * 0.62;
            let nextActiveService = parseInt(cards[0].dataset.service, 10);

            cards.forEach((card) => {
                const cardTop = card.getBoundingClientRect().top;
                const serviceNum = parseInt(card.dataset.service, 10);

                if (cardTop <= triggerLine) {
                    nextActiveService = serviceNum;
                }
            });

            const scrollingDown = window.scrollY >= lastScrollYRef.current;
            lastScrollYRef.current = window.scrollY;

            setActiveService((prev) => {
                if (window.innerWidth >= 768 || prev === nextActiveService) {
                    return nextActiveService;
                }

                const mobileStepTravel = viewportHeight * 0.12;
                const travelSinceLastChange = Math.abs(window.scrollY - lastServiceChangeScrollYRef.current);

                if (travelSinceLastChange < mobileStepTravel) {
                    return prev;
                }

                if (scrollingDown && nextActiveService > prev + 1) {
                    lastServiceChangeScrollYRef.current = window.scrollY;
                    return prev + 1;
                }

                if (!scrollingDown && nextActiveService < prev - 1) {
                    lastServiceChangeScrollYRef.current = window.scrollY;
                    return prev - 1;
                }

                lastServiceChangeScrollYRef.current = window.scrollY;
                return nextActiveService;
            });
        };

        // Check on scroll
        window.addEventListener('scroll', checkActiveCard, { passive: true });
        const unsubscribeViewportChanges = subscribeViewportChanges(checkActiveCard);
        checkActiveCard(); // Initial check

        return () => {
            window.removeEventListener('scroll', checkActiveCard);
            unsubscribeViewportChanges();
        };
    }, [isStage]);

    useEffect(() => () => {
        if (sectionSnapTimeoutRef.current !== null) {
            window.clearTimeout(sectionSnapTimeoutRef.current);
        }

        if (serviceSnapTimeoutRef.current !== null) {
            window.clearTimeout(serviceSnapTimeoutRef.current);
        }

        if (sectionSnapReleaseTimeoutRef.current !== null) {
            window.clearTimeout(sectionSnapReleaseTimeoutRef.current);
        }

        if (sectionSnapSettleTimeoutRef.current !== null) {
            window.clearTimeout(sectionSnapSettleTimeoutRef.current);
        }
    }, []);

    const mobilePhoneSpacerHeight = activeService === lastServiceId
        ? 'max(8svh, 72px)'
        : '42svh';
    const mobilePhoneStickyTop = '40svh';
    const mobilePhoneViewportHeight = 'calc(60svh + 100px)';
    const handleOpenPhonePreview = () => {
        onOpenPreview?.();
    };

    return (
        <section
            id="services"
            ref={sectionRef}
            className="relative overflow-x-clip bg-[#ffffff] text-gray-900 py-24"
            aria-labelledby="services-heading"
        >

            <div
                className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-[8.5rem] md:hidden"
                aria-hidden="true"
                style={{
                    background: 'linear-gradient(180deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.16) 38%, rgba(255,255,255,0.46) 66%, rgba(255,255,255,0.82) 86%, rgba(255,255,255,1) 100%)',
                }}
            />
            {/* A plain box. It used to carry an animated blur(0px) filter: it changed nothing you could see, but the moment it was applied it
                became the phone's reference box, so the phone jumped 96 px during loading, and the browser had to
                draw this whole tall section through a filter. */}
            <div className="isolate">
                <div className="mx-auto max-w-[1600px] px-6 md:px-8 lg:px-12">
                    <div className="mx-auto grid max-w-[1280px] grid-cols-1 items-start gap-8 lg:grid-cols-2 lg:gap-16">
                        <div className="hidden lg:block sticky top-24">
                            <div className="relative flex flex-col items-center -mt-[50px]">
                                {phoneSlot === 'desktop' && (
                                    <PhoneMockup
                                        activeService={activeService}
                                        shouldLoadMedia={shouldLoadPhoneMedia}
                                        suspendPlayback={isPreviewOpen}
                                    />
                                )}
                                <PhonePreviewButton
                                    onClick={handleOpenPhonePreview}
                                    className="absolute left-1/2 top-full -translate-x-1/2 -translate-y-6 z-20"
                                />
                            </div>
                        </div>

                        <div className="relative z-0 flex flex-col lg:pr-[40px]">
                            {/* On phones the header sits inside a full-screen pinned wrapper (the stage), so it
                                releases at the same moment as the 3D phone at the end of the section. */}
                            <div
                                className={isPager ? 'relative z-30 -mt-24 flex flex-col' : isStage ? 'sticky top-0 z-30 -mt-24' : 'contents'}
                                style={isStage ? { height: STAGE_HEIGHT } : undefined}
                            >
                            <div
                                ref={headerRef}
                                className={isStage ? 'relative z-10 shrink-0 bg-[#ffffff] pt-24' : 'sticky top-0 z-30 -mt-24 bg-[#ffffff] pt-24'}
                            >
                                {isStage && (
                                    <div
                                        className="absolute bottom-[17px] right-0 flex items-baseline gap-[0.35em] text-[12px] font-medium leading-[1.2] tracking-[0.08em] text-gray-400"
                                        style={{
                                            fontVariantNumeric: 'tabular-nums',
                                            opacity: stageEntered ? 1 : 0,
                                            transition: `opacity 400ms ${STAGE_EASE} 160ms`,
                                        }}
                                        aria-hidden="true"
                                    >
                                        <span className="block h-[1.2em] overflow-hidden text-gray-900">
                                            <span
                                                className="block"
                                                style={{
                                                    transform: `translate3d(0, ${-(activeService - 1) * 1.2}em, 0)`,
                                                    transition: `transform 560ms ${STAGE_EASE}`,
                                                }}
                                            >
                                                {phoneServices.map((service) => (
                                                    <span key={service.id} className="block h-[1.2em]">
                                                        {String(service.id).padStart(2, '0')}
                                                    </span>
                                                ))}
                                            </span>
                                        </span>
                                        <span>/</span>
                                        <span>{String(phoneServices.length).padStart(2, '0')}</span>
                                    </div>
                                )}
                                <h2
                                    id="services-heading"
                                    className="mb-4 font-medium leading-[1.06] tracking-[-0.04em] text-gray-900"
                                    style={{ fontSize: 'clamp(1.25rem, 2.5vw, var(--text-h2))' }}
                                >
                                    <span
                                        ref={headerLineOneRef}
                                        className="block transition-none md:transition-[opacity,transform] md:duration-300 md:ease-out"
                                        style={{ opacity: typeof window === 'undefined' || window.innerWidth >= 768 || STAGE_MODE === 'runway' ? 1 : 0 }}
                                    >
                                        Our services extend the
                                    </span>
                                    <span
                                        ref={headerLineTwoRef}
                                        className="block transition-none md:transition-[opacity,transform] md:duration-300 md:ease-out"
                                        style={{ opacity: typeof window === 'undefined' || window.innerWidth >= 768 || STAGE_MODE === 'runway' ? 1 : 0 }}
                                    >
                                        entire customer journey.
                                    </span>
                                </h2>
                                <div className="relative">
                                    <div
                                        ref={ruleRef}
                                        className="relative z-10 h-px w-full transition-none md:transition-[opacity,transform] md:duration-300 md:ease-out"
                                        style={{
                                            opacity: typeof window === 'undefined' || window.innerWidth >= 768 || STAGE_MODE === 'runway' ? 1 : 0,
                                            background: 'linear-gradient(90deg, rgba(156,163,175,0.9) 0%, rgba(156,163,175,0.5) 45%, rgba(156,163,175,0.15) 75%, rgba(156,163,175,0) 100%)',
                                        }}
                                    >
                                        {isStage && (
                                            <div
                                                ref={stageLineRef}
                                                className="absolute inset-0 origin-left bg-gray-900"
                                                style={{
                                                    transform: 'scaleX(0)',
                                                    transition: `transform ${isRunway ? 560 : 260}ms ${STAGE_EASE}`,
                                                }}
                                                aria-hidden="true"
                                            />
                                        )}
                                    </div>
                                    <div
                                        className="pointer-events-none absolute inset-x-0 top-full h-10"
                                        aria-hidden="true"
                                        style={{
                                            background: 'linear-gradient(180deg, rgba(255,255,255,0.92) 0%, rgba(255,255,255,0.72) 34%, rgba(255,255,255,0.32) 68%, rgba(255,255,255,0) 100%)',
                                        }}
                                    />
                                </div>
                                {isRunway && (
                                    <div className="absolute inset-x-0 top-full select-none">
                                        {phoneServices.map((service, index) => {
                                            const activeIndex = activeService - 1;
                                            const state = !stageEntered || index > activeIndex
                                                ? 'upcoming'
                                                : index < activeIndex ? 'past' : 'active';

                                            return (
                                                <div
                                                    key={service.id}
                                                    className="absolute inset-x-0"
                                                    style={{ top: STAGE_TITLE_OFFSET_PX }}
                                                >
                                                    <h3
                                                        className="mb-4 font-normal leading-[1.12] tracking-[-0.02em] text-gray-900"
                                                        style={{ ...getStageTextStyle(state, { delay: 70, distance: 30 }), fontSize: 'var(--text-h5)' }}
                                                    >
                                                        <span className="block" >{service.title}</span>
                                                    </h3>
                                                    <p
                                                        className="max-w-[500px] leading-[1.8] text-gray-500"
                                                        style={{ ...getStageTextStyle(state, { delay: 150, distance: 24 }), fontSize: 'var(--text-sm)' }}
                                                    >
                                                        <span className="block" >{service.description}</span>
                                                    </p>
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                            {isPager && (
                                <div
                                    ref={stagePagerRef}
                                    className="stage-pager relative min-h-0 flex-1 select-none overflow-y-auto overflow-x-hidden"
                                    style={{
                                        scrollSnapType: 'y mandatory',
                                        scrollbarWidth: 'none',
                                        opacity: stageEntered ? 1 : 0,
                                        transition: `opacity 420ms ${STAGE_EASE} 80ms`,
                                        // Text is only visible in the slot under the header; the next service fades in as it arrives
                                        WebkitMaskImage: 'linear-gradient(to bottom, #000 0px, #000 170px, transparent 225px)',
                                        maskImage: 'linear-gradient(to bottom, #000 0px, #000 170px, transparent 225px)',
                                    }}
                                >
                                    {phoneServices.map((service) => (
                                        <div
                                            key={service.id}
                                            style={{
                                                height: STAGE_PAGE_HEIGHT,
                                                paddingTop: STAGE_TITLE_OFFSET_PX,
                                                scrollSnapAlign: 'start',
                                                scrollSnapStop: 'always',
                                            }}
                                        >
                                            <div id={service.anchorId} style={{ scrollMarginTop: STAGE_HEADER_PX + STAGE_TITLE_OFFSET_PX }} />
                                            <h3
                                                className="mb-4 font-normal leading-[1.12] tracking-[-0.02em] text-gray-900"
                                                style={{ fontSize: 'var(--text-h5)' }}
                                            >
                                                {service.title}
                                            </h3>
                                            <p
                                                className="max-w-[500px] leading-[1.8] text-gray-500"
                                                style={{ fontSize: 'var(--text-sm)' }}
                                            >
                                                {service.description}
                                            </p>
                                        </div>
                                    ))}
                                    <div aria-hidden="true" style={{ height: `calc(100% - ${STAGE_PAGE_HEIGHT})` }} />
                                </div>
                            )}
                            </div>

                            {isRunway && (
                                <div ref={stageRunwayRef} aria-hidden="true">
                                    {phoneServices.map((service) => (
                                        <div
                                            key={service.id}
                                            id={service.anchorId}
                                            style={{
                                                height: `${STAGE_STEP_SVH}svh`,
                                                scrollMarginTop: `calc(${STAGE_HEIGHT} - ${STAGE_STEP_SVH / 2}svh)`,
                                            }}
                                        />
                                    ))}
                                </div>
                            )}

                            {!isStage && (
                            <div className="services-content">
                                <div className="flex flex-col gap-[45svh] md:gap-[20vh] pb-64">
                                    {phoneServices.map((service, index) => (
                                        <ServiceCard
                                            key={service.id}
                                            ref={(el) => (cardsRef.current[index] = el)}
                                            service={service}
                                            index={index}
                                            activeServiceId={activeService}
                                            isActive={activeService === service.id}
                                            isFirst={index === 0}
                                            isLast={index === phoneServices.length - 1}
                                            headerRef={headerRef}
                                            ruleRef={ruleRef}
                                        />
                                    ))}
                                    <div
                                        aria-hidden="true"
                                        className="pointer-events-none transition-[height] duration-300 md:hidden"
                                        style={{ height: mobilePhoneSpacerHeight }}
                                    />
                                </div>
                            </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* On the stage this layer has the same box as the text's pinned wrapper (same start, height and end), so the phone and the text
                    pin and let go on the same pixel and travel as one. The phone used to pin 242 px before the text. */}
                <div className={`pointer-events-none absolute inset-x-0 top-0 z-20 md:hidden ${isStage ? 'bottom-24' : 'bottom-0'}`}>
                    <div
                        className="sticky"
                        style={isStage ? { top: 0, height: STAGE_HEIGHT } : { top: mobilePhoneStickyTop }}
                    >
                        <div
                            className={`${isStage ? 'absolute inset-x-0 top-[40svh]' : 'relative'} overflow-visible rounded-t-[1.9rem] bg-transparent`}
                            style={{
                                height: mobilePhoneViewportHeight,
                                transform: 'translateZ(0)',
                                backfaceVisibility: 'hidden',
                            }}
                        >
                            <div className="absolute left-1/2 top-[-10px] -translate-x-[35%]" aria-hidden="true">
                                <div
                                    className="w-[25.8rem] max-w-none"
                                    style={{
                                        transform: 'translateZ(0) rotate(16deg) scale(1.1)',
                                        transformOrigin: 'top center',
                                        backfaceVisibility: 'hidden',
                                    }}
                                >
                                    {phoneSlot === 'mobile' && (
                                        <PhoneMockup
                                            activeService={activeService}
                                            shouldLoadMedia={shouldLoadPhoneMedia}
                                            suspendPlayback={isPreviewOpen}
                                            flipped={phoneFlipped}
                                            className="w-full"
                                        />
                                    )}
                                </div>
                            </div>
                            {USE_JUX_PHONE && (
                                <div className="pointer-events-auto absolute bottom-[168px] right-4 z-30">
                                    <PhoneFlipButton pressed={phoneFlipped} onClick={() => setPhoneFlipped((value) => !value)} />
                                </div>
                            )}
                            <div className="pointer-events-auto absolute bottom-[114px] right-4 z-30">
                                <PhonePreviewButton onClick={handleOpenPhonePreview} compact />
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <MediaLightbox
                isOpen={isPreviewOpen}
                slides={phonePreviewSlides}
                initialIndex={Math.max(0, activeService - 1)}
                onClose={onClosePreview}
                title="Phone Preview"
                showTitle={false}
                closeLabel="Close phone preview gallery"
                zIndexClassName="z-50"
                bounds={previewBounds}
                lockScroll={false}
                trapScroll
                overlayBackgroundColor="rgba(255, 255, 255, 0.53125)"
                chromeTone="dark"
            />

            {/* Darkness Creep Upwards Overlay */}
            <div 
                className="pointer-events-none absolute bottom-[-1px] left-0 z-30 w-full h-[180px] md:h-[260px]"
                style={{ 
                    background: 'linear-gradient(to top, rgba(0, 0, 0, 1) 0%, rgba(0, 0, 0, 0.85) 15%, rgba(0, 0, 0, 0.65) 30%, rgba(0, 0, 0, 0.45) 45%, rgba(0, 0, 0, 0.28) 60%, rgba(0, 0, 0, 0.15) 75%, rgba(0, 0, 0, 0.05) 88%, rgba(0, 0, 0, 0) 100%)' 
                }}
                aria-hidden="true"
            />
        </section>
    );
}

// Gradient backgrounds for each service screen
const serviceScreenStyles = [
    { image: phoneSlideImages[0] ?? null },
    { video: phoneSlideVideos[0] ?? null },
    { video: phoneSlideVideos[1] ?? null },
    { image: phoneSlideImages[1] ?? null, fitWidthTop: true },
];

// The Jux phone: one video, not two. Sam (2026-12-13): "I don't want to have two videos in the phone when we're going through
// sections. Use the second video for the 2nd and 3rd stop on the phone swipes. Having two videos is redundant they show similar
// things." The second video (slide3) plays on through stops 2 and 3. The phone no longer uses the first (slide2); the preview gallery still lists every slide.
const juxVideoStop = { ...serviceScreenStyles[2], poster: juxVideoStart };
const juxScreenStyles = [{ image: juxScreenFirst }, juxVideoStop, juxVideoStop, { image: juxScreenLast }];

const phoneServiceUtilityCards = {
    1: {
        primary: ['Architectural Renders', 'Concept Visualization', 'High-Resolution Output', 'Product Breakdowns', 'Multi-Angle Views'],
        programs: [
            { label: 'C4D', tint: 'bg-[#1f2937] text-white' },
            { label: 'Redshift', tint: 'bg-[#7c2d12] text-white' },
            { label: 'SketchUp', tint: 'bg-[#b45309] text-[#fde68a]' },
            { label: 'Three', tint: 'bg-[#0f172a] text-[#e2e8f0]' },
        ],
    },
    2: {
        primary: ['Hero reels', 'Social loops', 'Micro-interactions', 'UI motion', 'UX flows'],
        programs: [
            { label: 'AE', tint: 'bg-[#312e81] text-[#c4b5fd]' },
            { label: 'PR', tint: 'bg-[#3b0764] text-[#f0abfc]' },
            { label: 'C4D', tint: 'bg-[#1f2937] text-white' },
            { label: 'Rive', tint: 'bg-[#0f172a] text-[#93c5fd]' },
        ],
    },
    3: {
        primary: ['Material Previews', 'Packaging Mockups', 'SKU Variations', 'Label Swaps', 'Finish Options'],
        programs: [
            { label: 'PS', tint: 'bg-[#172554] text-[#93c5fd]' },
            { label: 'Ai', tint: 'bg-[#431407] text-[#fdba74]' },
            { label: 'C4D', tint: 'bg-[#1f2937] text-white' },
            { label: 'Esko', tint: 'bg-[#111827] text-[#d1d5db]' },
        ],
    },
    4: {
        primary: ['Interactive Product Pages', '3D Viewers', 'Product Customizers', 'Custom Storefronts', 'Fast, Clean Builds'],
        programs: [
            { label: 'Figma', tint: 'bg-[#111827] text-white' },
            { label: 'React', tint: 'bg-[#083344] text-[#67e8f9]' },
            { label: 'Shopify', tint: 'bg-[#14532d] text-[#86efac]' },
            { label: 'Three', tint: 'bg-[#0f172a] text-[#e2e8f0]' },
        ],
    },
};

const programBrandMap = {
    c4d: { name: 'Cinema 4D', monogram: 'C4D', accent: '#011A6A', surface: '#EEF4FF' },
    redshift: { name: 'Redshift', monogram: 'RS', accent: '#E05A1B', surface: '#FFF4ED' },
    ps: { name: 'Photoshop', monogram: 'Ps', accent: '#31A8FF', surface: '#EAF5FF' },
    ai: { name: 'Illustrator', monogram: 'Ai', accent: '#FF9A00', surface: '#FFF3E0' },
    ae: { name: 'After Effects', monogram: 'Ae', accent: '#9999FF', surface: '#F2EEFF' },
    pr: { name: 'Premiere Pro', monogram: 'Pr', accent: '#EA77FF', surface: '#FAEEFF' },
    rive: { name: 'Rive', monogram: 'Rv', accent: '#38BDF8', surface: '#ECFEFF' },
    sketchup: { name: 'SketchUp', monogram: 'Sk', accent: '#005F9E', surface: '#EDF6FF' },
    esko: { name: 'Esko', monogram: 'Es', accent: '#A3B18A', surface: '#F5F8ED' },
    figma: { name: 'Figma', monogram: 'Fg', accent: '#F24E1E', surface: '#FFF1EE' },
    react: { name: 'React', monogram: 'Re', accent: '#0891B2', surface: '#ECFEFF' },
    shopify: { name: 'Shopify', monogram: 'Sh', accent: '#5D8C42', surface: '#F1F8EC' },
    three: { name: 'Three.js', monogram: '3D', accent: '#111111', surface: '#F3F4F6' },
};

const getProgramBrand = (label) => programBrandMap[label.trim().toLowerCase()] ?? {
    name: label,
    monogram: label.slice(0, 2),
    accent: '#111827',
    surface: '#F3F4F6',
};

function ProgramMark({ label }) {
    const brand = getProgramBrand(label);

    return (
        <span
            className="inline-flex items-center gap-2.5 text-[11px] font-normal tracking-[-0.01em] text-gray-500"
            title={brand.name}
        >
            <span
                className="flex h-7 w-7 items-center justify-center rounded-full ring-1 ring-black/5"
                style={{ backgroundColor: brand.surface ?? '#FFFFFF' }}
                aria-hidden="true"
            >
                <span
                    className="font-semibold tracking-[-0.04em]"
                    style={{ color: brand.accent, fontSize: '10px' }}
                >
                    {brand.monogram}
                </span>
            </span>
            <span className="whitespace-nowrap font-light">{brand.name}</span>
        </span>
    );
}

function PhoneMockup({ activeService, shouldLoadMedia = false, suspendPlayback = false, stepTurn = false, flipped = false, className = '' }) {
    const placeholder = (
        <div
            className={className ? `relative ${className}` : 'relative'}
            style={className ? { aspectRatio: '523 / 794' } : { width: '523px', height: '794px' }}
        >
            {/* Pre-load placeholder for layout stability */}
            {USE_JUX_PHONE
                ? <img src={juxPhonePoster} alt="" className="absolute inset-0 h-full w-full" draggable={false} />
                : <div className="absolute inset-x-0 bottom-0 top-[60px] rounded-t-[60px] bg-black/5 animate-pulse" />}
        </div>
    );

    if (!shouldLoadMedia) {
        return placeholder;
    }

    const Phone3D = USE_JUX_PHONE ? JuxPhone3D : WebGLPhone;

    return (
        <Suspense fallback={placeholder}>
            <Phone3D
                activeService={activeService}
                screenStyles={USE_JUX_PHONE ? juxScreenStyles : serviceScreenStyles}
                suspendPlayback={suspendPlayback}
                stepTurn={stepTurn}
                {...(USE_JUX_PHONE ? { flipped, poster: juxPhonePoster } : {})}
                className={className ? `relative ${className}` : 'relative'}
                style={className ? { aspectRatio: '523 / 794' } : { width: '523px', height: '794px' }}
            />
        </Suspense>
    );
}

function PhoneScreen({ service, screenStyle, isActive, shouldPrime, shouldLoadMedia, suspendPlayback }) {
    const hasImageBackground = Boolean(screenStyle.image);
    const hasVideoBackground = Boolean(screenStyle.video);
    const hasMediaBackground = hasImageBackground || hasVideoBackground;
    const fitWidthTop = Boolean(screenStyle.fitWidthTop);
    const videoRef = useRef(null);
    const [hasAttachedMedia, setHasAttachedMedia] = useState(false);
    const [isVideoReady, setIsVideoReady] = useState(false);

    useEffect(() => {
        if (shouldLoadMedia && shouldPrime) {
            setHasAttachedMedia(true);
        }
    }, [shouldLoadMedia, shouldPrime]);

    useEffect(() => {
        if (!hasVideoBackground) {
            return;
        }

        if (!hasAttachedMedia) {
            setIsVideoReady(false);
            return;
        }

        const video = videoRef.current;
        if (!video) {
            return;
        }

        setIsVideoReady(video.readyState >= 2);
    }, [hasAttachedMedia, hasVideoBackground]);

    useEffect(() => {
        const video = videoRef.current;
        if (!video || !hasVideoBackground || !hasAttachedMedia) {
            return;
        }

        if (isActive && !suspendPlayback) {
            const playPromise = video.play();
            if (playPromise?.catch) {
                playPromise.catch(() => {});
            }
            return;
        }

        video.pause();
    }, [hasAttachedMedia, hasVideoBackground, isActive, suspendPlayback]);

    return (
        <div
            className={`absolute inset-0 flex flex-col items-center justify-center text-center transition-all duration-700 ${isActive ? 'opacity-100 scale-100' : 'opacity-0 scale-105'
                }`}
            style={hasMediaBackground ? { backgroundColor: hasVideoBackground ? '#000000' : undefined } : screenStyle}
        >
            {hasImageBackground && (
                <img
                    src={hasAttachedMedia ? screenStyle.image : undefined}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className={fitWidthTop
                        ? 'absolute left-0 top-0 w-full h-auto'
                        : 'absolute inset-0 h-full w-full object-cover object-center'}
                />
            )}
            {hasVideoBackground && (
                <>
                    <div
                        className={`absolute inset-0 bg-black transition-opacity duration-300 ${isVideoReady ? 'opacity-0' : 'opacity-100'}`}
                        aria-hidden="true"
                    />
                    <video
                        ref={videoRef}
                        src={hasAttachedMedia ? screenStyle.video : undefined}
                        className={`absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-300 ${isVideoReady ? 'opacity-100' : 'opacity-0'}`}
                        muted
                        loop
                        playsInline
                        preload={hasAttachedMedia ? 'auto' : 'none'}
                        onLoadedData={() => setIsVideoReady(true)}
                    />
                </>
            )}
            {/* Decorative content inside the phone screen */}
            {!hasMediaBackground && (
                <div className="relative z-10 flex flex-col items-center gap-3 px-6">
                    <div className="text-[9px] uppercase tracking-[0.2em] text-white/70 font-semibold">
                        {service.displayLabel}
                    </div>
                    <div className="text-[44px] font-extrabold text-white leading-none drop-shadow-lg">
                        {service.stat}
                    </div>
                    <div className="text-[11px] text-white/60 font-medium">
                        {service.statLabel}
                    </div>
                    {/* Decorative bar */}
                    <div className="w-24 h-[3px] bg-white/30 rounded-full mt-2">
                        <div
                            className="h-full bg-white rounded-full transition-all duration-700"
                            style={{ width: isActive ? '100%' : '0%' }}
                        />
                    </div>
                </div>
            )}
        </div>
    );
}

function WidgetCard({ service, screenStyle }) {
    return (
        <div
            className="bg-white rounded-2xl shadow-xl p-4 w-[140px] border border-gray-100"
            style={{
                boxShadow: '0 8px 32px rgba(0,0,0,0.12), 0 2px 8px rgba(0,0,0,0.08)',
            }}
        >
            <div className="text-[8px] uppercase tracking-[0.15em] text-gray-400 font-semibold mb-1">
                {service.displayLabel}
            </div>
            <div className="text-[22px] font-extrabold text-gray-900 leading-none mb-1">
                {service.stat}
            </div>
            <div className="text-[9px] text-gray-500 mb-3">{service.statLabel}</div>
            {/* Mini progress bar */}
            <div className="w-full h-[3px] bg-gray-100 rounded-full overflow-hidden">
                <div
                    className="h-full rounded-full"
                    style={{ width: '75%', ...screenStyle }}
                />
            </div>
        </div>
    );
}

const ServiceCard = React.forwardRef(({ service, activeServiceId, isActive, isFirst, isLast, headerRef, ruleRef }, ref) => {
    const [opacity, setOpacity] = React.useState(() => (
        typeof window !== 'undefined' && window.innerWidth < 768 ? 1 : 0.24
    ));
    const cardRef = React.useRef(null);
    const revealProgress = useMobileRevealProgress(cardRef, { start: 0.62, end: 0.34 });
    const isMobileViewport = typeof window !== 'undefined' && window.innerWidth < 768;

    React.useEffect(() => {
        const card = cardRef.current;
        if (!card) return;

        const inactiveOpacity = 0.34;
        const upcomingHiddenOpacity = 0.16;
        const fadeEndZone = 420;
        const minimumPassedOpacity = 0.22;
        const fadeTriggerOffset = 10;
        const fadeStartDelay = 120;

        const updateOpacity = () => {
            if (window.innerWidth < 768) {
                setOpacity(1);
                return;
            }

            const viewportHeight = getViewportHeight();
            const revealStart = viewportHeight * 0.9;
            const revealEnd = viewportHeight * 0.74;
            const rect = card.getBoundingClientRect();
            const cardTop = rect.top;
            const isPastActive = service.id < activeServiceId;
            const headerStuck = headerRef?.current
                ? headerRef.current.getBoundingClientRect().top <= 0.5
                : false;
            const linePosition = ruleRef?.current
                ? ruleRef.current.getBoundingClientRect().bottom + fadeTriggerOffset - fadeStartDelay
                : 208;
            const distanceFromLine = cardTop - linePosition;

            if (headerStuck && distanceFromLine <= 0) {
                const fadeProgress = Math.min(1, Math.abs(distanceFromLine) / fadeEndZone);
                const startingOpacity = isActive || isPastActive ? 1 : inactiveOpacity;
                const nextOpacity = startingOpacity - fadeProgress * (startingOpacity - minimumPassedOpacity);

                setOpacity(Math.max(minimumPassedOpacity, nextOpacity));
                return;
            }

            if (isPastActive) {
                setOpacity(1);
                return;
            }

            if (!isActive) {
                const revealProgress = Math.max(0, Math.min(1, (revealStart - cardTop) / (revealStart - revealEnd)));
                const nextOpacity = upcomingHiddenOpacity + revealProgress * (inactiveOpacity - upcomingHiddenOpacity);

                setOpacity(nextOpacity);
                return;
            }

            setOpacity(isActive ? 1 : inactiveOpacity);
        };

        window.addEventListener('scroll', updateOpacity, { passive: true });
        const unsubscribeViewportChanges = subscribeViewportChanges(updateOpacity);
        updateOpacity(); // Initial check

        return () => {
            window.removeEventListener('scroll', updateOpacity);
            unsubscribeViewportChanges();
        };
    }, [activeServiceId, headerRef, isActive, ruleRef, service.id]);

    return (
        <div
            ref={(el) => {
                cardRef.current = el;
                if (typeof ref === 'function') {
                    ref(el);
                } else if (ref) {
                    ref.current = el;
                }
            }}
            data-service={service.id}
            className={`service-card transition-opacity duration-300 ease-out select-none md:select-text ${isFirst ? 'pt-8 md:pt-12' : ''} ${isLast ? 'pb-12' : ''}`}
            style={{
                opacity: opacity,
                transform: isMobileViewport || isActive ? 'translateY(0)' : 'translateY(5px)',
            }}
        >
            <CardContent service={service} revealProgress={revealProgress} />
        </div>
    );
});

ServiceCard.displayName = 'ServiceCard';

function CardContent({ service, revealProgress }) {
    const utilityCard = phoneServiceUtilityCards[service.id];
    const titleProgress = getStaggeredProgress(revealProgress, 0);
    const descriptionProgress = getStaggeredProgress(revealProgress, 0.16);
    const utilityProgress = getStaggeredProgress(revealProgress, 0.32);
    const isMobileViewport = typeof window !== 'undefined' && window.innerWidth < 768;
    const getCardRevealStyle = (progress, distance) => (
        isMobileViewport
            ? { opacity: progress }
            : getRevealStyle(progress, distance)
    );

    return (
        <>
            <h3
                id={service.anchorId}
                data-service-title
                className="mb-4 scroll-mt-28 font-normal leading-[1.12] tracking-[-0.02em] text-gray-900 transition-opacity duration-200 ease-out md:scroll-mt-[15rem] md:transition-[opacity,transform] md:duration-300"
                style={{ ...getCardRevealStyle(titleProgress, 28), fontSize: 'var(--text-h5)' }}
            >
                {service.title}
            </h3>
            <p
                className="mb-6 max-w-[500px] leading-[1.8] text-gray-500 transition-opacity duration-200 ease-out md:transition-[opacity,transform] md:duration-300"
                style={{ ...getCardRevealStyle(descriptionProgress, 22), fontSize: 'var(--text-sm)' }}
            >
                {service.description}
            </p>
            {utilityCard && (
                <div
                    className="hidden max-w-[560px] rounded-[1.35rem] border border-gray-200 bg-[#f4f4f1] p-5 transition-[opacity,transform] duration-300 ease-out md:block"
                    style={getRevealStyle(utilityProgress, 18)}
                >
                    <div className="flex flex-wrap gap-2">
                        {utilityCard.primary.map((keyword) => (
                            <span
                                key={keyword}
                                className="rounded-full border border-gray-200 bg-white px-3 py-1.5 font-medium text-gray-800"
                                style={{ fontSize: 'var(--text-xs)' }}
                            >
                                {keyword}
                            </span>
                        ))}
                    </div>
                    <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-gray-200 pt-4">
                        {utilityCard.programs.map((program) => (
                            <ProgramMark key={program.label} label={program.label} />
                        ))}
                    </div>
                </div>
            )}
        </>
    );
}
