import { RevealText } from '@/components/motion/reveal';
import { ButtonLink } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { Link } from '@inertiajs/react';
import { gsap, MOTION_OK, scrollIn, useGSAP } from '@/lib/gsap';
import { useRef, type ReactNode } from 'react';

/*
 * Hero07 ("Editorial Image Hero", 21st.dev, felipemenezes098, MIT): foto lanskap lebar di atas
 * yang memudar ke latar halaman, lalu tagline di kiri dan judul + deskripsi + tombol di kanan.
 *
 * Disesuaikan ke proyek ini: token warna sendiri (bukan token shadcn), font Inter (bukan serif),
 * tombol dari ui/button (bukan shadcn Button), Link Inertia, `text-balance` CSS menggantikan
 * react-wrap-balancer, dan judul memakai RevealText agar muncul kata demi kata.
 */

export interface HeroCta {
    text: string;
    href: string;
    icon?: ReactNode;
}

export interface Hero07Props {
    tagline: ReactNode;
    /** Kata di antara tanda bintang (*kata*) diberi penekanan. */
    title: string;
    description: string;
    landscapeImage: string;
    landscapeAlt?: string;
    animation?: 'none' | 'subtle';
    primaryCTA?: HeroCta;
    secondaryCTA?: HeroCta;
    variant?: 'standard' | 'compact';
    /** Slot di bawah teks, mis. baris angka layanan. */
    children?: ReactNode;
}

const variantStyles = {
    standard: {
        copy: 'pb-14 pt-10 sm:pt-12 lg:pt-14',
        title: 'text-[34px] sm:text-[46px] lg:text-[54px]',
        description: 'text-[17px] sm:text-[19px]',
        header: 'gap-6',
    },
    compact: {
        copy: 'pb-10 pt-8 sm:pt-10',
        title: 'text-[28px] sm:text-[38px]',
        description: 'text-[16px]',
        header: 'gap-4',
    },
} as const;

export function Hero07({
    tagline,
    title,
    description,
    landscapeImage,
    landscapeAlt = '',
    animation = 'none',
    primaryCTA,
    secondaryCTA,
    variant = 'standard',
    children,
}: Hero07Props) {
    const root = useRef<HTMLElement>(null);
    const vs = variantStyles[variant];

    useGSAP(
        () => {
            const section = root.current;
            if (!section || animation === 'none') return;

            gsap.matchMedia().add(MOTION_OK, () => {
                const media = section.querySelector('[data-hero-media]');
                const image = section.querySelector('[data-hero-img]');
                const copy = section.querySelector('[data-hero-copy]');

                // Foto menyingkap pelan dari sedikit membesar
                if (media) gsap.fromTo(media, { opacity: 0, scale: 1.06 }, { opacity: 1, scale: 1, duration: 1.4, ease: 'power3.out' });

                // Foto bergeser lebih lambat dari halaman saat digulir (paralaks)
                if (image) gsap.to(image, { yPercent: 5, ease: 'none', scrollTrigger: { trigger: section, start: 'top top', end: 'bottom top', scrub: true } });

                if (copy) scrollIn(copy, copy.querySelectorAll('[data-hero-in]'), { y: 18, stagger: 0.1, delay: 0.3, start: 'top 95%' });
            });
        },
        { scope: root },
    );

    return (
        <section ref={root} className="relative isolate w-full overflow-hidden">
            <div data-hero-media className="relative w-full">
                <div className="relative overflow-hidden mask-b-from-80% mask-b-to-95%">
                    <div aria-hidden className="pointer-events-none absolute inset-0 z-10 bg-paper/15 mix-blend-overlay dark:bg-paper/30" />
                    <img
                        data-hero-img
                        src={landscapeImage}
                        alt={landscapeAlt}
                        width={1600}
                        height={1059}
                        decoding="async"
                        fetchPriority="high"
                        className="aspect-[4/3] w-full scale-[1.12] object-cover object-center sm:aspect-[9/4] lg:max-h-[58vh] dark:brightness-[0.92] dark:saturate-[0.9]"
                    />
                </div>
            </div>

            <div data-hero-copy className={cn('relative z-10 mx-auto grid max-w-6xl grid-cols-1 gap-8 px-4 sm:px-6 lg:grid-cols-12 lg:gap-10', vs.copy)}>
                <div data-hero-in className="lg:col-span-4 lg:col-start-1">
                    <p className="max-w-[28ch] text-[14px] leading-relaxed font-semibold text-mute lg:pt-3">{tagline}</p>
                </div>

                <div className={cn('flex flex-col items-start lg:col-span-7 lg:col-start-6', vs.header)}>
                    <RevealText as="h1" className={cn('display text-balance', vs.title)} delay={0.1}>
                        {title}
                    </RevealText>

                    <div data-hero-in>
                        <p className={cn('max-w-[52ch] leading-relaxed text-ink-2', vs.description)}>{description}</p>
                    </div>

                    {(primaryCTA || secondaryCTA) && (
                        <div data-hero-in className="flex flex-wrap items-center gap-x-7 gap-y-3">
                            {primaryCTA && (
                                <ButtonLink href={primaryCTA.href} size="lg" arrow magnetic>
                                    {primaryCTA.text}
                                </ButtonLink>
                            )}
                            {secondaryCTA && (
                                <Link href={secondaryCTA.href} className="group inline-flex min-h-11 items-center gap-2 text-[16px] font-semibold text-ink">
                                    {secondaryCTA.icon}
                                    <span className="underline decoration-ink/30 underline-offset-[6px] transition-colors group-hover:decoration-ink">{secondaryCTA.text}</span>
                                </Link>
                            )}
                        </div>
                    )}
                </div>

                {children && <div className="lg:col-span-12">{children}</div>}
            </div>
        </section>
    );
}

export default Hero07;
