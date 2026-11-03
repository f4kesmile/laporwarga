import { STATUS_STYLE, URGENCY_STYLE, categoryTone, useEnumLabels } from '@/lib/enums';
import { cn, formatDateTime } from '@/lib/utils';
import type { AiStatus, Category, ReportStatus, SlaInfo, Urgency } from '@/types';
import { Clock, Sparkle, Warning } from '@phosphor-icons/react';
import { Chip } from '@heroui/react';
import { motion } from 'motion/react';

/**
 * Tanda status berbentuk (bukan sekadar warna):
 * cincin = menunggu, setengah = diproses, penuh bercentang = selesai, silang = ditolak.
 */
export function StatusMark({ status, className }: { status: ReportStatus; className?: string }) {
    return (
        <svg viewBox="0 0 16 16" aria-hidden className={cn('size-4 shrink-0', STATUS_STYLE[status].text, className)}>
            <circle cx="8" cy="8" r="6.25" fill="none" stroke="currentColor" strokeWidth="1.75" />
            {status === 'diproses' && <path d="M8 1.75a6.25 6.25 0 0 1 0 12.5Z" fill="currentColor" />}
            {status === 'selesai' && (
                <>
                    <circle cx="8" cy="8" r="6.25" fill="currentColor" />
                    <path d="m5.2 8.2 1.9 1.9 3.8-4" fill="none" stroke="var(--c-surface)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                </>
            )}
            {status === 'ditolak' && <path d="m5.6 5.6 4.8 4.8m0-4.8-4.8 4.8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />}
        </svg>
    );
}

export function StatusBadge({ status, className }: { status: ReportStatus; className?: string }) {
    const labels = useEnumLabels();

    return (
        <span className={cn('inline-flex items-center gap-1.5 text-[14px] font-semibold whitespace-nowrap', STATUS_STYLE[status].text, className)}>
            <StatusMark status={status} />
            {labels.status(status)}
        </span>
    );
}

/** Cap stempel - status yang "dicap" pada karcis. */
export function Stamp({ status, className, animate = true }: { status: ReportStatus; className?: string; animate?: boolean }) {
    const labels = useEnumLabels();
    const tone = STATUS_STYLE[status].text;

    return (
        <motion.span
            initial={animate ? { scale: 1.5, opacity: 0, rotate: -10 } : false}
            animate={{ scale: 1, opacity: 1, rotate: -4 }}
            transition={{ type: 'spring', stiffness: 420, damping: 20, delay: 0.2 }}
            className={cn(
                'inline-flex items-center gap-1.5 rounded-full border border-current px-3 py-1 font-mono text-[12px] font-bold tracking-[0.1em] uppercase',
                tone,
                className,
            )}
        >
            <StatusMark status={status} className="size-3.5" />
            {labels.status(status)}
        </motion.span>
    );
}

/** Urgensi: tiga batang sinyal + teks. */
export function UrgencyBadge({ urgency, prefix, className }: { urgency: Urgency | null; prefix?: boolean; className?: string }) {
    const labels = useEnumLabels();
    const style = URGENCY_STYLE[urgency ?? 'none'];

    return (
        <span className={cn('inline-flex items-center gap-1.5 text-[14px] font-semibold whitespace-nowrap', style.text, className)}>
            <span aria-hidden className="flex items-end gap-[2px]">
                {[1, 2, 3].map((bar) => (
                    <span key={bar} className={cn('w-[3px] rounded-full', bar <= style.level ? 'bg-current' : 'bg-current/25')} style={{ height: 4 + bar * 3 }} />
                ))}
            </span>
            {urgency ? `${prefix ? 'Urgensi ' : ''}${labels.urgency(urgency).toLowerCase()}` : 'Belum dianalisis'}
        </span>
    );
}

/** Label kategori: berwarna sesuai kategori, dengan titik kecil sebagai penanda. */
export function CategoryTag({ name, category, className }: { name?: string | null; category?: Partial<Category> | null; className?: string }) {
    const tone = category ? categoryTone(category) : null;
    const label = name ?? category?.name ?? 'Belum berkategori';

    return (
        <Chip size="sm" variant="soft" className={cn('gap-1.5 rounded-full text-[13px] font-semibold whitespace-nowrap', tone ? cn(tone.soft, 'text-ink') : 'bg-paper-2 text-ink-2', className)}>
            {tone && <span aria-hidden className={cn('size-2 rounded-full', tone.dot)} />}
            <Chip.Label>{label}</Chip.Label>
        </Chip>
    );
}

/** Batas waktu penanganan: sisa jam atau keterlambatan, dengan ikon yang berbeda per keadaan. */
export function SlaBadge({ sla, className }: { sla: SlaInfo | null; className?: string }) {
    if (!sla || sla.state === 'done') return null;

    const hours = Math.round((new Date(sla.due_at).getTime() - Date.now()) / 3_600_000);
    const overdue = sla.state === 'overdue';
    const label = overdue
        ? `Terlambat ${Math.abs(hours) < 24 ? `${Math.max(1, Math.abs(hours))} jam` : `${Math.round(Math.abs(hours) / 24)} hari`}`
        : hours < 24
          ? `Sisa ${Math.max(1, hours)} jam`
          : `Sisa ${Math.round(hours / 24)} hari`;

    return (
        <Chip
            size="sm"
            variant="soft"
            title={`Batas: ${formatDateTime(sla.due_at)}`}
            className={cn(
                'gap-1.5 rounded-md text-[14px] font-semibold whitespace-nowrap',
                overdue ? 'bg-signal-soft text-signal' : sla.state === 'warning' ? 'bg-sun-soft text-sun-text' : 'bg-paper-2 text-ink-2',
                className,
            )}
        >
            {overdue ? <Warning aria-hidden className="size-3.5" /> : <Clock aria-hidden className="size-3.5" />}
            <Chip.Label>{label}</Chip.Label>
        </Chip>
    );
}

/** Skor prioritas 0-100 dalam angka mono, supaya petugas bisa membandingkan sekilas. */
export function PriorityScore({ score, className }: { score: number | null | undefined; className?: string }) {
    if (score === null || score === undefined) return null;

    const tone = score >= 50 ? 'text-signal' : score >= 22 ? 'text-ochre' : 'text-teal-text';

    return (
        <span title="Skor prioritas (0-100)" className={cn('inline-flex items-baseline gap-0.5 font-mono font-bold', tone, className)}>
            <span className="text-[18px] leading-none">{score}</span>
            <span className="text-[12px] text-mute">/100</span>
        </span>
    );
}

export function AiStatusBadge({ status }: { status: AiStatus }) {
    const labels = useEnumLabels();

    return (
        <span
            className={cn(
                'inline-flex items-center gap-1.5 text-[14px] font-semibold',
                status === 'done' && 'text-moss',
                status === 'pending' && 'text-lilac-text',
                status === 'failed' && 'text-signal',
            )}
        >
            <Sparkle aria-hidden className={cn('size-4', status === 'pending' && 'animate-spin [animation-duration:2.4s]')} />
            {labels.aiStatus(status)}
        </span>
    );
}
