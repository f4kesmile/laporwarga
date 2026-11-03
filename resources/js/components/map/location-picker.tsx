import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { LocationSource, Region } from '@/types';
import L from 'leaflet';
import { Crosshair, CircleNotch, MapPinSimpleLine } from '@phosphor-icons/react';
import { useEffect, useRef, useState } from 'react';
import { MapCanvas, pinIcon, type LeafletMap } from './map-canvas';

export interface PickedLocation {
    latitude: number;
    longitude: number;
    source: LocationSource;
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
    const mapRef = useRef<LeafletMap | null>(null);
    const markerRef = useRef<L.Marker | null>(null);
    const onChangeRef = useRef(onChange);
    onChangeRef.current = onChange;

    const [locating, setLocating] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [accuracy, setAccuracy] = useState<number | null>(null);

    const place = (latitude: number, longitude: number, source: LocationSource, fly = true) => {
        const map = mapRef.current;
        if (!map) return;

        const latlng = L.latLng(latitude, longitude);

        if (!markerRef.current) {
            const marker = L.marker(latlng, { draggable: true, icon: pinIcon(), keyboard: true, title: 'Titik lokasi laporan. Geser untuk memindahkan.' }).addTo(map);
            marker.on('dragend', () => {
                const { lat, lng } = marker.getLatLng();
                setAccuracy(null);
                onChangeRef.current({ latitude: lat, longitude: lng, source: 'pin' });
            });
            markerRef.current = marker;
        } else {
            markerRef.current.setLatLng(latlng);
        }

        if (fly) map.flyTo(latlng, Math.max(map.getZoom(), 17), { duration: 0.6 });
        onChangeRef.current({ latitude, longitude, source });
    };

    // Sinkronkan pin bila nilai berubah dari luar (misalnya titik dari foto atau draf)
    useEffect(() => {
        const map = mapRef.current;
        if (!map) return;

        if (!value) {
            markerRef.current?.remove();
            markerRef.current = null;
            return;
        }

        const latlng = L.latLng(value.latitude, value.longitude);

        if (!markerRef.current) {
            place(value.latitude, value.longitude, value.source, false);
            map.setView(latlng, Math.max(map.getZoom(), 17));
        } else if (!markerRef.current.getLatLng().equals(latlng, 1e-7)) {
            markerRef.current.setLatLng(latlng);
            map.setView(latlng, Math.max(map.getZoom(), 17));
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [value?.latitude, value?.longitude]);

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

            <MapCanvas
                label="Peta untuk menandai lokasi masalah. Ketuk peta untuk menaruh pin."
                center={[region.latitude, region.longitude]}
                zoom={region.zoom}
                scrollWheelZoom={false}
                gestureHandling={false}
                className="h-[280px] sm:h-[340px]"
                onReady={(map) => {
                    mapRef.current = map;
                    map.on('click', (event: L.LeafletMouseEvent) => {
                        setAccuracy(null);
                        setError(null);
                        place(event.latlng.lat, event.latlng.lng, 'pin', false);
                    });

                    if (value) {
                        place(value.latitude, value.longitude, value.source, false);
                        map.setView([value.latitude, value.longitude], 17);
                    }

                    return () => {
                        markerRef.current = null;
                        mapRef.current = null;
                    };
                }}
            />

            <p role="status" aria-live="polite" className={cn('text-[14px] leading-relaxed', error ? 'font-semibold text-signal' : 'text-mute')}>
                {error ??
                    (value
                        ? `Pin di ${value.latitude.toFixed(5)}, ${value.longitude.toFixed(5)}${accuracy ? ` (akurasi ±${accuracy} m)` : ''}. Geser pin bila kurang tepat.`
                        : (hint ?? `Ketuk peta untuk menaruh pin di lokasi masalah, atau pakai lokasi Anda. Peta berpusat di ${region.name}.`))}
            </p>
        </div>
    );
}
