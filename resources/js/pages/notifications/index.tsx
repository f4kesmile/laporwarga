import { NotificationIcon } from '@/components/menus';
import { EmptyState, PageHeader, Pagination } from '@/components/ui/misc';
import { cn, formatDateTime, ticket, timeAgo } from '@/lib/utils';
import type { NotificationItem, SharedData, SimplePaginated } from '@/types';
import { Head, Link, usePage } from '@inertiajs/react';
import { CheckCheck, ChevronRight } from 'lucide-react';

export default function NotificationsIndex({ items: notifications }: { items: SimplePaginated<NotificationItem> }) {
    const { auth } = usePage<SharedData>().props;
    const isAdmin = auth.user?.role === 'admin';
    const hasUnread = notifications.data.some((n) => !n.read);

    return (
        <>
            <Head title="Notifikasi" />
            <PageHeader
                title="Notifikasi"
                description={
                    isAdmin
                        ? "Pemberitahuan setiap kali ada laporan warga baru yang masuk ke sistem."
                        : "Kabar setiap kali karcismu dipanggil, diubah statusnya, atau ditanggapi petugas."
                }
                actions={
                    hasUnread && (
                        <Link
                            href={route('notifications.read-all')}
                            method="post"
                            as="button"
                            preserveScroll
                            className="inline-flex h-11 items-center gap-2 rounded-xl bg-paper-2 px-4 text-[15px] font-semibold hover:bg-paper-3"
                        >
                            <CheckCheck className="size-4" /> Tandai semua dibaca
                        </Link>
                    )
                }
            />

            {notifications.data.length ? (
                <>
                    <ul className="mt-6 space-y-2">
                        {notifications.data.map((item) => (
                            <li key={item.id}>
                                <Link
                                    href={route('notifications.show', item.id)}
                                    className={cn('ticket flex items-start gap-3 px-4 py-4 transition-shadow hover:shadow-lift sm:px-5', !item.read && 'ring-2 ring-ink/25')}
                                >
                                    <NotificationIcon kind={item.data.kind} />
                                    <div className="min-w-0 flex-1">
                                        <p className="flex items-center gap-2 text-[16px] font-bold">
                                            {item.data.title}
                                            {!item.read && <span className="rounded-md bg-ink px-1.5 py-0.5 text-[12px] font-bold text-paper">Baru</span>}
                                        </p>
                                        <p className="mt-0.5 text-[15px] text-ink-2">{item.data.body}</p>
                                        <p className="mt-1.5 text-[14px] text-mute">
                                            <span className="font-mono font-bold">{ticket(item.data.report_id)}</span> ·{' '}
                                            <time dateTime={item.created_at} title={formatDateTime(item.created_at)}>
                                                {timeAgo(item.created_at)}
                                            </time>
                                        </p>
                                    </div>
                                    <ChevronRight className="mt-1 size-5 shrink-0 text-line-strong" />
                                </Link>
                            </li>
                        ))}
                    </ul>
                    <Pagination links={notifications.links} className="mt-6" />
                </>
            ) : (
                <div className="mt-6">
                    <EmptyState 
                        title="Belum ada notifikasi" 
                        description={
                            isAdmin 
                                ? "Belum ada laporan baru dari warga yang masuk ke sistem kelurahan saat ini." 
                                : "Kami akan memberi tahu saat karcismu dipanggil atau ditanggapi petugas."
                        } 
                    />
                </div>
            )}
        </>
    );
}
