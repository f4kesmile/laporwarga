import { gsap, MOTION_OK } from '@/lib/gsap';
import { useEffect, useRef } from 'react';

/**
 * Kursor kustom di seluruh halaman:
 * - titik kecil yang cepat dan cincin yang menyusul lembut; cincin membesar di atas tautan dan tombol
 *   dan menampilkan label bila elemen punya `data-cursor="Buka"`;
 * - di atas judul apa pun (h1, h2, h3 atau `data-morph`) kursor berubah menjadi LENSA: lingkaran
 *   tumbuh dan di dalamnya tampil teks judul yang sama persis dengan warna terbalik, sejajar dengan
 *   judul di bawahnya, sehingga judul seperti "tersingkap" di dalam lubang kursor. Beberapa judul
 *   memberi teks lain lewat `data-morph-text` (efek morph).
 * Memakai mix-blend-mode: difference supaya titik dan cincin terbaca di atas foto maupun latar
 * terang/gelap. Kursor bawaan disembunyikan di area yang ada kursor kustomnya; di kolom isian, peta,
 * dan iframe kursor asli tetap dipakai. Hanya untuk mouse/trackpad dan bila pengguna tidak meminta
 * gerak dikurangi.
 */
export function SiteCursor() {
    const dot = useRef<HTMLDivElement>(null);
    const ring = useRef<HTMLDivElement>(null);
    const label = useRef<HTMLSpanElement>(null);
    const lens = useRef<HTMLDivElement>(null);
    const content = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const mm = gsap.matchMedia();

        mm.add(`${MOTION_OK} and (hover: hover) and (pointer: fine)`, () => {
            const d = dot.current;
            const r = ring.current;
            const l = label.current;
            const disc = lens.current;
            const text = content.current;
            if (!d || !r || !l || !disc || !text) return;

            const root = document.documentElement;
            const dx = gsap.quickTo(d, 'x', { duration: 0.12, ease: 'power3' });
            const dy = gsap.quickTo(d, 'y', { duration: 0.12, ease: 'power3' });
            const rx = gsap.quickTo(r, 'x', { duration: 0.45, ease: 'power3' });
            const ry = gsap.quickTo(r, 'y', { duration: 0.45, ease: 'power3' });
            const lx = gsap.quickTo(disc, 'x', { duration: 0.35, ease: 'power3' });
            const ly = gsap.quickTo(disc, 'y', { duration: 0.35, ease: 'power3' });

            gsap.set([d, r], { xPercent: -50, yPercent: -50, x: -100, y: -100 });
            gsap.set(disc, { xPercent: -50, yPercent: -50, x: -300, y: -300, width: 0, height: 0 });

            let shown = false;
            let lensTarget: HTMLElement | null = null;
            // Jarak isi teks dari tepi judul (padding + garis tepi), agar teks lensa sejajar dengan teks asli
            let inset = { x: 0, y: 0 };

            const show = (on: boolean) => {
                if (on === shown) return;
                shown = on;
                gsap.to([d, r], { autoAlpha: on ? 1 : 0, duration: 0.25, overwrite: 'auto' });
            };

            // Teks dalam lensa dipasang tepat di atas judul yang sedang disorot
            const place = () => {
                if (!lensTarget) return;
                const box = lensTarget.getBoundingClientRect();
                const w = disc.offsetWidth;
                const h = disc.offsetHeight;
                const x = Number(gsap.getProperty(disc, 'x'));
                const y = Number(gsap.getProperty(disc, 'y'));
                gsap.set(text, { x: box.left + inset.x - (x - w / 2), y: box.top + inset.y - (y - h / 2) });
            };

            const openLens = (target: HTMLElement) => {
                lensTarget = target;
                const box = target.getBoundingClientRect();
                const style = getComputedStyle(target);
                const px = (value: string) => parseFloat(value) || 0;
                inset = { x: px(style.paddingLeft) + px(style.borderLeftWidth), y: px(style.paddingTop) + px(style.borderTopWidth) };
                const contentWidth = box.width - inset.x - px(style.paddingRight) - px(style.borderRightWidth);
                // Lensa menyesuaikan ukuran huruf: judul kecil mendapat lingkaran kecil
                const size = Math.round(Math.min(190, Math.max(92, px(style.fontSize) * 3.2)));

                // Teks asli judul (efek menyingkap); beberapa judul memberi teks lain lewat data-morph-text
                text.textContent = target.dataset.morphText ?? target.innerText.trim();
                Object.assign(text.style, {
                    width: `${contentWidth}px`,
                    fontFamily: style.fontFamily,
                    fontSize: style.fontSize,
                    fontWeight: style.fontWeight,
                    fontStyle: style.fontStyle,
                    fontVariationSettings: style.fontVariationSettings,
                    fontFeatureSettings: style.fontFeatureSettings,
                    letterSpacing: style.letterSpacing,
                    lineHeight: style.lineHeight,
                    textAlign: style.textAlign,
                    textTransform: style.textTransform,
                });

                place();
                gsap.ticker.add(place);
                gsap.to([d, r], { autoAlpha: 0, duration: 0.15, overwrite: 'auto' });
                gsap.to(disc, { width: size, height: size, duration: 0.5, ease: 'power3.out', overwrite: 'auto' });
            };

            const closeLens = () => {
                if (!lensTarget) return;
                lensTarget = null;
                gsap.ticker.remove(place);
                gsap.to(disc, { width: 0, height: 0, duration: 0.35, ease: 'power3.inOut', overwrite: 'auto' });
                shown = false;
                show(true);
            };

            root.classList.add('site-cursor');

            const move = (event: PointerEvent) => {
                dx(event.clientX);
                dy(event.clientY);
                rx(event.clientX);
                ry(event.clientY);
                lx(event.clientX);
                ly(event.clientY);
                if (!lensTarget) show(true);
            };

            const state = (event: PointerEvent) => {
                const target = event.target as HTMLElement | null;

                // Area yang memakai kursor asli (isian, peta, iframe)
                if (target?.closest('input, textarea, select, [contenteditable], iframe, .leaflet-container, [data-cursor-hide]')) {
                    closeLens();
                    shown = true;
                    show(false);
                    return;
                }

                // Judul: kursor menjadi lensa. Judul yang sudah punya lensa sendiri (MorphingText) dilewati
                // Judul yang berisi atau berada di dalam tautan/tombol (mis. pertanyaan FAQ) dilewati: di sana
                // cincin biasa lebih tepat, dan tata letaknya tidak sejajar dengan teks lensa.
                const found = target?.closest<HTMLElement>('h1, h2, h3, [data-morph]') ?? null;
                const plain = found && !found.querySelector('button, a, input, select, textarea, [role="button"]') && !found.closest('button, a, summary, [role="button"]') && !/flex|grid/.test(getComputedStyle(found).display);
                const heading = plain ? found : null;
                if (heading && !target?.closest('[data-no-lens]') && heading !== lensTarget) {
                    closeLens();
                    openLens(heading);
                    return;
                }
                if (lensTarget && heading === lensTarget) return;
                closeLens();
                show(true);

                const tagged = target?.closest<HTMLElement>('[data-cursor]');
                const interactive = target?.closest('a, button, summary, [role="button"], label[for]');
                const caption = tagged?.dataset.cursor ?? '';

                l.textContent = caption;
                gsap.to(r, { width: caption ? 84 : interactive ? 56 : 34, height: caption ? 84 : interactive ? 56 : 34, duration: 0.35, ease: 'power3.out', overwrite: 'auto' });
                gsap.to(d, { scale: caption ? 0 : interactive ? 0.4 : 1, duration: 0.25, overwrite: 'auto' });
            };

            const leaveWindow = () => {
                closeLens();
                shown = true;
                show(false);
            };
            const down = () => gsap.to(r, { scale: 0.85, duration: 0.15, overwrite: 'auto' });
            const up = () => gsap.to(r, { scale: 1, duration: 0.3, ease: 'power3.out', overwrite: 'auto' });

            window.addEventListener('pointermove', move, { passive: true });
            window.addEventListener('pointerover', state, { passive: true });
            window.addEventListener('pointerdown', down);
            window.addEventListener('pointerup', up);
            document.addEventListener('pointerleave', leaveWindow);

            return () => {
                root.classList.remove('site-cursor');
                gsap.ticker.remove(place);
                window.removeEventListener('pointermove', move);
                window.removeEventListener('pointerover', state);
                window.removeEventListener('pointerdown', down);
                window.removeEventListener('pointerup', up);
                document.removeEventListener('pointerleave', leaveWindow);
            };
        });

        return () => mm.revert();
    }, []);

    return (
        <>
            {/* z-index sangat tinggi: kursor harus di atas dialog, menu, pop-up, peta layar penuh, dan toast (mereka memakai z-index hingga ratusan juta) */}
            <div ref={dot} aria-hidden className="pointer-events-none invisible fixed top-0 left-0 z-[2147483600] size-2 rounded-full bg-white mix-blend-difference" />
            <div
                ref={ring}
                aria-hidden
                className="pointer-events-none invisible fixed top-0 left-0 z-[2147483600] grid size-[34px] place-items-center rounded-full border border-white mix-blend-difference"
            >
                <span ref={label} className="text-[11px] font-semibold tracking-wide text-white uppercase" />
            </div>
            {/* Lensa judul: lingkaran gelap/terang (kebalikan tema) berisi teks judul dengan warna terbalik, sejajar dengan judul di bawahnya */}
            <div ref={lens} aria-hidden className="pointer-events-none fixed top-0 left-0 z-[2147483500] size-0 overflow-hidden rounded-full bg-ink">
                <div ref={content} className="absolute top-0 left-0 text-paper" />
            </div>
        </>
    );
}
