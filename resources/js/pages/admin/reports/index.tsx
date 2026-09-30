import { AiStatusBadge, StatusBadge, UrgencyBadge } from '@/components/badges';
import { ReportCard } from '@/components/report-parts';
import { Select } from '@/components/ui/field';
import { EmptyState, PageHeader, Pagination } from '@/components/ui/misc';
import { useEnumLabels } from '@/lib/enums';
import { cn, formatDate, ticket } from '@/lib/utils';
import type { Category, Paginated, Report } from '@/types';
import { Head, Link, router } from '@inertiajs/react';
import { ChevronRight, Download, Search, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

type Filters = { search?: string; category?: string; status?: string; urgency?: string; ai_status?: string };

interface Props {
    reports: Paginated<Report>;
    filters: Filters;
    categories: Category[];
}

export default function AdminReportsIndex({ reports, filters, categories }: Props) {
    const { enums } = useEnumLabels();
    const [search, setSearch] = useState(filters.search ?? '');
    const firstRender = useRef(true);
    const active = Object.values(filters).some(Boolean);

    const apply = (next: Filters) => {
        const query = Object.fromEntries(Object.entries({ ...filters, ...next }).filter(([, v]) => v));
        router.get(route('admin.reports.index'), query, { preserveState: true, preserveScroll: true, replace: true, only: ['reports', 'filters'] });
    };

    useEffect(() => {
        if (firstRender.current) {
            firstRender.current = false;
            return;
        }
        const timer = setTimeout(() => apply({ search }), 350);
        return () => clearTimeout(timer);
    }, [search]); // eslint-disable-line react-hooks/exhaustive-deps

    const exportUrl = route('admin.reports.export', Object.fromEntries(Object.entries(filters).filter(([, v]) => v)));

    const selects: { key: keyof Filters; label: string; options: { value: string; label: string }[] }[] = [
        { key: 'category', label: 'Semua kategori', options: categories.map((c) => ({ value: String(c.id), label: c.name })) },
        { key: 'status', label: 'Semua status', options: enums.statuses },
        { key: 'urgency', label: 'Semua urgensi', options: enums.urgencies },
        { key: 'ai_status', label: 'Semua status AI', options: enums.aiStatuses },
    ];

    return (
        <>
            <Head title="Semua laporan" />

            <PageHeader
                title="Semua laporan"
                description="Diurutkan dari urgensi tertinggi. Saring per kategori, status, atau hasil AI."
                actions={
                    <a href={exportUrl} className="inline-flex h-11 items-center gap-2 rounded-xl bg-paper-2 px-4 text-[15px] font-semibold hover:bg-paper-3">
                        <Download className="size-4" /> Ekspor CSV
                    </a>
                }
            />

            {/* Filter */}
            <div className="mt-6 grid gap-2.5 md:grid-cols-2 xl:grid-cols-[minmax(0,1.4fr)_repeat(4,minmax(0,1fr))_auto]">
                <label className="relative md:col-span-2 xl:col-span-1">
                    <Search className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-mute" />
                    <input
                        type="search"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Judul, lokasi, atau nama pelapor"
                        aria-label="Cari laporan"
                        className="h-12 w-full rounded-xl border border-line-strong bg-surface pr-3 pl-11 text-[16px] outline-none placeholder:text-mute focus:border-accent focus:shadow-[0_0_0_4px_var(--c-violet-soft)]"
                    />
                </label>
                {selects.map((select) => (
                    <Select key={select.key} aria-label={select.label} value={filters[select.key] ?? ''} onChange={(e) => apply({ [select.key]: e.target.value })}>
                        <option value="">{select.label}</option>
                        {select.options.map((option) => (
                            <option key={option.value} value={option.value}>
                                {option.label}
                            </option>
                        ))}
                    </Select>
                ))}
                {active && (
                    <Link
                        href={route('admin.reports.index')}
                        onClick={() => setSearch('')}
                        className="inline-flex h-12 items-center justify-center gap-1.5 rounded-xl px-4 text-[15px] font-semibold text-accent-text hover:bg-accent-soft"
                    >
                        <X className="size-4" /> Reset
                    </Link>
                )}
            </div>

            <p className="mt-5 mb-3 text-[15px] text-mute">
                {reports.meta.total > 0 ? `${reports.meta.from}–${reports.meta.to} dari ${reports.meta.total} karcis` : 'Tidak ada karcis'}
            </p>

            {reports.data.length === 0 ? (
                <EmptyState title="Tidak ada yang cocok" description="Tidak ada karcis yang cocok dengan filter. Coba longgarkan filternya." />
            ) : (
                <>
                    {/* Tabel desktop */}
                    <div className="ticket hidden overflow-hidden lg:block">
                        <table className="w-full text-left text-[15px]">
                            <thead className="border-b border-line bg-paper-2 text-[14px] text-mute">
                                <tr>
                                    <th className="px-5 py-3 font-semibold">Karcis</th>
                                    <th className="px-3 py-3 font-semibold">Kategori (AI)</th>
                                    <th className="px-3 py-3 font-semibold">Urgensi</th>
                                    <th className="px-3 py-3 font-semibold">Status</th>
                                    <th className="px-3 py-3 font-semibold">Tanggal</th>
                                    <th className="px-5 py-3">
                                        <span className="sr-only">Aksi</span>
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {reports.data.map((report) => (
                                    <tr
                                        key={report.id}
                                        className="group cursor-pointer border-t border-line transition-colors first:border-0 hover:bg-accent-soft/40"
                                        onClick={() => router.visit(route('admin.reports.show', report.id))}
                                    >
                                        <td className="max-w-[420px] px-5 py-3.5">
                                            <p className="truncate font-bold">
                                                <span className="mr-2 font-mono text-accent-text">{ticket(report.id)}</span>
                                                {report.title}
                                            </p>
                                            <p className="text-[14px] text-mute">{report.user?.name}</p>
                                        </td>
                                        <td className="px-3 py-3.5">
                                            {report.ai_status === 'done' ? (
                                                <span className={cn(!report.category && 'text-mute')}>{report.category?.name ?? '—'}</span>
                                            ) : (
                                                <AiStatusBadge status={report.ai_status} />
                                            )}
                                        </td>
                                        <td className="px-3 py-3.5">
                                            <UrgencyBadge urgency={report.urgency} />
                                        </td>
                                        <td className="px-3 py-3.5">
                                            <StatusBadge status={report.status} />
                                        </td>
                                        <td className="px-3 py-3.5 font-mono text-[14px] whitespace-nowrap text-mute">{formatDate(report.created_at)}</td>
                                        <td className="px-5 py-3.5 text-right">
                                            <Link
                                                href={route('admin.reports.show', report.id)}
                                                className="inline-flex items-center font-semibold whitespace-nowrap text-accent-text"
                                                onClick={(e) => e.stopPropagation()}
                                            >
                                                Kelola <ChevronRight className="size-4" />
                                            </Link>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {/* Daftar HP & tablet */}
                    <ul className="space-y-3 lg:hidden">
                        {reports.data.map((report, i) => (
                            <ReportCard key={report.id} report={report} index={i} showReporter href={route('admin.reports.show', report.id)} />
                        ))}
                    </ul>

                    <Pagination links={reports.meta.links} className="mt-6" />
                </>
            )}
        </>
    );
}
