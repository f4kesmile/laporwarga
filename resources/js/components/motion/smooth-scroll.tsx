import { gsap, MOTION_OK, ScrollTrigger } from '@/lib/gsap';
import { router } from '@inertiajs/react';
import Lenis from 'lenis';
import { useEffect } from 'react';
import { isShowcase } from './page-transition';

/**
 * Gulir halus (Lenis) untuk halaman etalase (landing, peta publik, masuk/daftar), disinkronkan dengan
 * GSAP ScrollTrigger supaya paralaks dan animasi gulir tetap tepat. Halaman kerja (sidebar, daftar,
 * formulir) memakai gulir bawaan browser agar tidak terasa "melayang". Aktif hanya untuk mouse atau
 * trackpad dan bila pengguna tidak meminta gerak dikurangi; layar sentuh tetap memakai gulir asli.
 * Tautan #bagian digulirkan dengan halus (jarak 72px untuk navbar) dan alamatnya ikut diperbarui.
 */
export function SmoothScroll({ initial }: { initial: string }) {
    useEffect(() => {
        const mm = gsap.matchMedia();

        mm.add(`${MOTION_OK} and (hover: hover) and (pointer: fine)`, () => {
            let lenis: Lenis | null = null;
            const tick = (time: number) => lenis?.raf(time * 1000);

            const enable = () => {
                if (lenis) return;
                lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 0.9 });
                lenis.on('scroll', ScrollTrigger.update);
                gsap.ticker.add(tick);
                gsap.ticker.lagSmoothing(0);
            };

            const disable = () => {
                if (!lenis) return;
                gsap.ticker.remove(tick);
                lenis.destroy();
                lenis = null;
            };

            // Tautan #bagian: cegah lompatan bawaan browser, gulirkan dengan halus
            const onAnchor = (event: MouseEvent) => {
                if (!lenis || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey) return;

                const link = (event.target as HTMLElement).closest<HTMLAnchorElement>('a[href*="#"]');
                if (!link || link.target === '_blank') return;

                const url = new URL(link.href, window.location.href);
                if (url.origin !== window.location.origin || url.pathname !== window.location.pathname || !url.hash) return;

                const target = document.getElementById(decodeURIComponent(url.hash.slice(1)));
                if (!target) return;

                event.preventDefault();
                lenis.scrollTo(target, { offset: -72 });
                window.history.replaceState(window.history.state, '', url.hash);
            };
            document.addEventListener('click', onAnchor);

            const sync = (component: string) => (isShowcase(component) ? enable() : disable());

            sync(initial);

            // Halaman baru selalu dimulai dari atas
            const off = router.on('navigate', (event) => {
                sync(event.detail.page.component);
                lenis?.scrollTo(0, { immediate: true, force: true });
            });

            return () => {
                off();
                document.removeEventListener('click', onAnchor);
                disable();
            };
        });

        return () => mm.revert();
    }, [initial]);

    return null;
}
