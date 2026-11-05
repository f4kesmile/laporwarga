import { gsap, MOTION_OK, useGSAP } from '@/lib/gsap';
import { cn } from '@/lib/utils';
import { useRef, type ReactNode } from 'react';

/**
 * Tombol "magnet": saat kursor mendekat, elemen ikut tertarik ke arah kursor lalu memantul kembali
 * (GSAP quickTo + elastic). Hanya aktif untuk penunjuk halus (mouse/trackpad) dan bila pengguna tidak
 * meminta gerak dikurangi; di layar sentuh tombol diam seperti biasa.
 */
export function Magnetic({ children, strength = 0.3, className }: { children: ReactNode; strength?: number; className?: string }) {
    const ref = useRef<HTMLSpanElement>(null);

    useGSAP(
        () => {
            const el = ref.current;
            if (!el) return;

            gsap.matchMedia().add(`${MOTION_OK} and (hover: hover) and (pointer: fine)`, () => {
                const xTo = gsap.quickTo(el, 'x', { duration: 0.9, ease: 'elastic.out(1, 0.4)' });
                const yTo = gsap.quickTo(el, 'y', { duration: 0.9, ease: 'elastic.out(1, 0.4)' });

                const move = (event: PointerEvent) => {
                    const box = el.getBoundingClientRect();
                    // Pusat dihitung tanpa pergeseran saat ini agar tidak bergetar di tepi
                    const cx = box.left + box.width / 2 - Number(gsap.getProperty(el, 'x'));
                    const cy = box.top + box.height / 2 - Number(gsap.getProperty(el, 'y'));
                    xTo((event.clientX - cx) * strength);
                    yTo((event.clientY - cy) * strength);
                };
                const leave = () => {
                    xTo(0);
                    yTo(0);
                };

                el.addEventListener('pointermove', move);
                el.addEventListener('pointerleave', leave);

                return () => {
                    el.removeEventListener('pointermove', move);
                    el.removeEventListener('pointerleave', leave);
                };
            });
        },
        { scope: ref },
    );

    // Bantalan tak kasat mata memperluas area tarik di sekeliling tombol
    return (
        <span ref={ref} className={cn('-m-3 inline-block p-3', className)}>
            {children}
        </span>
    );
}
