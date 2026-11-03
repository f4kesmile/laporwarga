import { AiStatusBadge, CategoryTag, PriorityScore, SlaBadge, StatusBadge, UrgencyBadge } from '@/components/badges';
import { ReportCard } from '@/components/report-parts';
import { Button } from '@/components/ui/button';
import { Checkbox, Input, Select } from '@/components/ui/field';
import { ListFooter, ListSkeleton, ResultsBar, SortColumn, type SortOption } from '@/components/ui/list-controls';
import { EmptyState, PageHeader } from '@/components/ui/misc';
import { useEnumLabels } from '@/lib/enums';
import { formatDate, ticket } from '@/lib/utils';
import type { Assignee, Category, Paginated, Report } from '@/types';
import { Table } from '@heroui/react';
import { Deferred, Head, Link, router } from '@inertiajs/react';
import { DownloadSimple, MagnifyingGlass, SlidersHorizontal, X } from '@phosphor-icons/react';
import { useEffect, useRef, useState } from 'react';

type Filters = { search?: string; category?: string; status?: string; urgency?: string; ai_status?: string; assignee?: string; overdue?: string; per_page?: string; sort?: string; dir?: string };

interface Props {
    reports?: Paginated<Report>;
    filters: Filters;
    categories: Category[];
    assignees: Assignee[];
}

const SORT_OPTIONS: SortOption[] = [
    { value: '', label: 'Prioritas tertinggi' },
    { value: 'tanggal:desc', label: 'Terbaru' },
    { value: 'tanggal:asc', label: 'Terlama' },
    { value: 'judul:asc', label: 'Judul A–Z' },
    { value: 'urgensi:desc', label: 'Urgensi tertinggi' },
    { value: 'status:asc', label: 'Status' },
];

function Results({
    reports,
    filters,
    sortValue,
    onSort,
    onPerPage,
}: {
    reports: Paginated<Report>;
    filters: Filters;
    sortValue: string;
    onSort: (value: string) => void;
    onPerPage: (value: number) => void;
}) {
    const sortDescriptor = filters.sort ? { column: filters.sort, direction: (filters.dir === 'asc' ? 'ascending' : 'descending') as 'ascending' | 'descending' } : undefined;

    return (
        <>
            <ResultsBar
                className="mb-4"
                total={reports.meta.total}
                noun="laporan"
                sort={sortValue}
                onSort={onSort}
                sortOptions={SORT_OPTIONS}
            />

            {reports.data.length === 0 ? (
                <EmptyState title="Tidak ada yang cocok" description="Tidak ada laporan yang cocok dengan filter. Coba longgarkan filternya." />
            ) : (
                <>
                    {/* Tabel desktop */}
                    <div className="hidden lg:block">
                        <Table>
                            <Table.ScrollContainer>
                                <Table.Content
                                    aria-label="Daftar laporan"
                                    sortDescriptor={sortDescriptor}
                                    onSortChange={(descriptor) => onSort(descriptor.column ? `${descriptor.column}:${descriptor.direction === 'ascending' ? 'asc' : 'desc'}` : '')}
                                    onRowAction={(key) => router.visit(route('admin.reports.show', Number(key)))}
                                >
                                    <Table.Header>
                                        <SortColumn id="judul" label="Laporan" isRowHeader />
                                        <Table.Column>Kategori (AI)</Table.Column>
                                        <SortColumn id="urgensi" label="Prioritas" />
                                        <SortColumn id="status" label="Status" />
                                        <SortColumn id="tanggal" label="Petugas & tanggal" />
                                    </Table.Header>
                                    <Table.Body>
                                        {reports.data.map((report) => (
                                            <Table.Row key={report.id} id={String(report.id)} className="cursor-pointer">
                                                <Table.Cell className="max-w-[300px]">
                                                    <p className="truncate font-bold">
                                                        <span className="mr-2 font-mono text-accent-text">{ticket(report.id)}</span>
                                                        {report.title}
                                                    </p>
                                                    <p className="text-[14px] text-mute">{report.user?.name}</p>
                                                </Table.Cell>
                                                <Table.Cell>
                                                    {report.ai_status === 'done' ? (
                                                        report.category ? <CategoryTag category={report.category} /> : <span className="text-mute">-</span>
                                                    ) : (
                                                        <AiStatusBadge status={report.ai_status} />
                                                    )}
                                                </Table.Cell>
                                                <Table.Cell>
                                                    <div className="flex flex-col gap-0.5">
                                                        <PriorityScore score={report.priority?.score} />
                                                        <UrgencyBadge urgency={report.urgency} />
                                                    </div>
                                                </Table.Cell>
                                                <Table.Cell>
                                                    <StatusBadge status={report.status} />
                                                </Table.Cell>
                                                <Table.Cell>
                                                    <p className="text-[14px] font-semibold">{report.assignee?.name ?? <span className="font-normal text-mute">Belum ditugaskan</span>}</p>
                                                    <div className="mt-1 flex flex-col items-start gap-1">
                                                        <SlaBadge sla={report.sla} />
                                                        <span className="font-mono text-[13px] whitespace-nowrap text-mute">{formatDate(report.created_at)}</span>
                                                    </div>
                                                </Table.Cell>
                                            </Table.Row>
                                        ))}
                                    </Table.Body>
                                </Table.Content>
                            </Table.ScrollContainer>
                        </Table>
                    </div>

                    {/* Daftar HP & tablet */}
                    <ul className="space-y-3 lg:hidden">
                        {reports.data.map((report, i) => (
                            <ReportCard key={report.id} report={report} index={i} showReporter href={route('admin.reports.show', report.id)} />
                        ))}
                    </ul>

                    <ListFooter from={reports.meta.from} to={reports.meta.to} total={reports.meta.total} noun="laporan" perPage={reports.meta.per_page} onPerPage={onPerPage} links={reports.meta.links} />
                </>
            )}
        </>
    );
}

