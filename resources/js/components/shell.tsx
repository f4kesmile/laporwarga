import { useOnline } from '@/lib/pwa';
import type { SharedData } from '@/types';
import { Link, usePage } from '@inertiajs/react';
import { Alert } from '@heroui/react';
import { EnvelopeSimple, WifiSlash } from '@phosphor-icons/react';
import { gsap, MOTION_OK, scrollIn, scrollWipe, useGSAP } from '@/lib/gsap';
import { plainRegionName } from '@/lib/utils';
import { useRef, type ReactNode } from 'react';

/**
 * Gerak halaman (GSAP ScrollTrigger): setiap blok teratas halaman (judul, kartu, daftar, bagian)
 * naik dan memudar masuk saat tampil, sama saja dari arah gulir mana pun, dan terulang tiap kali
 * muncul. Blok yang sudah ada di layar saat halaman dibuka masuk berurutan. Nonaktif bila pengguna
 * memilih "kurangi gerakan".
 */
export function PageTransition({ children, ghost = true }: { children: ReactNode; ghost?: boolean }) {
    const { component, props } = usePage<SharedData>();
    const root = useRef<HTMLDivElement>(null);

    useGSAP(
        () => {
            const el = root.current;
            if (!el) return;

            gsap.matchMedia().add(MOTION_OK, () => {
                // Halaman yang dibungkus satu div: turun satu tingkat ke blok-blok di dalamnya
                let blocks = Array.from(el.children).filter((child) => !child.hasAttribute('data-ghost')) as HTMLElement[];
                while (blocks.length === 1 && blocks[0].children.length > 1) blocks = Array.from(blocks[0].children) as HTMLElement[];

                blocks
                    .filter((block) => !block.hasAttribute('data-no-motion') && getComputedStyle(block).position !== 'fixed')
                    .forEach((block, index) => scrollIn(block, block, { y: 36, duration: 0.95, delay: Math.min(index, 4) * 0.09, start: 'top 96%' }));

                // Judul bagian (h2, h3) tersingkap dengan sapuan saat tampil
                el.querySelectorAll<HTMLElement>('h2, h3').forEach((heading) => {
                    if (heading.closest('[data-no-motion], [data-no-lens], [aria-hidden="true"]')) return;
                    scrollWipe(heading);
                });

                // Latar bertulisan nama wilayah: bergeser ke samping dan turun pelan saat halaman digulir (paralaks)
                const ghostText = el.querySelector('[data-ghost-text]');
                if (ghostText) {
                    gsap.fromTo(ghostText, { xPercent: 4, y: 0 }, { xPercent: -34, y: 140, ease: 'none', scrollTrigger: { trigger: el, start: 'top top', end: 'bottom top', scrub: 0.6 } });
                }

                // Gambar bertanda `data-parallax` bergeser lebih lambat dari halaman
                el.querySelectorAll<HTMLElement>('[data-parallax]').forEach((img) => {
                    gsap.fromTo(img, { yPercent: -8 }, { yPercent: 8, ease: 'none', scrollTrigger: { trigger: img.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } });
                });
            });
        },
        { scope: root, dependencies: [component], revertOnUpdate: true },
    );

    return (
        <div ref={root} key={component} className="relative isolate">
            {ghost && (
                <div data-ghost aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[min(70vh,560px)] overflow-hidden select-none">
                    <span data-ghost-text className="block w-max text-[clamp(140px,24vw,360px)] leading-[0.9] font-normal tracking-[-0.06em] whitespace-nowrap text-ink/[0.045]">
                        {plainRegionName(props.region.name)}
                    </span>
                </div>
            )}
            {children}
        </div>
    );
}

export function StatusBanners() {
    const { auth } = usePage<SharedData>().props;
    const online = useOnline();
    const unverified = auth.user && !auth.user.email_verified;

    if (online && !unverified) return null;

    return (
        <div className="mx-auto w-full max-w-5xl space-y-2 px-4 pt-3 sm:px-6">
            {!online && (
                <Alert status="default" role="status">
                    <Alert.Indicator>
                        <WifiSlash />
                    </Alert.Indicator>
                    <Alert.Content>
                        <Alert.Title>Anda sedang offline</Alert.Title>
                        <Alert.Description>Draf laporan tetap tersimpan di perangkat ini.</Alert.Description>
                    </Alert.Content>
                </Alert>
            )}
            {unverified && (
                <Alert status="warning">
                    <Alert.Indicator>
                        <EnvelopeSimple />
                    </Alert.Indicator>
                    <Alert.Content>
                        <Alert.Title>Verifikasi email Anda dulu</Alert.Title>
                        <Alert.Description>
                            Email harus terverifikasi agar bisa membuat laporan.{' '}
                            <Link href={route('verification.notice')} className="font-bold underline underline-offset-2">
                                Verifikasi sekarang
                            </Link>
                        </Alert.Description>
                    </Alert.Content>
                </Alert>
            )}
        </div>
    );
}
