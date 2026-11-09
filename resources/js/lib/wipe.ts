/**
 * Arah sapuan (wipe) yang dipakai bersama oleh ganti tema dan pindah halaman. Panel berwarna polos
 * menyapu layar lewat `clip-path` saja (ringan, tanpa blur dan tanpa pudar): `from` = belum terlihat,
 * `to` = menutup penuh, `out` = keluar ke sisi seberang (arah sapuan sama sampai selesai).
 */
export type WipeDirection = 'top-bottom' | 'bottom-top' | 'left-right' | 'right-left';

export const WIPE_CLIP: Record<WipeDirection, { from: string; to: string; out: string }> = {
    'top-bottom': { from: 'inset(0% 0% 100% 0%)', to: 'inset(0% 0% 0% 0%)', out: 'inset(100% 0% 0% 0%)' },
    'bottom-top': { from: 'inset(100% 0% 0% 0%)', to: 'inset(0% 0% 0% 0%)', out: 'inset(0% 0% 100% 0%)' },
    'left-right': { from: 'inset(0% 100% 0% 0%)', to: 'inset(0% 0% 0% 0%)', out: 'inset(0% 0% 0% 100%)' },
    'right-left': { from: 'inset(0% 0% 0% 100%)', to: 'inset(0% 0% 0% 0%)', out: 'inset(0% 100% 0% 0%)' },
};

/** Posisi awal tulisan di dalam panel (persen): tulisan ikut datang dari sisi sapuan dan keluar ke sisi seberang. */
export const WIPE_WORD: Record<WipeDirection, { from: { xPercent: number; yPercent: number }; out: { xPercent: number; yPercent: number } }> = {
    'top-bottom': { from: { xPercent: 0, yPercent: -105 }, out: { xPercent: 0, yPercent: 105 } },
    'bottom-top': { from: { xPercent: 0, yPercent: 105 }, out: { xPercent: 0, yPercent: -105 } },
    'left-right': { from: { xPercent: -105, yPercent: 0 }, out: { xPercent: 105, yPercent: 0 } },
    'right-left': { from: { xPercent: 105, yPercent: 0 }, out: { xPercent: -105, yPercent: 0 } },
};

const AUTH_PATH = /^\/(login|register|forgot-password|reset-password|two-factor-challenge|user\/|email\/)/;
const depth = (path: string) => path.split('/').filter(Boolean).length;

/**
 * Arah sapuan untuk perpindahan halaman: masuk lebih dalam (mis. beranda ke peta, daftar ke detail) =
 * kanan ke kiri; naik ke halaman induk = kiri ke kanan; halaman selevel (menu samping) atau ke/dari
 * halaman masuk = atas ke bawah.
 */
export function pageDirection(from: string, to: string): WipeDirection {
    if (AUTH_PATH.test(from) || AUTH_PATH.test(to)) return 'top-bottom';

    const deeper = depth(to) - depth(from);

    return deeper > 0 ? 'right-left' : deeper < 0 ? 'left-right' : 'top-bottom';
}
