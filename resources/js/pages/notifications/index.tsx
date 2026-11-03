import { NotificationIcon } from '@/components/menus';
import { Segmented } from '@/components/ui/field';
import { ListFooter, ListSkeleton, SortSelect } from '@/components/ui/list-controls';
import { EmptyState, PageHeader } from '@/components/ui/misc';
import { cn, formatDate, formatDateTime, ticket, timeAgo } from '@/lib/utils';
import type { NotificationItem, SharedData, SimplePaginated } from '@/types';
import { Deferred, Head, Link, router, usePage } from '@inertiajs/react';
import { CaretRight, Checks } from '@phosphor-icons/react';

interface Props {
    items?: SimplePaginated<NotificationItem> & { per_page: number };
    filters: { show?: 'unread'; per_page?: string; dir?: string };
    counts: { all: number; unread: number };
}

/** Label jenis kabar: teks pendek dan warna supaya bisa dipindai tanpa membaca isi. */
const KIND: Record<string, { label: string; tone: string }> = {
    urgent: { label: 'Mendesak', tone: 'bg-coral-soft text-coral-text' },
    sla_breach: { label: 'Lewat batas waktu', tone: 'bg-coral-soft text-coral-text' },
    sla_warning: { label: 'Hampir lewat', tone: 'bg-sun-soft text-sun-text' },
    reopened: { label: 'Dibuka lagi', tone: 'bg-coral-soft text-coral-text' },
    assigned: { label: 'Tugas baru', tone: 'bg-azure-soft text-azure-text' },
    handled: { label: 'Ditangani', tone: 'bg-mint-soft text-mint-text' },
    default: { label: 'Kabar', tone: 'bg-paper-2 text-ink-2' },
};

/** Kelompokkan per hari ("Hari ini", "Kemarin", tanggal) mengikuti urutan data. */
function groupByDay(items: NotificationItem[]): { label: string; items: NotificationItem[] }[] {
    const key = (date: Date) => date.toDateString();
    const today = new Date();
    const yesterday = new Date(today.getTime() - 86_400_000);
    const groups: { label: string; items: NotificationItem[] }[] = [];

    for (const item of items) {
        const date = new Date(item.created_at);
        const label = key(date) === key(today) ? 'Hari ini' : key(date) === key(yesterday) ? 'Kemarin' : formatDate(item.created_at);
        const last = groups[groups.length - 1];

        if (last && last.label === label) last.items.push(item);
        else groups.push({ label, items: [item] });
    }

    return groups;
}

