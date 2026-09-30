import { CategoryTag, Stamp, UrgencyBadge } from '@/components/badges';
import { cn, formatDate } from '@/lib/utils';
import type { ReportStatus, Urgency } from '@/types';
import { MapPin } from 'lucide-react';
import type { ReactNode } from 'react';

interface TicketProps {
    number: string;
    title: string;
    date?: string | null;
    location?: string | null;
    category?: string | null;
    urgency?: Urgency | null;
    status?: ReportStatus | null;
    /** Label kecil di kepala karcis, misalnya "Contoh" untuk data peraga. */
    label?: string;
    torn?: boolean;
    stampAnimate?: boolean;
    size?: 'md' | 'lg';
    footer?: ReactNode;
    className?: string;
}

/** Karcis laporan: nomor besar, judul, garis sobek bertakik, dan cap status. */
export function Ticket({
    number,
    title,
    date,
    location,
    category,
    urgency,
    status,
    label = 'Karcis laporan',
    torn = true,
    stampAnimate = true,
    size = 'md',
    footer,
    className,
}: TicketProps) {
    return (
        <article className={cn('ticket overflow-hidden', torn && 'torn-bottom', className)}>
            <div className="flex items-center justify-between gap-3 px-5 pt-4">
                <span className="text-[13px] font-semibold text-mute">{label}</span>
                {date ? <time className="font-mono text-[13px] text-mute">{formatDate(date)}</time> : <span className="font-mono text-[13px] text-mute">LaporWarga</span>}
            </div>
            <div className="px-5 pt-1 pb-4">
                <p className={cn('font-mono leading-none font-bold tracking-[-0.02em] text-ink', size === 'lg' ? 'text-[40px] sm:text-[56px]' : 'text-[32px]')}>{number}</p>
                <h3 className={cn('mt-3 leading-snug font-bold text-ink', size === 'lg' ? 'text-[20px]' : 'text-[18px]')}>{title}</h3>
                {location && (
                    <p className="mt-1.5 inline-flex items-center gap-1.5 text-[14px] text-mute">
                        <MapPin className="size-4" /> {location}
                    </p>
                )}
            </div>
            <div className="perforation" />
            <div className="flex flex-wrap items-center justify-between gap-3 px-5 pt-4 pb-5">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                    {category !== undefined && <CategoryTag name={category} />}
                    {urgency !== undefined && <UrgencyBadge urgency={urgency ?? null} />}
                </div>
                {status && <Stamp status={status} animate={stampAnimate} />}
            </div>
            {footer}
        </article>
    );
}
