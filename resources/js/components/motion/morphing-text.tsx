import { gsap, MOTION_OK, useGSAP } from '@/lib/gsap';
import { cn } from '@/lib/utils';
import { useRef } from 'react';

/**
 * Teks dengan kursor "morph" (diadaptasi dari komponen MagneticText 21st.dev): saat kursor masuk,
 * lingkaran berisi `hoverText` tumbuh di bawah kursor dan mengikutinya dengan lembut. Teks di dalam
 * lingkaran dipasang tepat di atas teks dasar (digeser berlawanan arah), jadi tampak seperti teks yang
 * "berganti" di dalam lubang berbentuk kursor. Memakai GSAP (quickTo + ticker) alih-alih rAF manual.
 *
 * Hanya aktif untuk mouse/trackpad dan bila pengguna tidak meminta gerak dikurangi; selain itu hanya
 * teks dasar yang tampil (lingkaran bersifat dekoratif dan disembunyikan dari pembaca layar).
 */
export function MorphingText({
    text,
    hoverText,
    size = 150,
    className,
    textClassName,
    circleClassName,
    hoverClassName,
    align = 'center',
}: {
    text: string;
    hoverText: string;
    /** Diameter lingkaran (px) saat tumbuh penuh. */
    size?: number;
    className?: string;
    /** Kelas tipografi; dipakai sama persis oleh teks dasar dan teks dalam lingkaran. */
    textClassName?: string;
    /** Warna lingkaran dan teks di dalamnya; bawaan: kebalikan tema (latar `paper`, teks `ink`). */
    circleClassName?: string;
    hoverClassName?: string;
    /** `start`: rata kiri dan teks boleh membungkus baris (judul halaman); `center`: satu baris di tengah. */
    align?: 'center' | 'start';
}) {
    const root = useRef<HTMLDivElement>(null);
    const circle = useRef<HTMLDivElement>(null);
    const inner = useRef<HTMLDivElement>(null);

    useGSAP(
        () => {
            const el = root.current;
            const disc = circle.current;
            const overlay = inner.current;
            if (!el || !disc || !overlay) return;

            gsap.matchMedia().add(`${MOTION_OK} and (hover: hover) and (pointer: fine)`, () => {
                const fit = () => gsap.set(overlay, { width: el.offsetWidth, height: el.offsetHeight });
                const observer = new ResizeObserver(fit);
                observer.observe(el);
                fit();

                gsap.set(disc, { xPercent: -50, yPercent: -50, width: 0, height: 0 });
                const xTo = gsap.quickTo(disc, 'x', { duration: 0.35, ease: 'power3' });
                const yTo = gsap.quickTo(disc, 'y', { duration: 0.35, ease: 'power3' });

                // Teks dalam selalu digeser berlawanan dengan lingkaran agar sejajar dengan teks dasar
                const align = () => {
                    gsap.set(overlay, { x: -Number(gsap.getProperty(disc, 'x')), y: -Number(gsap.getProperty(disc, 'y')) });
                };

                const point = (event: PointerEvent) => {
                    const box = el.getBoundingClientRect();
                    return { x: event.clientX - box.left, y: event.clientY - box.top };
                };
                const enter = (event: PointerEvent) => {
                    const { x, y } = point(event);
                    gsap.set(disc, { x, y });
                    align();
                    gsap.ticker.add(align);
                    gsap.to(disc, { width: size, height: size, duration: 0.5, ease: 'power3.out', overwrite: 'auto' });
                };
                const move = (event: PointerEvent) => {
                    const { x, y } = point(event);
                    xTo(x);
                    yTo(y);
                };
                const leave = () => {
                    gsap.to(disc, { width: 0, height: 0, duration: 0.4, ease: 'power3.inOut', overwrite: 'auto', onComplete: () => gsap.ticker.remove(align) });
                };

                el.addEventListener('pointerenter', enter);
                el.addEventListener('pointermove', move);
                el.addEventListener('pointerleave', leave);

                return () => {
                    observer.disconnect();
                    gsap.ticker.remove(align);
                    el.removeEventListener('pointerenter', enter);
                    el.removeEventListener('pointermove', move);
                    el.removeEventListener('pointerleave', leave);
                };
            });
        },
        { scope: root, dependencies: [size] },
    );

    return (
        <div
            ref={root}
            data-no-lens
            className={cn(
                'relative select-none [@media(hover:hover)_and_(pointer:fine)]:cursor-none',
                align === 'center' ? 'inline-flex items-center justify-center' : 'block w-fit max-w-full text-left',
                className,
            )}
        >
            <span className={cn(align === 'center' ? 'whitespace-nowrap' : 'block', textClassName)}>{text}</span>

            <div ref={circle} aria-hidden className={cn('pointer-events-none absolute top-0 left-0 size-0 overflow-hidden rounded-full bg-paper', circleClassName)}>
                <div ref={inner} className={cn('absolute top-1/2 left-1/2 flex', align === 'center' ? 'items-center justify-center' : 'items-start justify-start text-left')}>
                    <span className={cn(align === 'center' ? 'whitespace-nowrap' : 'block', 'text-ink', textClassName, hoverClassName)}>{hoverText}</span>
                </div>
            </div>
        </div>
    );
}
