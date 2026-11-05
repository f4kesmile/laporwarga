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
import { cn } from '@/lib/utils';
import type { FacilityType, Region, Urgency } from '@/types';
import type { MarkerCluster } from 'leaflet';
import { Link } from '@inertiajs/react';
import { Buildings, FirstAid, GraduationCap, MapPinSimple, Mosque, Storefront, type Icon } from '@phosphor-icons/react';
import { ScaleLegend } from './legend';
import { CONTROL_POS, DotIcon, FitBounds, MAP_FILL, MapFrame } from './parts';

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

/** Sisi gugus (px): makin banyak laporan makin besar, dibatasi agar peta tidak tertutup. */
const clusterSize = (count: number) => Math.min(56, 34 + Math.round(Math.sqrt(count) * 5));

/**
 * Gugus laporan: lingkaran gelap berisi jumlah, dengan cincin berwarna menurut laporan paling mendesak
 * di dalamnya (merah bila ada yang tinggi atau terlambat, kuning bila ada yang sedang, hijau selebihnya).
 */
function ClusterIcon({ count, cluster }: { count: number; cluster: MarkerCluster }) {
    const children = cluster.getAllChildMarkers().map((marker) => marker.options as { urgency?: string | null; overdue?: boolean });
    const worst = children.some((child) => child.urgency === 'tinggi' || child.overdue) ? 'tinggi' : children.some((child) => child.urgency === 'sedang') ? 'sedang' : 'rendah';
    const ring = URGENCY_COLOR[worst];
    const size = clusterSize(count);

    return (
        <span
            style={{
                display: 'grid',
                placeItems: 'center',
                width: size,
                height: size,
                borderRadius: 999,
                background: 'var(--c-ink)',
                color: 'var(--c-bg)',
                fontFamily: 'var(--font-mono)',
                fontSize: 13,
                fontWeight: 700,
                boxShadow: `0 0 0 3px var(--c-surface), 0 0 0 6px ${ring}`,
            }}
        >
            {count}
        </span>
    );
}

const REPORTS_GROUP = 'Laporan warga';

/** Fasilitas penting: satu ikon dan satu lapisan per jenis, supaya bisa disaring dari kontrol peta. */
const FACILITY_META: Record<FacilityType, { label: string; Icon: Icon }> = {
    sekolah: { label: 'Sekolah', Icon: GraduationCap },
    kesehatan: { label: 'Kesehatan', Icon: FirstAid },
    pasar: { label: 'Pasar', Icon: Storefront },
    ibadah: { label: 'Tempat ibadah', Icon: Mosque },
    kantor: { label: 'Kantor', Icon: Buildings },
    lainnya: { label: 'Fasilitas lain', Icon: MapPinSimple },
};

/** Penanda fasilitas: kotak bersudut dengan ikon jenisnya (berbeda dari titik bulat laporan). */
function FacilityIcon({ type }: { type: FacilityType }) {
    const { Icon } = FACILITY_META[type] ?? FACILITY_META.lainnya;

    return (
        <span
            style={{
                display: 'grid',
                placeItems: 'center',
                width: 24,
                height: 24,
                borderRadius: 8,
                background: 'var(--c-surface)',
                border: '2px solid var(--c-azure)',
                color: 'var(--c-azure)',
                boxShadow: '0 2px 6px rgb(0 0 0 / .3)',
            }}
        >
            <Icon size={14} weight="fill" />
        </span>
    );
}

