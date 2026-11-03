import { ThemeToggle } from '@/components/theme-toggle';
import { ButtonLink } from '@/components/ui/button';
import { Wordmark } from '@/components/ui/misc';
import { cn } from '@/lib/utils';
import type { SharedData } from '@/types';
import { Link, router, usePage } from '@inertiajs/react';
import { ArrowUpRight, CaretRight } from '@phosphor-icons/react';
import { AnimatePresence, motion, useMotionValueEvent, useScroll, useSpring } from 'motion/react';
import { useEffect, useId, useRef, useState } from 'react';

export interface NavItem {
    label: string;
    href: string;
    /** Halaman lain (bukan anchor di halaman ini). */
    page?: boolean;
}

/** Bagian halaman yang sedang terlihat, untuk menandai tautan aktif di navbar. */
function useActiveSection(ids: string[]): string | null {
    const [active, setActive] = useState<string | null>(null);
    const key = ids.join('|');

    useEffect(() => {
        const elements = ids.map((id) => document.getElementById(id)).filter((el): el is HTMLElement => el !== null);
        if (elements.length === 0) return;

        const observer = new IntersectionObserver(
            (entries) => {
                const visible = entries.filter((entry) => entry.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
                if (visible) setActive(visible.target.id);
            },
            { rootMargin: '-35% 0px -55% 0px', threshold: [0, 0.2, 0.6] },
        );

        elements.forEach((el) => observer.observe(el));

        return () => observer.disconnect();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [key]);

    return active;
}

/** Tombol menu: dua garis yang berubah menjadi tanda silang. */
function MenuButton({ open, onClick, controls }: { open: boolean; onClick: () => void; controls: string }) {
    return (
        <button
            type="button"
            onClick={onClick}
            aria-label={open ? 'Tutup menu' : 'Buka menu'}
            aria-expanded={open}
            aria-controls={controls}
            className="relative grid size-11 shrink-0 place-items-center rounded-full bg-paper-2 text-ink transition-colors hover:bg-paper-3 md:hidden"
        >
            <span className="relative block h-3 w-5">
                <motion.span
                    aria-hidden
                    className="absolute left-0 h-0.5 w-5 rounded-full bg-current"
                    animate={open ? { top: 5, rotate: 45 } : { top: 0, rotate: 0 }}
                    transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                />
                <motion.span
                    aria-hidden
                    className="absolute left-0 h-0.5 w-5 rounded-full bg-current"
                    animate={open ? { top: 5, rotate: -45 } : { top: 10, rotate: 0 }}
                    transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                />
            </span>
        </button>
    );
}

/**
 * Navbar utama: kapsul melayang yang mengecil saat digulir, indikator progres baca,
 * penanda hover yang mengikuti kursor, tautan aktif sesuai bagian yang dilihat, dan di HP
 * panel menu yang turun dari kapsul (bukan laci samping) dengan tombol garis-ke-silang.
 */
export function SiteNavbar({ items }: { items: NavItem[] }) {
    const { auth, region } = usePage<SharedData>().props;
    const [compact, setCompact] = useState(false);
    const [hovered, setHovered] = useState<string | null>(null);
    const [open, setOpen] = useState(false);
    const panelId = useId();
    const firstLink = useRef<HTMLAnchorElement>(null);
    const { scrollY, scrollYProgress } = useScroll();
    const progress = useSpring(scrollYProgress, { stiffness: 140, damping: 30, mass: 0.4 });
    const active = useActiveSection(items.filter((item) => !item.page).map((item) => item.href.replace('#', '')));

    useMotionValueEvent(scrollY, 'change', (value) => setCompact(value > 24));

    // Tutup menu saat pindah halaman, tekan Esc, atau layar melebar; kunci gulir saat terbuka
    useEffect(() => {
        if (!open) return;

        const close = () => setOpen(false);
        const onKey = (event: KeyboardEvent) => event.key === 'Escape' && close();
        const media = window.matchMedia('(min-width: 768px)');
        const previous = document.body.style.overflow;

        document.body.style.overflow = 'hidden';
        window.addEventListener('keydown', onKey);
        media.addEventListener('change', close);
        const off = router.on('start', close);
        firstLink.current?.focus();

        return () => {
            document.body.style.overflow = previous;
            window.removeEventListener('keydown', onKey);
            media.removeEventListener('change', close);
            off();
        };
    }, [open]);

    const linkClass = 'flex items-center justify-between rounded-2xl px-4 py-3.5 text-[18px] font-semibold text-ink transition-colors hover:bg-paper-2';

    return (
        <>
            <a href="#konten" className="skip-link">
                Lewati ke konten utama
            </a>

            <motion.div aria-hidden style={{ scaleX: progress }} className="fixed inset-x-0 top-0 z-[70] h-[3px] origin-left bg-ink" />

            <motion.header
                initial={{ y: -24, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                className="fixed inset-x-0 top-3 z-[60] px-3 sm:top-4 sm:px-4"
            >
                <div
                    className={cn(
                        'glass mx-auto flex items-center justify-between gap-3 rounded-full border border-line pr-2 pl-4 transition-[max-width,height,box-shadow] duration-500 ease-out sm:pl-5',
                        compact ? 'h-14 max-w-4xl shadow-lift' : 'h-16 max-w-6xl',
                    )}
                >
                    <Link href={route('home')} aria-label={`LaporWarga ${region.name}, beranda`} className="min-w-0 shrink">
                        <Wordmark region={region.name} />
                    </Link>

                    <nav aria-label="Navigasi utama" className="hidden items-center md:flex" onMouseLeave={() => setHovered(null)}>
                        {items.map((item) => {
                            const isActive = !item.page && active === item.href.replace('#', '');
                            const inner = (
                                <>
                                    {hovered === item.label && (
                                        <motion.span layoutId="nav-hover" className="absolute inset-0 rounded-full bg-paper-2" transition={{ type: 'spring', stiffness: 500, damping: 36 }} />
                                    )}
                                    <span className="relative z-10 flex items-center gap-1">
                                        {item.label}
                                        {item.page && <ArrowUpRight aria-hidden weight="bold" className="size-3.5 opacity-60" />}
                                    </span>
                                    {isActive && <motion.span layoutId="nav-active" className="absolute inset-x-3 bottom-1 z-10 h-0.5 rounded-full bg-ink" />}
                                </>
                            );
                            const cls = cn('relative rounded-full px-4 py-2 text-[14px] font-semibold transition-colors', isActive ? 'text-ink' : 'text-ink-2 hover:text-ink');

                            return item.page ? (
                                <Link key={item.label} href={item.href} className={cls} onMouseEnter={() => setHovered(item.label)} onFocus={() => setHovered(item.label)}>
                                    {inner}
                                </Link>
                            ) : (
                                <a key={item.label} href={item.href} className={cls} onMouseEnter={() => setHovered(item.label)} onFocus={() => setHovered(item.label)}>
                                    {inner}
                                </a>
                            );
                        })}
                    </nav>

                    <div className="flex items-center gap-1.5">
                        <ThemeToggle compact className="max-md:hidden" />
                        {auth.user ? (
                            <ButtonLink href={route('dashboard')} size="sm" className="max-md:hidden">
                                Buka aplikasi
                            </ButtonLink>
                        ) : (
                            <>
                                <Link href={route('login')} className="hidden rounded-full px-3.5 py-2 text-[14px] font-semibold text-ink-2 hover:text-ink md:inline-block">
                                    Masuk
                                </Link>
                                <ButtonLink href={route('register')} size="sm" className="max-md:hidden">
                                    Daftar gratis
                                </ButtonLink>
                            </>
                        )}
                        <MenuButton open={open} onClick={() => setOpen((value) => !value)} controls={panelId} />
                    </div>
                </div>

                {/* Panel menu HP: turun dari kapsul */}
                <AnimatePresence>
                    {open && (
                        <>
                            <motion.button
                                type="button"
                                aria-label="Tutup menu"
                                tabIndex={-1}
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                onClick={() => setOpen(false)}
                                className="fixed inset-0 -z-10 bg-black/35 md:hidden"
                            />
                            <motion.nav
                                id={panelId}
                                aria-label="Menu"
                                initial={{ opacity: 0, y: -12, scale: 0.98 }}
                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                exit={{ opacity: 0, y: -8, scale: 0.98 }}
                                transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                                className="mx-auto mt-2 max-h-[calc(100dvh-6.5rem)] max-w-6xl origin-top overflow-y-auto overflow-x-hidden rounded-[28px] border border-line bg-surface p-3 shadow-lift md:hidden"
                            >
                                <ul>
                                    {items.map((item, index) => (
                                        <motion.li key={item.label} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.04 * index + 0.05, duration: 0.3 }}>
                                            {item.page ? (
                                                <Link href={item.href} className={linkClass} onClick={() => setOpen(false)}>
                                                    {item.label}
                                                    <CaretRight aria-hidden className="size-4 text-mute" />
                                                </Link>
                                            ) : (
                                                <a ref={index === 0 ? firstLink : undefined} href={item.href} className={linkClass} onClick={() => setOpen(false)}>
                                                    {item.label}
                                                    <CaretRight aria-hidden className="size-4 text-mute" />
                                                </a>
                                            )}
                                        </motion.li>
                                    ))}
                                </ul>

                                <div className="mt-2 space-y-2.5 border-t border-line p-2 pt-4">
                                    {auth.user ? (
                                        <ButtonLink href={route('dashboard')} size="lg" className="w-full">
                                            Buka aplikasi
                                        </ButtonLink>
                                    ) : (
                                        <div className="grid grid-cols-2 gap-2.5">
                                            <ButtonLink href={route('login')} size="lg" variant="outline">
                                                Masuk
                                            </ButtonLink>
                                            <ButtonLink href={route('register')} size="lg">
                                                Daftar
                                            </ButtonLink>
                                        </div>
                                    )}
                                    <div className="space-y-2 pt-1">
                                        <span className="block text-[13px] font-semibold text-mute">Tampilan</span>
                                        <ThemeToggle fill />
                                    </div>
                                </div>
                            </motion.nav>
                        </>
                    )}
                </AnimatePresence>
            </motion.header>
        </>
    );
}
