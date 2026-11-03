import { ThemeToggle } from '@/components/theme-toggle';
import { Avatar } from '@/components/ui/misc';
import { cn, ticket, timeAgo } from '@/lib/utils';
import type { NotificationItem, SharedData } from '@/types';
import { Dropdown, Popover } from '@heroui/react';
import { Link, router, usePage } from '@inertiajs/react';
import { Bell, Checks, ClipboardText, HardHat, MapTrifold, ShieldCheck, SignOut, User, Warning } from '@phosphor-icons/react';
import type { Key } from 'react';

/** Ikon notifikasi menurut jenisnya: bahaya = koral, selesai = mint, lainnya = netral. */
export function NotificationIcon({ kind }: { kind: NotificationItem['data']['kind'] }) {
    const alarm = kind === 'urgent' || kind === 'sla_breach' || kind === 'sla_warning' || kind === 'reopened';

    return (
        <span
            className={cn(
                'mt-0.5 grid size-9 shrink-0 place-items-center rounded-full',
                alarm ? 'bg-coral-soft text-coral-text' : kind === 'handled' ? 'bg-mint-soft text-mint-text' : kind === 'assigned' ? 'bg-azure-soft text-azure-text' : 'bg-paper-2 text-ink-2',
            )}
        >
            {alarm ? <Warning aria-hidden className="size-4" /> : kind === 'assigned' ? <HardHat aria-hidden className="size-4" /> : kind === 'handled' ? <ClipboardText aria-hidden className="size-4" /> : <Bell aria-hidden className="size-4" />}
        </span>
    );
}

/** Lonceng notifikasi: popover aksesibel (fokus terkunci, Esc menutup) dari HeroUI. */
export function NotificationMenu() {
    const { notifications } = usePage<SharedData>().props;
    const unread = notifications?.unread ?? 0;

    return (
        <Popover>
            <Popover.Trigger
                aria-label={`Notifikasi${unread ? `, ${unread} belum dibaca` : ''}`}
                className="relative grid size-11 cursor-pointer place-items-center rounded-full text-ink-2 transition-colors outline-none hover:bg-paper-2 focus-visible:ring-2 focus-visible:ring-azure"
            >
                <Bell aria-hidden className="size-[22px]" />
                {unread > 0 && (
                    <span className="absolute top-0.5 right-0.5 inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-coral px-1 font-sans text-[11px] leading-none font-bold text-white dark:text-black tabular-nums ring-2 ring-paper">
                        {unread > 9 ? '9+' : unread}
                    </span>
                )}
            </Popover.Trigger>

            <Popover.Content placement="bottom end" className="w-[min(92vw,380px)] overflow-hidden rounded-3xl border border-line bg-surface p-0 shadow-lift">
                <Popover.Dialog className="outline-none">
                    <div className="flex items-center justify-between px-5 pt-5 pb-3">
                        <Popover.Heading className="text-[17px] font-bold">Notifikasi</Popover.Heading>
                        {unread > 0 && (
                            <Link
                                href={route('notifications.read-all')}
                                method="post"
                                as="button"
                                preserveScroll
                                className="inline-flex items-center gap-1 text-[14px] font-semibold text-ink-2 hover:text-ink"
                            >
                                <Checks aria-hidden className="size-4" /> Tandai dibaca
                            </Link>
                        )}
                    </div>

                    <ul className="max-h-[60vh] overflow-y-auto px-2 pb-2">
                        {notifications?.latest.length ? (
                            notifications.latest.map((item) => (
                                <li key={item.id}>
                                    <Link href={route('notifications.show', item.id)} className="flex gap-3 rounded-2xl px-3 py-3 transition-colors hover:bg-paper-2">
                                        <NotificationIcon kind={item.data.kind} />
                                        <span className="min-w-0 flex-1">
                                            <span className="flex items-center gap-2 text-[15px] font-semibold">
                                                {item.data.title}
                                                {!item.read && <span className="size-2 shrink-0 rounded-full bg-coral" aria-label="belum dibaca" />}
                                            </span>
                                            <span className="mt-0.5 line-clamp-2 block text-[14px] text-mute">{item.data.body}</span>
                                            <span className="mt-1 block text-[13px] text-mute">
                                                <span className="font-mono">{ticket(item.data.report_id)}</span> · {timeAgo(item.created_at)}
                                            </span>
                                        </span>
                                    </Link>
                                </li>
                            ))
                        ) : (
                            <li className="px-4 py-10 text-center text-[15px] text-mute">Belum ada notifikasi.</li>
                        )}
                    </ul>

                    <div className="border-t border-line">
                        <Link href={route('notifications.index')} className="block px-4 py-4 text-center text-[15px] font-semibold hover:bg-paper-2">
                            Lihat semua notifikasi
                        </Link>
                    </div>
                </Popover.Dialog>
            </Popover.Content>
        </Popover>
    );
}

/** Menu akun: dropdown HeroUI dengan navigasi keyboard penuh (panah, Enter, Esc). */
export function UserMenu() {
    const { auth } = usePage<SharedData>().props;
    const user = auth.user!;

    const onAction = (key: Key) => {
        switch (key) {
            case 'map':
                router.visit(route('map'));
                break;
            case 'profile':
                router.visit(route('profile.edit'));
                break;
            case 'security':
                router.visit(route('security.edit'));
                break;
            case 'logout':
                router.post(route('logout'));
                break;
        }
    };

    return (
        <Dropdown>
            <Dropdown.Trigger aria-label="Menu akun" className="grid size-11 cursor-pointer place-items-center rounded-full outline-none transition-opacity hover:opacity-80 focus-visible:ring-2 focus-visible:ring-azure">
                <Avatar user={user} />
            </Dropdown.Trigger>

            <Dropdown.Popover placement="bottom end" className="w-72 rounded-3xl border border-line bg-surface p-2 shadow-lift">
                <div className="flex items-center gap-3 px-3 pt-3 pb-3">
                    <Avatar user={user} className="size-11 text-[15px]" />
                    <div className="min-w-0">
                        <p className="truncate text-[16px] font-bold">{user.name}</p>
                        <p className="truncate text-[14px] text-mute">{user.email}</p>
                    </div>
                </div>
                <div className="px-3 pb-3">
                    <ThemeToggle fill />
                </div>

                <Dropdown.Menu onAction={onAction} aria-label="Menu akun" className="border-t border-line pt-1.5 outline-none">
                    <Dropdown.Item id="map" textValue="Peta laporan" className="min-h-11 rounded-xl px-3 text-[15px]">
                        <MapTrifold aria-hidden className="size-[18px] text-mute" /> Peta laporan
                    </Dropdown.Item>
                    <Dropdown.Item id="profile" textValue="Profil saya" className="min-h-11 rounded-xl px-3 text-[15px]">
                        <User aria-hidden className="size-[18px] text-mute" /> Profil saya
                    </Dropdown.Item>
                    <Dropdown.Item id="security" textValue="Keamanan dan 2FA" className="min-h-11 rounded-xl px-3 text-[15px]">
                        <ShieldCheck aria-hidden className="size-[18px] text-mute" /> Keamanan & 2FA
                    </Dropdown.Item>
                    <Dropdown.Item id="logout" textValue="Keluar" variant="danger" className="min-h-11 rounded-xl px-3 text-[15px]">
                        <SignOut aria-hidden className="size-[18px]" /> Keluar
                    </Dropdown.Item>
                </Dropdown.Menu>
            </Dropdown.Popover>
        </Dropdown>
    );
}
