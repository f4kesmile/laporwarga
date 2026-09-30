import { cn } from '@/lib/utils';
import type { AuthUser, PaginationLink } from '@/types';
import { Link } from '@inertiajs/react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useRef, type ReactNode } from 'react';
import { Button } from './button';

/** Ikon aplikasi: karcis antrean putih bertakik di atas dasar ungu. */
export function LogoMark({ className }: { className?: string }) {
    return (
        <svg viewBox="0 0 64 64" aria-hidden className={cn('size-8 shrink-0', className)}>
            <rect width="64" height="64" rx="15" fill="var(--c-violet)" />
            <path
                d="M13 20a4 4 0 0 1 4-4h30a4 4 0 0 1 4 4v7a5 5 0 0 0 0 10v7a4 4 0 0 1-4 4H17a4 4 0 0 1-4-4v-7a5 5 0 0 0 0-10Z"
                fill="var(--c-violet-ink)"
            />
            <path d="M39 20v24" stroke="var(--c-violet)" strokeWidth="2.4" strokeDasharray="2.4 3" />
            <rect x="19" y="24" width="14" height="4" rx="2" fill="var(--c-violet)" />
            <rect x="19" y="32" width="10" height="3" rx="1.5" fill="var(--c-violet)" opacity=".45" />
            <rect x="19" y="38" width="12" height="3" rx="1.5" fill="var(--c-violet)" opacity=".45" />
        </svg>
    );
}

export function Wordmark({ className }: { className?: string; light?: boolean }) {
    return (
        <span className={cn('inline-flex items-center gap-2.5', className)}>
            <LogoMark className="size-8" />
            <span className="text-[18px] font-bold tracking-[-0.02em] text-ink">LaporWarga</span>
        </span>
    );
}

export function Avatar({ user, className }: { user: Pick<AuthUser, 'name' | 'avatar' | 'initials'>; className?: string }) {
    return user.avatar ? (
        <img src={user.avatar} alt="" referrerPolicy="no-referrer" className={cn('size-9 rounded-full object-cover', className)} />
    ) : (
        <span aria-hidden className={cn('grid size-9 place-items-center rounded-full bg-accent-soft text-[13px] font-bold text-accent-text', className)}>
            {user.initials}
        </span>
    );
}

