import { ReportCard, StatusRail } from '@/components/report-parts';
import { Ticket } from '@/components/ticket';
import { ButtonLink } from '@/components/ui/button';
import { Input } from '@/components/ui/field';
import { ListFooter, ListSkeleton, SortSelect, type SortOption } from '@/components/ui/list-controls';
import { EmptyState, Skeleton } from '@/components/ui/misc';
import { cn, ticket } from '@/lib/utils';
import type { Paginated, Report, ReportStatus, SharedData } from '@/types';
import { Deferred, Head, Link, router, usePage } from '@inertiajs/react';
import { Plus, MagnifyingGlass } from '@phosphor-icons/react';
import { useEffect, useRef, useState } from 'react';

interface Props {
    reports?: Paginated<Report>;
    counts: Partial<Record<ReportStatus, number>>;
    filters: { status?: ReportStatus; search?: string; per_page?: string; sort?: string; dir?: string };
    queueAhead: number | null;
    awaitingConfirmation: number;
}

const SORT_OPTIONS: SortOption[] = [
    { value: '', label: 'Terbaru' },
    { value: 'tanggal:asc', label: 'Terlama' },
    { value: 'judul:asc', label: 'Judul A–Z' },
]; 

/** Karcis terbaru jadi sorotan hanya di halaman pertama tanpa filter dan urutan khusus. */
function latestOf(reports: Paginated<Report>, filtering: boolean, sorted: boolean): Report | undefined {
    return !filtering && !sorted && reports.meta.current_page === 1 ? reports.data[0] : undefined;
}

function LatestHero({ reports, filtering, sorted, queueAhead }: { reports: Paginated<Report>; filtering: boolean; sorted: boolean; queueAhead: number | null }) {
    const latest = latestOf(reports, filtering, sorted);

    return (
        <>
            {latest && (
                <section aria-label="Laporan terbaru" className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-center">
                    <Link href={route('reports.show', latest.id)} className="block rounded-[18px] transition-transform hover:-translate-y-0.5">
                        <Ticket
                            size="lg"
                            label="Laporan terbaru"
                            number={ticket(latest.id)}
                            title={latest.title}
                            date={latest.created_at}
                            location={latest.location}
                            category={latest.category?.name ?? (latest.ai_status === 'pending' ? 'Sedang dianalisis…' : null)}
                            categoryInfo={latest.category}
                            urgency={latest.urgency}
                            status={latest.status}
                            className="shadow-lift"
                        />
                    </Link>
                    <div className="space-y-5 px-1">
                        <StatusRail status={latest.status} />
                        {latest.status === 'menunggu' && queueAhead !== null && (
                            <p className="text-[20px] leading-snug font-bold">
                                {queueAhead === 0 ? (
                                    'Laporan Anda yang berikutnya ditangani.'
                                ) : (
                                    <>
                                        <span className="font-mono text-accent-text">{queueAhead}</span> laporan lebih mendesak di depan Anda.
                                    </>
                                )}
                            </p>
                        )}
                        <p className="text-[16px] leading-relaxed text-ink-2">
                            {latest.status === 'menunggu' && 'Petugas menangani yang paling mendesak lebih dulu. Anda mendapat notifikasi saat laporan ini mulai ditangani.'}
                            {latest.status === 'diproses' && 'Laporan Anda sedang ditangani petugas.'}
                            {latest.status === 'selesai' && 'Masalah ini sudah selesai ditangani. Terima kasih sudah melapor.'}
                            {latest.status === 'ditolak' && 'Laporan ini tidak dapat ditindaklanjuti. Buka laporan untuk membaca alasannya.'}
                        </p>
                        <ButtonLink href={route('reports.create')} size="lg" icon={<Plus className="size-5" />} className="hidden md:inline-flex">
                            Buat laporan baru
                        </ButtonLink>
                    </div>
                </section>
            )}

        </>
    );
}

function ReportList({
    reports,
    filtering,
    sorted,
    visit,
}: {
    reports: Paginated<Report>;
    filtering: boolean;
    sorted: boolean;
    visit: (next: Partial<Props['filters']>) => void;
}) {
    const latest = latestOf(reports, filtering, sorted);
    const rest = latest ? reports.data.slice(1) : reports.data;

    return (
        <>
            {rest.length > 0 ? (
                <>
                    <ul className="mt-4 space-y-3">
                        {rest.map((report, i) => (
                            <ReportCard key={report.id} report={report} index={i} href={route('reports.show', report.id)} />
                        ))}
                    </ul>
                    <ListFooter from={reports.meta.from} to={reports.meta.to} total={reports.meta.total} noun="laporan" perPage={reports.meta.per_page} onPerPage={(value) => visit({ per_page: value === 10 ? undefined : String(value) })} links={reports.meta.links} />
                </>
            ) : (
                !latest && (
                    <div className="mt-4">
                        <EmptyState
                            title={filtering ? 'Tidak ada laporan yang cocok' : 'Belum ada laporan'}
                            description={
                                filtering
                                    ? 'Coba ubah kata kunci atau pilih status lain.'
                                    : 'Lihat jalan rusak, sampah menumpuk, atau lampu mati? Laporkan di sini - cukup judul dan ceritanya.'
                            }
                            action={
                                !filtering && (
                                    <ButtonLink href={route('reports.create')} size="lg" icon={<Plus className="size-5" />}>
                                        Buat laporan pertama
                                    </ButtonLink>
                                )
                            }
                        />
                    </div>
                )
            )}
        </>
    );
}

