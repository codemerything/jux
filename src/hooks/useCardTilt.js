import { useEffect, useRef, useState } from 'react';

const HOLO_ENABLED = typeof window !== 'undefined'
    && new URLSearchParams(window.location.search).get('cards') !== 'off';

const clampNumber = (value, min, max) => Math.min(max, Math.max(min, value));

const JUX_MARK = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="40 60 216 186" aria-hidden="true"><path fill="currentColor" d="M52.7,197.27c0-4.34-.18-8.85-.18-13.37h21.14c0,3.43,0,7.23.18,11.02.36,7.23,2.35,11.02,5.96,11.02,4.34,0,5.96-3.79,5.96-13.91v-103.88h22.04v104.06c0,25.47-9.4,33.96-27.46,33.96s-27.28-8.49-27.64-28.9Z"/><path fill="currentColor" d="M122.25,197.27v-109.12h22.04v107.85c0,7.23,2.17,11.2,6.32,11.2s6.32-3.97,6.32-11.2v-107.85h22.22v109.12c0,20.41-10.3,28.9-28.54,28.9s-28.36-8.49-28.36-28.9Z"/><path fill="currentColor" d="M186.93,223.65l14.63-72.8-12.11-62.69h23.49l5.24,46.79h.72l5.24-46.79h22.76l-12.83,62.69,15.18,72.8h-23.3l-8.31-57.45h-.72l-7.22,57.45h-22.76Z"/></svg>';

