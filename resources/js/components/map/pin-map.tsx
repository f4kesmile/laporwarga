import { Map, MapFullscreenControl, MapMarker, MapTileLayer, MapZoomControl } from '@/components/shadcn/map';
import { cn } from '@/lib/utils';
import { MapPin } from '@phosphor-icons/react';
import { AutoResize, CONTROL_POS, TILE_PROPS, MAP_FILL, MapFrame, PinIcon } from './parts';

/** Peta kecil dengan satu pin: lokasi sebuah laporan. Bisa digeser dan diperbesar, tetapi pin tidak bisa dipindah. */
export function PinMap({ latitude, longitude, label, className }: { latitude: number; longitude: number; label?: string | null; className?: string }) {
    return (
        <div className={cn('space-y-2', className)}>
            <MapFrame className="h-[220px]">
                <Map key={`${latitude}:${longitude}`} center={[latitude, longitude]} zoom={17} className={MAP_FILL} attributionControl scrollWheelZoom={false}>
                    <MapTileLayer {...TILE_PROPS} />
                    <AutoResize />
                    <MapMarker position={[latitude, longitude]} icon={<PinIcon />} iconAnchor={[17, 42]} interactive={false} keyboard={false} title={label ? `Lokasi laporan: ${label}` : 'Lokasi laporan'} />
                    <MapFullscreenControl position="top-2 right-2" />
                    <MapZoomControl position={CONTROL_POS.zoom} />
                </Map>
            </MapFrame>
            <a
                href={`https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-10 items-center gap-1.5 text-[15px] font-semibold text-accent-text hover:underline"
            >
                <MapPin className="size-4" /> Buka rute di Google Maps
            </a>
        </div>
    );
}
