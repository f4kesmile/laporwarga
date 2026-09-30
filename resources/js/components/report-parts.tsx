import { AiStatusBadge, CategoryTag, StatusBadge, StatusMark, UrgencyBadge } from '@/components/badges';
import { URGENCY_STYLE, useEnumLabels } from '@/lib/enums';
import { cn, formatDate, formatDateTime, ticket, timeAgo } from '@/lib/utils';
import type { Report, ReportStatus } from '@/types';
import { Link } from '@inertiajs/react';
import { ChevronRight, MapPin, Sparkles } from 'lucide-react';
import { motion } from 'motion/react';
import type { ReactNode } from 'react';

/** Sobekan karcis dalam daftar: kolom nomor, garis sobek, lalu isi laporan. */
export function ReportCard({ report, href, index = 0, showReporter }: { report: Report; href: string; index?: number; showReporter?: boolean }) {
    return (
        <motion.li initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: Math.min(index, 8) * 0.03, ease: [0.16, 1, 0.3, 1] }}>
            <Link
                href={href}
                prefetch
                className="ticket group grid grid-cols-1 transition-shadow hover:shadow-lift sm:grid-cols-[132px_1fr]"
            >
                <div className="mx-4 flex items-center justify-between gap-3 border-b-2 border-dotted border-line-strong pt-3.5 pb-2.5 sm:mx-0 sm:flex-col sm:items-start sm:justify-center sm:border-r-2 sm:border-b-0 sm:px-4 sm:py-4">
                    <span className="font-mono text-[18px] font-bold text-ink">{ticket(report.id)}</span>
                    <time dateTime={report.created_at} className="text-[13px] text-mute">
                        {formatDate(report.created_at)}
                    </time>
                </div>
                <div className="flex items-center gap-3 px-4 pt-3 pb-4 sm:py-4">
                    <div className="min-w-0 flex-1 space-y-2">
                        <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
                            <h3 className="text-[18px] leading-snug font-bold">{report.title}</h3>
                            <StatusBadge status={report.status} />
                        </div>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[14px] text-mute">
                            <CategoryTag name={report.category?.name ?? (report.ai_status === 'pending' ? 'Sedang dianalisis…' : null)} />
                            <UrgencyBadge urgency={report.urgency} />
                            {showReporter && report.user && <span className="text-ink-2">{report.user.name}</span>}
                            {report.location && (
                                <span className="inline-flex items-center gap-1">
                                    <MapPin className="size-3.5" /> {report.location}
                                </span>
                            )}
                        </div>
                    </div>
                    <ChevronRight className="size-5 shrink-0 text-line-strong transition-transform group-hover:translate-x-0.5 group-hover:text-mute" />
                </div>
            </Link>
        </motion.li>
    );
}

const FLOW: ReportStatus[] = ['menunggu', 'diproses', 'selesai'];