// Phones (on for everyone since 2026-12-13; ?cards=off turns it off): tap a card and it is picked up out of the page, the way Bob's card works
// on the Elima Gate site. A copy of the card spins out over a dimmed page; a finger drags it round
// on a spring, a flick spins it and it lands on the nearest face (the back carries the Jux mark).
// Tap off the card, the close button or Escape puts it back. The page itself is never locked:
// only touches that start on the overlay are kept from scrolling, and the overlay always closes.
function attachPickupCard(wrapper, card, backMotion) {
    let session = null;

    const open = () => {
        if (session) return;
        const rect = card.getBoundingClientRect();
        if (rect.width < 10 || rect.height < 10) return;

        const overlay = document.createElement('div');
        overlay.className = 'card-pickup';
        const rotor = document.createElement('div');
        rotor.className = 'card-pickup-rotor';
        Object.assign(rotor.style, {
            left: `${rect.left}px`, top: `${rect.top}px`, width: `${rect.width}px`, height: `${rect.height}px`,
        });

        const front = card.cloneNode(true);
        front.classList.add('card-pickup-face');
        front.style.transform = '';
        front.style.transition = '';
        front.style.boxShadow = '';

        const back = document.createElement('div');
        back.className = 'glass-card card-pickup-face card-pickup-back';
        const title = (card.querySelector('.card-title')?.innerText ?? '').replace(/\s+/g, ' ').trim();
        const backSrc = wrapper.dataset.backSrc;
        back.innerHTML = `<div class="card-pickup-mark">${JUX_MARK}</div><div class="card-pickup-shot"></div><div class="card-pickup-label dot-matrix"></div>`;
        back.querySelector('.card-pickup-label').textContent = title;
        if (backSrc) {
            // The work the laptop shows for this card on desktop
            const shot = new Image();
            shot.alt = '';
            shot.decoding = 'async';
            shot.draggable = false;
            shot.src = backSrc;
            back.querySelector('.card-pickup-shot').appendChild(shot);
            back.classList.add('has-shot');
        }
        // A silent film over that picture (its first frame is the same picture). It is fetched on the tap, and shows once it really
        // plays, so if a phone won't play it the picture is still there. Safari may pause a video while it is hidden (the back is,
        // until the card has turned): render() starts it again when the back comes into view.
        let film = null;
        if (backSrc && wrapper.dataset.backVideo && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            film = document.createElement('video');
            film.muted = true;
            film.loop = true;
            film.playsInline = true;
            film.setAttribute('muted', '');
            film.setAttribute('playsinline', '');
            film.setAttribute('aria-hidden', 'true');
            film.disablePictureInPicture = true;
            film.addEventListener('playing', () => film.classList.add('is-playing'), { once: true });
            film.src = wrapper.dataset.backVideo;
            back.querySelector('.card-pickup-shot').appendChild(film);
        }
        // Or something drawn live over the picture: backMotion(canvas) starts it and returns a way to stop it
        let motion = null;

        const close = document.createElement('button');
        close.type = 'button';
        close.className = 'card-pickup-close';
        close.setAttribute('aria-label', 'Put the card back');
        close.innerHTML = '<svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15"/></svg>';

        rotor.append(front, back);
        overlay.append(rotor, close);
        document.body.appendChild(overlay);
        // The copy's drawing carries on from where the card's is, instead of starting over
        const loops = (el) => (el.getAnimations?.({ subtree: true }) ?? []).filter((loop) => loop.animationName);
        const running = loops(card);
        loops(front).forEach((copy, i) => {
            if (running[i]?.animationName === copy.animationName) copy.currentTime = running[i].currentTime;
        });
        film?.play().catch(() => {}); // inside the tap, which phones accept even in Low Power Mode
        if (backSrc && backMotion && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            const canvas = document.createElement('canvas');
            canvas.setAttribute('aria-hidden', 'true');
            back.querySelector('.card-pickup-shot').appendChild(canvas);
            motion = backMotion(canvas);
        }
        card.style.visibility = 'hidden';

        const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const fit = Math.min(1.04, (window.innerWidth - 28) / rect.width, (window.innerHeight - 150) / rect.height);
        const home = {
            x: window.innerWidth / 2 - (rect.left + rect.width / 2),
            y: window.innerHeight / 2 - (rect.top + rect.height / 2),
        };
        // ry/rx in radians, k scale, px/py offset in px from the card's place in the page
        // A tap turns the card half round, from the face it shows in the page to its back
        const st = { ry: reduce ? Math.PI : 0, vy: 0, rx: 0, vx: 0, k: 1, vk: 0, px: 0, vpx: 0, py: 0, vpy: 0 };
        let face = Math.PI;
        let spinning = false;
        let drag = null;
        let offPress = null;
        let closing = false;
        let closeAt = 0;
        let last = 0;
        let frameId = null;
        let backShown = false;

        const spring = (key, speed, to, stiffness, damping, dt) => {
            st[speed] += (stiffness * (to - st[key]) - damping * st[speed]) * dt;
            st[key] += st[speed] * dt;
        };

        const step = (dt) => {
            const pxToRad = Math.PI / rect.width; // a card's width of drag turns it half round
            if (drag) {
                const ry = drag.ry + (drag.cx - drag.x) * pxToRad;
                const rx = clampNumber(drag.rx - (drag.cy - drag.y) * pxToRad * 0.5, -0.6, 0.6);
                spring('ry', 'vy', ry, 320, 32, dt);
                spring('rx', 'vx', rx, 320, 32, dt);
                spring('k', 'vk', fit * 1.03, 200, 22, dt);
            } else if (spinning) {
                st.ry += st.vy * dt;
                st.vy *= Math.exp(-2.4 * dt);
                spring('rx', 'vx', 0, 90, 14, dt);
                if (Math.abs(st.vy) < 3) {
                    spinning = false;
                    face = Math.round(st.ry / Math.PI) * Math.PI;
                }
            } else {
                spring('ry', 'vy', face, 110, 13, dt);
                spring('rx', 'vx', 0, 110, 13, dt);
            }
            if (!drag) spring('k', 'vk', closing ? 1 : fit, 120, 16, dt);
            spring('px', 'vpx', closing ? 0 : home.x, 130, 19, dt);
            spring('py', 'vpy', closing ? 0 : home.y, 130, 19, dt);
        };

        const render = () => {
            rotor.style.transform = `translate3d(${st.px.toFixed(2)}px, ${st.py.toFixed(2)}px, 0) scale(${st.k.toFixed(4)}) rotateX(${st.rx.toFixed(4)}rad) rotateY(${st.ry.toFixed(4)}rad)`;
            const frontSide = Math.cos(st.ry) >= 0;
            front.style.visibility = frontSide ? 'visible' : 'hidden';
            back.style.visibility = frontSide ? 'hidden' : 'visible';
            if (film && !frontSide && !backShown && film.paused) film.play().catch(() => {});
            backShown = !frontSide;
            // The old gloss: the soft white glare, moved by the card's angle
            const lean = Math.sin(st.ry);
            const gx = `${(40 - lean * 45).toFixed(1)}%`;
            const gy = `${(30 + st.rx * 60).toFixed(1)}%`;
            front.style.setProperty('--glare-x', gx);
            front.style.setProperty('--glare-y', gy);
            back.style.setProperty('--glare-x', gx);
            back.style.setProperty('--glare-y', gy);
        };

        const finish = () => {
            if (frameId !== null) window.cancelAnimationFrame(frameId);
            window.removeEventListener('keydown', onKey);
            window.removeEventListener('resize', requestClose);
            motion?.stop();
            if (film) { // let go of the film's memory and download
                film.pause();
                film.removeAttribute('src');
                film.load();
            }
            overlay.remove();
            card.style.visibility = '';
            session = null;
        };

        const frame = (now) => {
            const dt = Math.min((now - (last || now)) / 1000, 1 / 20);
            last = now;
            for (let i = 0, n = Math.max(1, Math.ceil(dt * 240)); i < n; i++) step(dt / n);
            render();
            if (closing) {
                const rested = Math.hypot(st.px, st.py) < 0.6 && Math.abs(st.ry - face) < 0.01 && Math.abs(st.vy) < 0.05;
                if (rested || now - closeAt > 1400) { // the time limit guarantees the overlay always goes away
                    finish();
                    return;
                }
            }
            frameId = window.requestAnimationFrame(frame);
        };

        function requestClose() {
            if (closing) return;
            closing = true;
            closeAt = performance.now();
            drag = null;
            spinning = false;
            // Land face up, by the shortest way round
            face = Math.round(st.ry / (2 * Math.PI)) * 2 * Math.PI;
            rotor.classList.remove('is-held');
            overlay.classList.remove('is-open');
        }
        function onKey(e) {
            if (e.key === 'Escape') requestClose();
        }

        const onCard = (e) => rotor.contains(e.target);

        overlay.addEventListener('pointerdown', (e) => {
            if (closing || e.target === close || close.contains(e.target)) return;
            if (!onCard(e)) {
                offPress = [e.clientX, e.clientY];
                return;
            }
            try { overlay.setPointerCapture(e.pointerId); } catch { /* not capturable */ }
            spinning = false;
            rotor.classList.add('is-held');
            drag = { x: e.clientX, y: e.clientY, cx: e.clientX, cy: e.clientY, ry: st.ry, rx: st.rx, samples: [[performance.now(), e.clientX]] };
        });
        overlay.addEventListener('pointermove', (e) => {
            if (!drag) return;
            drag.cx = e.clientX;
            drag.cy = e.clientY;
            drag.samples.push([performance.now(), e.clientX]);
            if (drag.samples.length > 8) drag.samples.shift();
        });
        const release = (e) => {
            if (drag) {
                // A flick spins it on; a slow let-go settles on the nearest face
                const now = performance.now();
                const recent = drag.samples.filter(([t]) => now - t < 100);
                const [t0, x0] = recent[0] ?? drag.samples[drag.samples.length - 1];
                const [t1, x1] = drag.samples[drag.samples.length - 1];
                const speed = t1 > t0 ? ((x1 - x0) / (t1 - t0)) * 1000 * (Math.PI / rect.width) : 0; // rad/s
                if (Math.abs(speed) > 4) {
                    spinning = true;
                    st.vy = clampNumber(speed, -28, 28);
                } else {
                    face = Math.round(st.ry / Math.PI) * Math.PI;
                }
                drag = null;
                rotor.classList.remove('is-held');
            } else if (offPress && e && Math.hypot(e.clientX - offPress[0], e.clientY - offPress[1]) < 10) {
                requestClose(); // a tap off the card
            }
            offPress = null;
        };
        overlay.addEventListener('pointerup', release);
        overlay.addEventListener('pointercancel', () => { offPress = null; release(); });
        // Older iOS ignores touch-action on some elements: keep touches on the overlay from scrolling the page
        overlay.addEventListener('touchmove', (e) => { if (e.cancelable) e.preventDefault(); }, { passive: false });
        close.addEventListener('click', requestClose);
        window.addEventListener('keydown', onKey);
        window.addEventListener('resize', requestClose);

        session = { finish };
        render();
        // Next frame, so the dim fades in from clear
        window.requestAnimationFrame(() => overlay.classList.add('is-open'));
        frameId = window.requestAnimationFrame(frame);
    };

    wrapper.classList.add('is-pickable');
    wrapper.addEventListener('click', open);

    return () => {
        wrapper.removeEventListener('click', open);
        wrapper.classList.remove('is-pickable');
        if (session) session.finish();
    };
}

