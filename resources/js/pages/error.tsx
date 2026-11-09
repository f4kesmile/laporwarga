import { Magnetic } from '@/components/motion/magnetic';
import { Wordmark } from '@/components/ui/misc';
import { gsap, MOTION_OK, useGSAP } from '@/lib/gsap';
import { Head, Link } from '@inertiajs/react';
import { ArrowLeft, ArrowRight } from '@phosphor-icons/react';
import { useRef } from 'react';

interface Copy {
    title: string;
    body: string;
}

/** Teks tiap kode galat: bahasa sehari-hari dan jalan keluarnya. Kode lain memakai teks gangguan umum (500). */
const COPY: Record<number, Copy> = {
    401: { title: 'Masuk dulu, ya', body: 'Halaman ini hanya untuk akun yang sudah masuk. Silakan masuk lalu coba lagi.' },
    403: { title: 'Halaman ini tidak bisa dibuka', body: 'Akun Anda tidak punya izin untuk membuka halaman ini. Kembali ke beranda untuk melanjutkan.' },
    404: { title: 'Halaman tidak ditemukan', body: 'Halaman atau laporan yang Anda cari tidak ada, atau sudah dihapus. Periksa alamatnya, atau kembali ke beranda.' },
    405: { title: 'Cara membuka halaman ini salah', body: 'Halaman ini tidak bisa dibuka dengan cara tadi. Kembali ke beranda lalu buka dari menu.' },
    408: { title: 'Waktu habis', body: 'Permintaan terlalu lama diproses. Periksa koneksi internet Anda lalu coba lagi.' },
    413: { title: 'Berkas terlalu besar', body: 'Ukuran berkas melebihi batas. Kecilkan fotonya (maksimal 2 MB untuk laporan) lalu unggah lagi.' },
    419: { title: 'Sesi berakhir', body: 'Halaman ini sudah terlalu lama terbuka. Muat ulang halaman lalu coba lagi.' },
    429: { title: 'Pelan-pelan dulu', body: 'Terlalu banyak permintaan dalam waktu singkat. Tunggu sebentar lalu coba lagi.' },
    500: { title: 'Sedang ada gangguan', body: 'Terjadi kesalahan di server kami, bukan kesalahan Anda. Coba lagi beberapa saat lagi.' },
    502: { title: 'Server sedang sibuk', body: 'Server belum bisa menjawab. Coba lagi beberapa saat lagi.' },
    503: { title: 'Sedang diperbarui', body: 'Lapor Warga sedang diperbarui. Silakan kembali beberapa saat lagi.' },
    504: { title: 'Server terlalu lama menjawab', body: 'Permintaan Anda belum selesai diproses. Coba lagi beberapa saat lagi.' },
};

/** Halaman galat bergaya sama dengan landing: angka raksasa berbobot ringan, judul besar, dua pilihan jalan keluar. */
export default function ErrorPage({ status, message }: { status: number; message?: string | null }) {
    const copy = COPY[status] ?? COPY[500];
    const root = useRef<HTMLDivElement>(null);

    useGSAP(
        () => {
            gsap.matchMedia().add(MOTION_OK, () => {
                gsap
                    .timeline({ defaults: { ease: 'power3.out' } })
                    .fromTo('[data-digit]', { yPercent: 105 }, { yPercent: 0, duration: 1.1, stagger: 0.08 }, 0.1)
                    .fromTo('[data-error-in]', { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.8, stagger: 0.1, clearProps: 'transform,opacity' }, 0.45);
            });
        },
        { scope: root },
    );

    return (
        <>
            <Head title={`${status} · ${copy.title}`} />
            <div ref={root} className="flex min-h-dvh flex-col px-4 py-5 sm:px-8 lg:px-10">
                <header className="flex items-center justify-between border-b border-line pb-5">
                    <Link href={route('home')} aria-label="Lapor Warga, beranda">
                        <Wordmark inline />
                    </Link>
                    <span className="font-mono text-[12px] text-mute">Kode galat {status}</span>
                </header>

                <main id="konten" className="mx-auto flex w-full max-w-[1400px] flex-1 flex-col justify-center py-12">
                    <p aria-hidden className="flex overflow-hidden text-[clamp(120px,30vw,420px)] leading-[0.85] font-light tracking-[-0.06em] text-ink">
                        {String(status)
                            .split('')
                            .map((digit, i) => (
                                <span key={i} data-digit className="inline-block">
                                    {digit}
                                </span>
                            ))}
                    </p>

                    <div className="mt-8 grid gap-8 border-t border-line pt-8 lg:mt-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.8fr)]">
                        <h1 data-error-in className="text-[clamp(30px,4.6vw,64px)] leading-[1.02] font-normal tracking-[-0.04em]">
                            {copy.title}
                        </h1>
                        <div data-error-in>
                            <p className="max-w-[46ch] text-[18px] leading-relaxed text-ink-2">{message && status === 403 ? message : copy.body}</p>
                            <div className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-4">
                                <Magnetic>
                                    <Link href={route('home')} className="inline-flex h-12 items-center gap-2 rounded-full bg-ink px-7 text-[15px] font-medium text-paper">
                                        Ke beranda <ArrowRight aria-hidden weight="bold" className="size-4" />
                                    </Link>
                                </Magnetic>
                                <button type="button" onClick={() => history.back()} className="inline-flex min-h-11 items-center gap-2 text-[15px] underline decoration-line-strong underline-offset-[6px] transition-colors hover:decoration-ink">
                                    <ArrowLeft aria-hidden weight="bold" className="size-4" /> Kembali
                                </button>
                                {status === 401 && (
                                    <Link href={route('login')} className="text-[15px] underline decoration-line-strong underline-offset-[6px] hover:decoration-ink">
                                        Masuk
                                    </Link>
                                )}
                            </div>
                        </div>
                    </div>
                </main>
            </div>
        </>
    );
}
