import { PageTransition } from "@/components/shell";
import { ThemeToggle } from "@/components/theme-toggle";
import { Wordmark } from "@/components/ui/misc";
import type { SharedData } from "@/types";
import { Link, usePage } from "@inertiajs/react";
import type { ReactNode } from "react";

const POINTS = [
    'Tandai lokasi di peta, petugas langsung menemukannya.',
    'Lihat foto sebelum dan sesudah penanganan.',
    'Anda yang memastikan masalahnya benar-benar beres.',
];

/** Layout masuk/daftar: foto lingkungan dan janji layanan di kiri (desktop); formulir di kanan. */
export default function AuthLayout({ children }: { children: ReactNode }) {
    const { region } = usePage<SharedData>().props;

    return (
        <div className="grid grid-cols-1 min-h-dvh lg:grid-cols-[1fr_minmax(0,540px)]">
            <aside className="relative hidden overflow-hidden lg:block">
                <img
                    src="/images/landing/pagi-desa.webp"
                    alt=""
                    className="absolute inset-0 size-full object-cover"
                />
                <div className="absolute inset-0 bg-linear-to-t from-black/85 via-black/45 to-black/25" />

                <div className="relative flex h-full flex-col justify-between p-12 text-white xl:p-16">
                    <Link
                        href={route("home")}
                        className="w-fit rounded-2xl bg-surface px-3.5 py-2.5 shadow-lift"
                    >
                        <Wordmark region={region.name} />
                    </Link>

                    <div className="max-w-xl">
                        <h1 className="display text-[34px] xl:text-[46px]">
                            Suara warga, ditindaklanjuti sampai beres.
                        </h1>
                        <ul className="mt-8 divide-y divide-white/20 border-y border-white/20">
                            {POINTS.map((text, i) => (
                                <li key={text} className="flex gap-4 py-4 text-[17px] leading-snug text-white/90">
                                    <span aria-hidden className="font-mono text-[14px] text-white/60">
                                        {String(i + 1).padStart(2, '0')}
                                    </span>
                                    {text}
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>
            </aside>

            <main id="konten" className="flex flex-col px-4 py-5 sm:px-10">
                <a href="#form-utama" className="skip-link">
                    Lewati ke formulir
                </a>
                <div className="flex items-center justify-between">
                    <Link href={route("home")} className="lg:invisible">
                        <Wordmark region={region.name} />
                    </Link>
                    <ThemeToggle compact />
                </div>
                <div className="flex flex-1 items-center justify-center py-8">
                    <div id="form-utama" className="w-full max-w-[420px]">
                        <PageTransition>{children}</PageTransition>
                    </div>
                </div>
                <p className="text-center text-[13px] text-mute">
                    © {new Date().getFullYear()} LaporWarga - layanan pengaduan
                    warga {region.name}
                </p>
            </main>
        </div>
    );
}
