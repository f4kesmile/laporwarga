import { CategoryTag, Stamp, UrgencyBadge } from '@/components/badges';
import { categoryTone } from '@/lib/enums';
import { cn, formatDate } from '@/lib/utils';
import type { Category, ReportStatus, Urgency } from '@/types';
import { MapPin } from '@phosphor-icons/react';
import type { CSSProperties, ReactNode } from 'react';

interface TicketProps {
    number: string;
    title: string;
    date?: string | null;
    location?: string | null;
    category?: string | null;
    categoryInfo?: Partial<Category> | null;
    urgency?: Urgency | null;
    status?: ReportStatus | null;
    /** Label kecil di kepala karcis, misalnya "Contoh" untuk data peraga. */
    label?: string;
    stampAnimate?: boolean;
    size?: 'md' | 'lg';
    footer?: ReactNode;
    className?: string;
}

/**
 * Karcis laporan: kupon di sisi kiri berwarna kategori (nomor tegak dan kode batang), garis sobek
 * bertakik, lalu badan berisi judul, lokasi, label, dan cap status. Bentuknya dipotong dengan mask,
 * jadi takiknya sungguhan, bukan hiasan.
 */
export function Ticket({
    number,
    title,
    date,
    location,
    category,
    categoryInfo,
    urgency,
    status,
    label = 'Laporan',
    stampAnimate = true,
    size = 'md',
    footer,
    className,
}: TicketProps) {
    const tone = categoryTone(categoryInfo);
    const style = { '--tone': tone.hex, '--tone-soft': tone.hexSoft } as CSSProperties;

    const Heading = size === 'lg' ? 'h1' : 'h3';

    return (
        <div className={cn('ticket-wrap', className)}>
            <article className="ticket-shape" style={style}>
                <div className="ticket-stub">
                    <span className="ticket-serial">{number}</span>
                    <span aria-hidden className="ticket-barcode" />
                </div>

                <div className="min-w-0">
                    <div className="flex items-center justify-between gap-3 px-5 pt-4 sm:px-6">
                        <span className="text-[13px] font-semibold text-mute">{label}</span>
                        {date && <time className="font-mono text-[13px] text-mute">{formatDate(date)}</time>}
                    </div>

                    <div className="px-5 pt-2 pb-5 sm:px-6">
                        <Heading className={cn('text-ink', size === 'lg' ? 'display text-[32px] leading-[1.08] sm:text-[40px]' : 'text-[19px] leading-snug font-semibold')}>{title}</Heading>
                        {location && (
                            <p className="mt-2 inline-flex items-center gap-1.5 text-[14px] text-mute">
                                <MapPin aria-hidden className="size-4 shrink-0" /> {location}
                            </p>
                        )}

                        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                                {category !== undefined && <CategoryTag name={categoryInfo ? undefined : category} category={categoryInfo} />}
                                {urgency !== undefined && <UrgencyBadge urgency={urgency ?? null} />}
                            </div>
                            {status && <Stamp status={status} animate={stampAnimate} />}
                        </div>
                    </div>

                    {footer}
                </div>
            </article>
        </div>
    );
}
