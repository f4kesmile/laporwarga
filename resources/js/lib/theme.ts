import { useCallback, useEffect, useState } from 'react';

import { gsap } from './gsap';

export type ThemeChoice = 'system' | 'light' | 'dark';

const KEY = 'laporwarga:theme';
const media = () => window.matchMedia('(prefers-color-scheme: dark)');

function read(): ThemeChoice {
    try {
        const value = localStorage.getItem(KEY);
        return value === 'light' || value === 'dark' ? value : 'system';
    } catch {
        return 'system';
    }
}

function apply(choice: ThemeChoice) {
    const dark = choice === 'dark' || (choice === 'system' && media().matches);
    document.documentElement.classList.toggle('dark', dark);
}

/**
 * Ganti tema dengan animasi khas Lapor Warga: lingkaran berwarna tema BARU (tepi lembut) tumbuh dari
 * tombol yang ditekan sampai menutupi layar; tema dipasang di balik lingkaran itu, lalu lingkarannya
 * memudar sehingga halaman baru "muncul". Hanya memakai transform dan opacity (jalur GPU), jadi tetap
 * mulus di halaman berat, dan tidak bergantung pada View Transitions. "Kurangi gerak" mengganti tema
 * langsung tanpa animasi.
 */
function applyAnimated(choice: ThemeChoice, origin?: { x: number; y: number }) {
    const root = document.documentElement;
    const willBeDark = choice === 'dark' || (choice === 'system' && media().matches);

    if (willBeDark === root.classList.contains('dark') || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        apply(choice);
        return;
    }

    const x = origin?.x ?? window.innerWidth / 2;
    const y = origin?.y ?? 0;
    const reach = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
    // Bagian pekat lingkaran 62% dari jari-jari; sisanya tepi yang memudar
    const size = Math.ceil((reach * 2) / 0.62);
    const color = willBeDark ? '#000000' : '#ffffff';

    const veil = document.createElement('div');
    Object.assign(veil.style, {
        position: 'fixed',
        left: `${x - size / 2}px`,
        top: `${y - size / 2}px`,
        width: `${size}px`,
        height: `${size}px`,
        borderRadius: '50%',
        background: `radial-gradient(circle closest-side, ${color} 0%, ${color} 62%, transparent 100%)`,
        zIndex: '2147483000',
        pointerEvents: 'none',
        willChange: 'transform, opacity',
    });
    veil.setAttribute('aria-hidden', 'true');
    document.body.appendChild(veil);

    gsap.fromTo(
        veil,
        { scale: 0 },
        {
            scale: 1,
            duration: 0.7,
            ease: 'power3.inOut',
            onComplete: () => {
                // Layar sudah tertutup: pasang tema tanpa transisi warna, lalu pudarkan lingkarannya
                root.classList.add('theme-switching');
                apply(choice);
                gsap.to(veil, {
                    opacity: 0,
                    duration: 0.55,
                    ease: 'power2.out',
                    onComplete: () => {
                        veil.remove();
                        root.classList.remove('theme-switching');
                    },
                });
            },
        },
    );
}

/** Pilihan tema: ikuti sistem, terang, atau gelap. Disimpan per perangkat. */
export function useTheme() {
    const [choice, setChoice] = useState<ThemeChoice>('system');

    useEffect(() => {
        setChoice(read());
        const onChange = () => read() === 'system' && apply('system');
        const query = media();
        query.addEventListener('change', onChange);
        return () => query.removeEventListener('change', onChange);
    }, []);

    const update = useCallback((next: ThemeChoice, origin?: { x: number; y: number }) => {
        try {
            localStorage.setItem(KEY, next);
        } catch {
            // penyimpanan tidak tersedia - tema tetap berlaku untuk sesi ini
        }
        applyAnimated(next, origin);
        setChoice(next);
    }, []);

    return { choice, setTheme: update };
}
