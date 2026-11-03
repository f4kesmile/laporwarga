import { cn } from '@/lib/utils';
import L from 'leaflet';
import { MapPin } from '@phosphor-icons/react';
import { MapCanvas, pinIcon } from './map-canvas';

/** Peta kecil dengan satu pin: lokasi sebuah laporan. Bisa digeser tetapi pin tidak bisa dipindah. */
export function PinMap({ latitude, longitude, label, className }: { latitude: number; longitude: number; label?: string | null; className?: string }) {
    return (
        <div className={cn('space-y-2', className)}>
            <MapCanvas
                key={`${latitude}:${longitude}`}
                label={`Lokasi laporan${label ? `: ${label}` : ''}`}
                center={[latitude, longitude]}
                zoom={17}
                className="h-[220px]"
                onReady={(map) => {
                    L.marker([latitude, longitude], { icon: pinIcon(), keyboard: false, interactive: false }).addTo(map);
                }}
            />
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
