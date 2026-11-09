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
 * Masuk saat elemen tampil di layar, sama saja dari arah mana pun: naik dari bawah, baik saat digulir
 * turun maupun naik. Setelah lewat layar elemen disiapkan lagi di keadaan tersembunyi (di luar
 * pandangan), jadi gerakannya terulang setiap kali muncul. Selesai bermain, gaya sementara dibuang
 * supaya elemen tidak menyisakan `transform` yang merusak `position: sticky/fixed` di dalamnya.
 */
export function scrollIn(trigger: Element, targets: gsap.TweenTarget, { y = 28, unit = 'px', delay = 0, duration = 0.9, stagger = 0, start = 'top 88%' }: ScrollInOptions = {}) {
    const hidden = unit === '%' ? { opacity: 0, yPercent: y } : { opacity: 0, y };
    const shown = unit === '%' ? { opacity: 1, yPercent: 0 } : { opacity: 1, y: 0 };

    // `waiting`: sedang tersembunyi dan siap bermain. Mencegah gerakan terulang (berkedip) bila gulir
    // bergetar di sekitar garis pemicu; elemen baru disiapkan lagi setelah benar-benar keluar layar.
    let waiting = true;

    const play = (wait: number) => {
        if (!waiting) return;
        waiting = false;
        gsap.to(targets, { ...shown, duration, delay: wait, stagger, ease: 'power3.out', overwrite: true, onComplete: () => gsap.set(targets, { clearProps: 'transform,opacity' }) });
    };
    const reset = () => {
        waiting = true;
        gsap.set(targets, hidden);
    };

    reset();

    ScrollTrigger.create({ trigger, start, end: 'bottom top', onEnter: () => play(delay), onEnterBack: () => play(0) });
    ScrollTrigger.create({ trigger, start: 'top bottom', end: 'bottom top', onLeave: reset, onLeaveBack: reset });
}

/**
 * Judul tersingkap dengan sapuan dari atas ke bawah (clip-path) disertai naik tipis, dua arah sama
 * saja, dan terulang setiap kali muncul. Tidak membelah teks, jadi aman untuk teks yang dikelola React.
 */
export function scrollWipe(el: HTMLElement, { duration = 1, delay = 0, start = 'top 92%' }: { duration?: number; delay?: number; start?: string } = {}) {
    const hidden = { clipPath: 'inset(0% 0% 100% 0%)', y: 28 };
    const shown = { clipPath: 'inset(0% 0% -12% 0%)', y: 0 };
    let waiting = true;

    const play = (wait: number) => {
        if (!waiting) return;
        waiting = false;
        gsap.to(el, { ...shown, duration, delay: wait, ease: 'power3.out', overwrite: true, onComplete: () => gsap.set(el, { clearProps: 'clipPath,transform' }) });
    };
    const reset = () => {
        waiting = true;
        gsap.set(el, hidden);
    };

    reset();

    ScrollTrigger.create({ trigger: el, start, end: 'bottom top', onEnter: () => play(delay), onEnterBack: () => play(0) });
    ScrollTrigger.create({ trigger: el, start: 'top bottom', end: 'bottom top', onLeave: reset, onLeaveBack: reset });
}

export { gsap, ScrollTrigger, useGSAP };
