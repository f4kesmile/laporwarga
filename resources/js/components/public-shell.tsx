import { gsap, MOTION_OK, scrollIn, useGSAP } from "@/lib/gsap";
import type { SharedData } from "@/types";
import { Link, usePage } from "@inertiajs/react";
import { ArrowUp, ArrowUpRight } from "@phosphor-icons/react";
import { useRef } from "react";

const WORDMARK = "LaporWarga";

/** Tautan footer: teks putih redup, naik dan menebal saat disorot, dengan panah kecil untuk halaman lain. */
function FooterLink({
    href,
    children,
    page,
    external,
}: {
    href: string;
    children: string;
    page?: boolean;
    external?: boolean;
}) {
    const cls =
        "group/link inline-flex min-h-9 items-center gap-1.5 text-[15px] text-white/65 transition-colors hover:text-white focus-visible:text-white";
    const inner = (
        <>
            {children}
            {page && (
                <ArrowUpRight
                    aria-hidden
                    weight="bold"
                    className="size-3.5 opacity-0 transition-all duration-300 group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5 group-hover/link:opacity-100"
                />
            )}
        </>
    );

    return page ? (
        <Link href={href} className={cls}>
            {inner}
        </Link>
    ) : (
        <a
            href={href}
            className={cls}
            {...(external ? { target: "_blank", rel: "noreferrer" } : {})}
        >
            {inner}
        </a>
    );
}

/**
 * Kaki halaman publik: gelap pekat di kedua tema, nama wilayah dan alamat di kiri, dua kolom tautan
 * di kanan, lalu nama "LaporWarga" sebesar lebar layar yang huruf-hurufnya naik satu per satu saat
 * terlihat (GSAP). Kredit peta tetap tampil di dalam peta itu sendiri, tidak di sini.
 */
export function PublicFooter() {
    const { auth, region } = usePage<SharedData>().props;
    const root = useRef<HTMLElement>(null);
    const place = [region.district, region.city, region.province]
        .filter(Boolean)
        .join(", ");

    useGSAP(
        () => {
            const el = root.current;
            const letters = el?.querySelectorAll("[data-letter]");
            if (!el || !letters?.length) return;

            gsap.matchMedia().add(MOTION_OK, () => {
                scrollIn(el.querySelector("[data-wordmark]")!, letters, {
                    y: 105,
                    unit: "%",
                    stagger: 0.045,
                    duration: 1,
                    start: "top 98%",
                });
            });
        },
        { scope: root },
    );

    return (
        <footer
            ref={root}
            className="relative overflow-hidden border-t border-line bg-[#0a0a0b] text-white"
        >
            <div className="mx-auto max-w-[1400px] px-4 pt-16 sm:px-6 lg:pt-24">
                <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-8">
                    <div className="lg:col-span-6">
                        <p className="font-mono text-[12px] tracking-wide text-white/50 uppercase">
                            Layanan pengaduan warga
                        </p>
                        <p className="display mt-4 text-[36px] text-white sm:text-[52px]">
                            {region.name}
                        </p>
                        {place && (
                            <p className="mt-4 max-w-[38ch] text-[15px] leading-relaxed text-white/60">
                                {place}
                            </p>
                        )}
                    </div>

                    <div className="grid grid-cols-2 gap-8 lg:col-span-5 lg:col-start-8">
                        <nav aria-label="Jelajah">
                            <p className="font-mono text-[12px] tracking-wide text-white/50 uppercase">
                                Jelajah
                            </p>
                            <ul className="mt-4 space-y-1">
                                <li>
                                    <FooterLink
                                        href={`${route("home")}#cara-kerja`}
                                    >
                                        Cara kerja
                                    </FooterLink>
                                </li>
                                <li>
                                    <FooterLink
                                        href={`${route("home")}#kategori`}
                                    >
                                        Kategori
                                    </FooterLink>
                                </li>
                                <li>
                                    <FooterLink href={`${route("home")}#faq`}>
                                        Pertanyaan umum
                                    </FooterLink>
                                </li>
                                <li>
                                    <FooterLink href={route("map")} page>
                                        Peta laporan
                                    </FooterLink>
                                </li>
                            </ul>
                        </nav>

                        <nav aria-label="Akun">
                            <p className="font-mono text-[12px] tracking-wide text-white/50 uppercase">
                                Akun
                            </p>
                            <ul className="mt-4 space-y-1">
                                {auth.user ? (
                                    <li>
                                        <FooterLink
                                            href={route("dashboard")}
                                            page
                                        >
                                            Buka aplikasi
                                        </FooterLink>
                                    </li>
                                ) : (
                                    <>
                                        <li>
                                            <FooterLink
                                                href={route("login")}
                                                page
                                            >
                                                Masuk
                                            </FooterLink>
                                        </li>
                                        <li>
                                            <FooterLink
                                                href={route("register")}
                                                page
                                            >
                                                Daftar akun
                                            </FooterLink>
                                        </li>
                                    </>
                                )}
                            </ul>
                        </nav>
                    </div>
                </div>

                {/* Nama sebesar lebar layar, terpotong rapi di dasar */}
                <div
                    data-wordmark
                    aria-hidden
                    className="mt-14 select-none lg:mt-20"
                >
                    <p className="flex justify-between overflow-hidden text-[clamp(52px,15.4vw,215px)] leading-[1] font-extrabold tracking-[-0.05em] text-white">
                        {WORDMARK.split("").map((letter, i) => (
                            <span key={i} data-letter className="inline-block">
                                {letter}
                            </span>
                        ))}
                    </p>
                </div>
            </div>

            <div className="border-t border-white/10">
                <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-4 text-[13px] text-white/55 sm:px-6">
                    <p>
                        © {new Date().getFullYear()} LaporWarga · {region.name}
                    </p>
                    <button
                        type="button"
                        onClick={() =>
                            window.scrollTo({ top: 0, behavior: "smooth" })
                        }
                        className="group/top inline-flex min-h-11 items-center gap-2 font-medium text-white/75 hover:text-white"
                    >
                        Kembali ke atas
                        <ArrowUp
                            aria-hidden
                            weight="bold"
                            className="size-3.5 transition-transform duration-300 group-hover/top:-translate-y-0.5"
                        />
                    </button>
                </div>
            </div>
        </footer>
    );
}
