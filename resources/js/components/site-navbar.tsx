import { Magnetic } from '@/components/motion/magnetic';
import { ThemeToggle } from '@/components/theme-toggle';
import { ButtonLink } from '@/components/ui/button';
import { Wordmark } from '@/components/ui/misc';
import { gsap, MOTION_OK, ScrollTrigger, useGSAP } from '@/lib/gsap';
import { cn } from '@/lib/utils';
import type { SharedData } from '@/types';
import { Link, router, usePage } from '@inertiajs/react';
import { ArrowRight, ArrowUpRight } from '@phosphor-icons/react';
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

/** Teks tautan yang "bergulir": teks lama naik keluar, salinannya naik masuk saat disorot. */
function Roll({ children }: { children: string }) {
    return (
        <span className="relative block overflow-hidden">
            <span className="block transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/roll:-translate-y-full group-focus-visible/roll:-translate-y-full">{children}</span>
            <span
                aria-hidden
                className="absolute inset-0 block translate-y-full transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/roll:translate-y-0 group-focus-visible/roll:translate-y-0"
            >
                {children}
            </span>
        </span>
    );
}

/*
 * Navbar polos: logo di kiri, keterangan wilayah di tengah, tautan teks di kanan; tanpa kotak, garis
 * pembagi, atau bayangan. Di atas foto hero (`overlay`) bilah transparan dengan teks putih, lalu menjadi
 * solid begitu halaman bergeser atau menu dibuka. Di HP dan tablet (di bawah 1024px) hanya logo dan
 * hamburger dua garis yang berubah menjadi silang saat menu layar penuh terbuka. Gerak memakai GSAP dan
 * dimatikan bila pengguna meminta gerak dikurangi.
 */
