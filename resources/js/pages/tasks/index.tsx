import { ReportCard } from '@/components/report-parts';
import { ListFooter, ListSkeleton, ResultsBar, type SortOption } from '@/components/ui/list-controls';
import { EmptyState, PageHeader } from '@/components/ui/misc';
import { cn, formatNumber, ticket } from '@/lib/utils';
import type { Paginated, Report, SharedData } from '@/types';
import { Deferred, Head, Link, router, usePage } from '@inertiajs/react';

interface Props {
    open?: Paginated<Report>;
    filters: { per_page?: string; sort?: string; dir?: string };
    recent: Report[];
    stats: { open: number; overdue: number; awaiting: number; done_month: number };
}

const SORT_OPTIONS: SortOption[] = [
    { value: '', label: 'Batas waktu terdekat' },
    { value: 'tanggal:desc', label: 'Terbaru' },
    { value: 'tanggal:asc', label: 'Terlama' },
    { value: 'judul:asc', label: 'Judul A–Z' },
];

export default function TasksIndex({ open: openTasks, filters, recent: recentTasks, stats }: Props) {
    const sortValue = filters.sort ? `${filters.sort}:${filters.dir ?? 'desc'}` : '';
    const visit = (next: Partial<Props['filters']>) => {
        const query = Object.fromEntries(Object.entries({ ...filters, ...next }).filter(([, v]) => v));
        router.get(route('tasks.index'), query, { preserveState: true, preserveScroll: true, replace: true, only: ['open', 'filters'] });
    };

    const { auth } = usePage<SharedData>().props;

    const summary = [
        { label: 'Tugas terbuka', value: stats.open, dot: 'bg-azure' },
        { label: 'Terlambat', value: stats.overdue, dot: stats.overdue > 0 ? 'bg-coral' : 'bg-line-strong' },
        { label: 'Menunggu konfirmasi warga', value: stats.awaiting, dot: 'bg-sun' },
        { label: 'Selesai bulan ini', value: stats.done_month, dot: 'bg-mint' },
    ];

    return (
        <>
            <Head title="Tugas saya" />

            <PageHeader
                title={`Halo, ${auth.user?.name.split(' ')[0]}.`}
                description={stats.open > 0 ? `${formatNumber(stats.open)} tugas menunggu. Yang paling mendesak di atas.` : 'Belum ada tugas baru.'}
            />

            <dl className="mt-8 grid grid-cols-2 gap-x-6 gap-y-6 border-y border-line py-6 lg:grid-cols-4">
                {summary.map((item) => (
                    <div key={item.label}>
                        <dd className="font-display font-semibold text-[48px] leading-none tracking-[-0.02em]">{formatNumber(item.value)}</dd>
                        <dt className="mt-2 flex items-center gap-2 text-[14px] text-mute">
                            <span aria-hidden className={cn('size-2 shrink-0 rounded-full', item.dot)} /> {item.label}
                        </dt>
                    </div>
                ))}
            </dl>

            <section className="mt-8" aria-labelledby="tugas-terbuka">
                <h2 id="tugas-terbuka" className="text-[20px] font-bold">
                    Tugas terbuka
                </h2>
                <Deferred data="open" fallback={<div className="mt-4"><ListSkeleton rows={4} /></div>}>
                    {openTasks &&
                        (openTasks.data.length > 0 ? (
                            <>
                                <ResultsBar
                                    className="mt-4"
                                    total={openTasks.meta.total}
                                    noun="tugas"
                                    sort={sortValue}
                                    onSort={(value) => {
                                        const [sort, dir] = value.split(':');
                                        visit({ sort: sort || undefined, dir: dir || undefined });
                                    }}
                                    sortOptions={SORT_OPTIONS}
                                    sortAlways
                                />
                                <ul className="mt-4 space-y-3">
                                    {openTasks.data.map((report, i) => (
                                        <ReportCard key={report.id} report={report} index={i} showReporter href={route('tasks.show', report.id)} />
                                    ))}
                                </ul>
                                <ListFooter from={openTasks.meta.from} to={openTasks.meta.to} total={openTasks.meta.total} noun="tugas" perPage={openTasks.meta.per_page} onPerPage={(value) => visit({ per_page: value === 10 ? undefined : String(value) })} links={openTasks.meta.links} />
                            </>
                        ) : (
                            <div className="mt-4">
                                <EmptyState title="Tidak ada tugas terbuka" description="Semua tugas Anda sudah selesai. Terima kasih. Tugas baru muncul di sini dan di notifikasi." />
                            </div>
                        ))}
                </Deferred>
            </section>

            {recentTasks.length > 0 && (
                <section className="mt-10" aria-labelledby="tugas-selesai">
                    <h2 id="tugas-selesai" className="text-[20px] font-bold">
                        Baru selesai (14 hari)
                    </h2>
                    <ul className="mt-4 divide-y divide-line border-y border-line">
                        {recentTasks.map((report) => (
                            <li key={report.id}>
                                <Link href={route('tasks.show', report.id)} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3.5 hover:text-accent-text">
                                    <span className="min-w-0 text-[16px] font-semibold">
                                        <span className="mr-2 font-mono text-accent-text">{ticket(report.id)}</span>
                                        {report.title}
                                    </span>
                                    <span className="text-[14px] text-mute">
                                        {report.resolution?.confirmation === 'beres' ? 'Dikonfirmasi warga' : 'Menunggu konfirmasi warga'}
                                    </span>
                                </Link>
                            </li>
                        ))}
                    </ul>
                </section>
            )}
        </>
    );
}
