import { useEffect, useRef } from 'react';
import { afterBoot, bootDone } from '../../boot';

// The hero carousel on phones. Sam (2026-12-13): "This space feels weak the carousel feels weak on mobile. The interaction isn't the best."
// One number drives everything: `at`, the card in front (2.4 = between the third and fourth). The finger moves it one to one, letting go
// carries the swipe's speed into a spring that always lands on a card, and the cards are placed from it. Two layouts share that:
//   wheel: big cards on an arc, the neighbours leaning in from both sides
//   deck:  one card on a fanned stack; swiping throws it off, swiping back brings it home
// Only sideways movement is ours: touch-action pan-y leaves up and down to the page, and nothing here cancels a touch.

const sources = Object.entries(
    import.meta.glob('../../../heroImages/hero-cards/*.webp', { eager: true, import: 'default' })
)
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([path, src]) => ({ src, name: path.split('/').pop().replace(/^\d+__/, '').replace(/\.webp$/, '') }));

const COUNT = sources.length;
const CARD_W = 224;
const CARD_H = 310;
const STEP = { wheel: 196, deck: 250 };      // how far the finger travels for one card
const STIFFNESS = 190;
const DAMPING = 23;                          // a hair under critical: it lands with weight, not a wobble
const CARRY = 0.22;                          // seconds of the swipe's speed carried past the finger
const AUTO_EVERY = 3600;
const AUTO_AFTER_TOUCH = 9000;

const mod = (value, n) => ((value % n) + n) % n;
// How far card i sits from the front, the short way round the loop (-5 to 5)
const offsetOf = (index, at) => mod(index - at + COUNT / 2, COUNT) - COUNT / 2;

const placeWheel = (d, spread) => {
    const a = Math.abs(d);
    const near = Math.min(1, a);
    const focus = 1 - near * near * (3 - 2 * near);
    // Neighbours sit tucked 72 px behind the front card, so a good slice of each shows. On the way past each other the two cards part
    // just enough to clear, the way a hand shuffles them, so they never cut through one another when the front one changes.
    const part = Math.sin(Math.PI * near) * 30 * Math.sign(d);
    return {
        x: (d * 154 + part) * spread,
        y: (a * 12 + Math.max(0, a - 1) * 10) * spread,
        rotate: d * 6.5 * spread,
        scale: 0.88 + 0.12 * focus,
        shade: Math.min(0.5, 0.3 * near + Math.max(0, a - 1) * 0.2),
        opacity: a > 2.4 ? 0 : 1,
        z: 100 - Math.round(a * 10),
    };
};

const placeDeck = (d, spread) => {
    if (d < 0) {                             // thrown off to the left
        const t = Math.min(1, -d);
        return { x: d * 330, y: t * t * 26, rotate: d * 17, scale: 1, shade: 0, opacity: d < -1.15 ? 0 : 1, z: 120 };
    }
    const t = Math.min(d, 4);
    return {                                 // waiting underneath, fanned to the right
        x: t * 34 * spread,
        y: t * -4 * spread,
        rotate: t * 6.4 * spread,
        scale: 1 - t * 0.05,
        shade: Math.min(0.5, t * 0.13),
        opacity: d > 3.6 ? 0 : Math.min(1, 3.6 - d),
        z: 100 - Math.round(d * 10),
    };
};

// room under the cards: they stand clear on black before the page fades to white
export const HERO_STAGE_HEIGHT = CARD_H + 190;

