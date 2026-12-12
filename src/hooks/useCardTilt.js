import { useEffect, useRef, useState } from 'react';

const HOLO_ENABLED = typeof window !== 'undefined'
    && new URLSearchParams(window.location.search).get('cards') === 'holo';

const clampNumber = (value, min, max) => Math.min(max, Math.max(min, value));

function attachHoloCard(wrapper, card) {
    const foil = card.querySelector('.card-foil');
    // rx/ry: tilt in degrees, k: scale, each with its speed
    const st = { rx: 0, vrx: 0, ry: 0, vry: 0, k: 1, vk: 0 };
    let finger = null; // { x, y } in client px while a finger is on the card
    let scrollTilt = 0; // degrees, from how fast the page is moving
    let lastScrollY = window.scrollY;
    let lastScrollAt = performance.now();
    let visible = false;
    let frameId = null;
    let lastFrame = 0;

    const spring = (key, speed, to, stiffness, damping, dt) => {
        st[speed] += (stiffness * (to - st[key]) - damping * st[speed]) * dt;
        st[key] += st[speed] * dt;
    };

    const render = () => {
        card.style.transform = `rotateX(${st.rx.toFixed(2)}deg) rotateY(${st.ry.toFixed(2)}deg) scale(${st.k.toFixed(4)})`;
        card.style.setProperty('--glare-x', `${(50 + st.ry * 3.2).toFixed(1)}%`);
        card.style.setProperty('--glare-y', `${(35 - st.rx * 3.2).toFixed(1)}%`);

        if (foil) {
            // The foil band slides across with the tilt and only shows while the card is off its rest pose
            const amount = clampNumber((Math.abs(st.rx) + Math.abs(st.ry)) / 9, 0, 1);
            foil.style.opacity = amount.toFixed(3);
            foil.style.transform = `translate3d(${(st.ry * 3.4).toFixed(2)}%, ${(-st.rx * 4.2).toFixed(2)}%, 0)`;
        }
    };

    const frame = (now) => {
        frameId = null;
        const dt = Math.min(0.032, (now - lastFrame) / 1000 || 0.016);
        lastFrame = now;

        // The scroll tip fades out once the page stops moving
        if (now - lastScrollAt > 60) scrollTilt *= Math.exp(-9 * dt);

        let targetRx = scrollTilt;
        let targetRy = 0;
        if (finger) {
            const rect = wrapper.getBoundingClientRect();
            const nx = clampNumber((finger.x - (rect.left + rect.width / 2)) / (rect.width / 2), -1, 1);
            const ny = clampNumber((finger.y - (rect.top + rect.height / 2)) / (rect.height / 2), -1, 1);
            targetRy = nx * 11;
            targetRx += -ny * 7;
        }

        const steps = 2; // small steps keep the spring stable on slow frames
        for (let i = 0; i < steps; i++) {
            const h = dt / steps;
            if (finger) {
                spring('rx', 'vrx', targetRx, 260, 28, h);
                spring('ry', 'vry', targetRy, 260, 28, h);
                spring('k', 'vk', 1.018, 200, 22, h);
            } else {
                spring('rx', 'vrx', targetRx, 110, 12, h);
                spring('ry', 'vry', targetRy, 110, 12, h);
                spring('k', 'vk', 1, 120, 14, h);
            }
        }
        render();

        const moving = finger
            || Math.abs(st.rx) + Math.abs(st.ry) > 0.02
            || Math.abs(st.vrx) + Math.abs(st.vry) > 0.05
            || Math.abs(scrollTilt) > 0.02
            || Math.abs(st.k - 1) > 0.0005;

        if (moving) {
            frameId = window.requestAnimationFrame(frame);
        } else {
            st.rx = 0; st.ry = 0; st.k = 1; st.vrx = 0; st.vry = 0; st.vk = 0;
            scrollTilt = 0;
            render();
        }
    };

    const wake = () => {
        if (frameId !== null) return;
        lastFrame = performance.now();
        frameId = window.requestAnimationFrame(frame);
    };

    const readFinger = (e) => {
        const touch = e.touches[0];
        if (!touch) return;
        finger = { x: touch.clientX, y: touch.clientY };
        wake();
    };

    const handleTouchStart = (e) => {
        wrapper.classList.add('is-held');
        readFinger(e);
    };

    const handleTouchEnd = (e) => {
        if (e.touches && e.touches.length > 0) return;
        finger = null;
        wrapper.classList.remove('is-held');
        wake();
    };

    const handleScroll = () => {
        const now = performance.now();
        const y = window.scrollY;
        const elapsed = now - lastScrollAt;
        if (visible && elapsed > 0 && elapsed < 120) {
            const speed = (y - lastScrollY) / elapsed; // px per ms
            scrollTilt = clampNumber(speed * 2.6, -7, 7);
            wake();
        }
        lastScrollY = y;
        lastScrollAt = now;
    };

    const observer = new IntersectionObserver((entries) => {
        visible = entries[entries.length - 1].isIntersecting;
    });
    observer.observe(wrapper);

    card.style.transition = 'none';
    wrapper.classList.add('is-holo');

    wrapper.addEventListener('touchstart', handleTouchStart, { passive: true });
    wrapper.addEventListener('touchmove', readFinger, { passive: true });
    wrapper.addEventListener('touchend', handleTouchEnd, { passive: true });
    wrapper.addEventListener('touchcancel', handleTouchEnd, { passive: true });
    window.addEventListener('scroll', handleScroll, { passive: true });

    return () => {
        wrapper.removeEventListener('touchstart', handleTouchStart);
        wrapper.removeEventListener('touchmove', readFinger);
        wrapper.removeEventListener('touchend', handleTouchEnd);
        wrapper.removeEventListener('touchcancel', handleTouchEnd);
        window.removeEventListener('scroll', handleScroll);
        observer.disconnect();
        if (frameId !== null) window.cancelAnimationFrame(frameId);
        wrapper.classList.remove('is-holo', 'is-held');
    };
}

/**
 * High-performance 3D hover physics hook for Void Matrix cards.
 * Manages dual-device interaction (mouse tracked dragging + touch discrete tapping).
 */
export function useCardTilt() {
    const wrapperRef = useRef(null);
    const cardRef = useRef(null);
    const [isActive, setIsActive] = useState(false);

    useEffect(() => {
        const wrapper = wrapperRef.current;
        const card = cardRef.current;

        if (!wrapper || !card) return;

        // Phones, behind ?cards=holo while it is judged on a real device: the card is handled like a
        // trading card. It leans toward the finger on a spring, tips with the scroll as it goes by,
        // springs back with a little overshoot, and a foil sheen shows only while it moves.
        // Every listener is passive and nothing here touches scrolling.
        if (HOLO_ENABLED && window.matchMedia('(hover: none) and (pointer: coarse)').matches) {
            if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
            return attachHoloCard(wrapper, card);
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
    }, []);

    return { wrapperRef, cardRef, isActive };
}
