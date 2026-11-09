import { Wordmark } from '@/components/ui/misc';
import { Head } from '@inertiajs/react';

/** Halaman cadangan PWA: ditampilkan service worker saat perangkat tanpa koneksi. Gayanya sama dengan halaman galat. */
export default function Offline() {
    return (
        <>
            <Head title="Offline" />
            <div className="flex min-h-dvh flex-col px-4 py-5 sm:px-8 lg:px-10">
                <header className="flex items-center justify-between border-b border-line pb-5">
                    <Wordmark inline />
                    <span className="font-mono text-[12px] text-mute">Tanpa koneksi</span>
                </header>

                <main id="konten" className="mx-auto flex w-full max-w-[1400px] flex-1 flex-col justify-center py-12">
                    <p aria-hidden className="text-[clamp(88px,22vw,320px)] leading-[0.9] font-light tracking-[-0.06em] text-ink">
                        Offline
                    </p>
                    <div className="mt-8 grid gap-8 border-t border-line pt-8 lg:mt-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.8fr)]">
                        <h1 className="text-[clamp(30px,4.6vw,64px)] leading-[1.02] font-normal tracking-[-0.04em]">Anda sedang offline.</h1>
                        <div>
                            <p className="max-w-[46ch] text-[18px] leading-relaxed text-ink-2">
                                Tidak ada koneksi internet. Draf laporan yang sedang Anda tulis tetap aman di perangkat ini dan bisa dikirim begitu sinyal kembali.
                            </p>
                            <button type="button" onClick={() => location.reload()} className="mt-8 inline-flex h-12 items-center rounded-full bg-ink px-7 text-[15px] font-medium text-paper">
                                Coba lagi
                            </button>
                        </div>
                    </div>
                </main>
            </div>
        </>
    );
}
