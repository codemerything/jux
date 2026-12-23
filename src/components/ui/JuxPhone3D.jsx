import React, { useEffect, useRef, useState } from 'react';
import { createJuxPhone } from './juxPhone/jux-phone.js';
import { afterBoot, bootDone, isBooting } from '../../boot';

// The Jux phone model in the browser (built and tuned in jux-lab/phone-web). A drop-in for WebGLPhone: same props.
// The home page's phone since 2026-12-13 (?phone=old shows the previous one).
// Its model, textures and decoder are the static files already on the site under /lab/phone/.
// Tuning from the URL on a real device: ?phonezoom=1.3 (how big it sits), ?phoneside=back (which side faces out),
// ?phonepr=1.5 (pixel ratio cap), ?phonestats=1 (frames a second readout, bottom left).
// Cast shadows are off on phones: Sam's phone flickered with them and ran best with ?phoneshadows=0 (2026-12-12), so that is
// the default below 768 px. ?phoneshadows=1 turns them on there, ?phoneshadows=0 turns them off on desktop too.
// Also for testing on a device: ?phonesee=0 (see-through parts stay off),
// ?phoneshadow=2 (shadows every 2nd frame), ?phoneshadowsize=1024.
const ASSET_BASE = '/lab/phone/';
const SCREEN_W = 690;
const SCREEN_H = 1480; // the screen opening is 69 x 148 mm

const readParam = (name) => {
    try {
        return new URLSearchParams(window.location.search).get(name);
    } catch {
        return null;
    }
};

// One phone for the whole page, started early. Sam (2026-12-12): "the phone takes like 7 seconds to load ... It seems wrong to have
// the phone load wheel on an empty section." It used to start only when the services section came near. Now Services.jsx calls
// warmJuxPhone() as soon as the page has settled: the files download, the model decodes and the shaders link in the background,
// in a box parked off screen (nothing is drawn there). When a phone slot mounts it moves that box into place, so the phone is
// normally already there. The box is parked again on unmount and reused, never rebuilt.
const PARKED = 'position:fixed;left:-10000px;top:0;width:413px;height:627px;pointer-events:none';
let shared = null;

// Starting the phone has a few steps that each block the page (a graphics context, the room light, the shaders). On a first visit they
// used to land right on the visitor's first swipe and the page froze half way into the white section. Each step now waits until
// nobody is touching or scrolling; the still of the phone is showing meanwhile. After 6 s of waiting in all it goes ahead anyway.
const makeBreathe = () => {
    let touching = false;
    let lastMove = -Infinity;
    let budget = 6000;
    const moved = () => { lastMove = performance.now(); };
    const down = () => { touching = true; moved(); };
    const up = (event) => { touching = event.touches.length > 0; moved(); };
    window.addEventListener('scroll', moved, { passive: true });
    window.addEventListener('wheel', moved, { passive: true });
    window.addEventListener('touchstart', down, { passive: true });
    window.addEventListener('touchend', up, { passive: true });
    window.addEventListener('touchcancel', up, { passive: true });
    const breathe = async () => {
        if (isBooting()) {                           // behind the loading screen: only let the screen draw, nobody can be scrolling
            await new Promise((resolve) => { setTimeout(resolve, 0); });
            return;
        }
        const from = performance.now();
        do {
            // two drawn frames at least, so scroll events that were held up by the last step get in before we look
            await new Promise((resolve) => { const t = setTimeout(resolve, 120); requestAnimationFrame(() => requestAnimationFrame(() => { clearTimeout(t); resolve(); })); });
        } while ((touching || performance.now() - lastMove < 250) && performance.now() - from < budget);
        budget = Math.max(0, budget - (performance.now() - from));
    };
    const stop = () => {
        window.removeEventListener('scroll', moved);
        window.removeEventListener('wheel', moved);
        window.removeEventListener('touchstart', down);
        window.removeEventListener('touchend', up);
        window.removeEventListener('touchcancel', up);
    };
    return { breathe, stop };
};

