import type { AiStatus, ReportStatus, SharedData, Urgency } from '@/types';
import { usePage } from '@inertiajs/react';

/** Label enum dikirim server (satu sumber kebenaran), dipakai di seluruh UI. */
export function useEnumLabels() {
    const { enums } = usePage<SharedData>().props;

    const find = <T extends string>(options: { value: T; label: string }[], value: T | null | undefined) =>
        options.find((option) => option.value === value)?.label ?? '—';

    return {
        enums,
        status: (value: ReportStatus) => find(enums.statuses, value),
        urgency: (value: Urgency | null) => (value ? find(enums.urgencies, value) : 'Belum dianalisis'),
        aiStatus: (value: AiStatus) => find(enums.aiStatuses, value),
    };
}

/** Status: warna teks + bentuk tanda (lihat StatusMark), tidak pernah warna saja. */
export const STATUS_STYLE: Record<ReportStatus, { text: string; dot: string }> = {
    menunggu: { text: 'text-ink-2', dot: 'bg-mute' },
    diproses: { text: 'text-accent-text', dot: 'bg-accent' },
    selesai: { text: 'text-moss', dot: 'bg-moss' },
    ditolak: { text: 'text-signal', dot: 'bg-signal' },
};

export const URGENCY_STYLE: Record<Urgency | 'none', { text: string; bar: string; level: number }> = {
    tinggi: { text: 'text-signal', bar: 'bg-signal', level: 3 },
    sedang: { text: 'text-ochre', bar: 'bg-ochre', level: 2 },
    rendah: { text: 'text-moss', bar: 'bg-moss', level: 1 },
    none: { text: 'text-mute', bar: 'bg-line-strong', level: 0 },
};
