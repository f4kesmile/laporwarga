import { Button } from '@/components/ui/button';
import { Wordmark } from '@/components/ui/misc';
import { Head } from '@inertiajs/react';

/** Halaman cadangan PWA: ditampilkan service worker saat perangkat tanpa koneksi. */
export default function Offline() {
    return (
        <>
            <Head title="Offline" />
            <div className="flex min-h-dvh flex-col px-4 py-5 sm:px-8">
                <Wordmark />
                <main id="konten" className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center py-16">
                    <h1 className="display text-[34px] sm:text-[48px]">Anda sedang offline.</h1>
                    <p className="mt-5 max-w-[48ch] text-[18px] leading-relaxed text-ink-2">
                        Tidak ada koneksi internet. Draf laporan yang sedang Anda tulis tetap aman di perangkat ini dan bisa dikirim begitu sinyal kembali.
                    </p>
                    <div className="mt-8">
                        <Button type="button" size="lg" onClick={() => location.reload()}>
                            Coba lagi
                        </Button>
                    </div>
                </main>
            </div>
        </>
    );
}
