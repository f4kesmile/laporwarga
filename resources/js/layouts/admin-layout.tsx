import { NotificationMenu, UserMenu } from '@/components/menus';
import { Separator } from '@/components/shadcn/separator';
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarGroup,
    SidebarGroupContent,
    SidebarGroupLabel,
    SidebarHeader,
    SidebarInset,
    SidebarMenu,
    SidebarMenuBadge,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarProvider,
    SidebarRail,
    SidebarTrigger,
} from '@/components/shadcn/sidebar';
import { PageTransition, StatusBanners } from '@/components/shell';
import { Avatar, LogoMark } from '@/components/ui/misc';
import type { SharedData } from '@/types';
import { Link, usePage } from '@inertiajs/react';
import { Bell, Gear, HardHat, MapPinArea, MapTrifold, Megaphone, Rows, SignOut, Tag, Users, type Icon } from '@phosphor-icons/react';
import { cn } from '@/lib/utils';
import type { ReactNode } from 'react';

interface NavItem {
    href: string;
    label: string;
    icon: Icon;
    active: boolean;
    badge?: number;
}

interface NavGroup {
    label: string;
    items: NavItem[];
}

/** Status buka/tutup sidebar disimpan komponen di cookie `sidebar_state`; dibaca di sini saat pertama tampil. */
function initialSidebarOpen(): boolean {
    if (typeof document === 'undefined') return true;

    return !document.cookie.split('; ').some((cookie) => cookie === 'sidebar_state=false');
}

/**
 * Layout staf memakai komponen Sidebar shadcn/ui: bisa dibuka lebar atau diciutkan menjadi
 * deretan ikon (tombol di header, tepi sidebar, atau Ctrl/Cmd + B). Di HP menjadi laci.
 */
