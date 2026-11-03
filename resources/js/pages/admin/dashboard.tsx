import { SlaBadge, StatusMark, UrgencyBadge } from '@/components/badges';
import { BarList, DataTable, TrendChart } from '@/components/charts';
import { BlurFade } from '@/components/magicui/blur-fade';
import { BorderBeam } from '@/components/magicui/border-beam';
import { NumberTicker } from '@/components/magicui/number-ticker';
import { ButtonLink } from '@/components/ui/button';
import { PageHeader, Skeleton } from '@/components/ui/misc';
import { STATUS_STYLE, useEnumLabels } from '@/lib/enums';
import { cn, formatNumber, ticket, timeAgo } from '@/lib/utils';
import type { MapCell, Report, ReportStatus, SharedData, Urgency } from '@/types';
import { Deferred, Head, Link, usePage } from '@inertiajs/react';
import { CaretRight, DownloadSimple, MapTrifold as MapIcon, MapPin, Timer, Tray, UserPlus, Warning, type Icon } from '@phosphor-icons/react';
import type { ReactNode } from 'react';

interface Props {
    stats: {
        total: number;
        by_status: Partial<Record<ReportStatus, number>>;
        ai_failed: number;
        urgent_open: number;
        unassigned: number;
        overdue: number;
        awaiting_confirmation: number;
        avg_resolution_hours: number | null;
        this_week: number;
    };
    urgentQueue: Report[];
    slaQueue: Report[];
    hotspots: MapCell[];
    activity: { id: number; report_id: number; report_title: string | null; from: ReportStatus | null; to: ReportStatus; actor: string | null; created_at: string }[];
    byCategory?: { name: string; total: number }[];
    byUrgency?: { urgency: Urgency | 'none'; total: number }[];
    trend?: { date: string; masuk: number; selesai: number }[];
}

const STATUS_ORDER: ReportStatus[] = ['menunggu', 'diproses', 'selesai', 'ditolak'];
const STATUS_BAR: Record<ReportStatus, string> = { menunggu: 'bg-sun', diproses: 'bg-azure', selesai: 'bg-moss', ditolak: 'bg-signal' };
/* Urgensi = kedekatan & kecerahan: baris pertama paling terang, sisanya meredup */
const ROW_EMPHASIS = ['opacity-100', 'opacity-90', 'opacity-75', 'opacity-65', 'opacity-55'];

function Panel({ title, action, children, className }: { title: string; action?: ReactNode; children: ReactNode; className?: string }) {
    return (
        <BlurFade inView className={className}>
            <section className="h-full rounded-3xl border border-line bg-surface p-5 sm:p-6">
                <header className="mb-5 flex items-center justify-between gap-4">
                    <h2 className="text-[17px] font-semibold">{title}</h2>
                    {action}
                </header>
                {children}
            </section>
        </BlurFade>
    );
}

const STAT_TONE = {
    azure: 'bg-azure-soft text-azure-text',
    coral: 'bg-coral-soft text-coral-text',
    sun: 'bg-sun-soft text-sun-text',
    mint: 'bg-mint-soft text-mint-text',
} as const;

