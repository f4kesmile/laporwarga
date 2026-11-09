import { gsap, MOTION_OK, useGSAP } from '@/lib/gsap';
import { Fragment, useRef } from 'react';

/**
 * Pernyataan besar yang "menyala" kata demi kata mengikuti gulir (scrub): kata mulai redup lalu menjadi
 * pekat saat teks melewati layar, naik atau turun sama saja. Teks utuh tetap tersedia bagi pembaca layar
 * dan tampil penuh bila pengguna meminta gerak dikurangi.
 */
export function ScrubText({ children, className }: { children: string; className?: string }) {
    const ref = useRef<HTMLParagraphElement>(null);

    useGSAP(
        () => {
            const el = ref.current;
            if (!el) return;

            gsap.matchMedia().add(MOTION_OK, () => {
                gsap.fromTo(
                    el.querySelectorAll('[data-w]'),
                    { opacity: 0.16 },
                    { opacity: 1, stagger: 0.12, ease: 'none', scrollTrigger: { trigger: el, start: 'top 82%', end: 'bottom 55%', scrub: true } },
                );
            });
        },
        { scope: ref },
    );

    return (
        <p ref={ref} aria-label={children} className={className}>
            {children.split(' ').map((word, index) => (
                <Fragment key={`${word}-${index}`}>
                    {index > 0 && ' '}
                    <span aria-hidden data-w>
                        {word}
                    </span>
                </Fragment>
            ))}
        </p>
    );
}
