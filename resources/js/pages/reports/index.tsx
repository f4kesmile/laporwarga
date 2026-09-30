import { ReportCard, StatusRail } from '@/components/report-parts';
import { Ticket } from '@/components/ticket';
import { ButtonLink } from '@/components/ui/button';
import { EmptyState, Pagination } from '@/components/ui/misc';
import { cn, ticket } from '@/lib/utils';
import type { Paginated, Report, ReportStatus, SharedData } from '@/types';
import { Head, Link, router, usePage } from '@inertiajs/react';
import { Plus, Search } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

interface Props {
    reports: Paginated<Report>;
    counts: Partial<Record<ReportStatus, number>>;
    filters: { status?: ReportStatus; search?: string };
    queueAhead: number | null;
}

export default function ReportsIndex({ reports, counts, filters, queueAhead }: Props) {
    const { auth } = usePage<SharedData>().props;
    const [search, setSearch] = useState(filters.search ?? '');
    const firstRender = useRef(true);
    const total = Object.values(counts).reduce((sum, n) => sum + (n ?? 0), 0);
    const filtering = Boolean(filters.status || filters.search);

    // Karcis terbaru jadi sorotan hanya di halaman pertama tanpa filter
    const latest = !filtering && reports.meta.current_page === 1 ? reports.data[0] : undefined;
    const rest = latest ? reports.data.slice(1) : reports.data;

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
            <Head title="Karcis saya" />

            <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                    <h1 className="display text-[32px] sm:text-[40px]">Halo, {auth.user?.name.split(' ')[0]}.</h1>
                    <p className="mt-1.5 text-[18px] text-mute">
                        {total > 0 ? `Kamu punya ${total} karcis laporan. Pantau statusnya di sini.` : 'Belum ada karcis. Lihat masalah di sekitarmu? Laporkan saja.'}
                    </p>
                </div>
            </div>

            {latest && (
                <section aria-label="Karcis terbaru" className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-center">
                    <Link href={route('reports.show', latest.id)} className="block rounded-[18px] transition-transform hover:-translate-y-0.5">
                        <Ticket
                            size="lg"
                            label="Karcis terbaru"
                            number={ticket(latest.id)}
                            title={latest.title}
                            date={latest.created_at}
                            location={latest.location}
                            category={latest.category?.name ?? (latest.ai_status === 'pending' ? 'Sedang dianalisis…' : null)}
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
                                    'Karcismu yang berikutnya dipanggil.'
                                ) : (
                                    <>
                                        <span className="font-mono text-accent-text">{queueAhead}</span> karcis lebih mendesak di depanmu.
                                    </>
                                )}
                            </p>
                        )}
                        <p className="text-[16px] leading-relaxed text-ink-2">
                            {latest.status === 'menunggu' && 'Petugas memanggil yang paling mendesak lebih dulu — kamu dapat notifikasi saat karcismu dipanggil.'}
                            {latest.status === 'diproses' && 'Karcismu sudah dipanggil dan sedang ditangani petugas kelurahan.'}
                            {latest.status === 'selesai' && 'Masalah ini sudah selesai ditangani. Terima kasih sudah melapor.'}
                            {latest.status === 'ditolak' && 'Laporan ini tidak dapat ditindaklanjuti. Buka karcis untuk membaca alasannya.'}
                        </p>
                        <ButtonLink href={route('reports.create')} size="lg" icon={<Plus className="size-5" />} className="hidden md:inline-flex">
                            Buat laporan baru
                        </ButtonLink>
                    </div>
                </section>
            )}

            {/* Filter & cari */}
            <div className="mt-10 flex flex-wrap items-center gap-3">
                <div className="flex flex-wrap gap-1.5">
                    {tabs.map((tab) => {
                        const active = filters.status === tab.key;
                        return (
                            <Link
                                key={tab.label}
                                href={route('reports.index', { status: tab.key, search: filters.search })}
                                preserveScroll
                                only={['reports', 'filters']}
                                className={cn(
                                    'inline-flex h-10 shrink-0 items-center gap-2 rounded-xl px-3.5 text-[15px] font-semibold whitespace-nowrap transition-colors',
                                    active ? 'bg-ink text-paper' : 'bg-paper-2 text-ink-2 hover:text-ink',
                                )}
                                aria-current={active ? 'true' : undefined}
                            >
                                {tab.label}
                                <span className={cn('font-mono text-[14px]', active ? 'text-paper/70' : 'text-mute')}>{tab.count}</span>
                            </Link>
                        );
                    })}
                </div>
                <label className="relative w-full sm:ml-auto sm:w-64">
                    <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-mute" />
                    <input
                        type="search"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Cari judul atau lokasi"
                        aria-label="Cari laporan"
                        className="h-11 w-full rounded-xl border border-line-strong bg-surface pr-3 pl-10 text-[16px] outline-none placeholder:text-mute focus:border-accent focus:shadow-[0_0_0_4px_var(--c-violet-soft)]"
                    />
                </label>
            </div>

            {rest.length > 0 ? (
                <>
                    <ul className="mt-4 space-y-3">
                        {rest.map((report, i) => (
                            <ReportCard key={report.id} report={report} index={i} href={route('reports.show', report.id)} />
                        ))}
                    </ul>
                    <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
                        <p className="text-[14px] text-mute">
                            {reports.meta.from}–{reports.meta.to} dari {reports.meta.total} karcis
                        </p>
                        <Pagination links={reports.meta.links} />
                    </div>
                </>
            ) : (
                !latest && (
                    <div className="mt-4">
                        <EmptyState
                            title={filtering ? 'Tidak ada karcis yang cocok' : 'Belum ada karcis'}
                            description={
                                filtering
                                    ? 'Coba ubah kata kunci atau pilih status lain.'
                                    : 'Lihat jalan rusak, sampah menumpuk, atau lampu mati? Laporkan di sini — cukup judul dan ceritanya.'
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