export default function AdminReportsIndex({ reports, filters, categories, assignees }: Props) {
    const { enums } = useEnumLabels();
    const [search, setSearch] = useState(filters.search ?? '');
    const firstRender = useRef(true);
    const [showFilters, setShowFilters] = useState(() => Object.entries(filters).some(([key, value]) => ['category', 'status', 'urgency', 'ai_status', 'assignee', 'overdue'].includes(key) && Boolean(value)));
    const FILTER_KEYS = ['category', 'status', 'urgency', 'ai_status', 'assignee', 'overdue'] as const;
    const active = Boolean(filters.search) || FILTER_KEYS.some((key) => Boolean(filters[key]));
    const activeCount = FILTER_KEYS.filter((key) => Boolean(filters[key])).length;
    const sortValue = filters.sort ? `${filters.sort}:${filters.dir ?? 'desc'}` : '';
    const setSort = (value: string) => {
        const [sort = '', dir = ''] = value.split(':');
        apply({ sort, dir });
    };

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
        { key: 'assignee', label: 'Semua petugas', options: assignees.map((a) => ({ value: String(a.id), label: a.name })) },
        { key: 'ai_status', label: 'Semua status AI', options: enums.aiStatuses },
    ];

    return (
        <>
            <Head title="Semua laporan" />

            <PageHeader
                title="Semua laporan"
                description="Urut dari prioritas tertinggi."
                actions={
                    <a href={exportUrl} className="inline-flex h-11 items-center gap-2 rounded-xl bg-paper-2 px-4 text-[15px] font-semibold hover:bg-paper-3">
                        <DownloadSimple className="size-4" /> Ekspor CSV
                    </a>
                }
            />

            <div className="mt-6 space-y-3">
                <div className="flex flex-col gap-2.5 sm:flex-row">
                    <div className="relative flex-1">
                        <MagnifyingGlass aria-hidden className="pointer-events-none absolute top-1/2 left-4 z-10 size-4 -translate-y-1/2 text-mute" />
                        <Input
                            type="search"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Judul, lokasi, atau nama pelapor"
                            aria-label="Cari laporan"
                            className="rounded-full pl-11"
                        />
                    </div>
                    <div className="flex gap-2.5">
                        <Button
                            type="button"
                            variant="outline"
                            className="flex-1 sm:flex-none"
                            aria-expanded={showFilters}
                            aria-controls="panel-filter"
                            onClick={() => setShowFilters((v) => !v)}
                            icon={<SlidersHorizontal aria-hidden className="size-4" />}
                        >
                            Filter{activeCount ? ` (${activeCount})` : ''}
                        </Button>
                        {active && (
                            <Link
                                href={route('admin.reports.index')}
                                onClick={() => setSearch('')}
                                className="inline-flex h-11 items-center justify-center gap-1.5 rounded-full px-4 text-[15px] font-semibold text-accent-text hover:bg-accent-soft"
                            >
                                <X aria-hidden className="size-4" /> Reset
                            </Link>
                        )}
                    </div>
                </div>

                {showFilters && (
                    <div id="panel-filter" className="grid grid-cols-1 gap-2.5 rounded-3xl border border-line bg-surface p-3 sm:grid-cols-2 lg:grid-cols-3">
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
                        <div className="inline-flex h-12 items-center rounded-2xl border border-line-strong bg-surface px-4">
                            <Checkbox label="Terlambat saja" checked={Boolean(filters.overdue)} onChange={(e) => apply({ overdue: e.target.checked ? '1' : '' })} />
                        </div>
                    </div>
                )}
            </div>

            <div className="mt-6">
                <Deferred data="reports" fallback={<ListSkeleton />}>
                    {reports && (
                        <Results
                            reports={reports}
                            filters={filters}
                            sortValue={sortValue}
                            onSort={(value) => setSort(value)}
                            onPerPage={(value) => apply({ per_page: value === 10 ? '' : String(value) })}
                        />
                    )}
                </Deferred>
            </div>
        </>
    );
}
