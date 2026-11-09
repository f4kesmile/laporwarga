import { PageTransition } from "@/components/shell";
import { ThemeToggle } from "@/components/theme-toggle";
import { Wordmark } from "@/components/ui/misc";
import type { SharedData } from "@/types";
import { Link, usePage } from "@inertiajs/react";
import { gsap, MOTION_OK, useGSAP } from "@/lib/gsap";
import { useRef, type ReactNode } from "react";

const POINTS = [
    'Tandai lokasi di peta, petugas langsung menemukannya.',
    'Lihat foto sebelum dan sesudah penanganan.',
    'Anda yang memastikan masalahnya benar-benar beres.',
];

/** Layout masuk/daftar: foto lingkungan dan janji layanan di kiri (desktop); formulir di kanan. */
export default function AuthLayout({ children }: { children: ReactNode }) {
    const { region } = usePage<SharedData>().props;
    const { component } = usePage();
    const aside = useRef<HTMLElement>(null);

    // Foto menyingkap pelan dan ikut bergeser tipis mengikuti kursor; judul dan butir janji naik berurutan
    useGSAP(
        () => {
            const root = aside.current;
            const photo = root?.querySelector('img');
            if (!root || !photo) return;

            gsap.matchMedia().add(MOTION_OK, () => {
                gsap.fromTo(photo, { scale: 1.18 }, { scale: 1.06, duration: 2.4, ease: 'power3.out' });
                gsap.from(root.querySelectorAll('h1, li'), { opacity: 0, y: 24, duration: 0.9, stagger: 0.09, delay: 0.25, ease: 'power3.out', clearProps: 'transform,opacity' });
            });

            gsap.matchMedia().add(`${MOTION_OK} and (hover: hover) and (pointer: fine)`, () => {
                const xTo = gsap.quickTo(photo, 'x', { duration: 1.2, ease: 'power3' });
                const yTo = gsap.quickTo(photo, 'y', { duration: 1.2, ease: 'power3' });
                const move = (event: PointerEvent) => {
                    const box = root.getBoundingClientRect();
                    xTo(((event.clientX - box.left) / box.width - 0.5) * -28);
                    yTo(((event.clientY - box.top) / box.height - 0.5) * -28);
                };

                root.addEventListener('pointermove', move);

                return () => root.removeEventListener('pointermove', move);
            });
        },
        { scope: aside },
    );

    return (
        <div className="grid min-h-dvh grid-cols-1 lg:h-dvh lg:grid-cols-[1fr_minmax(0,640px)]">
            <aside ref={aside} className="relative hidden overflow-hidden lg:block">
                <img
                    src="/images/landing/pagi-desa.webp?v=20261109"
                    alt=""
                    className="absolute inset-0 size-full object-cover"
                />
                <div className="absolute inset-0 bg-linear-to-t from-black/85 via-black/45 to-black/25" />

                <div className="relative flex h-full flex-col justify-between p-12 text-white xl:p-16">
                    <Link href={route("home")} className="w-fit">
                        <Wordmark inline region={region.name} />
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

            <main id="konten" className="flex min-h-dvh flex-col px-4 py-4 sm:px-10 lg:h-dvh lg:min-h-0 lg:overflow-hidden">
                <a href="#form-utama" className="skip-link">
                    Lewati ke formulir
                </a>
                <div className="flex items-center justify-between">
                    <Link href={route("home")} className="lg:invisible">
                        <Wordmark inline region={region.name} />
                    </Link>
                    <ThemeToggle compact />
                </div>
                {/* Formulir dibuat muat dalam satu layar; hanya bila layar sangat pendek, area ini menggulir sendiri */}
                <div className="flex min-h-0 flex-1 overflow-y-auto">
                    <div id="form-utama" className={component === "auth/register" ? "m-auto w-full max-w-[600px] py-2" : "m-auto w-full max-w-[420px] py-2"}>
                        <PageTransition ghost={false}>{children}</PageTransition>
                    </div>
                </div>
                <p className="shrink-0 text-center text-[12px] text-mute">
                    © {new Date().getFullYear()} Lapor Warga - layanan pengaduan
                    warga {region.name}
                </p>
            </main>
        </div>
    );
}
