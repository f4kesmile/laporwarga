import { ThemeToggle } from '@/components/theme-toggle';
import { Avatar } from '@/components/ui/misc';
import { cn, ticket, timeAgo } from '@/lib/utils';
import type { NotificationItem, SharedData } from '@/types';
import { Link, router, usePage } from '@inertiajs/react';
import { Bell, CheckCheck, LogOut, ShieldCheck, TriangleAlert, UserRound } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';

/** Dropdown sederhana: tutup saat klik di luar, tekan Esc, atau pindah halaman. */
function useDisclosure() {
    const [open, setOpen] = useState(false);
    const ref = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!open) return;
        const onClick = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
        const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
        document.addEventListener('mousedown', onClick);
        document.addEventListener('keydown', onKey);
        const off = router.on('start', () => setOpen(false));

        return () => {
            document.removeEventListener('mousedown', onClick);
            document.removeEventListener('keydown', onKey);
            off();
        };
    }, [open]);

    return { open, setOpen, ref };
}

function Panel({ open, id, children, className }: { open: boolean; id: string; children: ReactNode; className?: string }) {
    return (
        <AnimatePresence>
            {open && (
                <motion.div
                    id={id}
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                    className={cn('ticket absolute top-[calc(100%+8px)] right-0 z-50 overflow-hidden text-ink shadow-lift', className)}
                >
                    {children}
                </motion.div>
            )}
        </AnimatePresence>
    );
}

export function NotificationIcon({ kind }: { kind: NotificationItem['data']['kind'] }) {
    return (
        <span className={cn('mt-0.5 grid size-9 shrink-0 place-items-center rounded-full', kind === 'urgent' ? 'bg-signal-soft text-signal' : 'bg-accent-soft text-accent-text')}>
            {kind === 'urgent' ? <TriangleAlert className="size-4" /> : <Bell className="size-4" />}
        </span>
    );
}

export function NotificationMenu() {
    const { notifications } = usePage<SharedData>().props;
    const { open, setOpen, ref } = useDisclosure();
    const id = useId();
    const unread = notifications?.unread ?? 0;

    return (
        <div ref={ref} className="relative">
            <button
                type="button"
                onClick={() => setOpen(!open)}
                aria-expanded={open}
                aria-controls={id}
                aria-label={`Notifikasi${unread ? `, ${unread} belum dibaca` : ''}`}
                className="relative grid size-10 place-items-center rounded-full text-ink-2 transition-colors hover:bg-paper-2"
            >
                <Bell className="size-5" />
                {unread > 0 && (
                    <span className="absolute top-1 right-1 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-ink px-1 font-mono text-[12px] leading-none font-bold text-paper ring-2 ring-paper">
                        {unread > 9 ? '9+' : unread}
                    </span>
                )}
            </button>

            <Panel open={open} id={id} className="w-[min(92vw,380px)]">
                <div className="flex items-center justify-between px-4 pt-4 pb-3">
                    <p className="text-[16px] font-bold">Notifikasi</p>
                    {unread > 0 && (
                        <Link
                            href={route('notifications.read-all')}
                            method="post"
                            as="button"
                            preserveScroll
                            className="inline-flex items-center gap-1 text-[14px] font-semibold text-accent-text hover:underline"
                        >
                            <CheckCheck className="size-4" /> Tandai dibaca
                        </Link>
                    )}
                </div>
                <ul className="max-h-[60vh] overflow-y-auto px-2 pb-2">
                    {notifications?.latest.length ? (
                        notifications.latest.map((item) => (
                            <li key={item.id}>
                                <Link href={route('notifications.show', item.id)} className="flex gap-3 rounded-xl px-2.5 py-2.5 transition-colors hover:bg-paper-2">
                                    <NotificationIcon kind={item.data.kind} />
                                    <span className="min-w-0 flex-1">
                                        <span className="flex items-center gap-2 text-[15px] font-semibold">
                                            {item.data.title}
                                            {!item.read && <span className="size-2 shrink-0 rounded-full bg-accent" aria-label="belum dibaca" />}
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
                <div className="perforation" />
                <Link href={route('notifications.index')} className="block px-4 py-3.5 text-center text-[15px] font-semibold text-accent-text hover:bg-paper-2">
                    Lihat semua notifikasi
                </Link>
            </Panel>
        </div>
    );
}

export function UserMenu() {
    const { auth } = usePage<SharedData>().props;
    const { open, setOpen, ref } = useDisclosure();
    const id = useId();
    const user = auth.user!;

    const item = 'flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-[15px] transition-colors hover:bg-paper-2';

    return (
        <div ref={ref} className="relative">
            <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls={id} aria-label="Menu akun" className="rounded-full transition-opacity hover:opacity-80">
                <Avatar user={user} />
            </button>

            <Panel open={open} id={id} className="w-72">
                <div className="flex items-center gap-3 px-4 pt-4 pb-3">
                    <Avatar user={user} className="size-11 text-[15px]" />
                    <div className="min-w-0">
                        <p className="truncate text-[16px] font-bold">{user.name}</p>
                        <p className="truncate text-[14px] text-mute">{user.email}</p>
                    </div>
                </div>
                <div className="px-4 pb-3">
                    <ThemeToggle className="w-full justify-between [&>button]:flex-1" />
                </div>
                <div className="perforation" />
                <div className="p-1.5">
                    <Link href={route('profile.edit')} className={item}>
                        <UserRound className="size-4 text-mute" /> Profil saya
                    </Link>
                    <Link href={route('security.edit')} className={item}>
                        <ShieldCheck className="size-4 text-mute" /> Keamanan & 2FA
                    </Link>
                    <Link href={route('logout')} method="post" as="button" className={cn(item, 'text-signal')}>
                        <LogOut className="size-4" /> Keluar
                    </Link>
                </div>
            </Panel>
        </div>
    );
}