export function warmJuxPhone() {
    if (shared) return shared;
    const host = document.createElement('div');
    host.style.cssText = PARKED;
    document.body.appendChild(host);
    const hooks = { onFrame: null };
    const narrow = window.innerWidth <= 768;
    const zoom = Number.parseFloat(readParam('phonezoom'));
    const pixelRatio = Number.parseFloat(readParam('phonepr'));
    const shadowEvery = Number.parseInt(readParam('phoneshadow'), 10);
    const shadowSize = Number.parseInt(readParam('phoneshadowsize'), 10);
    const seeScale = Number.parseFloat(readParam('phonetrans'));
    const lite = readParam('phonemodel') === 'lite' || (readParam('phonemodel') !== 'full' && narrow);
    const pace = makeBreathe();
    shared = { host, hooks, viewer: null, promise: null };
    shared.promise = createJuxPhone(host, {
        base: ASSET_BASE,
        transparent: true,
        floorShadow: false,
        orbit: false,
        idle: true,
        view: readParam('phoneside') === 'back' ? 'uprightBack' : 'upright',
        zoom: Number.isFinite(zoom) && zoom >= 0.6 && zoom <= 2.2 ? zoom : 1.3,
        screenRaw: true,
        pixelRatio: Number.isFinite(pixelRatio) && pixelRatio >= 0.75 && pixelRatio <= 3 ? pixelRatio : 2,
        // Phones get a lighter copy of the model (the armour at half the triangles) with its own 1024 px shadow pictures:
        // less to download and about 40% less to draw every frame. ?phonemodel=full or =lite forces one or the other.
        modelSuffix: lite ? '-lite' : '',
        aoSuffix: lite ? '_lite' : '',
        // Sam (2026-12-13): the turn "can drop to like 30 fps" on his phone. The back is the costly side: its see-through parts make
        // the renderer draw the phone twice into a second buffer. On phones that buffer is half size (a quarter of the pixels);
        // what is seen through the frost is blurred anyway. ?phonetrans=1 puts it back to full size for comparison.
        transmissionScale: seeScale >= 0.25 && seeScale <= 1 ? seeScale : (narrow ? 0.5 : 1),
        // with the half-size buffer the dot matrix would go soft behind its glass, so on phones the glass is a plain tinted pane
        plainSmoke: readParam('phonesmoke') === 'plain' || (readParam('phonesmoke') !== 'glass' && narrow),
        // When cast shadows are on they are full size and redrawn every frame
        shadowSize: [512, 1024, 2048].includes(shadowSize) ? shadowSize : 2048,
        shadowEvery: shadowEvery >= 1 && shadowEvery <= 4 ? shadowEvery : 1,
        castShadows: readParam('phoneshadows') === '1' || (readParam('phoneshadows') !== '0' && !narrow),
        onFrame: () => hooks.onFrame?.(),
        breathe: pace.breathe,
    }).then((created) => {
        shared.viewer = created;
        window.__juxPhoneReadyAt = Math.round(performance.now());      // ms after the page opened; read by the load-time test
        // Sized by the box, never by the canvas's own pixel size; up and down swipes stay with the page
        created.renderer.domElement.style.cssText = 'position:absolute;top:0;left:0;width:100%;height:100%;display:block;outline:none;touch-action:pan-y';
        return created;
    });
    shared.promise.then(pace.stop, pace.stop);
    return shared;
}

