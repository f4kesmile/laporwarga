import { PageTransition } from "@/components/shell";
import { ThemeToggle } from "@/components/theme-toggle";
import { Ticket } from "@/components/ticket";
import { Wordmark } from "@/components/ui/misc";
import { Link } from "@inertiajs/react";
import type { ReactNode } from "react";

/** Layout masuk/daftar: di desktop, contoh karcis di kiri; formulir di kanan. */
export default function AuthLayout({ children }: { children: ReactNode }) {
    return (
        <div className="grid min-h-dvh lg:grid-cols-[1fr_minmax(0,540px)]">
            <aside className="relative hidden flex-col justify-between overflow-hidden border-r border-line bg-paper-2 p-12 [--notch-bg:var(--c-surface-2)] lg:flex xl:p-16">
                <Link href={route("home")} className="w-fit">
                    <Wordmark />
                </Link>

                <div className="max-w-xl">
                    <h1 className="display text-[40px] xl:text-[56px]">
                        Ambil karcis, ceritakan masalahnya. Kami yang memanggil
                        petugas.
                    </h1>
                    <p className="mt-5 max-w-[48ch] text-[18px] leading-relaxed text-ink-2">
                        Setiap laporan mendapat nomor. AI menandai kategori dan
                        urgensinya, lalu petugas kelurahan memanggil yang paling
                        mendesak lebih dulu.
                    </p>
                </div>

                {/* Tumpukan karcis contoh (data peraga) */}
                <div className="relative h-[300px]" aria-hidden>
                    <Ticket
                        label="Contoh"
                        number="LW-0016"
                        title="Saluran air meluap ke rumah warga"
                        category="Air & Drainase"
                        urgency="tinggi"
                        status="diproses"
                        className="absolute top-0 left-[230px] w-[320px] rotate-[5deg] opacity-80"
                        stampAnimate={false}
                    />
                    <Ticket
                        label="Contoh"
                        number="LW-0013"
                        title="Lampu jalan mati di Gang Melati"
                        category="Listrik & Penerangan"
                        urgency="sedang"
                        status="selesai"
                        className="absolute top-10 left-0 w-[320px] -rotate-[3deg] shadow-lift"
                    />
                </div>
            </aside>

            <main className="flex flex-col px-4 py-5 sm:px-10">
                <div className="flex items-center justify-between">
                    <Link href={route("home")} className="lg:invisible">
                        <Wordmark />
                    </Link>
                    <ThemeToggle compact />
                </div>
                <div className="flex flex-1 items-center justify-center py-8">
                    <div className="w-full max-w-[420px]">
                        <PageTransition>{children}</PageTransition>
                    </div>
                </div>
                <p className="text-center text-[13px] text-mute">
                    © {new Date().getFullYear()} LaporWarga | layanan pengaduan
                    warga kelurahan
                </p>
            </main>
        </div>
    );
}
