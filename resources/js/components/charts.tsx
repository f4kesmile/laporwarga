import { cn, formatNumber } from '@/lib/utils';
import type { Urgency } from '@/types';
import { motion } from 'motion/react';
import type { ReactNode } from 'react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, type TooltipContentProps } from 'recharts';
import type { NameType, ValueType } from 'recharts/types/component/DefaultTooltipContent';

/*
 * Warna seri diambil dari token tema (--c-chart-1/2), divalidasi skill dataviz:
 * terang amber #B25E00 / teal #1F6F9E, gelap #C27A26 / #4E9CCB — semua cek lulus.
 * Ungu sengaja tidak dipakai: ungu dicadangkan untuk cap stempel & aksi utama.
 */
const SERIES = [
    { key: 'masuk', label: 'Laporan masuk', color: 'var(--c-chart-1)' },
    { key: 'selesai', label: 'Selesai ditangani', color: 'var(--c-chart-2)' },
] as const;

const shortDate = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short' });

function TrendTooltip({ active, payload, label }: TooltipContentProps<ValueType, NameType>) {
    if (!active || !payload?.length) return null;

    return (
        <div className="ticket px-3.5 py-2.5 text-[14px] shadow-lift">
            <p className="mb-1.5 text-[13px] font-semibold text-mute">{shortDate.format(new Date(String(label)))}</p>
            {SERIES.map((series) => (
                <p key={series.key} className="flex items-center gap-2">
                    <span className="size-2.5 rounded-full" style={{ background: series.color }} />
                    <span className="text-ink-2">{series.label}</span>
                    <span className="ml-auto pl-4 font-mono font-bold">{payload.find((p) => p.dataKey === series.key)?.value ?? 0}</span>
                </p>
            ))}
        </div>
    );
}

/** Tren 30 hari: laporan masuk vs selesai. Satu sumbu Y, dua seri berlabel. */
export function TrendChart({ data }: { data: { date: string; masuk: number; selesai: number }[] }) {
    const totals = { masuk: data.reduce((s, d) => s + d.masuk, 0), selesai: data.reduce((s, d) => s + d.selesai, 0) };

    return (
        <figure>
            <div className="mb-4 flex flex-wrap gap-x-5 gap-y-2" aria-hidden>
                {SERIES.map((series) => (
                    <span key={series.key} className="inline-flex items-center gap-2 text-[14px] text-ink-2">
                        <span className="h-[3px] w-5 rounded-full" style={{ background: series.color }} />
                        {series.label}
                        <span className="font-mono font-bold text-ink">{totals[series.key]}</span>
                    </span>
                ))}
            </div>
            <div className="h-60 sm:h-64">
                <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={data} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
                        <defs>
                            {SERIES.map((series) => (
                                <linearGradient key={series.key} id={`fill-${series.key}`} x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="0%" stopColor={series.color} stopOpacity={0.18} />
                                    <stop offset="100%" stopColor={series.color} stopOpacity={0} />
                                </linearGradient>
                            ))}
                        </defs>
                        <CartesianGrid vertical={false} stroke="var(--c-line)" />
                        <XAxis dataKey="date" tickLine={false} axisLine={false} tickFormatter={(value: string) => shortDate.format(new Date(value))} interval={6} tickMargin={10} />
                        <YAxis allowDecimals={false} tickLine={false} axisLine={false} width={48} />
                        <Tooltip content={TrendTooltip} cursor={{ stroke: 'var(--c-line-strong)', strokeWidth: 1 }} />
                        {SERIES.map((series) => (
                            <Area
                                key={series.key}
                                type="linear"
                                dataKey={series.key}
                                name={series.label}
                                stroke={series.color}
                                strokeWidth={2}
                                fill={`url(#fill-${series.key})`}
                                activeDot={{ r: 5, stroke: 'var(--c-surface)', strokeWidth: 2 }}
                                dot={false}
                            />
                        ))}
                    </AreaChart>
                </ResponsiveContainer>
            </div>
            <DataTable caption="Tren 30 hari" head={['Tanggal', 'Masuk', 'Selesai']} rows={data.map((d) => [shortDate.format(new Date(d.date)), d.masuk, d.selesai])} />
        </figure>
    );
}

/** Bar horizontal satu warna dengan label langsung (kategori, urgensi). */
export function BarList({
    items,
    renderLabel,
}: {
    items: { key: string; label: string; value: number; urgency?: Urgency | 'none'; barClass?: string }[];
    renderLabel?: (item: { label: string; urgency?: Urgency | 'none' }) => ReactNode;
}) {
    const max = Math.max(1, ...items.map((item) => item.value));
    const total = items.reduce((s, i) => s + i.value, 0);

    return (
        <ul className="space-y-4">
            {items.map((item, i) => (
                <li key={item.key} title={`${item.label}: ${item.value} laporan`}>
                    <div className="mb-1.5 flex items-baseline justify-between gap-3 text-[15px]">
                        <span className="truncate text-ink-2">{renderLabel ? renderLabel(item) : item.label}</span>
                        <span className="shrink-0 font-mono font-bold">
                            {formatNumber(item.value)}
                            <span className="ml-1.5 font-normal text-mute">{total ? Math.round((item.value / total) * 100) : 0}%</span>
                        </span>
                    </div>
                    <div className="h-2.5 overflow-hidden rounded-full bg-paper-2">
                        <motion.div
                            className={cn('h-full rounded-full', item.barClass ?? 'bg-ink-2')}
                            initial={{ width: 0 }}
                            whileInView={{ width: `${(item.value / max) * 100}%` }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.7, delay: i * 0.04, ease: [0.16, 1, 0.3, 1] }}
                        />
                    </div>
                </li>
            ))}
        </ul>
    );
}

/** Tampilan tabel untuk pembaca layar & pengguna yang lebih suka angka. */
export function DataTable({ caption, head, rows }: { caption: string; head: string[]; rows: (string | number)[][] }) {
    return (
        <details className="mt-4 text-[14px]">
            <summary className="cursor-pointer text-[14px] font-semibold text-accent-text hover:underline">Lihat sebagai tabel</summary>
            <div className="mt-3 max-h-64 overflow-auto rounded-xl border border-line">
                <table className="w-full text-left">
                    <caption className="sr-only">{caption}</caption>
                    <thead className="bg-paper-2">
                        <tr>
                            {head.map((h) => (
                                <th key={h} className="px-3 py-2 text-[13px] font-semibold text-mute">
                                    {h}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {rows.map((row, i) => (
                            <tr key={i} className="border-t border-line">
                                {row.map((cell, j) => (
                                    <td key={j} className="px-3 py-1.5 font-mono">
                                        {cell}
                                    </td>
                                ))}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </details>
    );
}
