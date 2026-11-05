import { useGSAP } from '@gsap/react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger, useGSAP);

/** Animasi hanya dijalankan bila pengguna tidak meminta gerak dikurangi. */
export const MOTION_OK = '(prefers-reduced-motion: no-preference)';

interface ScrollInOptions {
    /** Jarak awal; px atau persen tinggi elemen sendiri (untuk teks yang naik dari balik garis). */
    y?: number;
    unit?: 'px' | '%';
    delay?: number;
    duration?: number;
    stagger?: number;
    start?: string;
}

/**
 * Masuk saat elemen tampil di layar, dua arah: dari bawah saat digulir turun, dari atas saat digulir naik.
 * Elemen hanya disembunyikan ulang ketika sudah di luar layar, jadi tidak pernah hilang di depan mata.
 */
export function scrollIn(trigger: Element, targets: gsap.TweenTarget, { y = 28, unit = 'px', delay = 0, duration = 0.9, stagger = 0, start = 'top 88%' }: ScrollInOptions = {}) {
    const below = unit === '%' ? { opacity: 0, yPercent: y } : { opacity: 0, y };
    const above = unit === '%' ? { opacity: 0, yPercent: -y } : { opacity: 0, y: -y };
    const shown = unit === '%' ? { opacity: 1, yPercent: 0 } : { opacity: 1, y: 0 };

    const play = (wait: number) => gsap.to(targets, { ...shown, duration, delay: wait, stagger, ease: 'power3.out', overwrite: true });

    gsap.set(targets, below);

    ScrollTrigger.create({
        trigger,
        start,
        end: 'bottom top',
        onEnter: () => play(delay),
        onEnterBack: () => {
            gsap.set(targets, above);
            play(0);
        },
        onLeave: () => gsap.set(targets, above),
        onLeaveBack: () => gsap.set(targets, below),
    });
}

export { gsap, ScrollTrigger, useGSAP };