export default function JuxPhone3D({ activeService, screenStyles, suspendPlayback, stepTurn = false, flipped = false, poster = null, className = '', style = {} }) {
    const containerRef = useRef(null);
    const videoRefs = useRef([]);
    const [status, setStatus] = useState('loading'); // loading | ready | failed
    // Latest props and on-screen state, read by the render loop without re-running the scene effect
    const live = useRef({ activeService, suspendPlayback, stepTurn, flipped, isVisible: false });
    live.current.flipped = flipped;
    // The 5 MB video waits until the loading screen is gone; its start frame covers for it
    const [videosMayLoad, setVideosMayLoad] = useState(() => !isBooting());
    useEffect(() => afterBoot(() => setVideosMayLoad(true)), []);
    // ...and until the phone itself has scrolled into view, so a visitor who never scrolls down to it never downloads it.
    // (The phone sits just under the first screen, so a margin here would start the download on arrival.)
    const [phoneNear, setPhoneNear] = useState(false);
    const turnRef = useRef({ service: null, startedAt: -Infinity, direction: 1 });
    const syncVideosRef = useRef(() => {});
    // Two stops may share one video: it gets one <video> element (the first stop's), which plays on across both
    const videoOwner = screenStyles.map((item, index) => (item.video ? screenStyles.findIndex((other) => other.video === item.video) : index));

    syncVideosRef.current = () => {
        const { activeService: service, suspendPlayback: suspended, isVisible } = live.current;
        const activeIndex = Math.max(0, service - 1);
        videoRefs.current.forEach((video, index) => {
            if (!video) return;
            // Only the active screen's video decodes, and only while the phone is on (or near) screen
            if (isVisible && !suspended && !document.hidden && index === videoOwner[activeIndex]) {
                video.play().catch(() => {});
            } else {
                video.pause();
            }
        });
    };

    useEffect(() => {
        live.current.activeService = activeService;
        live.current.suspendPlayback = suspendPlayback;
        live.current.stepTurn = stepTurn;
        // Phones: a short turn of the handset on each service change (read by the render loop)
        const previous = turnRef.current.service;
        if (stepTurn && previous !== null && previous !== activeService) {
            turnRef.current.startedAt = performance.now();
            turnRef.current.direction = activeService > previous ? 1 : -1;
        }
        turnRef.current.service = activeService;
        syncVideosRef.current();
    }, [activeService, suspendPlayback, stepTurn]);

    useEffect(() => {
        const container = containerRef.current;
        if (!container) return undefined;
        let cancelled = false;
        let viewer = null;

        // --- Front screen: the service pictures and videos, drawn into one canvas the phone shows ---
        const canvas = document.createElement('canvas');
        canvas.width = SCREEN_W;
        canvas.height = SCREEN_H;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
        let screenDirty = true;
        const sources = screenStyles.map((item, index) => {
            if (item.image) {
                const image = new Image();
                image.decoding = 'async';
                image.onload = () => { screenDirty = true; };
                image.src = item.image;
                return image;
            }
            return item.video ? videoRefs.current[videoOwner[index]] ?? null : null;
        });
        // A video stop may come with a start frame (its first frame as a picture): it stands in until the video has a frame
        const starts = screenStyles.map((item) => {
            if (!item.video || !item.poster) return null;
            const image = new Image();
            image.decoding = 'async';
            image.onload = () => { screenDirty = true; };
            image.src = item.poster;
            return image;
        });
        const videoReady = (video) => video.readyState >= 2 && video.videoWidth > 0;
        // What can be drawn for a stop right now: its picture, its video's current frame, or the video's start frame. null = nothing yet
        const pick = (index) => {
            const source = sources[index];
            if (!source) return null;
            if (source instanceof HTMLVideoElement) {
                if (videoReady(source)) return source;
                const start = starts[index];
                return start && start.complete && start.naturalWidth ? start : null;
            }
            return source.complete && source.naturalWidth ? source : null;
        };
        const drawCover = (drawable, alpha) => {
            if (!drawable) return;
            const isVideo = drawable instanceof HTMLVideoElement;
            const w = isVideo ? drawable.videoWidth : drawable.naturalWidth;
            const h = isVideo ? drawable.videoHeight : drawable.naturalHeight;
            const scale = Math.max(SCREEN_W / w, SCREEN_H / h);
            ctx.globalAlpha = alpha;
            ctx.drawImage(drawable, (SCREEN_W - w * scale) / 2, (SCREEN_H - h * scale) / 2, w * scale, h * scale);
            ctx.globalAlpha = 1;
        };
        let shown = Math.max(0, live.current.activeService - 1);
        let previous = shown;
        let fadeStart = -Infinity;
        let waiting = true;                          // the stop changed (or the phone just appeared) and nothing of the new one has been drawn yet
        let drawnWith = null;                        // what the canvas last showed for this stop
        // What the phone's screen is showing: the canvas (still pictures, start frames and cross-fades), or one video directly.
        // A playing video goes straight to the graphics card; copying it through the canvas every frame is slow on phones.
        let direct = null;
        const drawScreen = (now) => {
            const wanted = Math.max(0, live.current.activeService - 1);
            if (wanted !== shown && sources[wanted] === sources[shown]) {
                shown = wanted;                              // the same picture or video on both stops: nothing to fade, it just carries on
            } else if (wanted !== shown) {
                previous = shown;
                shown = wanted;
                waiting = true;
            }
            const current = pick(shown);
            if (waiting) {
                if (!current) return;                        // nothing of the new stop is ready: the screen keeps what it shows, never black
                waiting = false;
                fadeStart = now;
                screenDirty = true;
            }
            const fade = Math.min(1, (now - fadeStart) / 350);
            const source = sources[shown];
            if (fade >= 1 && source instanceof HTMLVideoElement && videoReady(source)) {
                if (direct !== source) {                     // hand the screen to the video itself (its start frame is the same picture)
                    viewer.setScreen(source, { aspect: source.videoWidth / source.videoHeight });
                    direct = source;
                }
                return;
            }
            if (!screenDirty && fade >= 1 && current === drawnWith) return;
            ctx.fillStyle = '#000';
            ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
            if (fade < 1) drawCover(pick(previous), 1);
            drawCover(current, fade * fade * (3 - 2 * fade));
            drawnWith = current;
            screenDirty = fade < 1;
            if (direct) {
                viewer.setScreen(canvas, { live: false });
                direct = null;
            }
            viewer.touchScreen();
        };

        // --- Turning: the same behaviour as the current phone ---
        // Narrow screens: a slow sway about the front with a quick turn on each service change.
        // Wider screens: a slow continuous turn, and a sideways drag turns it by hand.
        const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const backOut = readParam('phoneside') === 'back';
        let spin = 0;
        let dragging = false;
        let lastX = 0;
        let lastFrame = performance.now();
        let swayStart = performance.now();              // the sway starts from straight-on when the phone appears, the pose of the still it fades in over
        // Phones: the flip button turns it round to its back (a timed, eased move) and back again.
        // ?phoneback=-0.45 sets the resting angle of the back view, in radians past straight-on.
        const backAngle = Number.parseFloat(readParam('phoneback'));
        const BACK_YAW = Math.PI + (Number.isFinite(backAngle) && Math.abs(backAngle) <= 1.2 ? backAngle : -0.45);
        let flip = live.current.flipped ? 1 : 0;
        const stats = readParam('phonestats') === '1' ? { el: null, n: 0, t: performance.now(), worst: 0 } : null;
        // The still only goes once the 3D has really drawn here: 'ready' is set on the third frame, when two full ones are on screen.
        // It comes back if the browser takes the graphics away (phones do that when memory runs short), so the slot is never empty.
        let drawn = 0;
        let lost = false;
        const onLost = () => { lost = true; drawn = 0; setStatus('loading'); };
        const onRestored = () => { lost = false; viewer?.rebuildEnv(); viewer?.wake(); };
        const onFrame = () => {
            if (!viewer || lost) return;
            // frames count from when the screen has its picture (see drawScreen), so the phone never appears with a dark screen
            if (!waiting && drawn < 3 && ++drawn === 3) {
                setStatus('ready');
                bootDone('phone');
            }
            const now = performance.now();
            const dt = Math.min(100, now - lastFrame);
            lastFrame = now;
            let yaw;
            if (window.innerWidth <= 768) {
                const turn = turnRef.current;
                const turnT = (now - turn.startedAt) / 900;
                let step = 0;
                if (turnT >= 0 && turnT < 1) {
                    const out = Math.min(1, turnT / 0.22);
                    const back = Math.max(0, (turnT - 0.22) / 0.78);
                    step = turn.direction * 0.3 * (1 - Math.pow(1 - out, 3)) * (1 - back * back * (3 - 2 * back));
                }
                const target = live.current.flipped ? 1 : 0;
                if (flip !== target) flip = reduceMotion ? target : Math.max(0, Math.min(1, flip + (target ? 1 : -1) * (dt / 1100)));
                const eased = flip * flip * (3 - 2 * flip);
                // the back view sways less, so it stays on its good angle
                const sway = reduceMotion ? 0 : Math.sin((now - swayStart) * 0.0004) * (0.5 - 0.3 * eased);
                yaw = eased * BACK_YAW + sway + step * (1 - eased);
            } else {
                if (!dragging && !reduceMotion) spin += (dt / 1000) * ((Math.PI * 2) / 50);
                yaw = spin;
            }
            viewer.setYaw(yaw);
            // Screen side towards the camera: nothing see-through on the back can be seen, so that whole pass is skipped
            viewer.setSeeThroughVisible(seeThrough && (backOut ? Math.cos(yaw) > -0.25 : Math.cos(yaw) < 0.25));
            drawScreen(now);
            if (stats) {
                stats.n += 1;
                if (dt < 1500) stats.worst = Math.max(stats.worst, dt);
                if (now - stats.t >= 1000) {
                    if (!stats.el) {
                        stats.el = document.createElement('div');
                        stats.el.style.cssText = 'position:fixed;left:8px;bottom:8px;z-index:9999;padding:4px 8px;border-radius:6px;'
                            + 'background:rgba(0,0,0,0.78);color:#fff;font:11px/1.35 Menlo,Consolas,monospace;white-space:pre;pointer-events:none';
                        document.body.appendChild(stats.el);
                    }
                    const c = viewer.renderer.domElement;
                    stats.el.textContent = `phone ${(stats.n * 1000 / (now - stats.t)).toFixed(0)} fps  slowest ${stats.worst.toFixed(0)} ms\n${c.width}x${c.height}  ${direct ? 'video' : 'picture'}\nloaded in ${((viewer.stats.timings?.ready ?? 0) / 1000).toFixed(1)} s (files ${((viewer.stats.timings?.shadows ?? 0) / 1000).toFixed(1)} s)`;
                    stats.n = 0;
                    stats.t = now;
                    stats.worst = 0;
                }
            }
        };

        const onPointerDown = (event) => {
            if (window.innerWidth <= 768) return;
            dragging = true;
            lastX = event.clientX;
            container.setPointerCapture?.(event.pointerId);
        };
        const onPointerMove = (event) => {
            if (!dragging) return;
            spin += (event.clientX - lastX) * 0.01;
            lastX = event.clientX;
        };
        const onPointerUp = () => { dragging = false; };
        container.addEventListener('pointerdown', onPointerDown);
        container.addEventListener('pointermove', onPointerMove);
        container.addEventListener('pointerup', onPointerUp);
        container.addEventListener('pointercancel', onPointerUp);

        const visibilityObserver = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                live.current.isVisible = entry.isIntersecting;
                syncVideosRef.current();
            });
        }, { rootMargin: '400px' });
        visibilityObserver.observe(container);
        const nearObserver = new IntersectionObserver((entries) => {
            if (entries.some((entry) => entry.isIntersecting)) {
                setPhoneNear(true);
                nearObserver.disconnect();
            }
        });
        nearObserver.observe(container);
        const handleDocumentVisibility = () => syncVideosRef.current();
        document.addEventListener('visibilitychange', handleDocumentVisibility);

        const seeThrough = readParam('phonesee') !== '0';
        // Take the shared phone (already loading or loaded) and put its box in this slot
        const phone = warmJuxPhone();
        phone.host.style.cssText = 'position:absolute;top:0;left:0;width:100%;height:100%';
        container.appendChild(phone.host);
        phone.hooks.onFrame = onFrame;
        phone.promise.then((created) => {
            if (cancelled) return;
            viewer = created;
            created.setScreen(canvas, { live: false });
            screenDirty = true;
            swayStart = lastFrame = performance.now();
            created.renderer.domElement.addEventListener('webglcontextlost', onLost);
            created.renderer.domElement.addEventListener('webglcontextrestored', onRestored);
            created.wake();
            // On wide screens the phone is below the fold, where it stops drawing. Behind the loading screen it keeps going until it is ready
            const nudge = setInterval(() => {
                if (cancelled || drawn >= 3 || !isBooting()) clearInterval(nudge);
                else created.wake();
            }, 50);
        }).catch((error) => {
            if (cancelled) return;
            console.error('Jux phone failed to load', error);
            setStatus('failed');
            bootDone('phone');
        });

        return () => {
            cancelled = true;
            container.removeEventListener('pointerdown', onPointerDown);
            container.removeEventListener('pointermove', onPointerMove);
            container.removeEventListener('pointerup', onPointerUp);
            container.removeEventListener('pointercancel', onPointerUp);
            visibilityObserver.disconnect();
            nearObserver.disconnect();
            viewer?.renderer.domElement.removeEventListener('webglcontextlost', onLost);
            viewer?.renderer.domElement.removeEventListener('webglcontextrestored', onRestored);
            document.removeEventListener('visibilitychange', handleDocumentVisibility);
            sources.forEach((source) => { if (source instanceof HTMLImageElement) source.onload = null; });
            starts.forEach((start) => { if (start) start.onload = null; });
            stats?.el?.remove();
            // park the shared phone again; it is kept for the next slot, not rebuilt
            if (phone.hooks.onFrame === onFrame) phone.hooks.onFrame = null;
            phone.host.style.cssText = PARKED;
            document.body.appendChild(phone.host);
        };
    }, [screenStyles]); // built once; service changes are read by the render loop

    return (
        <div className={`relative w-full h-full ${className}`} style={style}>
            <div
                ref={containerRef}
                className="absolute inset-0 z-10 w-full h-full cursor-grab active:cursor-grabbing"
                style={{ touchAction: 'pan-y', opacity: status === 'ready' ? 1 : 0, transition: 'opacity 500ms ease' }}
            />

            {/* The still stays under the 3D and fades out as it fades in, and stays up if the 3D cannot start; with no still, a small wheel shows while loading */}
            {poster && (
                <img
                    src={poster}
                    alt=""
                    draggable={false}
                    className="pointer-events-none absolute inset-0 z-[5] h-full w-full"
                    style={{ opacity: status === 'ready' ? 0 : 1, transition: 'opacity 500ms ease 150ms' }}
                />
            )}
            {status !== 'ready' && (
                <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center" role="status" aria-label="Loading the phone">
                    {status === 'loading' && !poster && (
                        <span className="h-6 w-6 animate-spin rounded-full border-2 border-current border-t-transparent opacity-40" />
                    )}
                </div>
            )}

            {/* Hidden video store for the screen */}
            <div className="hidden">
                {screenStyles.map((item, i) => (
                    item.video && videoOwner[i] === i ? (
                        <video
                            key={i}
                            ref={(el) => { videoRefs.current[i] = el; }}
                            src={item.video}
                            crossOrigin="anonymous"
                            preload={videosMayLoad && phoneNear ? 'auto' : 'none'}
                            playsInline
                            loop
                            muted
                        />
                    ) : null
                ))}
            </div>
        </div>
    );
}
