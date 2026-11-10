import { gsap, MOTION_OK, ScrollTrigger } from '@/lib/gsap';
import { pageDirection, WIPE_CLIP, WIPE_WORD, type WipeDirection } from '@/lib/wipe';
import { router } from '@inertiajs/react';
import { useEffect, useRef } from 'react';

/** Halaman "etalase" (publik dan masuk): tirainya lebih pelan dan megah; halaman kerja memakai tirai yang lebih cepat. */
const SHOWCASE = ['welcome', 'map', 'error', 'offline'];
export const isShowcase = (component: string) => SHOWCASE.includes(component) || component.startsWith('auth/');

/**
 * Transisi masuk dan keluar halaman (GSAP + Inertia) di SEMUA halaman. Saat tautan ditekan, sebuah tirai
 * naik menutup layar (gerak "keluar"), lalu terangkat ke atas begitu halaman baru siap sehingga isinya
 * tersingkap dan naik halus (gerak "masuk"). Dari halaman etalase tirainya pelan (0,55 dtk menutup,
 * 0,7 dtk terangkat); dari halaman kerja lebih cepat (0,3 dan 0,5 dtk) agar pekerjaan tidak terhambat.
 * Kunjungan sebagian (urut, saring, paginasi), pengiriman formulir, dan pengguna yang meminta gerak
 * dikurangi tidak memakai transisi.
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
            let slow = isShowcase(component);
            let direction: WipeDirection = 'right-left';

            const lift = (then?: () => void) => {
                const open = () => {
                    covering = false;
                    gsap.to(el.querySelector('[data-curtain-word]'), { ...WIPE_WORD[direction].out, duration: slow ? 0.55 : 0.4, ease: 'power3.in' });
                    gsap.to(el, {
                        clipPath: WIPE_CLIP[direction].out,
                        duration: slow ? 0.7 : 0.5,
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
                // Prefetch (mengambil halaman lebih awal saat tautan disorot) juga memicu "start" walau tidak berpindah halaman
                if (visit.method !== 'get' || partial || visit.preserveState === true || visit.prefetch === true) return;

                slow = isShowcase(component);
                covering = true;
                // Arah sapuan menurut kedalaman alamat (lihat pageDirection); lanjut ke arah yang sama saat tirai keluar
                direction = pageDirection(window.location.pathname, new URL(String(visit.url), window.location.origin).pathname);
                gsap.killTweensOf(el);
                gsap.set(el, { autoAlpha: 1, pointerEvents: 'auto', clipPath: WIPE_CLIP[direction].from });
                // Nama datang dari sisi sapuan dan garis tipis di dasar tergambar selama tirai menutup
                gsap.fromTo(el.querySelector('[data-curtain-word]'), WIPE_WORD[direction].from, { xPercent: 0, yPercent: 0, duration: slow ? 0.7 : 0.4, ease: 'power3.out', delay: slow ? 0.15 : 0.05 });
                gsap.fromTo(el.querySelector('[data-curtain-line]'), { scaleX: 0 }, { scaleX: 1, duration: slow ? 0.9 : 0.5, ease: 'power3.inOut' });
                cover = gsap.to(el, { clipPath: WIPE_CLIP[direction].to, duration: slow ? 0.55 : 0.3, ease: 'power3.inOut' });
            });

            const offNavigate = router.on('navigate', (event) => {
                const next = event.detail.page.component;
                component = next;

                // Beri waktu React menggambar halaman baru sebelum isinya dianimasikan
                gsap.delayedCall(0.05, () => {
                    const wasCovering = covering;

                    const enter = () => ScrollTrigger.refresh();

                    if (wasCovering) {
                        // Isi sudah siap di bawah tirai; tirai keluar ke arah sapuan yang sama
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
        <div ref={curtain} aria-hidden className="pointer-events-none invisible fixed inset-0 z-[90] flex items-center justify-center bg-black text-white">
            <span className="block overflow-hidden px-6 pb-[0.12em]">
                <span data-curtain-word className="block text-[clamp(48px,11vw,160px)] leading-[1.02] font-normal tracking-[-0.05em]">
                    Lapor Warga
                </span>
            </span>
            <span data-curtain-line className="absolute inset-x-0 bottom-0 h-px origin-left bg-white/50" />
        </div>
    );
}
