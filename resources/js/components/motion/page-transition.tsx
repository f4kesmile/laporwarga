import { gsap, MOTION_OK, ScrollTrigger } from '@/lib/gsap';
import { router } from '@inertiajs/react';
import { useEffect, useRef } from 'react';

/** Halaman "etalase" (publik dan masuk): berpindah antar halaman ini memakai tirai penuh. */
const SHOWCASE = ['welcome', 'map', 'error', 'offline'];
export const isShowcase = (component: string) => SHOWCASE.includes(component) || component.startsWith('auth/');

/**
 * Transisi antar halaman (GSAP + Inertia). Dari halaman etalase, sebuah tirai naik menutup layar saat
 * tautan ditekan, lalu terangkat ke atas begitu halaman baru siap sehingga isinya tersingkap dan naik
 * halus. Di halaman kerja (sidebar, daftar, formulir) tidak ada tirai: isi halaman hanya memudar
 * masuk supaya pekerjaan tidak terhambat. Kunjungan sebagian (urut, saring, paginasi), pengiriman
 * formulir, dan pengguna yang meminta gerak dikurangi tidak memakai transisi.
 */
export function PageTransition({ initial }: { initial: string }) {
    const curtain = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const el = curtain.current;
        if (!el) return;

        let component = initial;
        let covering = false;
        let cover: gsap.core.Tween | null = null;

        const mm = gsap.matchMedia();
        mm.add(MOTION_OK, () => {
            gsap.set(el, { autoAlpha: 0 });

            const lift = (then?: () => void) => {
                const open = () => {
                    covering = false;
                    gsap.to(el, {
                        clipPath: 'inset(0% 0% 100% 0%)',
                        duration: 0.7,
                        ease: 'power3.inOut',
                        onComplete: () => {
                            gsap.set(el, { autoAlpha: 0, pointerEvents: 'none' });
                        },
                    });
                    then?.();
                };

                // Tunggu tirai menutup penuh dulu agar tidak terputus di tengah jalan
                if (cover && cover.isActive()) cover.eventCallback('onComplete', open);
                else open();
            };

            const offStart = router.on('start', (event) => {
                const visit = event.detail.visit;
                const partial = (visit.only?.length ?? 0) > 0 || (visit.except?.length ?? 0) > 0;
                if (visit.method !== 'get' || partial || visit.preserveState === true || !isShowcase(component)) return;

                covering = true;
                gsap.killTweensOf(el);
                gsap.set(el, { autoAlpha: 1, pointerEvents: 'auto', clipPath: 'inset(100% 0% 0% 0%)' });
                cover = gsap.to(el, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.55, ease: 'power3.inOut' });
            });

            const offNavigate = router.on('navigate', (event) => {
                const next = event.detail.page.component;
                const showcase = isShowcase(next);
                component = next;

                // Beri waktu React menggambar halaman baru sebelum isinya dianimasikan
                gsap.delayedCall(0.05, () => {
                    const main = document.querySelector<HTMLElement>('main');
                    const wasCovering = covering;

                    const enter = () => {
                        if (!main) return;
                        if (showcase) {
                            gsap.fromTo(main, { y: 32, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9, ease: 'power3.out', clearProps: 'transform,opacity', onComplete: () => ScrollTrigger.refresh() });
                        } else {
                            gsap.fromTo(main, { opacity: 0 }, { opacity: 1, duration: 0.35, ease: 'power2.out', clearProps: 'opacity' });
                        }
                    };

                    if (wasCovering) {
                        // Isi disiapkan di bawah tirai, lalu tirai terangkat
                        if (main && showcase) gsap.set(main, { y: 32, opacity: 0 });
                        lift(enter);
                    } else {
                        enter();
                    }
                });
            });

            // Kunjungan gagal atau dibatalkan: tirai tidak boleh menutup selamanya
            const offFinish = router.on('finish', () => {
                if (covering) gsap.delayedCall(0.4, () => covering && lift());
            });

            return () => {
                offStart();
                offNavigate();
                offFinish();
            };
        });

        return () => mm.revert();
    }, [initial]);

    return (
        <div ref={curtain} aria-hidden className="pointer-events-none invisible fixed inset-0 z-[90] grid place-items-center bg-ink text-paper dark:bg-paper-3 dark:text-ink">
            <span className="display text-[28px]">LaporWarga</span>
        </div>
    );
}