/** Rel status tiga stasiun dengan penanda "Sekarang" yang bergerak ke posisi laporan. */
export function StatusRail({ status }: { status: ReportStatus }) {
    const labels = useEnumLabels();
    const rejected = status === 'ditolak';
    const current = rejected ? 0 : FLOW.indexOf(status);
    const position = `${(current / (FLOW.length - 1)) * 100}%`;

    return (
        <div aria-label={`Status laporan: ${labels.status(status)}`} role="img" className="px-3">
            <div className="relative h-14">
                {/* rel */}
                <div className="absolute top-9 right-0 left-0 h-1 rounded-full bg-line" />
                <motion.div
                    className={cn('absolute top-9 left-0 h-1 rounded-full', rejected ? 'bg-signal' : 'bg-accent')}
                    initial={{ width: 0 }}
                    animate={{ width: rejected ? '0%' : position }}
                    transition={{ duration: 0.8, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
                />
                {/* stasiun */}
                {FLOW.map((step, i) => (
                    <span
                        key={step}
                        className={cn(
                            'absolute top-[30px] size-4 -translate-x-1/2 rounded-full border-[3px] bg-surface',
                            !rejected && i <= current ? 'border-accent' : 'border-line-strong',
                            !rejected && i < current && 'bg-accent',
                        )}
                        style={{ left: `${(i / (FLOW.length - 1)) * 100}%` }}
                    />
                ))}
                {/* penanda "Sekarang" */}
                <motion.span
                    className={cn(
                        'absolute top-0 rounded-md px-2 py-0.5 text-[12px] font-bold whitespace-nowrap',
                        rejected ? 'bg-signal-soft text-signal' : 'bg-accent text-accent-ink',
                    )}
                    // Penanda tidak boleh keluar dari tepi: rata kiri di stasiun pertama, rata kanan di terakhir
                    initial={{ left: '0%', x: '0%' }}
                    animate={{ left: position, x: current === 0 ? '0%' : current === FLOW.length - 1 ? '-100%' : '-50%' }}
                    transition={{ duration: 0.8, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
                >
                    {rejected ? 'Ditolak' : 'Sekarang'}
                </motion.span>
            </div>
            <div className="mt-1 grid grid-cols-3 text-[14px] font-semibold">
                {FLOW.map((step, i) => (
                    <span key={step} className={cn(i === 0 ? 'text-left' : i === 1 ? 'text-center' : 'text-right', !rejected && i <= current ? 'text-ink' : 'text-mute')}>
                        {labels.status(step)}
                    </span>
                ))}
            </div>
        </div>
    );
}

/** Dipertahankan untuk kompatibilitas: kini memakai rel status. */
export const StatusStepper = StatusRail;

/** Riwayat perubahan status beserta waktunya. */
export function StatusTimeline({ report }: { report: Report }) {
    const labels = useEnumLabels();
    const items = [...(report.histories ?? [])].reverse();

    return (
        <ol className="space-y-4">
            {items.map((history, i) => (
                <li key={history.id} className="flex gap-3">
                    <span className="flex flex-col items-center">
                        <StatusMark status={history.to} className={cn('mt-0.5', i > 0 && 'opacity-60')} />
                        {i < items.length - 1 && <span className="mt-1 w-0 flex-1 border-l-2 border-dotted border-line-strong" />}
                    </span>
                    <div className="pb-1">
                        <p className="text-[15px] font-semibold">{history.from ? `${labels.status(history.from)} → ${labels.status(history.to)}` : 'Karcis diambil'}</p>
                        <p className="mt-0.5 text-[14px] text-mute">
                            {formatDateTime(history.created_at)}
                            {history.actor && history.from && ` · ${history.actor}`}
                        </p>
                    </div>
                </li>
            ))}
        </ol>
    );
}

/** Hasil pemilahan AI. */
export function AiPanel({ report, action }: { report: Report; action?: ReactNode }) {
    return (
        <section className="ticket p-5">
            <div className="flex items-center justify-between gap-3">
                <h2 className="flex items-center gap-2 text-[16px] font-bold">
                    <Sparkles className="size-5 text-accent-text" /> Dipilah oleh AI
                </h2>
                {action}
            </div>

            {report.ai_status === 'done' ? (
                <div className="mt-4 space-y-3">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                        <CategoryTag name={report.category?.name} />
                        <UrgencyBadge urgency={report.urgency} prefix />
                    </div>
                    <blockquote className="border-l-0 text-[18px] leading-snug font-semibold text-ink">“{report.ai_summary}”</blockquote>
                    {report.ai_analyzed_at && <p className="text-[14px] text-mute">Dianalisis {timeAgo(report.ai_analyzed_at)}</p>}
                </div>
            ) : report.ai_status === 'pending' ? (
                <div className="mt-4 space-y-3" aria-live="polite">
                    <p className="text-[15px] text-mute">AI sedang membaca laporan dan menentukan kategori serta urgensinya…</p>
                    <div className="space-y-2">
                        {[82, 64, 40].map((w) => (
                            <div key={w} className="h-3 animate-pulse rounded-full bg-paper-2" style={{ width: `${w}%` }} />
                        ))}
                    </div>
                </div>
            ) : (
                <div className="mt-4 space-y-2">
                    <AiStatusBadge status="failed" />
                    <p className="text-[15px] leading-relaxed text-mute">Laporan belum berhasil dianalisis otomatis. Laporan tetap tersimpan dan petugas akan memeriksanya secara manual.</p>
                </div>
            )}
        </section>
    );
}

export function urgencyTone(report: Report) {
    return URGENCY_STYLE[report.urgency ?? 'none'];
}
