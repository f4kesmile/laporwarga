import { PriorityScore } from '@/components/badges';
import type { Report } from '@/types';

const SCORE_PARTS: { key: 'dampak' | 'serupa' | 'umur' | 'fasilitas'; label: string; max: number; hint: string }[] = [
    { key: 'dampak', label: 'Dampak', max: 60, hint: 'Penilaian AI: keselamatan, jumlah warga, kondisi memburuk, kelompok rentan' },
    { key: 'serupa', label: 'Laporan serupa', max: 15, hint: 'Laporan sejenis di sekitar dan dukungan warga' },
    { key: 'umur', label: 'Lama menunggu', max: 10, hint: 'Naik mendekati batas waktu penanganan' },
    { key: 'fasilitas', label: 'Fasilitas & kategori', max: 15, hint: 'Dekat sekolah, puskesmas, pasar, atau tempat ibadah, plus bobot kategori' },
];

/** Rincian skor prioritas agar keputusan AI dan sistem bisa dijelaskan, bukan kotak hitam. */
export function PriorityPanel({ report }: { report: Report }) {
    const priority = report.priority;

    if (!priority) {
        return (
            <section className="ticket p-5">
                <h2 className="text-[16px] font-bold">Skor prioritas</h2>
                <p className="mt-2 text-[15px] leading-relaxed text-mute">Belum dihitung. Skor muncul setelah AI selesai menganalisis laporan.</p>
            </section>
        );
    }

    return (
        <section className="ticket p-5">
            <div className="flex items-start justify-between gap-3">
                <h2 className="text-[16px] font-bold">Skor prioritas</h2>
                <PriorityScore score={priority.score} />
            </div>

            {priority.parts && (
                <ul className="mt-4 space-y-3">
                    {SCORE_PARTS.map((part) => {
                        const value = priority.parts![part.key];
                        return (
                            <li key={part.key} title={part.hint}>
                                <div className="flex items-baseline justify-between text-[14px]">
                                    <span className="font-semibold">{part.label}</span>
                                    <span className="font-mono font-bold">
                                        {value}
                                        <span className="text-mute">/{part.max}</span>
                                    </span>
                                </div>
                                <div className="mt-1 h-2 overflow-hidden rounded-full bg-paper-2">
                                    <div className="h-full rounded-full bg-azure" style={{ width: `${Math.min(100, (value / part.max) * 100)}%` }} />
                                </div>
                            </li>
                        );
                    })}
                </ul>
            )}

            {priority.reasons.length > 0 && (
                <div className="mt-4 border-t border-line pt-3">
                    <p className="text-[14px] font-semibold text-ink-2">Alasan</p>
                    <ul className="mt-1.5 space-y-1.5 text-[15px] leading-snug text-ink-2">
                        {priority.reasons.map((reason) => (
                            <li key={reason} className="flex gap-2">
                                <span aria-hidden className="mt-2 size-1.5 shrink-0 rounded-full bg-azure" />
                                {reason}
                            </li>
                        ))}
                    </ul>
                </div>
            )}

            <p className="mt-4 text-[13px] leading-relaxed text-mute">
                Dihitung otomatis dari penilaian AI dan data sekitar, lalu diperbarui berkala. Tingkat urgensi bisa dikoreksi manual oleh admin.
            </p>
        </section>
    );
}
