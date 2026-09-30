import { NotificationMenu, UserMenu } from '@/components/menus';
import { PageTransition, StatusBanners } from '@/components/shell';
import { Avatar, Wordmark } from '@/components/ui/misc';
import { cn } from '@/lib/utils';
import type { SharedData } from '@/types';
import { Link, usePage } from '@inertiajs/react';
import { Bell, LayoutList, LogOut, Megaphone, Menu, Settings, Tags, Users, X } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';

/** Layout admin: sidebar permukaan padat; semua menu admin ada dalam satu tampilan. */
export default function AdminLayout({ children }: { children: ReactNode }) {
    const { auth, notifications } = usePage<SharedData>().props;
    const [open, setOpen] = useState(false);
    const { url } = usePage();

    useEffect(() => setOpen(false), [url]);

    const groups = [
        {
            label: 'Loket',
            items: [
                { href: route('admin.dashboard'), label: 'Papan panggilan', icon: Megaphone, active: route().current('admin.dashboard') },
                { href: route('admin.reports.index'), label: 'Semua laporan', icon: LayoutList, active: route().current('admin.reports.*') },
                { href: route('notifications.index'), label: 'Notifikasi', icon: Bell, active: route().current('notifications.*'), badge: notifications?.unread },
            ],
        },
        {
            label: 'Data',
            items: [
                { href: route('admin.categories.index'), label: 'Kategori', icon: Tags, active: route().current('admin.categories.*') },
                { href: route('admin.users.index'), label: 'Pengguna', icon: Users, active: route().current('admin.users.*') },
            ],
        },
        {
            label: 'Akun',
            items: [{ href: route('profile.edit'), label: 'Pengaturan', icon: Settings, active: route().current('profile.*') || route().current('security.*') }],
        },
    ];

    const sidebar = (
        <div className="flex h-full flex-col border-r border-line bg-surface">
            <div className="flex h-16 items-center justify-between px-5">
                <Link href={route('admin.dashboard')}>
                    <Wordmark />
                </Link>
                <button type="button" onClick={() => setOpen(false)} className="grid size-10 place-items-center rounded-full hover:bg-paper-2 lg:hidden" aria-label="Tutup menu">
                    <X className="size-5" />
                </button>
            </div>

            <nav aria-label="Menu admin" className="mt-2 flex-1 space-y-6 overflow-y-auto px-3">
                {groups.map((group) => (
                    <div key={group.label}>
                        <p className="px-3 pb-1.5 text-[13px] font-semibold text-mute">{group.label}</p>
                        <ul className="space-y-0.5">
                            {group.items.map((item) => {
                                const Icon = item.icon;
                                const active = item.active;
                                const cls = cn(
                                    'group flex min-h-11 items-center gap-3 rounded-xl px-3 text-[15px] font-semibold transition-colors',
                                    active ? 'bg-paper-3 text-ink' : 'text-ink-2 hover:bg-paper-2 hover:text-ink',
                                );
                                const inner = (
                                    <>
                                        <Icon className="size-[18px]" />
                                        <span className="flex-1">{item.label}</span>
                                        {'badge' in item && item.badge ? (
                                            <span className="rounded-full bg-ink px-1.5 font-mono text-[12px] font-bold text-paper">{item.badge}</span>
                                        ) : null}
                                    </>
                                );

                                return (
                                    <li key={item.label}>
                                        <Link href={item.href} prefetch className={cls} aria-current={active ? 'page' : undefined}>
                                            {inner}
                                        </Link>
                                    </li>
                                );
                            })}
                        </ul>
                    </div>
                ))}
            </nav>

            <div className="m-3 flex items-center gap-3 rounded-xl bg-paper-2 p-2.5">
                <Avatar user={auth.user!} />
                <div className="min-w-0 flex-1">
                    <p className="truncate text-[14px] font-bold">{auth.user!.name}</p>
                    <p className="truncate text-[13px] text-mute">Petugas kelurahan</p>
                </div>
                <Link href={route('logout')} method="post" as="button" aria-label="Keluar" className="grid size-9 place-items-center rounded-full text-mute hover:bg-paper-3 hover:text-ink">
                    <LogOut className="size-4" />
                </Link>
            </div>
        </div>
    );

    return (
        <div className="min-h-dvh lg:pl-64">
            <aside className="fixed inset-y-0 left-0 z-50 hidden w-64 lg:block">{sidebar}</aside>

            {/* Drawer HP & tablet */}
            <div className={cn('fixed inset-0 z-50 lg:hidden', open ? 'pointer-events-auto' : 'pointer-events-none')} aria-hidden={!open}>
                <div className={cn('absolute inset-0 bg-ink/30 transition-opacity duration-300', open ? 'opacity-100' : 'opacity-0')} onClick={() => setOpen(false)} />
                <div className={cn('absolute inset-y-0 left-0 w-72 transition-transform duration-300 ease-out-expo', open ? 'translate-x-0' : '-translate-x-full')}>{sidebar}</div>
            </div>

            <StatusBanners />

            <header className="glass sticky top-0 z-40 flex h-16 items-center justify-between gap-4 border-b border-line px-4 sm:px-6 lg:px-10">
                <div className="flex items-center gap-2">
                    <button type="button" onClick={() => setOpen(true)} className="-ml-1 grid size-10 place-items-center rounded-full hover:bg-paper-2 lg:hidden" aria-label="Buka menu">
                        <Menu className="size-5" />
                    </button>
                    <span className="lg:hidden">
                        <Wordmark />
                    </span>
                </div>
                <div className="flex items-center gap-1.5">
                    <NotificationMenu />
                    <UserMenu />
                </div>
            </header>

            <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-10 lg:py-10">
                <PageTransition>{children}</PageTransition>
            </main>
        </div>
    );
}
