import { CellLegend, CellMap } from '@/components/map/cell-map';
import { PublicFooter } from '@/components/public-shell';
import { SiteNavbar } from '@/components/site-navbar';
import { ButtonLink } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/misc';
import { cn, formatNumber } from '@/lib/utils';
import type { MapCell, PublicStats, SharedData } from '@/types';
import { Head, usePage } from '@inertiajs/react';
import { MapPin, Plus } from '@phosphor-icons/react';
import { useState } from 'react';

export default function PublicMap({ stats }: { stats: PublicStats }) {
    const { auth, region } = usePage<SharedData>().props;
    const [selected, setSelected] = useState<MapCell | null>(null);
    const hasCells = stats.cells.length > 0;

    return (
        <>
            <Head title={`Peta laporan ${region.name}`} />

            <SiteNavbar
                items={[
                    { label: 'Beranda', href: route('home'), page: true },
                    { label: 'Daftar', href: route('register'), page: true },
                ]}
            />

            <main id="konten" className="mx-auto max-w-6xl px-4 pt-28 pb-12 sm:px-6 sm:pt-32 lg:pb-16">
                <div className="flex flex-wrap items-end justify-between gap-4">
                    <div>
                        <h1 className="display text-[32px] sm:text-[44px]">Peta laporan warga</h1>
                        <p className="mt-2 max-w-[60ch] text-[18px] leading-relaxed text-mute">
                            Sebaran laporan 90 hari terakhir di {region.name}. Data diringkas per kawasan ±275 m, tanpa identitas pelapor.
                        </p>
                    </div>
                    <ButtonLink href={auth.user ? route('reports.create') : route('register')} icon={<Plus className="size-5" />}>
                        Laporkan masalah
                    </ButtonLink>
                </div>

                <dl className="mt-8 grid grid-cols-2 gap-x-6 gap-y-5 border-y border-line py-5 lg:grid-cols-4">
                    {[
                        { label: 'Laporan diterima', value: formatNumber(stats.total) },
                        { label: 'Sedang ditangani', value: formatNumber(stats.in_progress) },
                        { label: 'Sudah selesai', value: `${stats.resolved_rate}%` },
                        { label: 'Masuk bulan ini', value: formatNumber(stats.this_month) },
                    ].map((item) => (
                        <div key={item.label}>
                            <dd className="font-mono text-[32px] leading-none font-bold">{item.value}</dd>
                            <dt className="mt-1.5 text-[14px] text-mute">{item.label}</dt>
                        </div>
                    ))}
                </dl>

                <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
                    <div className="space-y-3">
                        {hasCells ? (
                            <>
                                <CellMap cells={stats.cells} region={region} selected={selected} onSelect={setSelected} className="h-[60vh] min-h-[380px]" />
                                <CellLegend />
                            </>
                        ) : (
                            <EmptyState
                                title="Belum ada laporan bertitik lokasi"
                                description="Peta akan terisi begitu warga melaporkan masalah dengan menandai lokasinya."
                                action={
                                    <ButtonLink href={auth.user ? route('reports.create') : route('register')} variant="outline">
                                        Jadi yang pertama melapor
                                    </ButtonLink>
                                }
                            />
                        )}
                    </div>

                    <aside className="min-w-0">
                        <h2 className="text-[20px] font-bold">Paling sering bermasalah</h2>
                        {stats.hotspots.length > 0 ? (
                            <ol className="mt-4 space-y-2">
                                {stats.hotspots.map((cell, i) => {
                                    const active = selected?.lat === cell.lat && selected?.lng === cell.lng;
                                    return (
                                        <li key={`${cell.lat}:${cell.lng}`}>
                                            <button
                                                type="button"
                                                onClick={() => setSelected(cell)}
                                                aria-pressed={active}
                                                className={cn(
                                                    'flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition-colors',
                                                    active ? 'bg-accent-soft' : 'hover:bg-paper-2',
                                                )}
                                            >
                                                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-paper-2 font-mono text-[14px] font-bold">{i + 1}</span>
                                                <span className="min-w-0 flex-1">
                                                    <span className="flex items-center gap-1.5 text-[15px] font-semibold">
                                                        <MapPin className="size-4 shrink-0 text-mute" />
                                                        <span className="truncate">{cell.label ?? 'Kawasan tanpa nama jalan'}</span>
                                                    </span>
                                                    <span className="block text-[14px] text-mute">
                                                        {cell.category ?? 'Beragam masalah'} · {cell.open} belum selesai
                                                    </span>
                                                </span>
                                                <span className="font-mono text-[20px] font-bold">{cell.total}</span>
                                            </button>
                                        </li>
                                    );
                                })}
                            </ol>
                        ) : (
                            <p className="mt-4 text-[15px] text-mute">Peringkat muncul setelah ada beberapa laporan.</p>
                        )}

                        <div className="mt-8">
                            <h2 className="text-[20px] font-bold">Menurut kategori</h2>
                            <ul className="mt-3 space-y-2">
                                {stats.categories
                                    .filter((category) => category.total > 0)
                                    .sort((a, b) => b.total - a.total)
                                    .map((category) => (
                                        <li key={category.id} className="flex items-center justify-between gap-3 border-t border-line pt-2 text-[15px] first:border-0 first:pt-0">
                                            <span>{category.name}</span>
                                            <span className="font-mono font-bold">{formatNumber(category.total)}</span>
                                        </li>
                                    ))}
                            </ul>
                        </div>
                    </aside>
                </div>
            </main>

            <PublicFooter />
        </>
    );
}
