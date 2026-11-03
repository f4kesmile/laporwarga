import { cn } from '@/lib/utils';
import { Card } from '@heroui/react';
import { buttonVariants } from '@heroui/styles';
import { Link } from '@inertiajs/react';
import type { ReactNode } from 'react';

/** Navigasi antar halaman pengaturan: tautan biasa (bisa dibuka di tab baru) bergaya tombol HeroUI. */
export function SettingsNav() {
    const items = [
        { href: route('profile.edit'), label: 'Profil', active: route().current('profile.*') },
        { href: route('security.edit'), label: 'Keamanan', active: route().current('security.*') },
    ];

    return (
        <nav aria-label="Pengaturan" className="mt-6 flex w-fit max-w-full gap-1 rounded-full bg-paper-2 p-1">
            {items.map((item) => (
                <Link
                    key={item.label}
                    href={item.href}
                    aria-current={item.active ? 'page' : undefined}
                    className={cn(buttonVariants({ variant: item.active ? 'primary' : 'ghost', size: 'sm' }), 'h-10 rounded-full px-5 text-[15px] font-semibold')}
                >
                    {item.label}
                </Link>
            ))}
        </nav>
    );
}

/** Satu kelompok pengaturan: judul di luar, isi di dalam kartu HeroUI. */
export function SettingsSection({ title, description, children }: { index?: string; title: string; description?: string; children: ReactNode }) {
    return (
        <section className="mt-8">
            <div className="mb-3 px-1">
                <h2 className="text-[20px] font-bold">{title}</h2>
                {description && <p className="mt-1 max-w-[62ch] text-[16px] leading-relaxed text-mute">{description}</p>}
            </div>
            <Card className="rounded-3xl border border-line bg-surface p-5 shadow-none sm:p-6">{children}</Card>
        </section>
    );
}
