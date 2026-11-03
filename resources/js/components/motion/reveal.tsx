import { cn } from '@/lib/utils';
import { motion, useInView } from 'motion/react';
import { createElement, useEffect, useRef, useState, type ElementType, type ReactNode } from 'react';

/*
 * Arah gulir terakhir, dibaca sekali oleh semua elemen animasi. Elemen yang keluar layar sambil
 * digulir ke bawah akan kembali masuk dari atas saat digulir naik, dan sebaliknya.
 */
let direction: 'down' | 'up' = 'down';

if (typeof window !== 'undefined') {
    let lastY = window.scrollY;

    window.addEventListener(
        'scroll',
        () => {
            const y = window.scrollY;
            if (Math.abs(y - lastY) > 2) direction = y > lastY ? 'down' : 'up';
            lastY = y;
        },
        { passive: true },
    );
}

/** Posisi "tersembunyi" berikutnya: asalnya bergantung pada arah gulir saat elemen keluar layar. */
function useHiddenOffset(inView: boolean, distance: number) {
    const [offset, setOffset] = useState(distance);

    useEffect(() => {
        if (!inView) setOffset(direction === 'down' ? -distance : distance);
    }, [inView, distance]);

    return offset;
}

interface RevealProps {
    children: ReactNode;
    className?: string;
    delay?: number;
    distance?: number;
    /** Argumen berikut dipertahankan agar mudah menggantikan komponen lama; tidak dipakai. */
    offset?: number;
    inView?: boolean;
    direction?: string;
}

/** Blok yang naik dan memudar masuk setiap kali tampil, dari bawah atau atas sesuai arah gulir. */
export function Reveal({ children, className, delay = 0, distance = 28 }: RevealProps) {
    const ref = useRef<HTMLDivElement>(null);
    const inView = useInView(ref, { amount: 0.2 });
    const hidden = useHiddenOffset(inView, distance);

    return (
        <motion.div
            ref={ref}
            className={className}
            initial={{ opacity: 0, y: distance }}
            animate={inView ? { opacity: 1, y: 0 } : { opacity: 0, y: hidden }}
            transition={{ duration: 0.75, delay: inView ? delay : 0, ease: [0.16, 1, 0.3, 1] }}
        >
            {children}
        </motion.div>
    );
}

interface RevealTextProps {
    /** Teks; kata di antara tanda bintang (*kata*) diberi penekanan. */
    children: string;
    as?: ElementType;
    className?: string;
    delay?: number;
    stagger?: number;
}

/**
 * Judul yang muncul kata demi kata dengan gerak naik dari balik garis (atau turun dari atas
 * bila digulir ke atas). Teks lengkap tetap tersedia untuk pembaca layar.
 */
export function RevealText({ children, as = 'h2', className, delay = 0, stagger = 0.045 }: RevealTextProps) {
    const ref = useRef<HTMLElement>(null);
    const inView = useInView(ref, { amount: 0.4 });
    const hidden = useHiddenOffset(inView, 1);

    // "Dari *beres*, semua" -> [{text:'Dari'}, {text:'beres,', em:true}, ...]
    const words: { text: string; em: boolean }[] = [];
    children.split(/(\*[^*]+\*)/).forEach((part) => {
        const em = part.startsWith('*') && part.endsWith('*');
        part
            .replace(/\*/g, '')
            .split(/\s+/)
            .filter(Boolean)
            .forEach((text) => words.push({ text, em }));
    });

    // Tanda baca yang berdiri sendiri (misalnya titik setelah kata bertekanan) menempel ke kata sebelumnya
    for (let i = words.length - 1; i > 0; i--) {
        if (/^[.,!?;:]+$/.test(words[i].text)) {
            words[i - 1].text += words[i].text;
            words.splice(i, 1);
        }
    }

    const plain = children.replace(/\*/g, '');

    return createElement(
        as,
        { ref, className, 'aria-label': plain },
        words.map((word, index) => {
            const Tag = word.em ? 'em' : 'span';

            return (
                <span key={`${word.text}-${index}`} aria-hidden className="inline-block overflow-hidden pb-[0.12em] align-bottom">
                    <motion.span
                        className="inline-block"
                        initial={{ y: '110%', opacity: 0 }}
                        animate={inView ? { y: '0%', opacity: 1 } : { y: hidden < 0 ? '-110%' : '110%', opacity: 0 }}
                        transition={{ duration: 0.7, delay: inView ? delay + index * stagger : 0, ease: [0.16, 1, 0.3, 1] }}
                    >
                        <Tag className={cn(word.em && 'display-em')}>{word.text}</Tag>
                        {index < words.length - 1 && ' '}
                    </motion.span>
                </span>
            );
        }),
    );
}