export function SiteNavbar({ items, overlay = false }: { items: NavItem[]; overlay?: boolean }) {
    const { auth, region } = usePage<SharedData>().props;
    const [open, setOpen] = useState(false);
    const [scrolled, setScrolled] = useState(false);
    const panelId = useId();

    const root = useRef<HTMLDivElement>(null);
    const overlayPanel = useRef<HTMLElement>(null);
    const lineTop = useRef<HTMLSpanElement>(null);
    const lineBottom = useRef<HTMLSpanElement>(null);
    const firstLink = useRef<HTMLAnchorElement>(null);
    const menu = useRef<gsap.core.Timeline | null>(null);
    const active = useActiveSection(items.filter((item) => !item.page).map((item) => item.href.replace('#', '')));

    const solid = !overlay || scrolled || open;

    useGSAP(
        () => {
            const panel = overlayPanel.current;
            if (!panel || !lineTop.current || !lineBottom.current) return;

            // Menu layar penuh: tirai turun dari atas, tautan naik satu per satu, garis hamburger menjadi silang
            const reduce = !window.matchMedia(MOTION_OK).matches;
            gsap.set(lineTop.current, { y: -4 });
            gsap.set(lineBottom.current, { y: 4 });

            const tl = gsap.timeline({ paused: true, defaults: { ease: 'power3.out' } });
            tl.fromTo(panel, { autoAlpha: 0, clipPath: 'inset(0% 0% 100% 0%)' }, { autoAlpha: 1, clipPath: 'inset(0% 0% 0% 0%)', duration: 0.6, ease: 'power4.inOut' }, 0)
                .to(lineTop.current, { y: 0, rotate: 45, duration: 0.45, ease: 'power3.inOut' }, 0)
                .to(lineBottom.current, { y: 0, rotate: -45, duration: 0.45, ease: 'power3.inOut' }, 0)
                .fromTo(panel.querySelectorAll('[data-menu-in]'), { yPercent: 105 }, { yPercent: 0, duration: 0.7, stagger: 0.06 }, 0.3)
                .fromTo(panel.querySelectorAll('[data-menu-fade]'), { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.5 }, 0.55);
            if (reduce) tl.timeScale(50);
            menu.current = tl;

            // Bilah menjadi solid setelah halaman bergeser sedikit
            ScrollTrigger.create({ start: 60, end: 'max', onUpdate: (self) => setScrolled(self.scroll() > 60) });
        },
        { scope: root },
    );

    // Buka/tutup menu layar penuh
    useEffect(() => {
        if (open) menu.current?.play();
        else menu.current?.reverse();
    }, [open]);

    // Tutup menu saat pindah halaman, tekan Esc, atau layar melebar; kunci gulir saat terbuka
    useEffect(() => {
        if (!open) return;

        const close = () => setOpen(false);
        const onKey = (event: KeyboardEvent) => event.key === 'Escape' && close();
        const media = window.matchMedia('(min-width: 1024px)');
        const previous = document.body.style.overflow;

        document.body.style.overflow = 'hidden';
        window.addEventListener('keydown', onKey);
        media.addEventListener('change', close);
        const off = router.on('start', close);
        // Fokus pindah ke tautan pertama begitu panel terlihat (elemen tersembunyi tidak bisa difokus)
        const focusTimer = window.setTimeout(() => firstLink.current?.focus({ preventScroll: true }), 120);

        return () => {
            window.clearTimeout(focusTimer);
            document.body.style.overflow = previous;
            window.removeEventListener('keydown', onKey);
            media.removeEventListener('change', close);
            off();
        };
    }, [open]);

    return (
        <div ref={root}>
            <a href="#konten" className="skip-link">
                Lewati ke konten utama
            </a>

            <header
                data-solid={solid}
                className={cn(
                    'group fixed inset-x-0 top-0 z-[60] border-b transition-[background-color,color,border-color] duration-500',
                    solid ? 'border-line bg-paper text-ink' : 'border-transparent bg-transparent text-white',
                )}
            >
                <div className="grid h-16 grid-cols-[1fr_auto] items-center px-4 sm:h-[72px] sm:px-8 lg:h-20 lg:grid-cols-[1fr_auto_1fr] lg:px-10">
                    <Link href={route('home')} aria-label={`Lapor Warga ${region.name}, beranda`} className="min-w-0 justify-self-start">
                        <Wordmark inline region={region.name} />
                    </Link>

                    <p className="hidden text-[13px] whitespace-nowrap opacity-70 2xl:block">Layanan pengaduan warga</p>

                    <div className="flex items-center justify-self-end lg:col-start-3">
                        <nav aria-label="Navigasi utama" className="hidden items-center gap-6 whitespace-nowrap xl:gap-8 lg:flex">
                            {items.map((item) => {
                                const isActive = !item.page && active === item.href.replace('#', '');
                                const cls = cn('group/roll flex items-center gap-1 text-[14px] transition-opacity', isActive ? 'opacity-100' : 'opacity-70 hover:opacity-100');
                                const inner = (
                                    <>
                                        <Roll>{item.label}</Roll>
                                        {item.page && <ArrowUpRight aria-hidden weight="bold" className="size-3" />}
                                    </>
                                );

                                return item.page ? (
                                    <Link key={item.label} href={item.href} className={cls}>
                                        {inner}
                                    </Link>
                                ) : (
                                    <a key={item.label} href={item.href} className={cls}>
                                        {inner}
                                    </a>
                                );
                            })}
                        </nav>

                        <div className="ml-6 hidden items-center gap-4 whitespace-nowrap xl:ml-10 xl:gap-5 lg:flex">
                            <ThemeToggle compact />
                            {auth.user ? (
                                <Magnetic>
                                    <Link
                                        href={route('dashboard')}
                                        className="inline-flex h-10 shrink-0 items-center gap-2 rounded-full bg-white px-5 text-[13px] font-medium text-black transition-colors group-data-[solid=true]:bg-ink group-data-[solid=true]:text-paper"
                                    >
                                        Buka aplikasi <ArrowRight aria-hidden weight="bold" className="size-3.5" />
                                    </Link>
                                </Magnetic>
                            ) : (
                                <>
                                    <Link href={route('login')} className="group/roll text-[14px] opacity-70 transition-opacity hover:opacity-100">
                                        <Roll>Masuk</Roll>
                                    </Link>
                                    <Magnetic>
                                        <Link
                                            href={route('register')}
                                            className="inline-flex h-10 shrink-0 items-center gap-2 rounded-full bg-white px-5 text-[13px] font-medium text-black transition-colors group-data-[solid=true]:bg-ink group-data-[solid=true]:text-paper"
                                        >
                                            Daftar gratis <ArrowRight aria-hidden weight="bold" className="size-3.5" />
                                        </Link>
                                    </Magnetic>
                                </>
                            )}
                        </div>

                        {/* Hamburger dua garis; berubah menjadi tanda silang saat menu terbuka */}
                        <button
                            type="button"
                            onClick={() => setOpen((value) => !value)}
                            aria-label={open ? 'Tutup menu' : 'Buka menu'}
                            aria-expanded={open}
                            aria-controls={panelId}
                            className="-mr-2 grid size-12 place-items-center lg:hidden"
                        >
                            <span aria-hidden className="relative block size-6">
                                <span ref={lineTop} className="absolute top-1/2 left-0 -mt-px block h-0.5 w-6 bg-current" />
                                <span ref={lineBottom} className="absolute top-1/2 left-0 -mt-px block h-0.5 w-6 bg-current" />
                            </span>
                        </button>
                    </div>
                </div>
            </header>

            {/* Menu layar penuh (HP dan tablet): tautan bernomor, aksi dan tema di bawah */}
            <nav
                id={panelId}
                ref={overlayPanel}
                aria-label="Menu"
                data-lenis-prevent
                className="invisible fixed inset-0 z-[55] flex flex-col justify-between overflow-y-auto bg-paper px-4 pt-[4.5rem] pb-8 text-ink sm:px-8 sm:pt-28 sm:pb-12 lg:hidden"
            >
                <ul className="border-t border-line">
                    {items.map((item, index) => {
                        const content = (
                            <span data-menu-in className="flex items-baseline gap-4 py-4 sm:gap-6 sm:py-6">
                                <span aria-hidden className="w-6 font-mono text-[12px] text-mute sm:w-8 sm:text-[14px]">
                                    {String(index + 1).padStart(2, '0')}
                                </span>
                                <span className="text-[30px] leading-none font-normal tracking-[-0.03em] sm:text-[48px]">{item.label}</span>
                                {item.page && <ArrowUpRight aria-hidden weight="bold" className="size-5 self-center text-mute" />}
                            </span>
                        );

                        return (
                            <li key={item.label} className="overflow-hidden border-b border-line">
                                {item.page ? (
                                    <Link href={item.href} className="block" onClick={() => setOpen(false)}>
                                        {content}
                                    </Link>
                                ) : (
                                    <a ref={index === 0 ? firstLink : undefined} href={item.href} className="block" onClick={() => setOpen(false)}>
                                        {content}
                                    </a>
                                )}
                            </li>
                        );
                    })}
                </ul>

                <div data-menu-fade className="mt-10 space-y-5 sm:mt-14 sm:space-y-6">
                    {auth.user ? (
                        <ButtonLink href={route('dashboard')} size="lg" arrow className="w-full sm:h-16 sm:text-[18px]">
                            Buka aplikasi
                        </ButtonLink>
                    ) : (
                        <div className="grid grid-cols-2 gap-2.5 sm:gap-4">
                            <ButtonLink href={route('login')} size="lg" variant="outline" className="w-full sm:h-16 sm:text-[18px]">
                                Masuk
                            </ButtonLink>
                            <ButtonLink href={route('register')} size="lg" className="w-full sm:h-16 sm:text-[18px]">
                                Daftar
                            </ButtonLink>
                        </div>
                    )}
                    <div className="space-y-2">
                        <span className="block text-[13px] font-semibold text-mute">Tampilan</span>
                        <ThemeToggle fill />
                    </div>
                </div>
            </nav>
        </div>
    );
}
