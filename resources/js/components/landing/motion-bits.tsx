import { animate, useInView, useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';

const EASE = [0.16, 1, 0.3, 1] as const;

/** Angka yang menghitung naik saat terlihat; langsung menampilkan nilai akhir bila gerakan dikurangi. */
export function CountUp({ value, suffix = '' }: { value: number; suffix?: string }) {
    const ref = useRef<HTMLSpanElement>(null);
    const inView = useInView(ref, { once: true });
    const reduced = useReducedMotion();
    const [display, setDisplay] = useState(reduced ? value : 0);

    useEffect(() => {
        if (reduced) {
            setDisplay(value);
            return;
        }
        if (!inView) return;
        const controls = animate(0, value, { duration: 1.6, ease: EASE, onUpdate: (v) => setDisplay(Math.round(v)) });
        return () => controls.stop();
    }, [inView, value, reduced]);

    return (
        <span ref={ref} className="tabular-nums">
            {new Intl.NumberFormat('id-ID').format(display)}
            {suffix}
        </span>
    );
}
