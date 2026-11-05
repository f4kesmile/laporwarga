import { cn } from '@/lib/utils';

export interface LegendStep {
    label: string;
    /** Kelas warna latar (tulisan utuh agar terbaca Tailwind). */
    color: string;
}

/**
 * Legenda peta berupa skala: batang tipis bersambung dengan angka di bawahnya (seperti legenda peta
 * cetak), bukan deretan titik. `extra` adalah satu kategori terpisah di sebelah kanan skala.
 */
export function ScaleLegend({ title, steps, extra, className }: { title: string; steps: LegendStep[]; extra?: LegendStep; className?: string }) {
    return (
        <figure className={cn('space-y-2', className)}>
            <figcaption className="font-mono text-[12px] tracking-wide text-mute uppercase">{title}</figcaption>
            <div className="flex flex-wrap items-end gap-x-8 gap-y-3">
                <ol className="flex w-full max-w-[260px] gap-0.5">
                    {steps.map((step, i) => (
                        <li key={step.label} className="min-w-0 flex-1">
                            <span aria-hidden className={cn('block h-1.5', step.color, i === 0 && 'rounded-l-full', i === steps.length - 1 && 'rounded-r-full')} />
                            <span className="mt-1.5 block font-mono text-[12px] text-ink-2">{step.label}</span>
                        </li>
                    ))}
                </ol>

                {extra && (
                    <div className="w-28">
                        <span aria-hidden className={cn('block h-1.5 rounded-full', extra.color)} />
                        <span className="mt-1.5 block font-mono text-[12px] text-ink-2">{extra.label}</span>
                    </div>
                )}
            </div>
        </figure>
    );
}
