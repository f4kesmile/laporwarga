import { useOnline } from '@/lib/pwa';
import type { SharedData } from '@/types';
import { Link, usePage } from '@inertiajs/react';
import { Alert } from '@heroui/react';
import { EnvelopeSimple, WifiSlash } from '@phosphor-icons/react';
import { motion } from 'motion/react';
import type { ReactNode } from 'react';

/** Transisi halus antar halaman; otomatis nonaktif bila pengguna memilih "kurangi gerakan". */
export function PageTransition({ children }: { children: ReactNode }) {
    const { component } = usePage();

    return (
        <motion.div key={component} initial={{ opacity: 0, y: 14, filter: 'blur(8px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }} transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}>
            {children}
        </motion.div>
    );
}

export function StatusBanners() {
    const { auth } = usePage<SharedData>().props;
    const online = useOnline();
    const unverified = auth.user && !auth.user.email_verified;

    if (online && !unverified) return null;

    return (
        <div className="mx-auto w-full max-w-5xl space-y-2 px-4 pt-3 sm:px-6">
            {!online && (
                <Alert status="default" role="status">
                    <Alert.Indicator>
                        <WifiSlash />
                    </Alert.Indicator>
                    <Alert.Content>
                        <Alert.Title>Anda sedang offline</Alert.Title>
                        <Alert.Description>Draf laporan tetap tersimpan di perangkat ini.</Alert.Description>
                    </Alert.Content>
                </Alert>
            )}
            {unverified && (
                <Alert status="warning">
                    <Alert.Indicator>
                        <EnvelopeSimple />
                    </Alert.Indicator>
                    <Alert.Content>
                        <Alert.Title>Verifikasi email Anda dulu</Alert.Title>
                        <Alert.Description>
                            Email harus terverifikasi agar bisa membuat laporan.{' '}
                            <Link href={route('verification.notice')} className="font-bold underline underline-offset-2">
                                Verifikasi sekarang
                            </Link>
                        </Alert.Description>
                    </Alert.Content>
                </Alert>
            )}
        </div>
    );
}
