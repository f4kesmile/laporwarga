import { StatusMark } from "@/components/badges";
import { StatusRail } from "@/components/report-parts";
import { TicketMachine } from "@/components/landing/ticket-machine";
import { CountUp } from "@/components/landing/motion-bits";
import { ThemeToggle } from "@/components/theme-toggle";
import { ButtonLink } from "@/components/ui/button";
import { Wordmark } from "@/components/ui/misc";
import { cn } from "@/lib/utils";
import type { SharedData } from "@/types";
import { Head, Link, usePage } from "@inertiajs/react";
import {
    Construction,
    Droplets,
    Ellipsis,
    Lightbulb,
    ShieldAlert,
    Trash2,
    type LucideIcon,
} from "lucide-react";
import { useEffect, useState } from "react";

interface Props {
    stats: {
        total: number;
        resolved: number;
        in_progress: number;
        resolved_rate: number;
        categories: { name: string; total: number }[];
    };
}

const JOURNEY = [
    {
        status: "menunggu" as const,
        title: "Karcis masuk antrean",
        body: "Tulis judul dan ceritanya. AI langsung menandai kategori, urgensi, dan membuat ringkasan satu kalimat.",
    },
    {
        status: "diproses" as const,
        title: "Petugas memanggil",
        body: "Petugas kelurahan memanggil karcis yang paling mendesak lebih dulu, lalu menanganinya.",
    },
    {
        status: "selesai" as const,
        title: "Kamu diberi kabar",
        body: "Setiap perubahan status dan tanggapan petugas sampai lewat notifikasi dan email.",
    },
];

const CATEGORY_ICONS: Record<string, LucideIcon> = {
    "Jalan & Infrastruktur": Construction,
    "Kebersihan & Sampah": Trash2,
    "Air & Drainase": Droplets,
    "Listrik & Penerangan": Lightbulb,
    "Keamanan & Ketertiban": ShieldAlert,
};