export function PageHeader({
    title,
    description,
    actions,
    className,
}: {
    eyebrow?: ReactNode;
    title: ReactNode;
    description?: ReactNode;
    actions?: ReactNode;
    className?: string;
}) {
    return (
        <header className={cn('flex flex-wrap items-end justify-between gap-x-8 gap-y-4', className)}>
            <div className="min-w-0 space-y-2">
                <h1 className="display text-[32px] sm:text-[40px]">{title}</h1>
                {description && <p className="max-w-[62ch] text-[18px] leading-relaxed text-mute">{description}</p>}
            </div>
            {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </header>
    );
}

export function Pagination({ links, className }: { links: PaginationLink[]; className?: string }) {
    if (links.length <= 3) {
        return null;
    }

    return (
        <nav aria-label="Halaman" className={cn('flex flex-wrap items-center gap-1', className)}>
            {links.map((link, index) => {
                const isPrev = index === 0;
                const isNext = index === links.length - 1;
                const label = isPrev ? <ChevronLeft className="size-4" /> : isNext ? <ChevronRight className="size-4" /> : link.label;
                const cls = cn(
                    'grid h-10 min-w-10 place-items-center rounded-xl px-3 font-mono text-[14px] font-bold transition-colors',
                    link.active ? 'bg-ink text-paper' : 'text-ink-2 hover:bg-paper-2',
                    !link.url && 'pointer-events-none opacity-30',
                );

                return link.url ? (
                    <Link
                        key={index}
                        href={link.url}
                        preserveScroll
                        className={cls}
                        aria-current={link.active ? 'page' : undefined}
                        aria-label={isPrev ? 'Sebelumnya' : isNext ? 'Berikutnya' : `Halaman ${link.label}`}
                    >
                        {label}
                    </Link>
                ) : (
                    <span key={index} className={cls} aria-hidden>
                        {label}
                    </span>
                );
            })}
        </nav>
    );
}

/** Slot karcis kosong: garis putus-putus berbentuk karcis. */
export function EmptyState({ title, description, action }: { title: string; description: string; action?: ReactNode; icon?: ReactNode }) {
    return (
        <div className="rounded-[18px] border-2 border-dashed border-line-strong px-6 py-14 text-center">
            <p className="text-[20px] font-bold">{title}</p>
            <p className="mx-auto mt-2 max-w-[44ch] text-[16px] leading-relaxed text-mute">{description}</p>
            {action && <div className="mt-6">{action}</div>}
        </div>
    );
}

export function Skeleton({ className }: { className?: string }) {
    return <div aria-hidden className={cn('animate-pulse rounded-lg bg-paper-2', className)} />;
}

/**
 * Dialog konfirmasi memakai elemen <dialog> native:
 * fokus terkunci, tombol Esc, dan backdrop tersedia tanpa library tambahan.
 */
export function ConfirmDialog({
    open,
    onClose,
    onConfirm,
    title,
    description,
    confirmLabel = 'Ya, lanjutkan',
    danger,
    loading,
    children,
}: {
    open: boolean;
    onClose: () => void;
    onConfirm?: () => void;
    title: string;
    description?: ReactNode;
    confirmLabel?: string;
    danger?: boolean;
    loading?: boolean;
    children?: ReactNode;
}) {
    const ref = useNativeDialog(open);

    return (
        <dialog
            ref={ref}
            onClose={onClose}
            onClick={(e) => e.target === ref.current && onClose()}
            className="ticket m-auto w-[min(92vw,420px)] p-0 text-ink shadow-lift backdrop:bg-ink/30 backdrop:backdrop-blur-[3px]"
        >
            <div className="space-y-2 px-6 pt-6 pb-5">
                <h2 className="text-[20px] font-bold">{title}</h2>
                {description && <div className="text-[16px] leading-relaxed text-mute">{description}</div>}
                {children && <div className="pt-3">{children}</div>}
            </div>
            {onConfirm && (
                <>
                    <div className="perforation" />
                    <div className="flex justify-end gap-2 px-6 py-4">
                        <Button type="button" variant="secondary" onClick={onClose}>
                            Batal
                        </Button>
                        <Button type="button" variant={danger ? 'danger' : 'primary'} loading={loading} onClick={onConfirm}>
                            {confirmLabel}
                        </Button>
                    </div>
                </>
            )}
        </dialog>
    );
}

/** Buka/tutup elemen <dialog> native mengikuti state React. */
function useNativeDialog(open: boolean) {
    const ref = useRef<HTMLDialogElement>(null);

    useEffect(() => {
        const dialog = ref.current;
        if (!dialog) return;
        if (open && !dialog.open) dialog.showModal();
        if (!open && dialog.open) dialog.close();
    }, [open]);

    return ref;
}

/**
 * Dialog berisi formulir (tambah/ubah data) dengan tombol Batal & Simpan di bawah.
 * Di HP dialog memenuhi lebar layar dan isinya bisa digulir.
 */
export function FormDialog({
    open,
    onClose,
    onSubmit,
    title,
    description,
    submitLabel = 'Simpan',
    loading,
    children,
}: {
    open: boolean;
    onClose: () => void;
    onSubmit: () => void;
    title: string;
    description?: ReactNode;
    submitLabel?: string;
    loading?: boolean;
    children: ReactNode;
}) {
    const ref = useNativeDialog(open);

    // Kursor langsung di isian pertama supaya bisa langsung mengetik
    useEffect(() => {
        if (open) ref.current?.querySelector<HTMLElement>('input:not([type=hidden]), textarea, select')?.focus();
    }, [open, ref]);

    return (
        <dialog
            ref={ref}
            onClose={onClose}
            onClick={(e) => e.target === ref.current && onClose()}
            className="ticket m-auto max-h-[92dvh] w-[min(94vw,520px)] overflow-hidden p-0 text-ink shadow-lift backdrop:bg-ink/30 backdrop:backdrop-blur-[3px]"
        >
            <form
                onSubmit={(e) => {
                    e.preventDefault();
                    onSubmit();
                }}
                className="flex max-h-[92dvh] flex-col"
            >
                <div className="space-y-1.5 px-6 pt-6">
                    <h2 className="text-[20px] font-bold">{title}</h2>
                    {description && <p className="text-[15px] leading-relaxed text-mute">{description}</p>}
                </div>
                <div className="flex-1 space-y-6 overflow-y-auto px-6 pt-5 pb-6">{children}</div>
                <div className="perforation" />
                <div className="flex justify-end gap-2 px-6 py-4">
                    <Button type="button" variant="secondary" onClick={onClose}>
                        Batal
                    </Button>
                    <Button type="submit" loading={loading}>
                        {submitLabel}
                    </Button>
                </div>
            </form>
        </dialog>
    );
}