export default function HeroCards({ layout = 'wheel', paused = false, onFrontChange, onOpen }) {
    const stageRef = useRef(null);
    const cardRefs = useRef([]);
    const shadeRefs = useRef([]);
    const live = useRef({});
    live.current.paused = paused;
    live.current.onFrontChange = onFrontChange;
    live.current.onOpen = onOpen;

    useEffect(() => {
        const stage = stageRef.current;
        if (!stage) return undefined;

        const place = layout === 'deck' ? placeDeck : placeWheel;
        const step = STEP[layout] ?? STEP.wheel;
        const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        let at = 0;
        let speed = 0;                       // cards per second
        let target = 0;
        let spread = calm ? 1 : 0;           // 0 = one pile, 1 = opened out
        let spreadFrom = null;
        let press = 0;                       // 0 to 1: the front card gives a little under the finger
        let frame = null;
        let last = 0;
        let onScreen = true;
        let front = 0;
        let nextAuto = Infinity;
        let drag = null;

        const draw = () => {
            for (let i = 0; i < COUNT; i += 1) {
                const card = cardRefs.current[i];
                if (!card) continue;
                let d = offsetOf(i, at);
                // the deck's pile runs on to the right; only the card just thrown sits on the left
                if (layout === 'deck' && d < -1.5) d += COUNT;
                const p = place(d, spread);
                const hold = Math.abs(d) < 0.5 ? 1 - press * 0.025 : 1;
                card.style.transform = `translate3d(${p.x.toFixed(2)}px, ${p.y.toFixed(2)}px, 0) rotate(${p.rotate.toFixed(3)}deg) scale(${(p.scale * hold).toFixed(4)})`;
                card.style.opacity = p.opacity.toFixed(3);
                card.style.visibility = p.opacity <= 0 ? 'hidden' : 'visible';
                card.style.zIndex = p.z;
                shadeRefs.current[i].style.opacity = p.shade.toFixed(3);
            }
            const now = mod(Math.round(at), COUNT);
            if (now !== front) {
                front = now;
                live.current.onFrontChange?.(sources[front].name);
            }
        };

        // The loop only runs while something moves
        const tick = (now) => {
            const dt = Math.min(0.032, (now - last) / 1000 || 0.016);
            last = now;
            let busy = false;

            if (spreadFrom !== null) {
                const t = Math.max(0, Math.min(1, (now - spreadFrom) / 1100));
                const back = 1.15;           // opens a touch past its place, then settles
                const u = t - 1;
                spread = 1 + (back + 1) * u * u * u + back * u * u;
                if (t >= 1) { spread = 1; spreadFrom = null; }
                busy = true;
            }
            const wanted = drag?.sideways || drag?.held ? 1 : 0;
            if (Math.abs(press - wanted) > 0.01) {
                press += (wanted - press) * Math.min(1, dt * 16);
                busy = true;
            } else press = wanted;

            if (!drag?.sideways) {
                const pull = (target - at) * STIFFNESS - speed * DAMPING;
                speed += pull * dt;
                at += speed * dt;
                if (Math.abs(target - at) < 0.0008 && Math.abs(speed) < 0.004) {
                    at = target = mod(target, COUNT);
                    speed = 0;
                } else busy = true;
            }
            draw();
            frame = busy || drag?.sideways ? window.requestAnimationFrame(tick) : null;
        };
        const wake = () => {
            if (frame !== null || !onScreen) return;
            last = performance.now();
            frame = window.requestAnimationFrame(tick);
        };
        const goTo = (next) => { target = next; wake(); };

        const down = (event) => {
            if (drag || (event.pointerType === 'mouse' && event.button !== 0)) return;
            drag = { id: event.pointerId, x: event.clientX, y: event.clientY, from: at, t: performance.now(), sideways: false, held: true, trail: [[event.timeStamp, event.clientX]], moving: Math.abs(speed) > 0.6 };
            nextAuto = performance.now() + AUTO_AFTER_TOUCH;
            wake();
        };
        const move = (event) => {
            if (!drag || drag.id !== event.pointerId) return;
            const dx = event.clientX - drag.x;
            const dy = event.clientY - drag.y;
            if (!drag.sideways) {
                if (Math.abs(dx) < 6 || Math.abs(dx) < Math.abs(dy)) return;
                drag.sideways = true;
                drag.x = event.clientX;      // start from here, so the card doesn't jump by the 6 px it took to be sure
                drag.from = at;
                speed = 0;
                stage.setPointerCapture?.(event.pointerId);
            }
            at = drag.from - (event.clientX - drag.x) / step;
            const now = event.timeStamp;
            drag.trail.push([now, event.clientX]);
            while (drag.trail.length > 2 && now - drag.trail[0][0] > 90) drag.trail.shift();
            wake();
        };
        const end = (event, cancelled) => {
            if (!drag || drag.id !== event.pointerId) return;
            const done = drag;
            drag = null;
            nextAuto = performance.now() + AUTO_AFTER_TOUCH;
            if (done.sideways) {
                const now = event.timeStamp;
                const [t0, x0] = done.trail[0];
                const still = now - done.trail[done.trail.length - 1][0] > 70;   // finger stopped before lifting: no throw
                speed = still || cancelled ? 0 : Math.max(-14, Math.min(14, -(event.clientX - x0) / step / Math.max(0.008, (now - t0) / 1000)));
                const start = Math.round(done.from);
                let next = Math.round(at + speed * CARRY);
                // a flick always moves on, however short; an ordinary swipe moves one card; only a hard throw runs on past several
                if (next === start && Math.abs(speed) > 0.6) next = start + Math.sign(speed);
                const most = Math.abs(speed) > 6 ? 4 : Math.max(1, Math.round(Math.abs(at - start)));
                target = Math.max(start - most, Math.min(start + most, next));
                wake();
                return;
            }
            wake();
            if (cancelled || done.moving || performance.now() - done.t > 450 || Math.hypot(event.clientX - done.x, event.clientY - done.y) > 9) return;
            // A tap: the front card opens, a neighbour comes to the front
            const hit = document.elementsFromPoint(event.clientX, event.clientY).find((el) => el.dataset?.heroCard);
            if (!hit) return;
            const d = Math.round(offsetOf(Number(hit.dataset.heroCard), target));
            if (d === 0) live.current.onOpen?.(sources[mod(target, COUNT)].name);
            else goTo(Math.round(target) + (layout === 'deck' ? 1 : Math.sign(d)));
        };
        const up = (event) => end(event, false);
        const cancel = (event) => end(event, true);
        const key = (event) => {
            if (event.key === 'ArrowRight') goTo(Math.round(target) + 1);
            else if (event.key === 'ArrowLeft') goTo(Math.round(target) - 1);
            else if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); live.current.onOpen?.(sources[front].name); }
            else return;
            nextAuto = performance.now() + AUTO_AFTER_TOUCH;
        };

        stage.addEventListener('pointerdown', down);
        stage.addEventListener('pointermove', move);
        stage.addEventListener('pointerup', up);
        stage.addEventListener('pointercancel', cancel);
        stage.addEventListener('keydown', key);

        const observer = new IntersectionObserver(([entry]) => {
            onScreen = entry.isIntersecting;
            if (onScreen) wake();
            else if (frame !== null) { window.cancelAnimationFrame(frame); frame = null; }
        }, { rootMargin: '80px 0px' });
        observer.observe(stage);

        const auto = calm ? null : window.setInterval(() => {
            if (!onScreen || drag || document.hidden || live.current.paused || performance.now() < nextAuto) return;
            nextAuto = performance.now() + AUTO_EVERY;
            goTo(Math.round(target) + 1);
        }, 200);

        draw();
        // The loading screen waits for the pictures on show; the rest follow
        const pictures = cardRefs.current.map((card) => card?.querySelector('img')).filter(Boolean);
        const first = pictures.filter((_, i) => Math.abs(offsetOf(i, 0)) <= 2 || (layout === 'deck' && i <= 3));
        Promise.allSettled(first.map((image) => image.decode())).then(() => bootDone('cards'));
        // The pile opens out as the loading screen lifts
        const offBoot = afterBoot(() => {
            if (!calm) spreadFrom = performance.now() + 260;
            nextAuto = performance.now() + AUTO_EVERY + 1200;
            wake();
        });

        return () => {
            offBoot();
            observer.disconnect();
            if (auto !== null) window.clearInterval(auto);
            if (frame !== null) window.cancelAnimationFrame(frame);
            stage.removeEventListener('pointerdown', down);
            stage.removeEventListener('pointermove', move);
            stage.removeEventListener('pointerup', up);
            stage.removeEventListener('pointercancel', cancel);
            stage.removeEventListener('keydown', key);
        };
    }, [layout]);

    return (
        <div
            ref={stageRef}
            role="group"
            aria-roledescription="carousel"
            aria-label="Featured work. Swipe to browse, tap to open."
            tabIndex={0}
            className="relative w-full select-none overflow-hidden outline-none"
            style={{ height: HERO_STAGE_HEIGHT, touchAction: 'pan-y', WebkitTouchCallout: 'none', WebkitTapHighlightColor: 'transparent' }}
        >
            {sources.map(({ src, name }, index) => (
                <div
                    key={name}
                    ref={(el) => { cardRefs.current[index] = el; }}
                    data-hero-card={index}
                    className="absolute overflow-hidden rounded-[22px] bg-neutral-900"
                    style={{
                        left: `calc(50% - ${CARD_W / 2}px${layout === 'deck' ? ' - 34px' : ''})`,
                        top: 18,
                        width: CARD_W,
                        height: CARD_H,
                        willChange: 'transform',
                        boxShadow: '0 22px 50px rgba(0,0,0,0.5)',
                    }}
                >
                    <img src={src} alt="" draggable={false} loading="eager" decoding="async" className="pointer-events-none h-full w-full object-cover" />
                    <div ref={(el) => { shadeRefs.current[index] = el; }} className="pointer-events-none absolute inset-0 bg-black" style={{ opacity: 0 }} />
                </div>
            ))}
        </div>
    );
}
