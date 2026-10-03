import { STATUS_STYLE, URGENCY_STYLE, useEnumLabels } from '@/lib/enums';
import { cn } from '@/lib/utils';
import type { AiStatus, ReportStatus, Urgency } from '@/types';
import { Sparkles } from 'lucide-react';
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

/** Cap stempel ungu - status yang "dicap" pada karcis. */
export function Stamp({ status, className, animate = true }: { status: ReportStatus; className?: string; animate?: boolean }) {
    const labels = useEnumLabels();
    const tone = status === 'ditolak' ? 'text-signal' : status === 'selesai' ? 'text-moss' : 'text-accent-text';

    return (
        <motion.span
            initial={animate ? { scale: 1.6, opacity: 0, rotate: -14 } : false}
            animate={{ scale: 1, opacity: 1, rotate: -7 }}
            transition={{ type: 'spring', stiffness: 520, damping: 22, delay: 0.25 }}
            className={cn(
                'inline-flex items-center gap-1.5 rounded-lg border-2 border-current px-2.5 py-1 font-mono text-[13px] font-bold tracking-[0.08em] uppercase outline-1 outline-offset-2 outline-current/40 outline-dashed',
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

export function CategoryTag({ name, className }: { name?: string | null; className?: string }) {
    return <span className={cn('inline-flex items-center rounded-md bg-paper-2 px-2 py-0.5 text-[14px] font-semibold text-ink-2', className)}>{name ?? 'Belum berkategori'}</span>;
}

export function AiStatusBadge({ status }: { status: AiStatus }) {
    const labels = useEnumLabels();

    return (
        <span
            className={cn(
                'inline-flex items-center gap-1.5 text-[14px] font-semibold',
                status === 'done' && 'text-moss',
                status === 'pending' && 'text-accent-text',
                status === 'failed' && 'text-signal',
            )}
        >
            <Sparkles aria-hidden className={cn('size-4', status === 'pending' && 'animate-spin [animation-duration:2.4s]')} />
            {labels.aiStatus(status)}
        </span>
    );
}
