import { useEffect, useRef, useState } from 'react';
import UnicornScene from './UnicornScene';
import { bootDone } from '../../boot';

export default function UnicornHeroBackground() {
    const mobileVideoRef = useRef(null);
    const [isMobileVideoReady, setIsMobileVideoReady] = useState(false);
    const [viewportWidth, setViewportWidth] = useState(() => (
        typeof window === 'undefined' ? 1440 : window.innerWidth
    ));

    useEffect(() => {
        const syncViewportWidth = () => {
            setViewportWidth(window.innerWidth);
        };

        syncViewportWidth();
        window.addEventListener('resize', syncViewportWidth);

        return () => {
            window.removeEventListener('resize', syncViewportWidth);
        };
    }, []);

    const isDesktop = viewportWidth >= 768;
    const isTablet = viewportWidth < 1280;

    useEffect(() => {
        const video = mobileVideoRef.current;

        if (!video) {
            return undefined;
        }

        setIsMobileVideoReady(video.readyState >= 2);
        if (video.readyState >= 2) bootDone('hero');
        video.defaultMuted = true;

        const tryPlay = () => {
            const playPromise = video.play();

            if (playPromise && typeof playPromise.catch === 'function') {
                playPromise.catch(() => {});
            }
        };

        const handleReady = () => {
            setIsMobileVideoReady(true);
            bootDone('hero');
            tryPlay();
        };

        tryPlay();
        video.addEventListener('loadeddata', handleReady);
        video.addEventListener('canplay', handleReady);

        // Stop decoding while the hero is off screen or the tab is hidden; resume on return
        let isOnScreen = true;
        const syncPlayback = () => {
            if (isOnScreen && !document.hidden) {
                tryPlay();
            } else {
                video.pause();
            }
        };
        const observer = typeof IntersectionObserver === 'undefined'
            ? null
            : new IntersectionObserver(([entry]) => {
                isOnScreen = entry.isIntersecting;
                syncPlayback();
            }, { rootMargin: '200px 0px' });
        observer?.observe(video);
        document.addEventListener('visibilitychange', syncPlayback);

        return () => {
            video.removeEventListener('loadeddata', handleReady);
            video.removeEventListener('canplay', handleReady);
            observer?.disconnect();
            document.removeEventListener('visibilitychange', syncPlayback);
        };
    }, [isDesktop]);

    return (
        <>
            {!isDesktop ? (
                <video
                    ref={mobileVideoRef}
                    className={`absolute inset-0 z-0 h-full w-full object-cover object-right transition-opacity duration-500 ${
                        isMobileVideoReady ? 'opacity-100' : 'opacity-0'
                    }`}
                    src="/unicorn/newtrail1.mp4"
                    autoPlay
                    loop
                    muted
                    playsInline
                    preload="auto"
                    disablePictureInPicture
                    disableRemotePlayback
                    aria-hidden="true"
                />
            ) : (
                <UnicornScene
                    filePath="/unicorn/hero-background.json"
                    className="absolute inset-0 z-0"
                    scale={isTablet ? 0.82 : 0.9}
                    dpi={isTablet ? 1 : 1.2}
                    fps={isTablet ? 36 : 48}
                    lazyLoad
                    onReady={() => bootDone('hero')}
                    altText="Interactive hero background animation"
                    ariaLabel="Decorative animated shader behind the hero section"
                    ariaHidden
                />
            )}
        </>
    );
}