/**
 * High-performance 3D hover physics hook for Void Matrix cards.
 * Manages dual-device interaction (mouse tracked dragging + touch discrete tapping).
 * backMotion (optional, the same function for the card's whole life): draws on the back of a picked-up card, see attachPickupCard.
 */
export function useCardTilt(backMotion) {
    const wrapperRef = useRef(null);
    const cardRef = useRef(null);
    const [isActive, setIsActive] = useState(false);

    useEffect(() => {
        const wrapper = wrapperRef.current;
        const card = cardRef.current;

        if (!wrapper || !card) return;

        // Phones: tapping a card picks it up
        // (see attachPickupCard). In the page the cards stay still, so scrolling past them is calm.
        if (HOLO_ENABLED && window.matchMedia('(hover: none) and (pointer: coarse)').matches) {
            return attachPickupCard(wrapper, card, backMotion);
        }

        let enterTimeout;
        let isEntering = false;

        const handleMouseMove = (e) => {
            // Isolate physics engine: Do not run real-time hardware tracking if the device is a mobile touchscreen
            if (window.matchMedia("(hover: none) and (pointer: coarse)").matches) return;

            if (!isEntering) {
                card.style.transition = 'none';
            }

            const rect = wrapper.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;

            const centerX = rect.width / 2;
            const centerY = rect.height / 2;

            const rotateX = ((y - centerY) / centerY) * -10;
            const rotateY = ((x - centerX) / centerX) * 10;

            card.style.transform = `rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;

            const glareX = 40 - ((x / rect.width) * 50);
            const glareY = 30 - ((y / rect.height) * 20);
            card.style.setProperty('--glare-x', `${glareX}%`);
            card.style.setProperty('--glare-y', `${glareY}%`);

            const shadowX = (centerX - x) / 15;
            const shadowY = (centerY - y) / 15;
            card.style.boxShadow = `${shadowX}px ${shadowY + 30}px 50px -15px rgba(0,0,0,0.8), inset 0 0 0 1px rgba(255, 255, 255, 0.05)`;
        };

        const handleMouseLeave = () => {
            setIsActive(false);
            isEntering = false;
            clearTimeout(enterTimeout);

            card.style.transform = `rotateX(0deg) rotateY(0deg)`;
            card.style.transition = `transform 0.6s cubic-bezier(0.25, 0.46, 0.45, 0.94), box-shadow 0.6s cubic-bezier(0.25, 0.46, 0.45, 0.94)`;
            card.style.boxShadow = `0 25px 50px -12px rgba(0, 0, 0, 0.8), inset 0 0 0 1px rgba(255, 255, 255, 0.05)`;
        };

        const handleMouseEnter = () => {
            setIsActive(true);
            
            card.style.transition = `transform 0.3s cubic-bezier(0.25, 0.46, 0.45, 0.94), box-shadow 0.3s cubic-bezier(0.25, 0.46, 0.45, 0.94)`;
            
            clearTimeout(enterTimeout);
            isEntering = true;
            
            enterTimeout = window.setTimeout(() => {
                isEntering = false;
            }, 300);
        };

        const handleTouchStart = (e) => {
            setIsActive(true);
            
            const touch = e.touches[0];
            const rect = wrapper.getBoundingClientRect();
            const x = touch.clientX - rect.left;
            const y = touch.clientY - rect.top;

            const centerX = rect.width / 2;
            const centerY = rect.height / 2;

            const rotateX = ((y - centerY) / centerY) * -15;
            const rotateY = ((x - centerX) / centerX) * 15;

            card.style.transition = `transform 0.4s cubic-bezier(0.25, 0.46, 0.45, 0.94), box-shadow 0.4s ease-out`;
            card.style.transform = `rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;

            const glareX = 40 - ((x / rect.width) * 50);
            const glareY = 30 - ((y / rect.height) * 20);
            card.style.setProperty('--glare-x', `${glareX}%`);
            card.style.setProperty('--glare-y', `${glareY}%`);
            
            const shadowX = (centerX - x) / 10;
            const shadowY = (centerY - y) / 10;
            card.style.boxShadow = `${shadowX}px ${shadowY + 30}px 50px -15px rgba(0,0,0,0.8), inset 0 0 0 1px rgba(255, 255, 255, 0.05)`;
        };

        const handleTouchEnd = () => {
            setIsActive(false);
            
            card.style.transform = `rotateX(0deg) rotateY(0deg)`;
            card.style.transition = `transform 0.6s cubic-bezier(0.25, 0.46, 0.45, 0.94), box-shadow 0.6s cubic-bezier(0.25, 0.46, 0.45, 0.94)`;
            card.style.boxShadow = `0 25px 50px -12px rgba(0, 0, 0, 0.8), inset 0 0 0 1px rgba(255, 255, 255, 0.05)`;
        };

        wrapper.addEventListener('mousemove', handleMouseMove);
        wrapper.addEventListener('mouseleave', handleMouseLeave);
        wrapper.addEventListener('mouseenter', handleMouseEnter);
        wrapper.addEventListener('touchstart', handleTouchStart, { passive: true });
        wrapper.addEventListener('touchend', handleTouchEnd, { passive: true });

        return () => {
            wrapper.removeEventListener('mousemove', handleMouseMove);
            wrapper.removeEventListener('mouseleave', handleMouseLeave);
            wrapper.removeEventListener('mouseenter', handleMouseEnter);
            wrapper.removeEventListener('touchstart', handleTouchStart);
            wrapper.removeEventListener('touchend', handleTouchEnd);
            clearTimeout(enterTimeout);
        };
    }, [backMotion]);

    return { wrapperRef, cardRef, isActive };
}
