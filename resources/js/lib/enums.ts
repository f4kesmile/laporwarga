import type { AiStatus, ReportStatus, SharedData, Urgency } from '@/types';
import { usePage } from '@inertiajs/react';

/** Label enum dikirim server (satu sumber kebenaran), dipakai di seluruh UI. */
export function useEnumLabels() {
    const { enums } = usePage<SharedData>().props;

    const find = <T extends string>(options: { value: T; label: string }[], value: T | null | undefined) =>
        options.find((option) => option.value === value)?.label ?? '-';

    return {
        enums,
        status: (value: ReportStatus) => find(enums.statuses, value),
        urgency: (value: Urgency | null) => (value ? find(enums.urgencies, value) : 'Belum dianalisis'),
        aiStatus: (value: AiStatus) => find(enums.aiStatuses, value),
    };
}

/** Status: warna teks + bentuk tanda (lihat StatusMark), tidak pernah warna saja. */
export const STATUS_STYLE: Record<ReportStatus, { text: string; dot: string; soft: string }> = {
    menunggu: { text: 'text-sun-text', dot: 'bg-sun', soft: 'bg-sun-soft' },
    diproses: { text: 'text-azure-text', dot: 'bg-azure', soft: 'bg-azure-soft' },
    selesai: { text: 'text-mint-text', dot: 'bg-mint', soft: 'bg-mint-soft' },
    ditolak: { text: 'text-coral-text', dot: 'bg-coral', soft: 'bg-coral-soft' },
};

export const URGENCY_STYLE: Record<Urgency | 'none', { text: string; bar: string; level: number }> = {
    tinggi: { text: 'text-coral-text', bar: 'bg-coral', level: 3 },
    sedang: { text: 'text-sun-text', bar: 'bg-sun', level: 2 },
    rendah: { text: 'text-teal-text', bar: 'bg-teal', level: 1 },
    none: { text: 'text-mute', bar: 'bg-line-strong', level: 0 },
};

/** Warna per kategori: nama kelas Tailwind lengkap (statis) agar ikut dibangun oleh Tailwind. */
const TONES = [
    { text: 'text-k1', soft: 'bg-k1-soft', dot: 'bg-k1', hex: 'var(--c-k1)', hexSoft: 'var(--c-k1-soft)' },
    { text: 'text-k2', soft: 'bg-k2-soft', dot: 'bg-k2', hex: 'var(--c-k2)', hexSoft: 'var(--c-k2-soft)' },
    { text: 'text-k3', soft: 'bg-k3-soft', dot: 'bg-k3', hex: 'var(--c-k3)', hexSoft: 'var(--c-k3-soft)' },
    { text: 'text-k4', soft: 'bg-k4-soft', dot: 'bg-k4', hex: 'var(--c-k4)', hexSoft: 'var(--c-k4-soft)' },
    { text: 'text-k5', soft: 'bg-k5-soft', dot: 'bg-k5', hex: 'var(--c-k5)', hexSoft: 'var(--c-k5-soft)' },
    { text: 'text-k6', soft: 'bg-k6-soft', dot: 'bg-k6', hex: 'var(--c-k6)', hexSoft: 'var(--c-k6-soft)' },
    { text: 'text-k7', soft: 'bg-k7-soft', dot: 'bg-k7', hex: 'var(--c-k7)', hexSoft: 'var(--c-k7-soft)' },
    { text: 'text-k8', soft: 'bg-k8-soft', dot: 'bg-k8', hex: 'var(--c-k8)', hexSoft: 'var(--c-k8-soft)' },
] as const;

const SLUG_TONE: Record<string, number> = {
    'jalan-infrastruktur': 0,
    'kebersihan-sampah': 1,
    'air-drainase': 2,
    'listrik-penerangan': 3,
    'keamanan-ketertiban': 4,
    lainnya: 5,
};

/** Kategori bawaan punya warna tetap; kategori buatan admin dapat warna dari urutan id. */
export function categoryTone(category?: { id?: number; slug?: string | null; name?: string | null } | null) {
    if (!category) return TONES[5];
    if (category.slug && category.slug in SLUG_TONE) return TONES[SLUG_TONE[category.slug]];
    return TONES[((category.id ?? 0) + 6) % TONES.length];
}