export default function Welcome({ stats }: Props) {
    const { auth } = usePage<SharedData>().props;
    const [scrolled, setScrolled] = useState(false);
    const primaryHref = auth.user ? route("dashboard") : route("register");

    useEffect(() => {
        const onScroll = () => setScrolled(window.scrollY > 8);
        onScroll();
        window.addEventListener("scroll", onScroll, { passive: true });
        return () => window.removeEventListener("scroll", onScroll);
    }, []);

    return (
        <>
            <Head title="Pengaduan warga, dipanggil sesuai urgensi" />

            <header
                className={cn(
                    "sticky top-0 z-50 transition-colors duration-300",
                    scrolled
                        ? "glass border-b border-line"
                        : "border-b border-transparent",
                )}
            >
                <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
                    <Link href={route("home")} aria-label="LaporWarga beranda">
                        <Wordmark />
                    </Link>
                    <nav
                        aria-label="Bagian halaman"
                        className="hidden items-center gap-6 text-[15px] font-semibold text-ink-2 md:flex"
                    >
                        <a href="#alur" className="hover:text-ink">
                            Cara kerja
                        </a>
                        <a href="#hari-ini" className="hover:text-ink">
                            Angka
                        </a>
                        <a href="#loket" className="hover:text-ink">
                            Kategori
                        </a>
                    </nav>
                    <div className="flex items-center gap-2">
                        <ThemeToggle compact className="max-sm:hidden" />
                        {auth.user ? (
                            <ButtonLink
                                href={route("dashboard")}
                                size="sm"
                                variant="outline"
                            >
                                Buka aplikasi
                            </ButtonLink>
                        ) : (
                            <>
                                <Link
                                    href={route("login")}
                                    className="px-2 text-[15px] font-semibold text-ink-2 hover:text-ink"
                                >
                                    Masuk
                                </Link>
                                <ButtonLink
                                    href={route("register")}
                                    size="sm"
                                    variant="outline"
                                >
                                    Daftar
                                </ButtonLink>
                            </>
                        )}
                    </div>
                </div>
            </header>

            <main>
                {/* Hero: judul + aksi di kiri, mesin karcis di kanan */}
                <section className="mx-auto grid max-w-6xl items-center gap-12 px-4 pt-10 pb-20 sm:px-6 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:pt-16">
                    <div>
                        <h1 className="display text-[40px] sm:text-[56px]">
                            Lihat masalah di lingkunganmu? Ambil karcis, kami
                            yang memanggil petugas.
                        </h1>
                        <p className="mt-6 max-w-[52ch] text-[18px] leading-relaxed text-ink-2 sm:text-[20px]">
                            Tulis laporan dengan bahasa sehari-hari. Setiap
                            laporan mendapat nomor, AI menandai urgensinya, dan
                            petugas kelurahan memanggil yang paling mendesak
                            lebih dulu.
                        </p>
                        <div className="mt-8 flex flex-wrap items-center gap-4">
                            <ButtonLink href={primaryHref} size="lg">
                                {auth.user
                                    ? "Buka karcis saya"
                                    : "Buat laporan sekarang"}
                            </ButtonLink>
                            {!auth.user && (
                                <Link
                                    href={route("login")}
                                    className="link text-[16px]"
                                >
                                    Sudah punya akun? Masuk
                                </Link>
                            )}
                        </div>
                    </div>
                    <TicketMachine />
                </section>

                {/* Perjalanan satu karcis */}
                <section id="alur" className="border-y border-line bg-surface">
                    <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
                        <h2 className="display max-w-[20ch] text-[32px] sm:text-[40px]">
                            Satu karcis, tiga pemberhentian.
                        </h2>
                        <div className="mt-12 max-w-4xl">
                            <StatusRail status="diproses" />
                        </div>
                        <ol className="mt-8 grid max-w-4xl gap-8 md:grid-cols-3 md:gap-6 md:px-3">
                            {JOURNEY.map((step, i) => (
                                <li
                                    key={step.status}
                                    className={cn(
                                        "flex gap-3 md:flex-col md:gap-2",
                                        i === 1 &&
                                            "md:items-center md:text-center",
                                        i === 2 && "md:items-end md:text-right",
                                    )}
                                >
                                    <StatusMark
                                        status={step.status}
                                        className="mt-1 size-5 md:mt-0"
                                    />
                                    <div>
                                        <h3 className="text-[18px] font-bold">
                                            {step.title}
                                        </h3>
                                        <p className="mt-1.5 text-[16px] leading-relaxed text-mute">
                                            {step.body}
                                        </p>
                                    </div>
                                </li>
                            ))}
                        </ol>
                    </div>
                </section>

                {/* Papan hari ini - angka langsung dari database */}
                <section
                    id="hari-ini"
                    className="mx-auto max-w-6xl px-4 py-20 sm:px-6"
                >
                    <h2 className="display max-w-[22ch] text-[32px] sm:text-[40px]">
                        Tercatat, bukan tenggelam di grup WhatsApp.
                    </h2>
                    <p className="mt-4 max-w-[56ch] text-[18px] leading-relaxed text-mute">
                        Angka di papan ini dihitung langsung dari laporan warga
                        di kelurahan.
                    </p>
                    <dl className="mt-10 overflow-hidden rounded-[18px] bg-board text-board-ink shadow-lift">
                        {[
                            {
                                label: "Karcis tercatat",
                                value: stats.total,
                                suffix: "",
                            },
                            {
                                label: "Sedang ditangani",
                                value: stats.in_progress,
                                suffix: "",
                            },
                            {
                                label: "Sudah selesai",
                                value: stats.resolved_rate,
                                suffix: "%",
                            },
                        ].map((row) => (
                            <div
                                key={row.label}
                                className="flex items-baseline justify-between gap-6 border-b border-board-line px-6 py-5 last:border-0 sm:px-10 sm:py-6"
                            >
                                <dt className="text-[18px] font-semibold text-board-mute sm:text-[20px]">
                                    {row.label}
                                </dt>
                                <dd className="font-mono text-[40px] leading-none font-bold text-board-lit sm:text-[56px]">
                                    <CountUp
                                        value={row.value}
                                        suffix={row.suffix}
                                    />
                                </dd>
                            </div>
                        ))}
                    </dl>
                </section>

                {/* Loket kategori */}
                <section
                    id="loket"
                    className="mx-auto max-w-6xl px-4 pb-20 sm:px-6"
                >
                    <h2 className="display text-[32px] sm:text-[40px]">
                        Enam loket, dipilah otomatis.
                    </h2>
                    <p className="mt-4 max-w-[56ch] text-[18px] leading-relaxed text-mute">
                        Tidak perlu memilih sendiri. Bila AI keliru, petugas
                        bisa memindahkan karcis ke loket yang tepat.
                    </p>
                    <ul className="mt-10 grid gap-x-10 sm:grid-cols-2">
                        {stats.categories.map((category) => {
                            const Icon =
                                CATEGORY_ICONS[category.name] ?? Ellipsis;
                            return (
                                <li
                                    key={category.name}
                                    className="flex items-center gap-4 border-b border-line py-5"
                                >
                                    <Icon
                                        className="size-6 shrink-0 text-accent-text"
                                        strokeWidth={1.8}
                                    />
                                    <span className="flex-1 text-[18px] font-bold">
                                        {category.name}
                                    </span>
                                    <span className="font-mono text-[16px] text-mute">
                                        {category.total}
                                    </span>
                                </li>
                            );
                        })}
                    </ul>
                </section>

                {/* Penutup */}
                <section className="mx-auto max-w-6xl px-4 pb-24 sm:px-6">
                    <div className="ticket overflow-hidden shadow-lift">
                        <div className="flex flex-wrap items-center justify-between gap-6 px-6 py-10 sm:px-10">
                            <h2 className="display max-w-[18ch] text-[32px] sm:text-[40px]">
                                Ada yang perlu diperbaiki di dekatmu?
                            </h2>
                            <ButtonLink href={primaryHref} size="lg">
                                {auth.user
                                    ? "Buka karcis saya"
                                    : "Ambil karcis sekarang"}
                            </ButtonLink>
                        </div>
                        <div className="perforation" />
                        <p className="px-6 py-4 text-[15px] text-mute sm:px-10">
                            Gratis untuk warga. Cukup judul dan cerita singkat,
                            sisanya kami yang memilah.
                        </p>
                    </div>
                </section>
            </main>

            <footer className="border-t border-line">
                <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-8 text-[14px] text-mute sm:px-6">
                    <Wordmark />
                    <p>
                        © {new Date().getFullYear()} LaporWarga - Layanan
                        pengaduan warga kelurahan
                    </p>
                    <div className="flex items-center gap-5">
                        <ThemeToggle compact className="sm:hidden" />
                        <Link
                            href={route("login")}
                            className="font-semibold hover:text-ink"
                        >
                            Masuk
                        </Link>
                        <Link
                            href={route("register")}
                            className="font-semibold hover:text-ink"
                        >
                            Daftar
                        </Link>
                    </div>
                </div>
            </footer>
        </>
    );
}
