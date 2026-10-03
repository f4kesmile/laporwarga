import { useCallback, useEffect, useState } from 'react';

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

    const update = useCallback((next: ThemeChoice) => {
        try {
            localStorage.setItem(KEY, next);
        } catch {
            // penyimpanan tidak tersedia - tema tetap berlaku untuk sesi ini
        }
        apply(next);
        setChoice(next);
    }, []);

    return { choice, setTheme: update };
}
