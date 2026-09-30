import { Button } from '@/components/ui/button';
import { Wordmark } from '@/components/ui/misc';
import { Head } from '@inertiajs/react';
import { WifiOff } from 'lucide-react';

/** Halaman cadangan PWA: ditampilkan service worker saat perangkat tanpa koneksi. */
export default function Offline() {
    return (
        <>
            <Head title="Offline" />
            <div className="flex min-h-dvh flex-col px-4 py-5 sm:px-6">
                <Wordmark />
                <div className="flex flex-1 items-center justify-center py-10">
                    <div className="ticket w-full max-w-md p-7 shadow-lift">
                        <WifiOff className="size-9 text-accent-text" />
                        <h1 className="mt-5 text-[24px] font-bold">Kamu sedang offline</h1>
                        <p className="mt-2 text-[16px] leading-relaxed text-mute">
                            Tidak ada koneksi internet. Draf laporan yang sedang kamu tulis tetap aman di perangkat ini dan bisa dikirim begitu sinyal kembali.
                        </p>
                        <Button type="button" className="mt-6" onClick={() => location.reload()}>
                            Coba lagi
                        </Button>
                    </div>
                </div>
            </div>
        </>
    );
}
