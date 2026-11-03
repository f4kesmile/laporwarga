import { cn } from '@/lib/utils';
import type { FacilityType, Region, Urgency } from '@/types';
import { router } from '@inertiajs/react';
import L from 'leaflet';
import { dotIcon, MapCanvas } from './map-canvas';

export interface MapReport {
    id: number;
    ticket: string;
    title: string;
    lat: number;
    lng: number;
    status: string;
    urgency: Urgency | null;
    score: number | null;
    category: string | null;
    overdue: boolean;
    url: string;
}

export interface MapFacility {
    id: number;
    name: string;
    type: FacilityType;
    lat: number;
    lng: number;
}

const URGENCY_COLOR: Record<string, string> = {
    tinggi: 'var(--c-coral)',
    sedang: 'var(--c-sun)',
    rendah: 'var(--c-teal)',
    none: 'var(--c-mute)',
};

const escape = (value: string) => value.replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch] as string);

/** Peta kerja admin/lurah: setiap laporan sebagai titik berwarna urgensi, plus fasilitas penting sebagai titik kecil. */
export function ReportsMap({
    reports,
    facilities = [],
    region,
    showFacilities = true,
    className,
}: {
    reports: MapReport[];
    facilities?: MapFacility[];
    region: Pick<Region, 'latitude' | 'longitude' | 'zoom'>;
    showFacilities?: boolean;
    className?: string;
}) {
    return (
        <MapCanvas
            key={`${reports.map((report) => `${report.id}${report.urgency}${report.status}`).join()}:${showFacilities}`}
            label="Peta laporan warga beserta tingkat urgensinya"
            center={[region.latitude, region.longitude]}
            zoom={region.zoom}
            scrollWheelZoom={false}
            className={cn('min-h-[420px]', className)}
            onReady={(map) => {
                const group = L.featureGroup();

                if (showFacilities) {
                    facilities.forEach((facility) => {
                        L.marker([facility.lat, facility.lng], { icon: dotIcon('var(--c-azure)', 9, false), interactive: true })
                            .bindTooltip(escape(facility.name), { direction: 'top' })
                            .on('add', (event) => (event.target as L.Marker).getElement()?.setAttribute('aria-label', `Fasilitas: ${facility.name}`))
                            .addTo(map);
                    });
                }

                reports.forEach((report) => {
                    const color = URGENCY_COLOR[report.urgency ?? 'none'];
                    const marker = L.marker([report.lat, report.lng], {
                        icon: dotIcon(color, report.overdue ? 24 : 20),
                        zIndexOffset: (report.score ?? 0) * 10,
                        title: `${report.ticket} ${report.title}`,
                    });

                    marker.bindPopup(
                        `<strong style="font-family:var(--font-mono)">${escape(report.ticket)}</strong>` +
                            `<div style="font-weight:700;margin-top:2px">${escape(report.title)}</div>` +
                            `<div style="color:var(--c-mute);margin-top:4px">${escape(report.category ?? 'Belum berkategori')}` +
                            `${report.score !== null ? ` · skor ${report.score}` : ''}${report.overdue ? ' · terlambat' : ''}</div>` +
                            `<a href="${report.url}" data-lw-open style="display:inline-block;margin-top:8px;font-weight:700;color:var(--c-brand-text)">Buka laporan</a>`,
                        { closeButton: true },
                    );

                    marker.on('add', () => marker.getElement()?.setAttribute('aria-label', `${report.ticket}: ${report.title}. Tekan Enter untuk melihat ringkasan.`));
                    marker.addTo(group);
                });

                group.addTo(map);

                // Tautan di dalam popup dibuka lewat router Inertia, bukan memuat ulang halaman
                const onClick = (event: MouseEvent) => {
                    const target = (event.target as HTMLElement).closest<HTMLAnchorElement>('a[data-lw-open]');
                    if (target) {
                        event.preventDefault();
                        router.visit(target.getAttribute('href') ?? '/');
                    }
                };
                map.getContainer().addEventListener('click', onClick);

                if (reports.length > 1) {
                    map.fitBounds(group.getBounds().pad(0.2), { maxZoom: 17 });
                } else if (reports.length === 1) {
                    map.setView([reports[0].lat, reports[0].lng], 16);
                }

                return () => {
                    map.getContainer().removeEventListener('click', onClick);
                    group.remove();
                };
            }}
        />
    );
}

export function UrgencyLegend({ className }: { className?: string }) {
    const items = [
        { label: 'Urgensi tinggi', color: 'bg-signal' },
        { label: 'Sedang', color: 'bg-sun' },
        { label: 'Rendah', color: 'bg-teal' },
        { label: 'Fasilitas penting', color: 'bg-azure' },
    ];

    return (
        <ul className={cn('flex flex-wrap gap-x-5 gap-y-2 text-[14px] text-ink-2', className)}>
            {items.map((item) => (
                <li key={item.label} className="inline-flex items-center gap-2">
                    <span aria-hidden className={cn('size-3 rounded-full', item.color)} />
                    {item.label}
                </li>
            ))}
        </ul>
    );
}
