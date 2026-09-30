import { animate, motion, useInView, useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState, type ReactNode } from 'react';

const EASE = [0.16, 1, 0.3, 1] as const;

/** Muncul halus saat masuk viewport; tampil statis bila pengguna memilih "kurangi gerakan". */
export function FadeIn({ children, delay = 0, className }: { children: ReactNode; delay?: number; className?: string }) {
    const reduced = useReducedMotion();

    if (reduced) {
        return <div className={className}>{children}</div>;
    }

    return (
        <motion.div
            className={className}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-8% 0px' }}
            transition={{ duration: 0.8, delay, ease: EASE }}
        >
            {children}
        </motion.div>
    );
}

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
