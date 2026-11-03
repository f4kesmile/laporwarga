import { CellMap } from '@/components/map/cell-map';
import { ReportsMap, UrgencyLegend, type MapFacility, type MapReport } from '@/components/map/reports-map';
import { PageHeader } from '@/components/ui/misc';
import { formatNumber } from '@/lib/utils';
import { Segmented } from '@/components/ui/field';
import { Switch } from '@heroui/react';
import type { PublicStats, SharedData } from '@/types';
import { Head, Link, usePage } from '@inertiajs/react';
import { MapPin } from '@phosphor-icons/react';
import { useState } from 'react';

interface Props {
    reports: MapReport[];
    facilities: MapFacility[];
    stats: PublicStats;
}

type Mode = 'titik' | 'kawasan';

export default function AdminMap({ reports, facilities, stats }: Props) {
    const { region } = usePage<SharedData>().props;
    const [mode, setMode] = useState<Mode>('titik');
    const [showFacilities, setShowFacilities] = useState(true);
    const overdue = reports.filter((report) => report.overdue).length;

    return (
        <>
            <Head title="Peta sebaran" />

            <PageHeader
                title="Peta sebaran laporan"
                description={`Warna titik = urgensi. Titik besar = lewat batas waktu.`}
            />

            <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
                <Segmented
                    label="Tampilan peta"
                    className="w-full sm:w-auto sm:min-w-[22rem]"
                    value={mode}
                    onChange={(value) => setMode(value)}
                    options={[
                        { value: 'titik', label: 'Per laporan' },
                        { value: 'kawasan', label: 'Per kawasan' },
                    ]}
                />

                {mode === 'titik' && (
                    <Switch isSelected={showFacilities} onChange={setShowFacilities}>
                        <Switch.Control>
                            <Switch.Thumb />
                        </Switch.Control>
                        <Switch.Content className="text-[15px] font-semibold">Tampilkan fasilitas penting</Switch.Content>
                    </Switch>
                )}

                <p className="text-[15px] text-mute sm:ml-auto">
                    <span className="font-mono font-bold text-ink">{formatNumber(reports.length)}</span> laporan bertitik
                    {overdue > 0 && (
                        <>
                            {' · '}
                            <span className="font-semibold text-coral-text">{overdue} terlambat</span>
                        </>
                    )}
                </p>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
                <div className="space-y-3">
                    {mode === 'titik' ? (
                        <ReportsMap reports={reports} facilities={facilities} region={region} showFacilities={showFacilities} className="h-[62vh] min-h-[420px]" />
                    ) : (
                        <CellMap cells={stats.cells} region={region} className="h-[62vh] min-h-[420px]" />
                    )}
                    {mode === 'titik' ? <UrgencyLegend /> : <p className="text-[14px] text-mute">Lingkaran = kotak ±275 m. Makin besar makin banyak laporan 90 hari terakhir.</p>}
                </div>

                <aside className="min-w-0">
                    <h2 className="text-[18px] font-bold">Titik paling sering bermasalah</h2>
                    <p className="mt-1 text-[14px] text-mute">90 hari terakhir, dikelompokkan per kawasan ±275 m.</p>
                    {stats.hotspots.length > 0 ? (
                        <ol className="mt-4 space-y-3">
                            {stats.hotspots.map((cell, i) => (
                                <li key={`${cell.lat}:${cell.lng}`} className="flex items-center gap-3 border-t border-line pt-3 first:border-0 first:pt-0">
                                    <span className="grid size-8 shrink-0 place-items-center rounded-full bg-paper-2 font-mono text-[14px] font-bold">{i + 1}</span>
                                    <span className="min-w-0 flex-1">
                                        <span className="flex items-center gap-1.5 text-[15px] font-semibold">
                                            <MapPin className="size-4 shrink-0 text-mute" />
                                            <span className="truncate">{cell.label ?? 'Kawasan tanpa nama jalan'}</span>
                                        </span>
                                        <span className="block text-[14px] text-mute">
                                            {cell.category ?? 'Beragam'} · {cell.open} terbuka
                                        </span>
                                    </span>
                                    <span className="font-mono text-[20px] font-bold">{cell.total}</span>
                                </li>
                            ))}
                        </ol>
                    ) : (
                        <p className="mt-4 text-[15px] text-mute">Belum ada laporan bertitik lokasi.</p>
                    )}

                    <p className="mt-6 text-[14px] leading-relaxed text-mute">
                        Fasilitas penting (sekolah, puskesmas, pasar, tempat ibadah) menaikkan skor laporan di dekatnya. Atur daftarnya di{' '}
                        <Link href={route('admin.region.edit')} className="link">
                            Pengaturan wilayah
                        </Link>
                        .
                    </p>
                </aside>
            </div>
        </>
    );
}
