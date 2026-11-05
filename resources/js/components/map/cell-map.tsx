import {
    Map,
    MapFullscreenControl,
    MapLayerGroup,
    MapLayers,
    MapLayersControl,
    MapLocateControl,
    MapMarker,
    MapMarkerClusterGroup,
    MapPopup,
    MapTileLayer,
    MapTooltip,
    MapZoomControl,
} from '@/components/shadcn/map';
import { cn, formatNumber } from '@/lib/utils';
import type { MapCell, Region } from '@/types';
import type { MarkerCluster } from 'leaflet';
import { FacilityLayers, facilityGroupName, facilityTypesIn, type MapFacility } from './facility-layers';
import { ScaleLegend } from './legend';
import { badgeSize, CONTROL_POS, TILE_PROPS, CountBadge, FitBounds, FlyTo, MAP_FILL, MapFrame } from './parts';

/** Warna kotak menurut jumlah laporan yang masih terbuka; kotak tanpa laporan terbuka berwarna teal. */
export function cellColor(cell: Pick<MapCell, 'open'>): string {
    if (cell.open === 0) return 'var(--c-teal)';
    if (cell.open >= 5) return 'var(--c-coral)';
    if (cell.open >= 3) return 'var(--c-sun)';
    return 'var(--c-azure)';
}

const OPEN_GROUP = 'Kawasan masih terbuka';
const DONE_GROUP = 'Kawasan sudah selesai';

type CellOptions = { total?: number; open?: number };

const clusterTotal = (cluster: MarkerCluster) => cluster.getAllChildMarkers().reduce((sum, marker) => sum + ((marker.options as CellOptions).total ?? 0), 0);

/** Gugus kawasan: jumlah laporan dijumlahkan, cincin menurut kawasan dengan laporan terbuka terbanyak. */
function ClusterIcon({ cluster }: { cluster: MarkerCluster }) {
    const total = clusterTotal(cluster);
    const open = Math.max(0, ...cluster.getAllChildMarkers().map((marker) => (marker.options as CellOptions).open ?? 0));

    return <CountBadge count={total} ring={cellColor({ open })} size={badgeSize(total)} />;
}

/**
 * Peta transparansi: tiap kotak ±275 m menjadi satu lencana berisi jumlah laporan (cincin berwarna
 * menurut laporan yang masih terbuka), dan kotak yang berdekatan menyatu jadi gugus. Titik persis
 * laporan tidak pernah ditampilkan. Fasilitas penting tampil sebagai lapisan per jenis. Dibangun dari
 * komponen peta shadcn: ubin vektor OpenFreeMap, tooltip saat sorot, popup saat ketuk, pilihan jenis
 * peta dan lapisan, layar penuh, lokasi saya, dan zoom.
 */
export function CellMap({
    cells,
    facilities = [],
    region,
    selected,
    onSelect,
    className,
    interactive = true,
}: {
    cells: MapCell[];
    facilities?: MapFacility[];
    region: Pick<Region, 'latitude' | 'longitude' | 'zoom'>;
    selected?: MapCell | null;
    onSelect?: (cell: MapCell) => void;
    className?: string;
    interactive?: boolean;
}) {
    const shown = interactive ? facilities : [];

    const draw = (cell: MapCell) => {
        const isSelected = !!selected && selected.lat === cell.lat && selected.lng === cell.lng;
        const place = cell.label ?? 'Sekitar sini';
        const size = Math.min(48, 30 + Math.min(cell.total, 12) * 1.5);

        return (
            <MapMarker
                key={`${cell.lat}:${cell.lng}`}
                position={[cell.lat, cell.lng]}
                icon={<CountBadge count={cell.total} ring={cellColor(cell)} size={size} emphasis={isSelected} />}
                iconAnchor={[size / 2, size / 2]}
                zIndexOffset={isSelected ? 1000 : cell.open * 10}
                keyboard={interactive}
                title={`${place}: ${formatNumber(cell.total)} laporan`}
                eventHandlers={onSelect ? { click: () => onSelect(cell) } : undefined}
                {...({ total: cell.total, open: cell.open } as object)}
            >
                <MapTooltip side="top" sideOffset={size / 2 + 8} className="!w-52 !whitespace-normal !rounded-lg !px-3 !py-2">
                    <span className="block font-mono text-[11px] opacity-70">{formatNumber(cell.total)} laporan</span>
                    <span className="block text-[13px] leading-snug font-semibold">{place}</span>
                </MapTooltip>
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
            </MapMarker>
        );
    };

    const group = (name: string, subset: MapCell[]) => (
        <MapLayerGroup name={name}>
            <MapMarkerClusterGroup
                maxClusterRadius={44}
                showCoverageOnHover={false}
                iconSize={(_, cluster) => badgeSize(clusterTotal(cluster))}
                icon={(_, cluster) => <ClusterIcon cluster={cluster} />}
            >
                {subset.map(draw)}
            </MapMarkerClusterGroup>
        </MapLayerGroup>
    );

    const lock = interactive ? {} : { dragging: false, touchZoom: false, doubleClickZoom: false, boxZoom: false, keyboard: false, scrollWheelZoom: false };

    return (
        <MapFrame className={cn('min-h-[320px]', className)}>
            <MapLayers defaultTileLayer="Peta bersih" defaultLayerGroups={[OPEN_GROUP, DONE_GROUP, ...facilityTypesIn(shown).map(facilityGroupName)]}>
                <Map center={[region.latitude, region.longitude]} zoom={region.zoom} className={MAP_FILL} attributionControl scrollWheelZoom={false} {...lock}>
                    <MapTileLayer name="Peta bersih" {...TILE_PROPS} />
                    <MapTileLayer name="OpenStreetMap" rasterUrl="https://tile.openstreetmap.org/{z}/{x}/{y}.png" darkRasterUrl="https://tile.openstreetmap.org/{z}/{x}/{y}.png" />

                    {group(OPEN_GROUP, cells.filter((cell) => cell.open > 0))}
                    {group(DONE_GROUP, cells.filter((cell) => cell.open === 0))}
                    <FacilityLayers facilities={shown} />

                    <FitBounds points={cells.map((cell) => [cell.lat, cell.lng])} />
                    <FlyTo target={selected ? [selected.lat, selected.lng] : null} />

                    {interactive && (
                        <>
                            <MapLayersControl tileLayersLabel="Jenis peta" layerGroupsLabel="Tampilkan" position={CONTROL_POS.layers} />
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
            title="Cincin: laporan terbuka per kawasan"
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