export default function ReportsIndex({ reports, counts, filters, queueAhead, awaitingConfirmation }: Props) {
    const { auth } = usePage<SharedData>().props;
    const [search, setSearch] = useState(filters.search ?? '');
    const firstRender = useRef(true);
    const total = Object.values(counts).reduce((sum, n) => sum + (n ?? 0), 0);
    const filtering = Boolean(filters.status || filters.search);
    const sortValue = filters.sort ? `${filters.sort}:${filters.dir ?? 'desc'}` : '';
    const visit = (next: Partial<Props['filters']>) => {
        const query = Object.fromEntries(Object.entries({ ...filters, ...next }).filter(([, v]) => v));
        router.get(route('reports.index'), query, { preserveState: true, preserveScroll: true, replace: true, only: ['reports', 'filters'] });
    };

    // Pencarian dengan jeda 350 ms agar tidak membanjiri server
    useEffect(() => {
        if (firstRender.current) {
            firstRender.current = false;
            return;
        }
        const timer = setTimeout(() => {
            router.get(route('reports.index'), { ...filters, search: search || undefined }, { preserveState: true, preserveScroll: true, replace: true });
        }, 350);
        return () => clearTimeout(timer);
    }, [search]); // eslint-disable-line react-hooks/exhaustive-deps

    const tabs: { key?: ReportStatus; label: string; count: number }[] = [
        { key: undefined, label: 'Semua', count: total },
        { key: 'menunggu', label: 'Menunggu', count: counts.menunggu ?? 0 },
        { key: 'diproses', label: 'Diproses', count: counts.diproses ?? 0 },
        { key: 'selesai', label: 'Selesai', count: counts.selesai ?? 0 },
        { key: 'ditolak', label: 'Ditolak', count: counts.ditolak ?? 0 },
    ];

    return (
        <>
            <Head title="Laporan saya" />

            <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                    <h1 className="display text-[32px] sm:text-[44px]">Halo, {auth.user?.name.split(' ')[0]}.</h1>
                    <p className="mt-1.5 text-[18px] text-mute">
                        {total > 0 ? `Anda punya ${total} laporan. Pantau statusnya di sini.` : 'Belum ada laporan. Lihat masalah di sekitar Anda? Laporkan saja.'}
                    </p>
                </div>
            </div>

            {awaitingConfirmation > 0 && (
                <div role="status" className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-accent-soft px-5 py-4">
                    <p className="text-[16px] font-semibold text-ink">
                        {awaitingConfirmation} laporan Anda sudah ditangani petugas. Mohon cek dan konfirmasi hasilnya.
                    </p>
                    <Link href={route('reports.index', { status: 'selesai' })} className="text-[15px] font-bold text-accent-text underline underline-offset-2">
                        Lihat laporan
                    </Link>
                </div>
            )}

            <Deferred data="reports" fallback={!filtering && !filters.sort ? <div className="mt-6"><Skeleton className="h-72 rounded-3xl" /></div> : null}>
                {reports && <LatestHero reports={reports} filtering={filtering} sorted={Boolean(filters.sort)} queueAhead={queueAhead} />}
            </Deferred>

            <div className="mt-10 flex flex-wrap items-center gap-3">
                <nav aria-label="Saring menurut status" className="grid w-full grid-cols-3 gap-1.5 sm:flex sm:w-auto sm:flex-wrap">
                    {tabs.map((tab) => {
                        const active = filters.status === tab.key;
                        return (
                            <Link
                                key={tab.label}
                                href={route('reports.index', { status: tab.key, search: filters.search })}
                                preserveScroll
                                only={['reports', 'filters']}
                                className={cn(
                                    'inline-flex h-11 items-center justify-center gap-2 rounded-full px-3 text-[15px] font-semibold whitespace-nowrap transition-colors sm:px-4',
                                    active ? 'bg-ink text-paper' : 'bg-paper-2 text-ink-2 hover:text-ink',
                                )}
                                aria-current={active ? 'true' : undefined}
                            >
                                {tab.label}
                                <span className={cn('font-mono text-[14px]', active ? 'text-paper/70' : 'text-mute')}>{tab.count}</span>
                            </Link>
                        );
                    })}
                </nav>
                <div className="flex w-full flex-col gap-3 sm:flex-row sm:items-center">
                    <div className="relative w-full flex-1">
                        <MagnifyingGlass aria-hidden className="pointer-events-none absolute top-1/2 left-3.5 z-10 size-4 -translate-y-1/2 text-mute" />
                        <Input
                            type="search"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Cari judul atau lokasi"
                            aria-label="Cari laporan"
                            className="h-11 rounded-full pl-11"
                        />
                    </div>
                    <SortSelect
                        value={sortValue}
                        onChange={(value) => {
                            const [sort, dir] = value.split(':');
                            visit({ sort: sort || undefined, dir: dir || undefined });
                        }}
                        options={SORT_OPTIONS}
                    />
                </div>
            </div>

            <Deferred data="reports" fallback={<div className="mt-6"><ListSkeleton /></div>}>
                {reports && (
                    <ReportList reports={reports} filtering={filtering} sorted={Boolean(filters.sort)} visit={visit} />
                )}
            </Deferred>
        </>
    );
}
