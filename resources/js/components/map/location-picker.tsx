import { Button } from '@/components/ui/button';
import { Map, MapFullscreenControl, MapMarker, MapTileLayer, MapZoomControl } from '@/components/shadcn/map';
import { cn } from '@/lib/utils';
import type { LocationSource, Region } from '@/types';
import type L from 'leaflet';
import { Crosshair, CircleNotch, MapPinSimpleLine } from '@phosphor-icons/react';
import { useEffect, useRef, useState, type RefObject } from 'react';
import { useMap, useMapEvents } from 'react-leaflet';
import { AutoResize, CONTROL_POS, TILE_PROPS, MAP_FILL, MapFrame, PinIcon } from './parts';

export interface PickedLocation {
    latitude: number;
    longitude: number;
    source: LocationSource;
}

/** Ketuk peta untuk menaruh pin. */
function ClickToPlace({ onPlace }: { onPlace: (lat: number, lng: number) => void }) {
    useMapEvents({ click: (event) => onPlace(event.latlng.lat, event.latlng.lng) });

    return null;
}

/** Peta ikut berpindah bila nilai berubah dari luar (GPS, foto, draf); ketukan dan geseran sendiri tidak memicunya. */
function SyncView({ value, skip }: { value: PickedLocation | null; skip: RefObject<string | null> }) {
    const map = useMap();
    const first = useRef(true);

    useEffect(() => {
        // Nilai awal sudah menjadi pusat peta; peta di panel yang tertutup juga belum punya ukuran
        if (first.current) {
            first.current = false;
            return;
        }
        if (!value) return;

        const key = `${value.latitude},${value.longitude}`;
        if (skip.current === key) {
            skip.current = null;
            return;
        }

        const target: [number, number] = [value.latitude, value.longitude];
        const zoom = Math.max(map.getZoom(), 17);
        if (map.getSize().x === 0) map.setView(target, zoom, { animate: false });
        else map.flyTo(target, zoom, { duration: 0.6 });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [value?.latitude, value?.longitude]);

    return null;
}

/** Pesan galat GPS dalam bahasa sehari-hari beserta jalan keluarnya. */
function geoMessage(error: GeolocationPositionError): string {
    if (error.code === error.PERMISSION_DENIED) {
        return 'Izin lokasi ditolak. Izinkan lokasi di pengaturan browser, atau tekan peta untuk menaruh pin.';
    }
    if (error.code === error.TIMEOUT) {
        return 'Mencari lokasi terlalu lama. Coba lagi di tempat terbuka, atau tekan peta untuk menaruh pin.';
    }
    return 'Lokasi perangkat tidak tersedia. Tekan peta untuk menaruh pin.';
}

/**
 * Pemilih lokasi laporan: tombol "Gunakan lokasi saya" (GPS), ketuk peta untuk menaruh pin,
 * dan geser pin untuk menyempurnakan. Terkendali: induk menyimpan nilainya.
 */
export function LocationPicker({
    region,
    value,
    onChange,
    hint,
    clearable = true,
    className,
}: {
    region: Pick<Region, 'latitude' | 'longitude' | 'zoom' | 'name'>;
    value: PickedLocation | null;
    onChange: (value: PickedLocation | null) => void;
    hint?: string;
    clearable?: boolean;
    className?: string;
}) {
    const skip = useRef<string | null>(null);

    const [locating, setLocating] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [accuracy, setAccuracy] = useState<number | null>(null);

    /** Pin ditaruh lewat ketukan atau geseran: peta tidak perlu terbang ke titiknya. */
    const dropPin = (latitude: number, longitude: number) => {
        skip.current = `${latitude},${longitude}`;
        setAccuracy(null);
        setError(null);
        onChange({ latitude, longitude, source: 'pin' });
    };

    const place = (latitude: number, longitude: number, source: LocationSource) => onChange({ latitude, longitude, source });

    const locate = () => {
        if (!('geolocation' in navigator)) {
            setError('Browser ini tidak mendukung lokasi. Tekan peta untuk menaruh pin.');
            return;
        }

        setLocating(true);
        setError(null);

        navigator.geolocation.getCurrentPosition(
            (position) => {
                setLocating(false);
                setAccuracy(Math.round(position.coords.accuracy));
                place(position.coords.latitude, position.coords.longitude, 'gps');
            },
            (failure) => {
                setLocating(false);
                setError(geoMessage(failure));
            },
            { enableHighAccuracy: true, timeout: 12000, maximumAge: 15000 },
        );
    };

    return (
        <div className={cn('space-y-3', className)}>
            <div className="flex flex-wrap items-center gap-2">
                <Button type="button" variant="outline" size="sm" icon={locating ? <CircleNotch className="size-4 animate-spin" /> : <Crosshair className="size-4" />} onClick={locate} disabled={locating}>
                    {locating ? 'Mencari lokasi…' : 'Gunakan lokasi saya'}
                </Button>
                {value && clearable && (
                    <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        icon={<MapPinSimpleLine className="size-4" />}
                        onClick={() => {
                            setAccuracy(null);
                            onChange(null);
                        }}
                    >
                        Hapus pin
                    </Button>
                )}
            </div>

            <MapFrame className="h-[280px] sm:h-[340px]">
                <Map
                    center={[value?.latitude ?? region.latitude, value?.longitude ?? region.longitude]}
                    zoom={value ? 17 : region.zoom}
                    className={MAP_FILL}
                    attributionControl
                    scrollWheelZoom={false}
                    aria-label="Peta untuk menandai lokasi masalah. Ketuk peta untuk menaruh pin."
                >
                    <MapTileLayer {...TILE_PROPS} />
                    <AutoResize />
                    <ClickToPlace onPlace={dropPin} />
                    <SyncView value={value} skip={skip} />
                    {value && (
                        <MapMarker
                            position={[value.latitude, value.longitude]}
                            icon={<PinIcon />}
                            iconAnchor={[17, 42]}
                            draggable
                            keyboard
                            title="Titik lokasi laporan. Geser untuk memindahkan."
                            eventHandlers={{
                                dragend: (event) => {
                                    const { lat, lng } = (event.target as L.Marker).getLatLng();
                                    dropPin(lat, lng);
                                },
                            }}
                        />
                    )}
                    <MapFullscreenControl position="top-2 right-2" />
                    <MapZoomControl position={CONTROL_POS.zoom} />
                </Map>
            </MapFrame>

            <p role="status" aria-live="polite" className={cn('text-[14px] leading-relaxed', error ? 'font-semibold text-signal' : 'text-mute')}>
                {error ??
                    (value
                        ? `Pin di ${value.latitude.toFixed(5)}, ${value.longitude.toFixed(5)}${accuracy ? ` (akurasi ±${accuracy} m)` : ''}. Geser pin bila kurang tepat.`
                        : (hint ?? `Ketuk peta untuk menaruh pin di lokasi masalah, atau pakai lokasi Anda. Peta berpusat di ${region.name}.`))}
            </p>
        </div>
    );
}
