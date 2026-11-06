import { cn } from '@/lib/utils';
import type { LatLngTuple } from 'leaflet';
import { useEffect } from 'react';
import { useMap } from 'react-leaflet';

/** Bingkai peta: sudut membulat, garis tipis, dan tinggi ditentukan pemakai (peta mengisi seluruh bingkai). */
export function MapFrame({ className, children }: { className?: string; children: React.ReactNode }) {
    return <div className={cn('relative isolate overflow-hidden rounded-[18px] border border-line bg-paper-2', className)}>{children}</div>;
}

/**
 * Penyedia ubin pilihan lewat .env (opsional). Bawaan: ubin vektor OpenFreeMap dengan cadangan
 * OpenStreetMap. VITE_MAP_STYLE_URL = gaya vektor (MapLibre), VITE_MAP_TILE_URL = ubin gambar (raster).
 */
const env = import.meta.env as Record<string, string | undefined>;
export const TILE_PROPS = {
    ...(env.VITE_MAP_STYLE_URL ? { vectorStyleUrl: env.VITE_MAP_STYLE_URL, darkVectorStyleUrl: env.VITE_MAP_STYLE_DARK_URL || env.VITE_MAP_STYLE_URL } : {}),
    ...(env.VITE_MAP_TILE_URL ? { rasterUrl: env.VITE_MAP_TILE_URL, darkRasterUrl: env.VITE_MAP_TILE_URL, rasterAttribution: env.VITE_MAP_ATTRIBUTION } : {}),
};

/** Ubin gambar OpenStreetMap untuk pilihan "OpenStreetMap" di kontrol jenis peta. */
export const OSM_RASTER = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';

/** Kelas untuk `<Map>` agar mengisi bingkai (komponen dasar memberi tinggi minimal 24rem). */
export const MAP_FILL = 'absolute inset-0 !min-h-0 !rounded-none';

/** Posisi kontrol: tumpukan tombol di sisi kanan (sasaran sentuh 40px), zoom di kanan bawah di atas atribusi. */
export const CONTROL_POS = {
    layers: 'top-2 right-2',
    fullscreen: 'top-14 right-2',
    locate: 'top-[6.5rem] right-2',
    zoom: 'right-2 bottom-8',
} as const;

/** Hitung ulang ukuran peta saat kontainernya berubah (panel dibuka, tab, layar penuh). */
export function AutoResize() {
    const map = useMap();

    useEffect(() => {
        const observer = new ResizeObserver(() => map.invalidateSize());
        observer.observe(map.getContainer());

        return () => observer.disconnect();
    }, [map]);

    return null;
}

/** Arahkan peta agar semua titik terlihat (atau ke satu titik bila hanya ada satu). */
export function FitBounds({ points, maxZoom = 17 }: { points: LatLngTuple[]; maxZoom?: number }) {
    const map = useMap();
    const key = points.map((point) => point.join(',')).join('|');

    useEffect(() => {
        // Peta di panel yang masih tertutup belum punya ukuran; hitung ulang begitu terlihat
        const fit = () => {
            if (points.length > 1) map.fitBounds(points, { padding: [36, 36], maxZoom, animate: false });
            else if (points.length === 1) map.setView(points[0], 16, { animate: false });
        };

        if (map.getSize().x === 0) {
            map.once('resize', fit);
            return () => {
                map.off('resize', fit);
            };
        }

        fit();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [key]);

    return <AutoResize />;
}

/** Terbang ke sebuah titik bila `target` berubah (mis. kawasan yang dipilih dari daftar). */
export function FlyTo({ target, zoom = 17 }: { target: LatLngTuple | null; zoom?: number }) {
    const map = useMap();
    const key = target ? target.join(',') : '';

    useEffect(() => {
        if (!target) return;
        if (map.getSize().x === 0) map.setView(target, zoom, { animate: false });
        else map.flyTo(target, Math.max(map.getZoom(), zoom), { duration: 0.7 });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [key]);

    return null;
}

/** Titik bulat berwarna untuk penanda (ikon dirender ke HTML oleh MapMarker). */
export function DotIcon({ color, size = 18, ring = true, outline }: { color: string; size?: number; ring?: boolean; outline?: string }) {
    return (
        <span
            style={{
                display: 'block',
                width: size,
                height: size,
                borderRadius: 999,
                background: color,
                border: outline ? `2.5px solid ${outline}` : undefined,
                boxSizing: 'border-box',
                boxShadow: ring ? '0 0 0 3px var(--c-surface), 0 2px 6px rgb(0 0 0 / .35)' : undefined,
            }}
        />
    );
}

/** Pin tetesan untuk titik lokasi laporan. Jangkar ikon: [17, 42]. */
export function PinIcon({ color = 'var(--c-coral)' }: { color?: string }) {
    return (
        <svg width="34" height="44" viewBox="0 0 34 44" aria-hidden="true" style={{ filter: 'drop-shadow(0 3px 4px rgb(0 0 0 / .35))' }}>
            <path d="M17 1C8.7 1 2 7.5 2 15.6 2 26.5 17 43 17 43s15-16.5 15-27.4C32 7.5 25.3 1 17 1Z" fill={color} stroke="var(--c-surface)" strokeWidth="2.5" />
            <circle cx="17" cy="15.5" r="5.5" fill="var(--c-surface)" />
        </svg>
    );
}

/**
 * Lencana jumlah untuk gugus dan kotak kawasan: lingkaran gelap berisi angka dengan cincin berwarna
 * (urgensi tertinggi atau jumlah laporan terbuka). `emphasis` menebalkan cincin untuk yang dipilih.
 */
export function CountBadge({ count, ring, size, emphasis = false }: { count: number; ring: string; size: number; emphasis?: boolean }) {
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
                fontSize: size >= 44 ? 14 : 13,
                fontWeight: 700,
                boxShadow: emphasis ? `0 0 0 3px var(--c-surface), 0 0 0 8px ${ring}` : `0 0 0 3px var(--c-surface), 0 0 0 6px ${ring}`,
            }}
        >
            {count}
        </span>
    );
}

/** Sisi lencana (px): makin banyak makin besar, dibatasi agar peta tidak tertutup. */
export const badgeSize = (count: number) => Math.min(56, 34 + Math.round(Math.sqrt(count) * 5));
