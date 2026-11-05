import {
    Map,
    MapCircle,
    MapFullscreenControl,
    MapLayerGroup,
    MapLayers,
    MapLayersControl,
    MapLocateControl,
    MapPopup,
    MapTileLayer,
    MapTooltip,
    MapZoomControl,
} from '@/components/shadcn/map';
import { cn, formatNumber } from '@/lib/utils';
import type { MapCell, Region } from '@/types';
import { ScaleLegend } from './legend';
import { CONTROL_POS, FitBounds, FlyTo, MAP_FILL, MapFrame } from './parts';

/** Warna kotak menurut jumlah laporan yang masih terbuka; kotak tanpa laporan terbuka berwarna teal. */
export function cellColor(cell: MapCell): string {
    if (cell.open === 0) return 'var(--c-teal)';
    if (cell.open >= 5) return 'var(--c-coral)';
    if (cell.open >= 3) return 'var(--c-sun)';
    return 'var(--c-azure)';
}

/** Kelas SVG lingkaran (tulisan utuh agar terbaca Tailwind): isi dan garis tepi satu warna. */
function circleClass(cell: MapCell, selected: boolean): string {
    const tone =
        cell.open === 0
            ? 'fill-[var(--c-teal)] stroke-[var(--c-teal)]'
            : cell.open >= 5
              ? 'fill-[var(--c-coral)] stroke-[var(--c-coral)]'
              : cell.open >= 3
                ? 'fill-[var(--c-sun)] stroke-[var(--c-sun)]'
                : 'fill-[var(--c-azure)] stroke-[var(--c-azure)]';

    return cn(tone, selected ? 'stroke-[4px]' : 'stroke-2');
}

const OPEN_GROUP = 'Masih ada yang terbuka';
const DONE_GROUP = 'Semua sudah selesai';

/**
 * Peta transparansi: tiap kotak ±275 m digambar sebagai lingkaran; makin besar makin banyak laporan.
 * Titik persis laporan tidak pernah ditampilkan. Dibangun dari komponen peta shadcn (ubin vektor
 * OpenFreeMap, tooltip saat sorot, popup saat ketuk, pilihan jenis peta dan lapisan, layar penuh,
 * lokasi saya, dan zoom).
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
    const draw = (cell: MapCell) => {
        const isSelected = !!selected && selected.lat === cell.lat && selected.lng === cell.lng;
        const place = cell.label ?? 'Sekitar sini';

        return (
            <MapCircle
                key={`${cell.lat}:${cell.lng}`}
                center={[cell.lat, cell.lng]}
                radius={70 + Math.min(cell.total, 12) * 14}
                className={circleClass(cell, isSelected)}
                pathOptions={{ fillOpacity: 0.32 }}
                eventHandlers={onSelect ? { click: () => onSelect(cell) } : undefined}
            >
                <MapTooltip side="top">{`${place}: ${formatNumber(cell.total)} laporan`}</MapTooltip>
                {interactive && (
                    <MapPopup>
                        <div className="font-semibold">{place}</div>
                        <div className="text-muted-foreground mt-1 text-sm">{cell.category ?? 'Beragam masalah'}</div>
                        <dl className="mt-3 grid grid-cols-3 gap-2 text-center">
                            {[
                                { label: 'laporan', value: cell.total },
                                { label: 'terbuka', value: cell.open },
                                { label: 'selesai', value: cell.resolved },
                            ].map((item) => (
                                <div key={item.label}>
                                    <dd className="font-mono text-lg font-semibold">{formatNumber(item.value)}</dd>
                                    <dt className="text-muted-foreground text-xs">{item.label}</dt>
                                </div>
                            ))}
                        </dl>
                    </MapPopup>
                )}
            </MapCircle>
        );
    };

    const lock = interactive ? {} : { dragging: false, touchZoom: false, doubleClickZoom: false, boxZoom: false, keyboard: false, scrollWheelZoom: false };

    return (
        <MapFrame className={cn('min-h-[320px]', className)}>
            <MapLayers defaultTileLayer="Peta bersih" defaultLayerGroups={[OPEN_GROUP, DONE_GROUP]}>
                <Map
                    center={[region.latitude, region.longitude]}
                    zoom={region.zoom}
                    className={MAP_FILL}
                    attributionControl
                    scrollWheelZoom={false}
                    {...lock}
                >
                    <MapTileLayer name="Peta bersih" />
                    <MapTileLayer name="OpenStreetMap" rasterUrl="https://tile.openstreetmap.org/{z}/{x}/{y}.png" darkRasterUrl="https://tile.openstreetmap.org/{z}/{x}/{y}.png" />

                    <MapLayerGroup name={OPEN_GROUP}>{cells.filter((cell) => cell.open > 0).map(draw)}</MapLayerGroup>
                    <MapLayerGroup name={DONE_GROUP}>{cells.filter((cell) => cell.open === 0).map(draw)}</MapLayerGroup>

                    <FitBounds points={cells.map((cell) => [cell.lat, cell.lng])} />
                    <FlyTo target={selected ? [selected.lat, selected.lng] : null} />

                    {interactive && (
                        <>
                            <MapLayersControl tileLayersLabel="Jenis peta" layerGroupsLabel="Tampilkan kawasan" position={CONTROL_POS.layers} />
                            <MapFullscreenControl position={CONTROL_POS.fullscreen} />
                            <MapLocateControl position={CONTROL_POS.locate} />
                            <MapZoomControl position={CONTROL_POS.zoom} />
                        </>
                    )}
                </Map>
            </MapLayers>
        </MapFrame>
    );
}

export function CellLegend({ className }: { className?: string }) {
    return (
        <ScaleLegend
            title="Laporan terbuka per kawasan"
            className={className}
            steps={[
                { label: '1-2', color: 'bg-azure' },
                { label: '3-4', color: 'bg-sun' },
                { label: '5+', color: 'bg-signal' },
            ]}
            extra={{ label: 'semua selesai', color: 'bg-teal' }}
        />
    );
}
