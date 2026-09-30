import { useEffect, useState } from 'react';

/** Mendaftarkan service worker (hanya pada build production). */
export async function registerServiceWorker(): Promise<void> {
    if (import.meta.env.DEV || !('serviceWorker' in navigator)) {
        return;
    }

    const { registerSW } = await import('virtual:pwa-register');
    registerSW({ immediate: true });
}

interface BeforeInstallPromptEvent extends Event {
    prompt: () => Promise<void>;
    userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

/** Tombol "Pasang aplikasi" untuk browser yang mendukung prompt instalasi PWA. */
export function useInstallPrompt() {
    const [event, setEvent] = useState<BeforeInstallPromptEvent | null>(null);
    const [installed, setInstalled] = useState(false);

    useEffect(() => {
        setInstalled(window.matchMedia('(display-mode: standalone)').matches);

        const onPrompt = (e: Event) => {
            e.preventDefault();
            setEvent(e as BeforeInstallPromptEvent);
        };
        const onInstalled = () => {
            setInstalled(true);
            setEvent(null);
        };

        window.addEventListener('beforeinstallprompt', onPrompt);
        window.addEventListener('appinstalled', onInstalled);

        return () => {
            window.removeEventListener('beforeinstallprompt', onPrompt);
            window.removeEventListener('appinstalled', onInstalled);
        };
    }, []);

    return {
        canInstall: event !== null && !installed,
        installed,
        install: async () => {
            if (!event) {
                return;
            }
            await event.prompt();
            await event.userChoice;
            setEvent(null);
        },
    };
}

/** Status koneksi untuk menampilkan pita "Anda sedang offline". */
export function useOnline(): boolean {
    const [online, setOnline] = useState(true);

    useEffect(() => {
        setOnline(navigator.onLine);
        const update = () => setOnline(navigator.onLine);
        window.addEventListener('online', update);
        window.addEventListener('offline', update);

        return () => {
            window.removeEventListener('online', update);
            window.removeEventListener('offline', update);
        };
    }, []);

    return online;
}