/**
 * Peta kerja admin/lurah: laporan sebagai titik berwarna urgensi (dikelompokkan otomatis bila rapat),
 * fasilitas penting sebagai lapisan yang bisa dimatikan. Tooltip saat sorot, popup berisi ringkasan dan
 * tautan ke laporan saat diketuk, plus pilihan jenis peta, layar penuh, lokasi saya, dan zoom.
 */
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
    const facilityTypes = showFacilities ? (Object.keys(FACILITY_META) as FacilityType[]).filter((type) => facilities.some((facility) => facility.type === type)) : [];
    const groupName = (type: FacilityType) => `Fasilitas: ${FACILITY_META[type].label}`;
    const groups = [REPORTS_GROUP, ...facilityTypes.map(groupName)];

    return (
        <MapFrame className={cn('min-h-[420px]', className)}>
            <MapLayers defaultTileLayer="Peta bersih" defaultLayerGroups={groups}>
                <Map center={[region.latitude, region.longitude]} zoom={region.zoom} className={MAP_FILL} attributionControl scrollWheelZoom={false}>
                    <MapTileLayer name="Peta bersih" />
                    <MapTileLayer name="OpenStreetMap" rasterUrl="https://tile.openstreetmap.org/{z}/{x}/{y}.png" darkRasterUrl="https://tile.openstreetmap.org/{z}/{x}/{y}.png" />

                    <MapLayerGroup name={REPORTS_GROUP}>
                        <MapMarkerClusterGroup maxClusterRadius={46} iconSize={clusterSize} icon={(count, cluster) => <ClusterIcon count={count} cluster={cluster} />}>
                            {reports.map((report) => (
                                <MapMarker
                                    key={report.id}
                                    position={[report.lat, report.lng]}
                                    icon={<DotIcon color={report.urgency ? URGENCY_COLOR[report.urgency] : 'transparent'} outline={report.urgency ? undefined : URGENCY_COLOR.none} size={report.overdue ? 24 : 20} />}
                                    iconAnchor={[report.overdue ? 12 : 10, report.overdue ? 12 : 10]}
                                    zIndexOffset={(report.score ?? 0) * 10}
                                    title={`${report.ticket} ${report.title}`}
                                    {...({ urgency: report.urgency, overdue: report.overdue } as object)}
                                >
                                    <MapTooltip side="top" sideOffset={14} className="!w-56 !whitespace-normal !rounded-lg !px-3 !py-2">
                                        <span className="block font-mono text-[11px] opacity-70">{report.ticket}</span>
                                        <span className="line-clamp-2 block text-[13px] leading-snug font-semibold">{report.title}</span>
                                    </MapTooltip>
                                    <MapPopup>
                                        <div className="font-mono text-xs font-semibold">{report.ticket}</div>
                                        <div className="mt-1 font-semibold">{report.title}</div>
                                        <div className="text-muted-foreground mt-1 text-sm">
                                            {report.category ?? 'Belum berkategori'}
                                            {report.score !== null ? ` · skor ${report.score}` : ''}
                                            {report.overdue ? ' · terlambat' : ''}
                                        </div>
                                        <Link href={report.url} className="mt-3 inline-block text-sm font-semibold underline underline-offset-4">
                                            Buka laporan
                                        </Link>
                                    </MapPopup>
                                </MapMarker>
                            ))}
                        </MapMarkerClusterGroup>
                    </MapLayerGroup>

                    {facilityTypes.map((type) => (
                        <MapLayerGroup key={type} name={groupName(type)}>
                            {facilities
                                .filter((facility) => facility.type === type)
                                .map((facility) => (
                                    <MapMarker
                                        key={`f${facility.id}`}
                                        position={[facility.lat, facility.lng]}
                                        icon={<FacilityIcon type={type} />}
                                        iconAnchor={[12, 12]}
                                        zIndexOffset={-1000}
                                        title={`${FACILITY_META[type].label}: ${facility.name}`}
                                    >
                                        <MapTooltip side="top" sideOffset={14} className="!w-48 !whitespace-normal !rounded-lg !px-3 !py-2">
                                            <span className="block font-mono text-[11px] opacity-70">{FACILITY_META[type].label}</span>
                                            <span className="block text-[13px] leading-snug font-semibold">{facility.name}</span>
                                        </MapTooltip>
                                    </MapMarker>
                                ))}
                        </MapLayerGroup>
                    ))}

                    <FitBounds points={reports.map((report) => [report.lat, report.lng])} />

                    <MapLayersControl tileLayersLabel="Jenis peta" layerGroupsLabel="Tampilkan" position={CONTROL_POS.layers} />
                    <MapFullscreenControl position={CONTROL_POS.fullscreen} />
                    <MapLocateControl position={CONTROL_POS.locate} />
                    <MapZoomControl position={CONTROL_POS.zoom} />
                </Map>
            </MapLayers>
        </MapFrame>
    );
}

export function UrgencyLegend({ className }: { className?: string }) {
    return (
        <ScaleLegend
            title="Urgensi laporan"
            className={className}
            steps={[
                { label: 'rendah', color: 'bg-teal' },
                { label: 'sedang', color: 'bg-sun' },
                { label: 'tinggi', color: 'bg-signal' },
            ]}
            extra={{ label: 'fasilitas', color: 'bg-azure' }}
        />
    );
}
