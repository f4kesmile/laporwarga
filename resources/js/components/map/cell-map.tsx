import { cn, formatNumber } from '@/lib/utils';
import type { MapCell, Region } from '@/types';
import L from 'leaflet';
import { MapCanvas } from './map-canvas';

/** Warna kotak menurut jumlah laporan yang masih terbuka; kotak tanpa laporan terbuka berwarna teal. */
export function cellColor(cell: MapCell): string {
    if (cell.open === 0) return 'var(--c-teal)';
    if (cell.open >= 5) return 'var(--c-coral)';
    if (cell.open >= 3) return 'var(--c-sun)';
    return 'var(--c-azure)';
}

function describe(cell: MapCell): string {
    const place = cell.label ?? 'Sekitar sini';
    const parts = [`${formatNumber(cell.total)} laporan`];
    if (cell.open > 0) parts.push(`${formatNumber(cell.open)} belum selesai`);
    if (cell.resolved > 0) parts.push(`${formatNumber(cell.resolved)} selesai`);

    return `${place}: ${parts.join(', ')}`;
}

/**
 * Peta transparansi: tiap kotak ±275 m digambar sebagai lingkaran; makin besar makin banyak laporan.
 * Titik persis laporan tidak pernah ditampilkan.
 */
export function CellMap({
    cells,
    region,
    selected,
    onSelect,
    className,
    interactive = true,
}: {
    cells: MapCell[];
    region: Pick<Region, 'latitude' | 'longitude' | 'zoom'>;
    selected?: MapCell | null;
    onSelect?: (cell: MapCell) => void;
    className?: string;
    interactive?: boolean;
}) {
    return (
        <MapCanvas
            key={`${cells.length}:${cells.reduce((sum, cell) => sum + cell.total, 0)}:${selected?.lat ?? ''}:${selected?.lng ?? ''}`}
            label="Peta sebaran laporan warga per kawasan"
            center={[region.latitude, region.longitude]}
            zoom={region.zoom}
            scrollWheelZoom={false}
            className={cn('min-h-[320px]', className)}
            onReady={(map) => {
                if (!interactive) {
                    map.dragging.disable();
                    map.touchZoom.disable();
                    map.doubleClickZoom.disable();
                    map.boxZoom.disable();
                    map.keyboard.disable();
                }

                const group = L.featureGroup();

                cells.forEach((cell) => {
                    const color = cellColor(cell);
                    const radius = 70 + Math.min(cell.total, 12) * 14;

                    const circle = L.circle([cell.lat, cell.lng], {
                        radius,
                        color,
                        weight: selected && selected.lat === cell.lat && selected.lng === cell.lng ? 4 : 2,
                        fillColor: color,
                        fillOpacity: 0.32,
                    }).bindTooltip(describe(cell), { direction: 'top', sticky: true });

                    if (onSelect) circle.on('click', () => onSelect(cell));
                    circle.addTo(group);
                });

                group.addTo(map);

                if (cells.length > 1) {
                    map.fitBounds(group.getBounds().pad(0.25), { maxZoom: 17 });
                } else if (cells.length === 1) {
                    map.setView([cells[0].lat, cells[0].lng], 16);
                }

                // Kawasan yang dipilih dari daftar diperbesar agar mudah dikenali
                if (selected) {
                    map.setView([selected.lat, selected.lng], 17);
                }

                return () => {
                    group.remove();
                };
            }}
        />
    );
}

export function CellLegend({ className }: { className?: string }) {
    const items = [
        { label: '1-2 laporan terbuka', color: 'bg-azure' },
        { label: '3-4 laporan terbuka', color: 'bg-sun' },
        { label: '5+ laporan terbuka', color: 'bg-signal' },
        { label: 'Semua sudah selesai', color: 'bg-teal' },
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
