import { MorphingText } from '@/components/motion/morphing-text';
import type { ReactNode } from 'react';

export function AuthHeading({ title, children }: { eyebrow?: string; title: ReactNode; children?: ReactNode }) {
    return (
        <div className="mb-6 space-y-2">
            {typeof title === 'string' ? (
                <h1 aria-label={title} className="m-0">
                    <MorphingText
                        align="start"
                        text={title}
                        hoverText={title}
                        size={140}
                        textClassName="display text-[clamp(30px,4vw,40px)] leading-[1.05]"
                        circleClassName="bg-ink"
                        hoverClassName="!text-paper"
                    />
                </h1>
            ) : (
                <h1 className="display text-[clamp(30px,4vw,40px)] leading-[1.05]">{title}</h1>
            )}
            {children && <div className="text-[16px] leading-relaxed text-mute">{children}</div>}
        </div>
    );
}

export function Divider({ children }: { children: ReactNode }) {
    return (
        <div className="my-4 flex items-center gap-3">
            <span className="h-0 flex-1 border-t-2 border-dotted border-line-strong" />
            <span className="text-[14px] text-mute">{children}</span>
            <span className="h-0 flex-1 border-t-2 border-dotted border-line-strong" />
        </div>
    );
}

export function GoogleMark() {
    return (
        <svg viewBox="0 0 24 24" className="size-5" aria-hidden>
            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1z" />
            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23z" />
            <path fill="#FBBC05" d="M5.84 14.09A6.6 6.6 0 0 1 5.5 12c0-.73.13-1.43.34-2.09V7.07H2.18A11 11 0 0 0 1 12c0 1.78.43 3.45 1.18 4.93l3.66-2.84z" />
            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1A11 11 0 0 0 2.18 7.07l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38z" />
        </svg>
    );
}

export function GoogleButton({ label = 'Lanjutkan dengan Google' }: { label?: string }) {
    return (
        // Tautan biasa (bukan Inertia) karena mengarah ke halaman login Google
        <a
            href={route('google.redirect')}
            className="flex h-12 w-full items-center justify-center gap-2.5 rounded-xl bg-surface text-[16px] font-semibold ring-1 ring-line-strong transition-shadow hover:ring-ink/40"
        >
            <GoogleMark />
            {label}
        </a>
    );
}

export function StatusNote({ children }: { children: ReactNode }) {
    return <p className="mb-6 rounded-xl bg-moss-soft px-4 py-3 text-[15px] font-semibold text-moss">{children}</p>;
}
