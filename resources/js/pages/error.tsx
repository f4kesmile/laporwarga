import { ButtonLink } from '@/components/ui/button';
import { Wordmark } from '@/components/ui/misc';
import { Head, Link } from '@inertiajs/react';

const COPY: Record<number, { title: string; body: string }> = {
    403: { title: 'Halaman ini tidak bisa dibuka', body: 'Akunmu tidak punya izin untuk membuka halaman ini. Kembali ke halaman utama untuk melanjutkan.' },
    404: { title: 'Karcis tidak ditemukan', body: 'Halaman atau laporan yang kamu cari tidak ada, atau sudah dihapus.' },
    429: { title: 'Pelan-pelan dulu', body: 'Terlalu banyak permintaan dalam waktu singkat. Tunggu sebentar lalu coba lagi.' },
    500: { title: 'Mesinnya sedang macet', body: 'Terjadi kesalahan di server kami. Coba lagi beberapa saat lagi.' },
    503: { title: 'Loket sedang tutup sebentar', body: 'LaporWarga sedang diperbarui. Silakan kembali beberapa saat lagi.' },
};

export default function ErrorPage({ status, message }: { status: number; message?: string | null }) {
    const copy = COPY[status] ?? COPY[500];

    return (
        <>
            <Head title={copy.title} />
            <div className="flex min-h-dvh flex-col px-4 py-5 sm:px-6">
                <Link href={route('home')} className="w-fit">
                    <Wordmark />
                </Link>
                <div className="flex flex-1 items-center justify-center py-10">
                    <div className="ticket torn-bottom w-full max-w-md overflow-hidden shadow-lift">
                        <div className="px-6 pt-6 pb-5">
                            <p className="text-[13px] font-semibold text-mute">Kode galat</p>
                            <p className="font-mono text-[72px] leading-none font-bold text-accent-text">{status}</p>
                        </div>
                        <div className="perforation" />
                        <div className="px-6 pt-5 pb-8">
                            <h1 className="text-[24px] font-bold">{copy.title}</h1>
                            <p className="mt-2 text-[16px] leading-relaxed text-mute">{message && status === 403 ? message : copy.body}</p>
                            <div className="mt-6 flex flex-wrap gap-2">
                                <ButtonLink href={route('dashboard')}>Ke halaman utama</ButtonLink>
                                <button type="button" onClick={() => history.back()} className="h-11 rounded-xl px-4 text-[15px] font-semibold text-accent-text hover:bg-accent-soft">
                                    Kembali
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}
