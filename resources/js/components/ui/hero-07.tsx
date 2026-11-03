import { RevealText } from '@/components/motion/reveal';
import { ButtonLink } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { Link } from '@inertiajs/react';
import { motion, useReducedMotion, type Variants } from 'motion/react';
import type { ReactNode } from 'react';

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

const container: Variants = {
    hidden: {},
    visible: { transition: { staggerChildren: 0.1, delayChildren: 0.05 } },
};

const item: Variants = {
    hidden: { opacity: 0, y: 12, filter: 'blur(6px)' },
    visible: { opacity: 1, y: 0, filter: 'blur(0px)', transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] } },
};

const mediaItem: Variants = {
    hidden: { opacity: 0, y: -20, filter: 'blur(8px)' },
    visible: { opacity: 1, y: 0, filter: 'blur(0px)', transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] } },
};

function Item({ active, variants = item, className, children }: { active: boolean; variants?: Variants; className?: string; children: ReactNode }) {
    if (!active) return <div className={className}>{children}</div>;

    return (
        <motion.div variants={variants} className={className}>
            {children}
        </motion.div>
    );
}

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
    const reduce = useReducedMotion();
    const animate = animation === 'subtle' && !reduce;
    const vs = variantStyles[variant];

    return (
        <section className="relative isolate w-full overflow-hidden">
            <motion.div
                className="relative w-full"
                variants={animate ? container : undefined}
                initial={animate ? 'hidden' : false}
                animate={animate ? 'visible' : undefined}
            >
                <Item active={animate} variants={mediaItem}>
                    <div className="relative overflow-hidden mask-b-from-80% mask-b-to-95%">
                        <div aria-hidden className="pointer-events-none absolute inset-0 z-10 bg-paper/15 mix-blend-overlay dark:bg-paper/30" />
                        <img
                            src={landscapeImage}
                            alt={landscapeAlt}
                            width={1600}
                            height={1059}
                            decoding="async"
                            fetchPriority="high"
                            className="aspect-[4/3] w-full object-cover object-center sm:aspect-[9/4] lg:max-h-[58vh] dark:brightness-[0.92] dark:saturate-[0.9]"
                        />
                    </div>
                </Item>
            </motion.div>

            <motion.div
                className={cn('relative z-10 mx-auto grid max-w-6xl grid-cols-1 gap-8 px-4 sm:px-6 lg:grid-cols-12 lg:gap-10', vs.copy)}
                variants={animate ? container : undefined}
                initial={animate ? 'hidden' : false}
                whileInView={animate ? 'visible' : undefined}
                viewport={{ once: true, margin: '-60px' }}
            >
                <Item active={animate} className="lg:col-span-4 lg:col-start-1">
                    <p className="max-w-[28ch] text-[14px] leading-relaxed font-semibold text-mute lg:pt-3">{tagline}</p>
                </Item>

                <div className={cn('flex flex-col items-start lg:col-span-7 lg:col-start-6', vs.header)}>
                    <RevealText as="h1" className={cn('display text-balance', vs.title)} delay={0.1}>
                        {title}
                    </RevealText>

                    <Item active={animate}>
                        <p className={cn('max-w-[52ch] leading-relaxed text-ink-2', vs.description)}>{description}</p>
                    </Item>

                    {(primaryCTA || secondaryCTA) && (
                        <Item active={animate} className="flex flex-wrap items-center gap-x-7 gap-y-3">
                            {primaryCTA && (
                                <ButtonLink href={primaryCTA.href} size="lg" arrow>
                                    {primaryCTA.text}
                                </ButtonLink>
                            )}
                            {secondaryCTA && (
                                <Link href={secondaryCTA.href} className="group inline-flex min-h-11 items-center gap-2 text-[16px] font-semibold text-ink">
                                    {secondaryCTA.icon}
                                    <span className="underline decoration-ink/30 underline-offset-[6px] transition-colors group-hover:decoration-ink">{secondaryCTA.text}</span>
                                </Link>
                            )}
                        </Item>
                    )}
                </div>

                {children && <div className="lg:col-span-12">{children}</div>}
            </motion.div>
        </section>
    );
}

export default Hero07;
