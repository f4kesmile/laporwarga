import { useCallback, useEffect, useState } from 'react';

import { gsap } from './gsap';
import { WIPE_CLIP, type WipeDirection } from './wipe';

export type ThemeChoice = 'light' | 'dark';

const KEY = 'laporwarga:theme';

/** Tema aktif: pilihan yang tersimpan; bila belum pernah memilih, ikuti perangkat sekali saja (tidak disimpan). */
function read(): ThemeChoice {
    try {
        const value = localStorage.getItem(KEY);
        if (value === 'light' || value === 'dark') return value;
    } catch {
        // penyimpanan tidak tersedia
    }

    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function apply(choice: ThemeChoice) {
    document.documentElement.classList.toggle('dark', choice === 'dark');
}

/**
 * Ganti tema dengan sapuan: panel berwarna tema tujuan menyapu layar lalu keluar ke sisi seberang;
 * tema dipasang saat layar tertutup. Ke Gelap menyapu dari atas ke bawah, ke Terang dari kiri ke
 * kanan. Hanya `clip-path` pada panel polos (tanpa blur, tanpa pudar), jadi ringan. "Kurangi gerak"
 * mengganti tema langsung.
 */
function applyAnimated(choice: ThemeChoice) {
    const root = document.documentElement;

    if ((choice === 'dark') === root.classList.contains('dark') || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        apply(choice);
        return;
    }

    const direction: WipeDirection = choice === 'dark' ? 'top-bottom' : 'left-right';
    const clip = WIPE_CLIP[direction];

    const panel = document.createElement('div');
    panel.setAttribute('aria-hidden', 'true');
    Object.assign(panel.style, {
        position: 'fixed',
        inset: '0',
        zIndex: '2147483000',
        pointerEvents: 'none',
        background: choice === 'dark' ? '#000000' : '#ffffff',
        clipPath: clip.from,
        willChange: 'clip-path',
    });
    document.body.appendChild(panel);

    gsap.timeline({ onComplete: () => panel.remove() })
        .to(panel, { clipPath: clip.to, duration: 0.45, ease: 'power3.inOut' })
        .add(() => {
            // Layar tertutup penuh: pasang tema tanpa transisi warna
            root.classList.add('theme-switching');
            apply(choice);
            window.setTimeout(() => root.classList.remove('theme-switching'), 80);
        })
        .to(panel, { clipPath: clip.out, duration: 0.45, ease: 'power3.inOut' });
}

/** Pilihan tema: terang atau gelap. Disimpan per perangkat. */
export function useTheme() {
    const [choice, setChoice] = useState<ThemeChoice>('light');

    useEffect(() => setChoice(read()), []);

    const update = useCallback((next: ThemeChoice) => {
        try {
            localStorage.setItem(KEY, next);
        } catch {
            // penyimpanan tidak tersedia - tema tetap berlaku untuk sesi ini
        }
        applyAnimated(next);
        setChoice(next);
    }, []);

    return { choice, setTheme: update };
}
