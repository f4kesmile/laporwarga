import { ButtonLink } from '@/components/ui/button';
import { Wordmark } from '@/components/ui/misc';
import { Head, Link } from '@inertiajs/react';
import { motion } from 'motion/react';

const COPY: Record<number, { title: string; body: string }> = {
    403: { title: 'Halaman ini tidak bisa dibuka', body: 'Akun Anda tidak punya izin untuk membuka halaman ini. Kembali ke halaman utama untuk melanjutkan.' },
    404: { title: 'Halaman tidak ditemukan', body: 'Halaman atau laporan yang Anda cari tidak ada, atau sudah dihapus.' },
    429: { title: 'Pelan-pelan dulu', body: 'Terlalu banyak permintaan dalam waktu singkat. Tunggu sebentar lalu coba lagi.' },
    500: { title: 'Sedang ada gangguan', body: 'Terjadi kesalahan di server kami. Coba lagi beberapa saat lagi.' },
    503: { title: 'Sedang diperbarui', body: 'Lapor Warga sedang diperbarui. Silakan kembali beberapa saat lagi.' },
};

export default function ErrorPage({ status, message }: { status: number; message?: string | null }) {
    const copy = COPY[status] ?? COPY[500];

    return (
        <>
            <Head title={copy.title} />
            <div className="flex min-h-dvh flex-col px-4 py-5 sm:px-8">
                <Link href={route('home')} className="w-fit">
                    <Wordmark />
                </Link>

                <main id="konten" className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center py-16">
                    <motion.p
                        initial={{ opacity: 0, y: 24, filter: 'blur(10px)' }}
                        animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                        transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
                        className="font-display font-semibold text-[96px] leading-none tracking-[-0.04em] text-coral sm:text-[160px]"
                        aria-hidden
                    >
                        {status}
                    </motion.p>
                    <motion.div
                        initial={{ opacity: 0, y: 18 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.6, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
                    >
                        <h1 className="display mt-4 text-[30px] sm:text-[42px]">{copy.title}</h1>
                        <p className="mt-4 max-w-[48ch] text-[18px] leading-relaxed text-ink-2">{message && status === 403 ? message : copy.body}</p>
                        <div className="mt-8 flex flex-wrap items-center gap-3">
                            <ButtonLink href={route('dashboard')} size="lg" arrow>
                                Ke halaman utama
                            </ButtonLink>
                            <button type="button" onClick={() => history.back()} className="h-14 rounded-full px-6 text-[16px] font-semibold text-ink hover:bg-paper-2">
                                Kembali
                            </button>
                        </div>
                    </motion.div>
                </main>
            </div>
        </>
    );
}