export default function AdminLayout({ children }: { children: ReactNode }) {
    const { auth, notifications, region } = usePage<SharedData>().props;
    const user = auth.user!;
    const role = user.role;

    const notificationItem: NavItem = {
        href: route('notifications.index'),
        label: 'Notifikasi',
        icon: Bell,
        active: route().current('notifications.*'),
        badge: notifications?.unread,
    };

    // Menu mengikuti peran: petugas hanya melihat tugasnya, lurah membaca, admin mengelola
    const groups: NavGroup[] = [
        role === 'petugas'
            ? {
                  label: 'Lapangan',
                  items: [{ href: route('tasks.index'), label: 'Tugas saya', icon: HardHat, active: route().current('tasks.*') }, notificationItem],
              }
            : {
                  label: 'Loket',
                  items: [
                      { href: route('admin.dashboard'), label: 'Papan panggilan', icon: Megaphone, active: route().current('admin.dashboard') },
                      { href: route('admin.reports.index'), label: 'Semua laporan', icon: Rows, active: route().current('admin.reports.*') },
                      { href: route('admin.map'), label: 'Peta sebaran', icon: MapTrifold, active: route().current('admin.map') },
                      notificationItem,
                  ],
              },
        ...(role === 'admin'
            ? [
                  {
                      label: 'Data',
                      items: [
                          { href: route('admin.categories.index'), label: 'Kategori', icon: Tag, active: route().current('admin.categories.*') },
                          { href: route('admin.users.index'), label: 'Pengguna', icon: Users, active: route().current('admin.users.*') },
                          { href: route('admin.region.edit'), label: 'Wilayah', icon: MapPinArea, active: route().current('admin.region.*') },
                      ],
                  },
              ]
            : []),
        {
            label: 'Akun',
            items: [{ href: route('profile.edit'), label: 'Pengaturan', icon: Gear, active: route().current('profile.*') || route().current('security.*') }],
        },
    ];

    const roleLabel = { admin: 'Admin', lurah: 'Lurah / pimpinan', petugas: 'Petugas lapangan', warga: 'Warga' }[role];

    return (
        <SidebarProvider defaultOpen={initialSidebarOpen()}>
            <Sidebar collapsible="icon">
                <SidebarHeader>
                    <SidebarMenu>
                        <SidebarMenuItem>
                            <SidebarMenuButton size="lg" asChild tooltip="Beranda">
                                <Link href={route('dashboard')} aria-label={`Lapor Warga ${region.name}, beranda`}>
                                    <span className="grid size-8 shrink-0 place-items-center">
                                        <LogoMark className="size-8" />
                                    </span>
                                    <span className="grid flex-1 text-left leading-tight">
                                        <span className="truncate text-[16px] font-extrabold tracking-[-0.02em] text-ink">Lapor Warga</span>
                                        <span className="truncate text-[12px] font-semibold text-mute">{region.name}</span>
                                    </span>
                                </Link>
                            </SidebarMenuButton>
                        </SidebarMenuItem>
                    </SidebarMenu>
                </SidebarHeader>

                <SidebarContent>
                    {groups.map((group) => (
                        <SidebarGroup key={group.label}>
                            <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
                            <SidebarGroupContent>
                                <SidebarMenu>
                                    {group.items.map((item) => {
                                        const ItemIcon = item.icon;

                                        return (
                                            <SidebarMenuItem key={item.label}>
                                                <SidebarMenuButton asChild isActive={item.active} tooltip={item.badge ? `${item.label} (${item.badge})` : item.label} className="h-11 text-[15px] font-semibold">
                                                    <Link href={item.href} prefetch aria-current={item.active ? 'page' : undefined}>
                                                        <ItemIcon aria-hidden weight={item.active ? 'fill' : 'regular'} />
                                                        <span>{item.label}</span>
                                                    </Link>
                                                </SidebarMenuButton>
                                                {item.badge ? (
                                                    <>
                                                        <SidebarMenuBadge className="rounded-full bg-coral font-sans text-[12px] leading-none font-bold text-white dark:text-black tabular-nums">{item.badge > 9 ? '9+' : item.badge}</SidebarMenuBadge>
                                                        <span aria-hidden className="pointer-events-none absolute top-1 right-1 hidden size-2.5 rounded-full bg-coral ring-2 ring-sidebar group-data-[collapsible=icon]:block" />
                                                    </>
                                                ) : null}
                                            </SidebarMenuItem>
                                        );
                                    })}
                                </SidebarMenu>
                            </SidebarGroupContent>
                        </SidebarGroup>
                    ))}
                </SidebarContent>

                <SidebarFooter>
                    <SidebarMenu>
                        <SidebarMenuItem>
                            <SidebarMenuButton size="lg" asChild tooltip={`${user.name} (${roleLabel})`}>
                                <Link href={route('profile.edit')}>
                                    <Avatar user={user} className="size-8 shrink-0" />
                                    <span className="grid flex-1 text-left leading-tight">
                                        <span className="truncate text-[14px] font-bold text-ink">{user.name}</span>
                                        <span className="truncate text-[12px] text-mute">{roleLabel}</span>
                                    </span>
                                </Link>
                            </SidebarMenuButton>
                        </SidebarMenuItem>
                        <SidebarMenuItem>
                            <SidebarMenuButton asChild tooltip="Keluar" className="h-11 text-[15px] font-semibold">
                                <Link href={route('logout')} method="post" as="button">
                                    <SignOut aria-hidden />
                                    <span>Keluar</span>
                                </Link>
                            </SidebarMenuButton>
                        </SidebarMenuItem>
                    </SidebarMenu>
                </SidebarFooter>

                <SidebarRail />
            </Sidebar>

            <SidebarInset>
                <a href="#konten" className="skip-link">
                    Lewati ke konten utama
                </a>
                <StatusBanners />

                <header className="sticky top-0 z-30 flex bg-paper h-16 shrink-0 items-center justify-between gap-4 border-b border-line px-4 sm:px-6">
                    <div className="flex min-w-0 items-center gap-2">
                        <SidebarTrigger className="-ml-1 size-11 rounded-xl text-ink-2 hover:bg-paper-2 hover:text-ink lg:size-9" />
                        <Separator orientation="vertical" className="mr-1 h-5" />
                        <p className="truncate text-[14px] font-semibold text-mute">
                            {region.name} <span className="mx-1.5 text-line-strong">/</span> <span className="text-ink">{roleLabel}</span>
                        </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                        <NotificationMenu />
                        <UserMenu />
                    </div>
                </header>

                <main id="konten" className={cn('mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-10', role === 'petugas' && 'pb-24 md:pb-10')}>
                    <PageTransition>{children}</PageTransition>
                </main>

                {/* Petugas bekerja di lapangan dengan satu tangan: bilah menempel penuh di dasar layar, tujuan utama di bawah ibu jari */}
                {role === 'petugas' && (
                    <nav aria-label="Navigasi bawah" className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-paper pb-[env(safe-area-inset-bottom)] md:hidden">
                        <ul className="mx-auto grid max-w-md grid-cols-3">
                            {groups
                                .flatMap((group) => group.items)
                                .map((item) => {
                                    const ItemIcon = item.icon;

                                    return (
                                        <li key={item.label} className="flex">
                                            <Link
                                                href={item.href}
                                                aria-current={item.active ? 'page' : undefined}
                                                className={cn('relative flex min-h-16 w-full flex-col items-center justify-center gap-1 text-[12px] font-medium', item.active ? 'text-ink' : 'text-mute')}
                                            >
                                                {item.active && <span aria-hidden className="absolute top-0 h-[3px] w-10 rounded-b-full bg-ink" />}
                                                <span className="relative">
                                                    <ItemIcon aria-hidden weight={item.active ? 'fill' : 'regular'} className="size-6" />
                                                    {item.badge ? (
                                                        <span className="absolute -top-1 -right-2 inline-flex size-4 items-center justify-center rounded-full bg-coral font-sans text-[10px] leading-none font-bold text-white tabular-nums dark:text-black">
                                                            {item.badge > 9 ? '9+' : item.badge}
                                                        </span>
                                                    ) : null}
                                                </span>
                                                {item.label === 'Notifikasi' ? 'Kabar' : item.label === 'Pengaturan' ? 'Akun' : 'Tugas'}
                                            </Link>
                                        </li>
                                    );
                                })}
                        </ul>
                    </nav>
                )}
            </SidebarInset>
        </SidebarProvider>
    );
}
