import '../css/app.css';
import 'lenis/dist/lenis.css';

import { PageTransition } from '@/components/motion/page-transition';
import { SiteCursor } from '@/components/motion/site-cursor';
import { SmoothScroll } from '@/components/motion/smooth-scroll';
import AdminLayout from '@/layouts/admin-layout';
import AppLayout from '@/layouts/app-layout';
import AuthLayout from '@/layouts/auth-layout';
import { registerServiceWorker } from '@/lib/pwa';
import type { SharedData } from '@/types';
import { createInertiaApp, router } from '@inertiajs/react';
import { MotionConfig } from 'motion/react';
import { createRoot } from 'react-dom/client';
import { toast, Toaster } from 'sonner';

const appName = import.meta.env.VITE_APP_NAME || 'Lapor Warga';
const BARE_PAGES = ['welcome', 'map', 'error', 'offline'];

/** Tampilkan pesan flash dari server (session) sebagai toast. */
function showFlash(flash: SharedData['flash'] | undefined) {
    if (flash?.success) toast.success(flash.success);
    if (flash?.warning) toast.warning(flash.warning);
}

createInertiaApp({
    title: (title) => (title ? `${title} - ${appName}` : appName),
    resolve: (name) => {
        const pages = import.meta.glob('./pages/**/*.tsx');
        const page = pages[`./pages/${name}.tsx`];

        if (!page) {
            throw new Error(`Halaman tidak ditemukan: ${name}`);
        }

        return page() as never;
    },
    // Layout persisten dipilih berdasarkan nama halaman & peran pengguna
    layout: (name, page) => {
        if (BARE_PAGES.includes(name)) return undefined;
        if (name.startsWith('auth/')) return AuthLayout;

        const role = (page.props as unknown as SharedData).auth?.user?.role;

        // Staf (admin, lurah, petugas) memakai layout dengan sidebar; warga memakai layout ringkas
        const isStaff = role === 'admin' || role === 'lurah' || role === 'petugas';

        return name.startsWith('admin/') || name.startsWith('tasks/') || isStaff ? AdminLayout : AppLayout;
    },
    // Warna diambil dari token tema (--c-azure) agar ikut mode terang/gelap
    progress: { color: 'var(--c-azure)', delay: 180, showSpinner: false },
    setup({ el, App, props }) {
        createRoot(el).render(
            <MotionConfig reducedMotion="user">
                <App {...props} />
                <PageTransition initial={props.initialPage.component} />
                <SmoothScroll initial={props.initialPage.component} />
                <SiteCursor />
                <Toaster
                    position="bottom-center"
                    offset={88}
                    toastOptions={{
                        classNames: {
                            toast: '!rounded-2xl !border !border-line !bg-surface !text-ink !font-sans !text-[15px] !shadow-lift',
                            description: '!text-mute',
                        },
                    }}
                />
            </MotionConfig>,
        );

        showFlash((props.initialPage.props as unknown as SharedData).flash);
    },
});

router.on('success', (event) => showFlash((event.detail.page.props as unknown as SharedData).flash));
router.on('networkError', () => {
    toast.error('Koneksi terputus. Periksa internet Anda lalu coba lagi.');
});

registerServiceWorker();