export default function NotificationsIndex({ items: notifications, filters, counts }: Props) {
    const visit = (next: Partial<Props['filters']>) => {
        const query = Object.fromEntries(Object.entries({ ...filters, ...next }).filter(([, v]) => v));
        router.get(route('notifications.index'), query, { preserveState: true, preserveScroll: true, replace: true, only: ['items', 'filters'] });
    };
    const { auth } = usePage<SharedData>().props;
    const isAdmin = auth.user?.role !== undefined && auth.user.role !== 'warga';
    const hasUnread = counts.unread > 0;

    return (
        <>
            <Head title="Notifikasi" />
            <PageHeader
                title="Notifikasi"
                description={isAdmin ? 'Kabar setiap ada laporan baru dan tugas.' : 'Kabar setiap laporan Anda berubah.'}
                actions={
                    hasUnread && (
                        <Link
                            href={route('notifications.read-all')}
                            method="post"
                            as="button"
                            preserveScroll
                            className="inline-flex h-11 items-center gap-2 rounded-full bg-paper-2 px-5 text-[15px] font-semibold hover:bg-paper-3"
                        >
                            <Checks aria-hidden className="size-4" /> Tandai semua dibaca
                        </Link>
                    )
                }
            />

            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <Segmented
                    label="Saring notifikasi"
                    className="sm:w-96"
                    value={filters.show === 'unread' ? 'unread' : 'all'}
                    onChange={(value) => visit({ show: value === 'unread' ? 'unread' : undefined })}
                    options={[
                        {
                            value: 'all',
                            label: (
                                <>
                                    Semua <span className="font-mono text-mute">{counts.all}</span>
                                </>
                            ),
                        },
                        {
                            value: 'unread',
                            label: (
                                <>
                                    Belum dibaca <span className="font-mono text-mute">{counts.unread}</span>
                                </>
                            ),
                        },
                    ]}
                />
                <SortSelect
                    value={filters.dir === 'asc' ? 'asc' : ''}
                    onChange={(value) => visit({ dir: value === 'asc' ? 'asc' : undefined })}
                    options={[
                        { value: '', label: 'Terbaru' },
                        { value: 'asc', label: 'Terlama' },
                    ]}
                />
            </div>

            <Deferred
                data="items"
                fallback={
                    <div className="mt-6">
                        <ListSkeleton rows={5} />
                    </div>
                }
            >
                {notifications && (
                    <>
                        {notifications.data.length ? (
                            <>
                                <div className="mt-6 space-y-7">
                                    {groupByDay(notifications.data).map((group) => (
                                        <section key={group.label} aria-label={group.label}>
                                            <h2 className="mb-2.5 px-1 text-[13px] font-bold tracking-wide text-mute uppercase">{group.label}</h2>
                                            <ul className="space-y-2.5">
                                                {group.items.map((item) => {
                                                    const kind = KIND[item.data.kind] ?? KIND.default;

                                                    return (
                                                        <li key={item.id}>
                                                            <Link
                                                                href={route('notifications.show', item.id)}
                                                                className={cn(
                                                                    'group flex items-start gap-4 rounded-2xl border p-4 transition-colors sm:px-5 sm:py-4',
                                                                    item.read ? 'border-line bg-paper-2/50 hover:bg-paper-2' : 'border-line-strong bg-surface hover:bg-paper-2',
                                                                )}
                                                            >
                                                                <NotificationIcon kind={item.data.kind} />

                                                                <div className="min-w-0 flex-1">
                                                                    <div className="flex items-start justify-between gap-3">
                                                                        <p className={cn('text-[16px] leading-snug', item.read ? 'font-semibold text-ink-2' : 'font-bold text-ink')}>
                                                                            {!item.read && (
                                                                                <>
                                                                                    <span aria-hidden className="mr-2 inline-block size-2.5 rounded-full bg-coral align-middle" />
                                                                                    <span className="sr-only">Belum dibaca: </span>
                                                                                </>
                                                                            )}
                                                                            {item.data.title}
                                                                        </p>
                                                                        <time dateTime={item.created_at} title={formatDateTime(item.created_at)} className="hidden shrink-0 pt-0.5 text-[13px] whitespace-nowrap text-mute sm:block">
                                                                            {timeAgo(item.created_at)}
                                                                        </time>
                                                                    </div>

                                                                    <p className="mt-1 line-clamp-2 text-[15px] leading-relaxed text-ink-2">{item.data.body}</p>

                                                                    <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1.5">
                                                                        <span className={cn('rounded-full px-2.5 py-0.5 text-[12px] font-bold', kind.tone)}>{kind.label}</span>
                                                                        <span className="rounded-full bg-paper-2 px-2.5 py-0.5 font-mono text-[12px] font-bold text-ink-2">{ticket(item.data.report_id)}</span>
                                                                        <time dateTime={item.created_at} className="text-[13px] text-mute sm:hidden">
                                                                            {timeAgo(item.created_at)}
                                                                        </time>
                                                                    </div>
                                                                </div>

                                                                <CaretRight aria-hidden className="mt-1 hidden size-5 shrink-0 text-mute transition-transform group-hover:translate-x-0.5 sm:block" />
                                                            </Link>
                                                        </li>
                                                    );
                                                })}
                                            </ul>
                                        </section>
                                    ))}
                                </div>
                                <ListFooter
                                    from={notifications.from}
                                    to={notifications.to}
                                    total={notifications.total}
                                    noun="notifikasi"
                                    perPage={notifications.per_page}
                                    onPerPage={(value) => visit({ per_page: value === 10 ? undefined : String(value) })}
                                    links={notifications.links}
                                />
                            </>
                        ) : (
                            <div className="mt-6">
                                <EmptyState
                                    title={filters.show === 'unread' ? 'Semua sudah dibaca' : 'Belum ada notifikasi'}
                                    description={
                                        filters.show === 'unread'
                                            ? 'Tidak ada notifikasi baru. Pilih "Semua" untuk melihat yang lama.'
                                            : isAdmin
                                              ? 'Belum ada laporan baru dari warga saat ini.'
                                              : 'Kami akan memberi tahu saat laporan Anda ditangani atau ditanggapi petugas.'
                                    }
                                />
                            </div>
                        )}
                    </>
                )}
            </Deferred>
        </>
    );
}
