import { Select } from '@/components/ui/field';
import { Pagination, Skeleton } from '@/components/ui/misc';
import { cn } from '@/lib/utils';
import type { PaginationLink } from '@/types';
import { Table } from '@heroui/react';

export const PER_PAGE_OPTIONS = [10, 25, 50, 100] as const;

export interface SortOption {
    /** Format "kunci:arah", mis. "tanggal:desc". Kosong = urutan bawaan. */
    value: string;
    label: string;
}

/** Pilihan urutan sebaris: "Urutkan [Terbaru v]" (penuh lebar di HP, ringkas di layar lebar). */
export function SortSelect({ value, onChange, options, className }: { value: string; onChange: (value: string) => void; options: SortOption[]; className?: string }) {
    return (
        <label className={cn('flex w-full items-center gap-3 text-[14px] font-semibold text-mute sm:w-auto', className)}>
            <span className="shrink-0">Urutkan</span>
            <Select aria-label="Urutkan daftar" value={value} onChange={(e) => onChange(e.target.value)} className="min-w-0 flex-1 sm:w-52 sm:flex-none">
                {options.map((option) => (
                    <option key={option.value} value={option.value}>
                        {option.label}
                    </option>
                ))}
            </Select>
        </label>
    );
}

/**
 * Bilah urutan di atas daftar. Tabel desktop mengurutkan lewat kepala kolom, jadi bilah ini hanya
 * tampil di HP; daftar kartu (`sortAlways`) memakainya di semua ukuran layar. Jumlah total ada di bilah
 * "Menampilkan x dari y", jadi tidak diulang di layar lebar.
 */
export function ResultsBar({
    total,
    noun,
    sort,
    onSort,
    sortOptions,
    sortAlways,
    className,
}: {
    total: number;
    noun: string;
    sort?: string;
    onSort?: (value: string) => void;
    sortOptions?: SortOption[];
    sortAlways?: boolean;
    className?: string;
    /** Diabaikan; dipertahankan agar pemanggil lama tetap valid. */
    from?: number | null;
    to?: number | null;
    perPage?: number;
    onPerPage?: (value: number) => void;
}) {
    return (
        <div className={cn('flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between', !sortAlways && 'lg:hidden', className)}>
            <p role="status" aria-live="polite" className={cn('text-[15px] text-mute', sortAlways && 'lg:sr-only')}>
                {total > 0 ? (
                    <>
                        <strong className="font-mono text-[17px] text-ink">{total}</strong> {noun}
                    </>
                ) : (
                    `Tidak ada ${noun}`
                )}
            </p>

            {sortOptions && onSort && <SortSelect value={sort ?? ''} onChange={onSort} options={sortOptions} className="sm:ml-auto" />}
        </div>
    );
}

/**
 * Bilah navigasi daftar: "Menampilkan 1–10 dari 49" (kiri), nomor halaman bertahap (tengah), dan
 * "Baris per halaman" (kanan), selalu di bawah daftar. Di HP teksnya dipangkas dan nomor halaman
 * turun ke baris kedua karena tiga kolom tidak muat.
 */
export function ListFooter({
    from,
    to,
    total,
    noun,
    perPage,
    onPerPage,
    links,
    className,
}: {
    from: number | null;
    to: number | null;
    total: number;
    noun: string;
    perPage: number;
    onPerPage: (value: number) => void;
    links: PaginationLink[];
    className?: string;
}) {
    if (total === 0) return null;

    // Satu baris di bawah daftar: ringkasan (kiri), nomor halaman (tengah), baris per halaman (kanan).
    // Di HP teks dipangkas ("1–10 dari 49" + pilihan angka) dan nomor halaman turun ke baris kedua.
    return (
        <div className={cn('mt-6 grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-4 border-t border-line pt-5 lg:grid-cols-[1fr_auto_1fr] lg:gap-x-4', className)}>
            <p role="status" aria-live="polite" className="text-[15px] text-mute">
                <span className="max-lg:sr-only">Menampilkan </span>
                <strong className="font-mono text-ink">
                    {from}–{to}
                </strong>{' '}
                dari <strong className="font-mono text-ink">{total}</strong>
                <span className="max-lg:sr-only"> {noun}</span>
            </p>

            <label className="flex items-center gap-3 text-[14px] font-semibold text-mute max-lg:col-start-2 max-lg:row-start-1 lg:col-start-3 lg:row-start-1 lg:justify-self-end">
                <span className="max-lg:sr-only">Baris per halaman</span>
                <Select aria-label="Baris per halaman" value={String(perPage)} onChange={(e) => onPerPage(Number(e.target.value))} className="w-24">
                    {PER_PAGE_OPTIONS.map((option) => (
                        <option key={option} value={option}>
                            {option}
                        </option>
                    ))}
                </Select>
            </label>

            <Pagination links={links} className="max-lg:col-span-2 max-lg:row-start-2 lg:col-start-2 lg:row-start-1" />
        </div>
    );
}

/** Kerangka daftar saat data sedang dimuat (menjaga tinggi halaman agar tidak melompat). */
export function ListSkeleton({ rows = 6 }: { rows?: number }) {
    return (
        <div role="status" aria-label="Memuat daftar" className="space-y-3">
            {Array.from({ length: rows }).map((_, i) => (
                <div key={i} className="flex items-center gap-4 rounded-3xl border border-line bg-surface p-4">
                    <Skeleton className="size-12 shrink-0 rounded-2xl" />
                    <div className="min-w-0 flex-1 space-y-2">
                        <Skeleton className="h-4 w-2/3" />
                        <Skeleton className="h-3 w-1/3" />
                    </div>
                    <Skeleton className="hidden h-6 w-24 rounded-full sm:block" />
                </div>
            ))}
        </div>
    );
}

/** Kepala kolom tabel yang bisa diurutkan (klik atau Enter/Spasi); arah ditandai ikon dan dibacakan pembaca layar. */
export function SortColumn({ id, label, isRowHeader, className }: { id: string; label: string; isRowHeader?: boolean; className?: string }) {
    return (
        <Table.Column id={id} allowsSorting isRowHeader={isRowHeader} className={className}>
            {({ sortDirection }) => <Table.SortableColumnHeader sortDirection={sortDirection}>{label}</Table.SortableColumnHeader>}
        </Table.Column>
    );
}

/** Ubah deskriptor urutan HeroUI menjadi "kunci:arah" untuk URL (kosong bila tidak ada). */
export function sortToParam(descriptor: { column: string | number; direction: 'ascending' | 'descending' }): string {
    return descriptor.column ? `${descriptor.column}:${descriptor.direction === 'ascending' ? 'asc' : 'desc'}` : '';
}
