import { useEffect } from 'react';
import Lenis from 'lenis';

const SmoothScroll = () => {
    useEffect(() => {
        // Check if device is mobile or touch-enabled to use native smooth momentum scroll
        const isMobileOrTouch = 
            window.matchMedia('(max-width: 768px)').matches || 
            ('ontouchstart' in window) || 
            (navigator.maxTouchPoints > 0);

        if (isMobileOrTouch) {
            return;
        }

        const lenis = new Lenis({
            duration: 1.5,
            easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
            orientation: 'vertical',
            gestureOrientation: 'vertical',
            smoothWheel: true,
            wheelMultiplier: 1.1,
            touchMultiplier: 1.5,
            infinite: false,
        });

        // Extend Window interface for TS
        window.lenis = lenis;

        function raf(time: number) {
            lenis.raf(time);
            requestAnimationFrame(raf);
        }

        requestAnimationFrame(raf);

        return () => {
            lenis.destroy();
            window.lenis = undefined;
        };
    }, []);

    return null;
};

export default SmoothScroll;

