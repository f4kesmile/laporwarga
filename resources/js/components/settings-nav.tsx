import { cn } from '@/lib/utils';
import { Link } from '@inertiajs/react';
import type { ReactNode } from 'react';

export function SettingsNav() {
    const items = [
        { href: route('profile.edit'), label: 'Profil', active: route().current('profile.*') },
        { href: route('security.edit'), label: 'Keamanan', active: route().current('security.*') },
    ];

    return (
        <nav aria-label="Pengaturan" className="mt-6 flex gap-1">
            {items.map((item) => (
                <Link
                    key={item.label}
                    href={item.href}
                    aria-current={item.active ? 'page' : undefined}
                    className={cn(
                        'inline-flex h-10 items-center rounded-xl px-4 text-[15px] font-semibold transition-colors',
                        item.active ? 'bg-ink text-paper' : 'bg-paper-2 text-ink-2 hover:text-ink',
                    )}
                >
                    {item.label}
                </Link>
            ))}
        </nav>
    );
}

/** Satu kelompok pengaturan: judul di luar, isi di atas kertas karcis. */
export function SettingsSection({ title, description, children }: { index?: string; title: string; description?: string; children: ReactNode }) {
    return (
        <section className="mt-8">
            <div className="mb-3 px-1">
                <h2 className="text-[20px] font-bold">{title}</h2>
                {description && <p className="mt-1 max-w-[62ch] text-[16px] leading-relaxed text-mute">{description}</p>}
            </div>
            <div className="ticket p-5 sm:p-6">{children}</div>
        </section>
    );
}
