import { MapLayerGroup, MapMarker, MapTooltip } from '@/components/shadcn/map';
import type { FacilityType } from '@/types';
import { Buildings, FirstAid, GraduationCap, MapPinSimple, Mosque, Storefront, type Icon } from '@phosphor-icons/react';

export interface MapFacility {
    id: number;
    name: string;
    type: FacilityType;
    lat: number;
    lng: number;
}

/** Fasilitas penting: satu ikon dan satu lapisan per jenis, supaya bisa disaring dari kontrol peta. */
export const FACILITY_META: Record<FacilityType, { label: string; Icon: Icon }> = {
    sekolah: { label: 'Sekolah', Icon: GraduationCap },
    kesehatan: { label: 'Kesehatan', Icon: FirstAid },
    pasar: { label: 'Pasar', Icon: Storefront },
    ibadah: { label: 'Tempat ibadah', Icon: Mosque },
    kantor: { label: 'Kantor', Icon: Buildings },
    lainnya: { label: 'Fasilitas lain', Icon: MapPinSimple },
};

export const facilityGroupName = (type: FacilityType) => `Fasilitas: ${FACILITY_META[type].label}`;

/** Jenis fasilitas yang benar-benar ada di data, urut seperti FACILITY_META. */
export function facilityTypesIn(facilities: MapFacility[]): FacilityType[] {
    return (Object.keys(FACILITY_META) as FacilityType[]).filter((type) => facilities.some((facility) => facility.type === type));
}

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

/** Satu lapisan per jenis fasilitas; pakai di dalam `<Map>` yang dibungkus `<MapLayers>`. */
export function FacilityLayers({ facilities }: { facilities: MapFacility[] }) {
    return (
        <>
            {facilityTypesIn(facilities).map((type) => (
                <MapLayerGroup key={type} name={facilityGroupName(type)}>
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
        </>
    );
}
