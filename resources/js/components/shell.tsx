import { useOnline } from '@/lib/pwa';
import type { SharedData } from '@/types';
import { Link, usePage } from '@inertiajs/react';
import { MailWarning, WifiOff } from 'lucide-react';
import { motion } from 'motion/react';
import type { ReactNode } from 'react';

/** Transisi halus antar halaman; otomatis nonaktif bila pengguna memilih "kurangi gerakan". */
export function PageTransition({ children }: { children: ReactNode }) {
    const { component } = usePage();

    return (
        <motion.div key={component} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}>
            {children}
        </motion.div>
    );
}

export function StatusBanners() {
    const { auth } = usePage<SharedData>().props;
    const online = useOnline();

    return (
        <>
            {!online && (
                <div role="status" className="flex items-center justify-center gap-2 bg-ink px-4 py-2 text-[14px] text-paper">
                    <WifiOff className="size-4" /> Anda sedang offline. Draf laporan tetap tersimpan di perangkat ini.
                </div>
            )}
            {auth.user && !auth.user.email_verified && (
                <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 bg-ochre-soft px-4 py-2 text-center text-[14px] text-ochre">
                    <span className="inline-flex items-center gap-1.5">
                        <MailWarning className="size-4" /> Verifikasi email Anda dulu agar bisa membuat laporan.
                    </span>
                    <Link href={route('verification.notice')} className="font-bold underline underline-offset-2">
                        Verifikasi sekarang
                    </Link>
                </div>
            )}
        </>
    );
}
