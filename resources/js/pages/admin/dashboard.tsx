import { StatusMark, UrgencyBadge } from '@/components/badges';
import { BarList, DataTable, TrendChart } from '@/components/charts';
import { ButtonLink } from '@/components/ui/button';
import { PageHeader, Skeleton } from '@/components/ui/misc';
import { STATUS_STYLE, useEnumLabels } from '@/lib/enums';
import { cn, formatNumber, ticket, timeAgo } from '@/lib/utils';
import type { Report, ReportStatus, SharedData, Urgency } from '@/types';
import { Deferred, Head, Link, usePage } from '@inertiajs/react';
import { ChevronRight, Download } from 'lucide-react';
import type { ReactNode } from 'react';

interface Props {
    stats: {
        total: number;
        by_status: Partial<Record<ReportStatus, number>>;
        ai_failed: number;
        urgent_open: number;
        avg_resolution_hours: number | null;
        this_week: number;
    };
    urgentQueue: Report[];
    activity: { id: number; report_id: number; report_title: string | null; from: ReportStatus | null; to: ReportStatus; actor: string | null; created_at: string }[];
    byCategory?: { name: string; total: number }[];
    byUrgency?: { urgency: Urgency | 'none'; total: number }[];
    trend?: { date: string; masuk: number; selesai: number }[];
}

const STATUS_ORDER: ReportStatus[] = ['menunggu', 'diproses', 'selesai', 'ditolak'];
const STATUS_BAR: Record<ReportStatus, string> = { menunggu: 'bg-mute', diproses: 'bg-accent', selesai: 'bg-moss', ditolak: 'bg-signal' };
/* Urgensi = kedekatan & kecerahan: baris pertama paling terang, sisanya meredup */
const ROW_EMPHASIS = ['opacity-100', 'opacity-90', 'opacity-75', 'opacity-65', 'opacity-55'];

function Panel({ title, action, children, className }: { title: string; action?: ReactNode; children: ReactNode; className?: string }) {
    return (
        <section className={cn('border-t border-line-strong pt-5', className)}>
            <header className="mb-5 flex items-center justify-between gap-4">
                <h2 className="text-[18px] font-bold">{title}</h2>
                {action}
            </header>
            {children}
        </section>
    );
}

function ChartSkeleton({ rows = 5 }: { rows?: number }) {
    return (
        <div className="space-y-4">
            {Array.from({ length: rows }).map((_, i) => (
                <div key={i} className="space-y-1.5">
                    <Skeleton className="h-3.5 w-1/3" />
                    <Skeleton className="h-2.5" />
                </div>
            ))}
        </div>
    );
}

function formatDuration(hours: number | null) {
    if (hours === null) return '—';
    return hours >= 48 ? `${Math.round(hours / 24)} hari` : `${Math.round(hours)} jam`;
}

