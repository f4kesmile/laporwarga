import { cn } from '@/lib/utils';
import L from 'leaflet';
import { useEffect, useRef, type ReactNode } from 'react';

export type LeafletMap = L.Map;

/*
 * Ubin peta: server OpenStreetMap standar cocok untuk pemakaian ringan. Untuk trafik besar, daftarkan
 * penyedia ubin sendiri (MapTiler, Stadia, dsb.) lalu isi VITE_MAP_TILE_URL dan VITE_MAP_ATTRIBUTION di .env.
 */
const TILES = (import.meta.env.VITE_MAP_TILE_URL as string | undefined) || 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const ATTRIBUTION =
    (import.meta.env.VITE_MAP_ATTRIBUTION as string | undefined) || '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';

interface MapCanvasProps {
    center: [number, number];
    zoom: number;
    /** Dipanggil sekali setelah peta siap; kembalikan fungsi pembersih bila perlu. */
    onReady?: (map: LeafletMap) => void | (() => void);
    scrollWheelZoom?: boolean;
    /** Di layar sentuh, satu jari menggulir halaman (bukan menggeser peta); dua jari menggeser dan memperbesar. */
    gestureHandling?: boolean;
    className?: string;
    label: string;
    children?: ReactNode;
}

/**
 * Pembungkus tipis Leaflet: satu peta per komponen, ubin OpenStreetMap, dan kontrol zoom di kanan bawah.
 * Mode gelap memakai filter CSS (kelas .lw-tiles) sehingga layar AMOLED tidak silau.
 */
export function MapCanvas({ center, zoom, onReady, scrollWheelZoom = false, gestureHandling = true, className, label, children }: MapCanvasProps) {
    const ref = useRef<HTMLDivElement>(null);
    const readyRef = useRef(onReady);
    readyRef.current = onReady;

    useEffect(() => {
        if (!ref.current) return;

        const map = L.map(ref.current, {
            center,
            zoom,
            zoomControl: false,
            scrollWheelZoom,
            dragging: !(gestureHandling && L.Browser.mobile),
            attributionControl: true,
        });

        L.tileLayer(TILES, { attribution: ATTRIBUTION, maxZoom: 19, className: 'lw-tiles' }).addTo(map);
        L.control.zoom({ position: 'bottomright', zoomInTitle: 'Perbesar', zoomOutTitle: 'Perkecil' }).addTo(map);

        const cleanup = readyRef.current?.(map);

        // Ukuran kontainer bisa berubah setelah render pertama (tata letak, tab, dialog)
        const observer = new ResizeObserver(() => map.invalidateSize());
        observer.observe(ref.current);

        return () => {
            observer.disconnect();
            if (typeof cleanup === 'function') cleanup();
            map.remove();
        };
        // Peta dibuat sekali; perubahan data ditangani lewat onReady di komponen pemakai (key)
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return (
        <div className={cn('relative isolate overflow-hidden rounded-[18px] border border-line bg-paper-2', className)}>
            <div ref={ref} role="application" aria-label={label} className="absolute inset-0" />
            {children}
        </div>
    );
}

/** Penanda bulat berwarna dengan cincin putih, sebagai ikon div Leaflet. */
export function dotIcon(color: string, size = 18, ring = true): L.DivIcon {
    return L.divIcon({
        className: 'lw-pin',
        iconSize: [size, size],
        iconAnchor: [size / 2, size / 2],
        html: `<span style="display:block;width:${size}px;height:${size}px;border-radius:999px;background:${color};${
            ring ? 'box-shadow:0 0 0 3px var(--c-surface),0 2px 6px rgb(0 0 0/.35);' : ''
        }"></span>`,
    });
}

/** Penanda tetesan (pin) untuk titik lokasi laporan yang bisa digeser. */
export function pinIcon(color = 'var(--c-coral)'): L.DivIcon {
    return L.divIcon({
        className: 'lw-pin',
        iconSize: [34, 44],
        iconAnchor: [17, 42],
        html: `<svg width="34" height="44" viewBox="0 0 34 44" aria-hidden="true" style="filter:drop-shadow(0 3px 4px rgb(0 0 0/.35))"><path d="M17 1C8.7 1 2 7.5 2 15.6 2 26.5 17 43 17 43s15-16.5 15-27.4C32 7.5 25.3 1 17 1Z" fill="${color}" stroke="var(--c-surface)" stroke-width="2.5"/><circle cx="17" cy="15.5" r="5.5" fill="var(--c-surface)"/></svg>`,
    });
}
