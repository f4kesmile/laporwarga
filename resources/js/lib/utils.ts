import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]): string {
    return twMerge(clsx(inputs));
}

/** Nama wilayah tanpa awalan jenisnya: "Desa Cibiyuk" atau "Kelurahan Cibiyuk" menjadi "Cibiyuk". */
export function plainRegionName(name: string): string {
    return name.replace(/^\s*(desa|kelurahan|kel\.?)\s+/i, '').trim() || name;
}

const dateFormatter = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
const dateTimeFormatter = new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
});
const relativeFormatter = new Intl.RelativeTimeFormat('id-ID', { numeric: 'auto' });
const numberFormatter = new Intl.NumberFormat('id-ID');

/** "12 Sep 2026" */
export function formatDate(iso: string | null | undefined): string {
    return iso ? dateFormatter.format(new Date(iso)) : '-';
}

/** "12 Sep 2026, 07.42" */
export function formatDateTime(iso: string | null | undefined): string {
    return iso ? dateTimeFormatter.format(new Date(iso)) : '-';
}

/** "3 jam yang lalu", "kemarin" */
export function timeAgo(iso: string): string {
    const seconds = Math.round((new Date(iso).getTime() - Date.now()) / 1000);
    const units: [Intl.RelativeTimeFormatUnit, number][] = [
        ['year', 31536000],
        ['month', 2592000],
        ['week', 604800],
        ['day', 86400],
        ['hour', 3600],
        ['minute', 60],
    ];

    for (const [unit, size] of units) {
        if (Math.abs(seconds) >= size) {
            return relativeFormatter.format(Math.round(seconds / size), unit);
        }
    }

    return 'baru saja';
}

export function formatNumber(value: number): string {
    return numberFormatter.format(value);
}

/** Pindahkan fokus ke isian pertama yang bermasalah setelah validasi server gagal. */
export function focusFirstError() {
    requestAnimationFrame(() => {
        const field = document.querySelector<HTMLElement>('[aria-invalid="true"]');
        field?.scrollIntoView({ block: 'center', behavior: 'smooth' });
        field?.focus({ preventScroll: true });
    });
}

/** Nomor laporan bergaya tiket: LW-0042 */
export function ticket(id: number): string {
    return `LW-${String(id).padStart(4, '0')}`;
}