function StatCard({ href, icon: StatIcon, tone, value, label, hint, index }: { href: string; icon: Icon; tone: keyof typeof STAT_TONE; value: number; label: string; hint: string; index: number }) {
    return (
        <BlurFade delay={0.06 * index} inView>
        <Link href={href} className="group flex h-full flex-col rounded-3xl border border-line bg-surface p-4 sm:p-5 transition-colors hover:border-line-strong hover:bg-paper-2">
            <span className="flex items-center justify-between gap-3">
                <span className={cn('grid size-10 shrink-0 place-items-center rounded-2xl', STAT_TONE[tone])}>
                    <StatIcon aria-hidden weight="duotone" className="size-5" />
                </span>
                <span className="font-mono text-[26px] leading-none font-semibold tracking-[-0.02em] sm:text-[32px]">
                    <NumberTicker value={value} />
                </span>
            </span>
            <span className="mt-3 block text-[14px] leading-snug font-semibold sm:mt-4 sm:text-[15px]">{label}</span>
            <span className="block text-[13px] text-mute">{hint}</span>
        </Link>
        </BlurFade>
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
    if (hours === null) return '-';
    return hours >= 48 ? `${Math.round(hours / 24)} hari` : `${Math.round(hours)} jam`;
}

export default function AdminDashboard({ stats, urgentQueue, slaQueue, hotspots, activity, byCategory, byUrgency, trend }: Props) {
    const { auth } = usePage<SharedData>().props;
    const labels = useEnumLabels();
    const s = stats.by_status;
    const [next, ...queue] = urgentQueue;

    return (
        <>
            <Head title="Papan panggilan" />

            <PageHeader
                title="Papan panggilan"
                description={`Halo, ${auth.user?.name.split(' ')[0]}. ${formatNumber(stats.this_week)} laporan masuk minggu ini.`}
                actions={
                    <>
                        <a href={route('admin.reports.export')} className="inline-flex h-11 items-center gap-2 rounded-xl bg-paper-2 px-4 text-[15px] font-semibold hover:bg-paper-3">
                            <DownloadSimple className="size-4" /> Ekspor CSV
                        </a>
                        <ButtonLink href={route('admin.reports.index')} arrow>
                            Semua laporan
                        </ButtonLink>
                    </>
                }
            />

            <section aria-label="Ringkasan" className="mt-8 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
                <StatCard href={route('admin.reports.index')} index={0} icon={Tray} tone="azure" value={stats.this_week} label="Masuk minggu ini" hint="7 hari terakhir" />
                <StatCard href={route('admin.reports.index', { urgency: 'tinggi' })} index={1} icon={Warning} tone="coral" value={stats.urgent_open} label="Mendesak, belum selesai" hint="Prioritas tinggi" />
                <StatCard href={route('admin.reports.index', { status: 'menunggu' })} index={2} icon={UserPlus} tone="sun" value={stats.unassigned} label="Belum ditugaskan" hint="Menunggu petugas" />
                <StatCard href={route('admin.reports.index', { overdue: 1 })} index={3} icon={Timer} tone="mint" value={stats.overdue} label="Lewat batas waktu" hint="Perlu eskalasi" />
            </section>

            {/* Papan panggilan antrean */}
            <section aria-label="Antrean berikutnya" className="relative mt-4 overflow-hidden rounded-3xl border border-line bg-surface">
                {next && <BorderBeam size={140} duration={9} borderWidth={2} colorFrom="#c4533c" colorTo="#d8a22f" />}
                {next ? (
                    <Link href={route('admin.reports.show', next.id)} className="group block px-5 pt-6 pb-5 sm:px-8 sm:pt-8">
                        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 text-[14px] font-semibold text-mute">
                            <span>Dipanggil berikutnya · menunggu sejak {timeAgo(next.created_at)}</span>
                            <span className="hidden items-center gap-1 text-accent-text group-hover:underline sm:inline-flex">
                                Panggil & tindak lanjuti <CaretRight className="size-4" />
                            </span>
                        </div>
                        <p className="mt-2 font-mono text-[48px] leading-none font-semibold tracking-[-0.02em] text-ink sm:text-[64px]">{ticket(next.id)}</p>
                        <p className="mt-3 text-[20px] leading-snug font-bold sm:text-[24px]">{next.title}</p>
                        <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[15px] text-mute">
                            <UrgencyBadge urgency={next.urgency} prefix />
                            <span>{next.category?.name ?? 'Belum berkategori'}</span>
                            <span>{next.user?.name}</span>
                        </p>
                        <span className="mt-4 inline-flex items-center gap-1 text-[15px] font-semibold text-accent-text sm:hidden">
                            Panggil & tindak lanjuti <CaretRight className="size-4" />
                        </span>
                    </Link>
                ) : (
                    <p className="px-6 py-10 text-[18px] font-semibold">Antrean kosong. Semua laporan sudah dipanggil.</p>
                )}
                {queue.length > 0 && (
                    <ol className="border-t border-line">
                        {queue.map((report, i) => (
                            <li key={report.id} className={cn('border-b border-line last:border-0', ROW_EMPHASIS[i + 1])}>
                                <Link
                                    href={route('admin.reports.show', report.id)}
                                    className="grid grid-cols-[84px_1fr] items-start gap-x-3 gap-y-1 px-5 py-3.5 transition-colors hover:bg-paper-2 sm:grid-cols-[110px_1fr_auto_auto] sm:items-center sm:px-8"
                                >
                                    <span className="font-mono text-[17px] font-semibold text-ink-2">{ticket(report.id)}</span>
                                    <span className="min-w-0 text-[16px] leading-snug font-semibold">{report.title}</span>
                                    <UrgencyBadge urgency={report.urgency} className="max-sm:col-start-2" />
                                    <span className="inline-flex items-center gap-1.5 text-[14px] text-mute max-sm:hidden">
                                        <StatusMark status={report.status} className="text-mute" /> {labels.status(report.status)}
                                    </span>
                                </Link>
                            </li>
                        ))}
                    </ol>
                )}
            </section>

            {/* Komposisi status dalam satu bar */}
            <section aria-label="Komposisi status" className="mt-4 rounded-3xl border border-line bg-surface p-5 sm:p-6">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h2 className="text-[17px] font-semibold">
                        <span className="font-mono">{formatNumber(stats.total)}</span> laporan tercatat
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
                    {stats.awaiting_confirmation > 0 && (
                        <span className="font-semibold text-accent-text">{stats.awaiting_confirmation} menunggu konfirmasi warga</span>
                    )}
                    <Link href={route('admin.reports.index', { ai_status: 'failed' })} className="font-semibold text-ink-2 hover:underline">
                        {stats.ai_failed} gagal dianalisis AI - perlu analisis ulang
                    </Link>
                </div>
            </section>

            <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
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

                <Panel
                    title="Titik paling sering bermasalah"
                    action={
                        <Link href={route('admin.map')} className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-accent-text hover:underline">
                            <MapIcon className="size-4" /> Buka peta
                        </Link>
                    }
                >
                    {hotspots.length > 0 ? (
                        <ol className="space-y-3">
                            {hotspots.map((cell, i) => (
                                <li key={`${cell.lat}:${cell.lng}`} className="flex items-center gap-3">
                                    <span className="grid size-8 shrink-0 place-items-center rounded-full bg-paper-2 font-mono text-[14px] font-bold">{i + 1}</span>
                                    <span className="min-w-0 flex-1">
                                        <span className="flex items-center gap-1.5 text-[15px] font-semibold">
                                            <MapPin className="size-4 shrink-0 text-mute" />
                                            <span className="truncate">{cell.label ?? `Sekitar ${cell.lat.toFixed(4)}, ${cell.lng.toFixed(4)}`}</span>
                                        </span>
                                        <span className="block text-[14px] text-mute">
                                            {cell.category ?? 'Beragam kategori'} · {cell.open} terbuka, {cell.resolved} selesai
                                        </span>
                                    </span>
                                    <span className="font-mono text-[20px] font-bold">{cell.total}</span>
                                </li>
                            ))}
                        </ol>
                    ) : (
                        <p className="text-[15px] text-mute">Belum ada laporan bertitik lokasi dalam 90 hari terakhir.</p>
                    )}
                </Panel>

                <Panel title="Mendekati batas waktu">
                    {slaQueue.length > 0 ? (
                        <ul className="space-y-3">
                            {slaQueue.map((report) => (
                                <li key={report.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                                    <Link href={route('admin.reports.show', report.id)} className="min-w-0 text-[15px] font-semibold hover:text-accent-text hover:underline">
                                        <span className="font-mono">{ticket(report.id)}</span> · {report.title}
                                    </Link>
                                    <span className="flex items-center gap-3">
                                        <span className="text-[14px] text-mute">{report.assignee?.name}</span>
                                        <SlaBadge sla={report.sla} />
                                    </span>
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <p className="text-[15px] text-mute">Belum ada laporan yang sedang ditangani petugas.</p>
                    )}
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
                                        {item.from ? `${labels.status(item.from)} → ${labels.status(item.to)}` : 'Laporan baru masuk'}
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
