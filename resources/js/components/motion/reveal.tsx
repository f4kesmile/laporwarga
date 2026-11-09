import { cn } from '@/lib/utils';
import { gsap, MOTION_OK, scrollIn, useGSAP } from '@/lib/gsap';
import { createElement, Fragment, useRef, type ElementType, type ReactNode } from 'react';

interface RevealProps {
    children: ReactNode;
    className?: string;
    delay?: number;
    distance?: number;
    /** Argumen berikut dipertahankan agar pemanggil lama tetap valid; tidak dipakai. */
    offset?: number;
    inView?: boolean;
    direction?: string;
}

/** Blok yang naik dan memudar masuk (GSAP ScrollTrigger), dari bawah atau atas sesuai arah gulir. */
export function Reveal({ children, className, delay = 0, distance = 28 }: RevealProps) {
    const ref = useRef<HTMLDivElement>(null);

    useGSAP(
        () => {
            const el = ref.current;
            if (!el) return;

            gsap.matchMedia().add(MOTION_OK, () => {
                scrollIn(el, el, { y: distance, delay });
            });
        },
        { scope: ref },
    );

    return (
        <div ref={ref} className={className}>
            {children}
        </div>
    );
}

interface RevealTextProps {
    /** Teks; kata di antara tanda bintang (*kata*) diberi penekanan. */
    children: string;
    as?: ElementType;
    className?: string;
    delay?: number;
    stagger?: number;
    /** Teks lain yang tampil di lensa kursor saat judul disorot (bawaan: teks judul sendiri). */
    morphText?: string;
}

/**
 * Judul yang muncul kata demi kata, naik dari balik garis (atau turun dari atas bila digulir ke
 * atas). Teks lengkap tetap tersedia untuk pembaca layar lewat aria-label.
 */
export function RevealText({ children, as = 'h2', className, delay = 0, stagger = 0.05, morphText }: RevealTextProps) {
    const ref = useRef<HTMLElement>(null);

    useGSAP(
        () => {
            const el = ref.current;
            if (!el) return;

            gsap.matchMedia().add(MOTION_OK, () => {
                scrollIn(el, el.querySelectorAll('[data-word]'), { y: 110, unit: '%', delay, stagger, duration: 0.8, start: 'top 90%' });
            });
        },
        { scope: ref },
    );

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
        { ref, className, 'aria-label': plain, 'data-morph-text': morphText },
        words.map((word, index) => {
            const Tag = word.em ? 'em' : 'span';

            return (
                <Fragment key={`${word.text}-${index}`}>
                    {index > 0 && ' '}
                    <span aria-hidden className="inline-block overflow-hidden pb-[0.12em] align-bottom">
                        <span data-word className="inline-block">
                            <Tag className={cn(word.em && 'display-em')}>{word.text}</Tag>
                        </span>
                    </span>
                </Fragment>
            );
        }),
    );
}