export default function AdminDashboard({ stats, urgentQueue, activity, byCategory, byUrgency, trend }: Props) {
    const { auth } = usePage<SharedData>().props;
    const labels = useEnumLabels();
    const s = stats.by_status;
    const [next, ...queue] = urgentQueue;

    return (
        <>
            <Head title="Papan panggilan" />

            <PageHeader
                title="Papan panggilan"
                description={`Halo, ${auth.user?.name.split(' ')[0]}. ${formatNumber(stats.this_week)} laporan masuk minggu ini; yang paling mendesak dipanggil lebih dulu.`}
                actions={
                    <>
                        <a href={route('admin.reports.export')} className="inline-flex h-11 items-center gap-2 rounded-xl bg-paper-2 px-4 text-[15px] font-semibold hover:bg-paper-3">
                            <Download className="size-4" /> Ekspor CSV
                        </a>
                        <ButtonLink href={route('admin.reports.index')} arrow>
                            Semua laporan
                        </ButtonLink>
                    </>
                }
            />

            {/* Papan panggilan antrean */}
            <section aria-label="Antrean berikutnya" className="mt-6 overflow-hidden rounded-[18px] bg-board text-board-ink shadow-lift">
                {next ? (
                    <Link href={route('admin.reports.show', next.id)} className="group block px-5 pt-6 pb-5 sm:px-8 sm:pt-8">
                        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 text-[14px] font-semibold text-board-mute">
                            <span>Dipanggil berikutnya · menunggu sejak {timeAgo(next.created_at)}</span>
                            <span className="hidden items-center gap-1 group-hover:text-board-ink sm:inline-flex">
                                Panggil & tindak lanjuti <ChevronRight className="size-4" />
                            </span>
                        </div>
                        <p className="mt-2 font-mono text-[56px] leading-none font-bold tracking-[-0.02em] text-board-lit sm:text-[72px]">{ticket(next.id)}</p>
                        <p className="mt-3 text-[20px] leading-snug font-bold sm:text-[24px]">{next.title}</p>
                        <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[15px] text-board-mute">
                            <UrgencyBadge urgency={next.urgency} prefix className="text-board-ink" />
                            <span>{next.category?.name ?? 'Belum berkategori'}</span>
                            <span>{next.user?.name}</span>
                        </p>
                        <span className="mt-4 inline-flex items-center gap-1 text-[15px] font-semibold text-board-ink sm:hidden">
                            Panggil & tindak lanjuti <ChevronRight className="size-4" />
                        </span>
                    </Link>
                ) : (
                    <p className="px-6 py-10 text-[18px] font-semibold">Antrean kosong. Semua laporan sudah dipanggil.</p>
                )}
                {queue.length > 0 && (
                    <ol className="border-t border-board-line">
                        {queue.map((report, i) => (
                            <li key={report.id} className={cn('border-b border-board-line last:border-0', ROW_EMPHASIS[i + 1])}>
                                <Link
                                    href={route('admin.reports.show', report.id)}
                                    className="grid grid-cols-[84px_1fr] items-start gap-x-3 gap-y-1 px-5 py-3.5 transition-colors hover:bg-white/5 sm:grid-cols-[110px_1fr_auto_auto] sm:items-center sm:px-8"
                                >
                                    <span className="font-mono text-[18px] font-bold text-board-lit">{ticket(report.id)}</span>
                                    <span className="min-w-0 text-[16px] leading-snug font-semibold">{report.title}</span>
                                    <UrgencyBadge urgency={report.urgency} className="text-board-ink max-sm:col-start-2" />
                                    <span className="inline-flex items-center gap-1.5 text-[14px] text-board-mute max-sm:hidden">
                                        <StatusMark status={report.status} className="text-board-mute" /> {labels.status(report.status)}
                                    </span>
                                </Link>
                            </li>
                        ))}
                    </ol>
                )}
            </section>

            {/* Komposisi status: satu bar, bukan deretan kotak angka */}
            <section aria-label="Komposisi status" className="mt-8 border-t border-line-strong pt-5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h2 className="text-[18px] font-bold">
                        <span className="font-mono">{formatNumber(stats.total)}</span> karcis tercatat
                    </h2>
                    <p className="text-[15px] text-mute">
                        Rata-rata selesai dalam <strong className="text-ink">{formatDuration(stats.avg_resolution_hours)}</strong>
                    </p>
                </div>
                <div className="mt-4 flex h-3 gap-1 overflow-hidden rounded-full" role="img" aria-label="Proporsi laporan per status">
                    {STATUS_ORDER.map((status) =>
                        (s[status] ?? 0) > 0 ? <span key={status} className={STATUS_BAR[status]} style={{ flexGrow: s[status] }} /> : null,
                    )}
                </div>
                <ul className="mt-4 grid grid-cols-2 gap-x-6 gap-y-2 sm:grid-cols-4">
                    {STATUS_ORDER.map((status) => (
                        <li key={status}>
                            <Link href={route('admin.reports.index', { status })} className="flex items-center gap-2 text-[15px] hover:underline">
                                <StatusMark status={status} />
                                <span className={cn('font-semibold', STATUS_STYLE[status].text)}>{labels.status(status)}</span>
                                <span className="ml-auto font-mono font-bold sm:ml-0">{s[status] ?? 0}</span>
                            </Link>
                        </li>
                    ))}
                </ul>
                <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2 border-t border-line pt-4 text-[15px]">
                    <Link href={route('admin.reports.index', { urgency: 'tinggi' })} className="font-semibold text-signal hover:underline">
                        {stats.urgent_open} urgensi tinggi belum selesai
                    </Link>
                    <Link href={route('admin.reports.index', { ai_status: 'failed' })} className="font-semibold text-ink-2 hover:underline">
                        {stats.ai_failed} gagal dianalisis AI — perlu analisis ulang
                    </Link>
                </div>
            </section>

            <div className="mt-10 grid gap-x-10 gap-y-10 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
                <Panel title="Tren 30 hari terakhir">
                    <Deferred data="trend" fallback={<Skeleton className="h-72" />}>
                        {trend && <TrendChart data={trend} />}
                    </Deferred>
                </Panel>

                <Panel title="Per kategori">
                    <Deferred data="byCategory" fallback={<ChartSkeleton rows={6} />}>
                        {byCategory && (
                            <>
                                <BarList items={byCategory.map((c) => ({ key: c.name, label: c.name, value: c.total }))} />
                                <DataTable caption="Laporan per kategori" head={['Kategori', 'Jumlah']} rows={byCategory.map((c) => [c.name, c.total])} />
                            </>
                        )}
                    </Deferred>
                </Panel>

                <Panel title="Aktivitas terbaru">
                    <ol className="space-y-4">
                        {activity.map((item) => (
                            <li key={item.id} className="flex gap-3">
                                <StatusMark status={item.to} className="mt-1" />
                                <span className="min-w-0 flex-1">
                                    <Link href={route('admin.reports.show', item.report_id)} className="text-[15px] font-semibold hover:text-accent-text hover:underline">
                                        <span className="font-mono">{ticket(item.report_id)}</span> · {item.report_title}
                                    </Link>
                                    <span className="block text-[14px] text-mute">
                                        {item.from ? `${labels.status(item.from)} → ${labels.status(item.to)}` : 'Karcis baru diambil'}
                                        {item.actor && item.from ? ` oleh ${item.actor}` : ''} · {timeAgo(item.created_at)}
                                    </span>
                                </span>
                            </li>
                        ))}
                    </ol>
                </Panel>

                <Panel title="Sebaran urgensi">
                    <Deferred data="byUrgency" fallback={<ChartSkeleton rows={4} />}>
                        {byUrgency && (
                            <BarList
                                items={byUrgency.map((u) => ({
                                    key: u.urgency,
                                    label: u.urgency === 'none' ? 'Belum dianalisis' : labels.urgency(u.urgency),
                                    value: u.total,
                                    urgency: u.urgency,
                                    barClass: u.urgency === 'tinggi' ? 'bg-signal' : 'bg-ink-2',
                                }))}
                                renderLabel={(item) => <UrgencyBadge urgency={item.urgency === 'none' ? null : (item.urgency ?? null)} />}
                            />
                        )}
                    </Deferred>
                </Panel>
            </div>
        </>
    );
}
