import { MorphingText } from '@/components/motion/morphing-text';
import { cn } from '@/lib/utils';
import type { AuthUser, PaginationLink } from '@/types';
import { Avatar as HeroAvatar, Modal, Pagination as HeroPagination, Skeleton as HeroSkeleton } from '@heroui/react';
import { router } from '@inertiajs/react';
import { useEffect, useRef, type ReactNode } from 'react';
import { Button } from './button';

/** Ikon aplikasi: karcis antrean putih bertakik di atas dasar biru, dengan satu titik kuning sebagai tanda "dipanggil". */
export function LogoMark({ className }: { className?: string }) {
    return (
        <svg viewBox="0 0 64 64" aria-hidden className={cn('size-8 shrink-0', className)}>
            <rect width="64" height="64" rx="18" fill="#0c0c0d" />
            <path
                d="M13 20a4 4 0 0 1 4-4h30a4 4 0 0 1 4 4v7a5 5 0 0 0 0 10v7a4 4 0 0 1-4 4H17a4 4 0 0 1-4-4v-7a5 5 0 0 0 0-10Z"
                fill="#ffffff"
            />
            <path d="M39 20v24" stroke="#0c0c0d" strokeWidth="2.2" strokeDasharray="2.4 3" />
            <circle cx="26" cy="27" r="3.4" fill="#ef4f8a" />
            <circle cx="26" cy="37" r="3.4" fill="#0f9d6e" />
            <circle cx="45" cy="32" r="4" fill="#ffbf1f" />
        </svg>
    );
}

export function Wordmark({ className, region, inline }: { className?: string; light?: boolean; region?: string; inline?: boolean }) {
    // Versi navbar: satu baris kecil, nama wilayah di sebelahnya (disembunyikan di layar sempit)
    if (inline) {
        return (
            <span className={cn('inline-flex min-w-0 items-center gap-2', className)}>
                <LogoMark className="size-6 sm:size-8" />
                <span className="text-[16px] font-semibold tracking-[-0.03em] sm:text-[19px] whitespace-nowrap">Lapor Warga</span>
                {region && (
                    <>
                        <span aria-hidden className="hidden h-4 w-px bg-current opacity-30 sm:block" />
                        <span className="hidden max-w-[12rem] truncate text-[13px] opacity-70 sm:block sm:text-[15px]">{region}</span>
                    </>
                )}
            </span>
        );
    }

    return (
        <span className={cn('inline-flex min-w-0 items-center gap-2.5', className)}>
            <LogoMark className="size-8" />
            <span className="min-w-0 leading-tight">
                <span className="block text-[18px] font-extrabold tracking-[-0.03em] text-ink whitespace-nowrap">Lapor Warga</span>
                {region && <span className="block max-w-[11rem] truncate text-[12px] font-semibold text-mute">{region}</span>}
            </span>
        </span>
    );
}

/** Avatar HeroUI: foto profil, atau inisial bila tidak ada foto. */
export function Avatar({ user, className }: { user: Pick<AuthUser, 'name' | 'avatar' | 'initials'>; className?: string }) {
    return (
        <HeroAvatar aria-hidden className={cn('size-9 shrink-0', className)}>
            {user.avatar && <HeroAvatar.Image src={user.avatar} alt="" referrerPolicy="no-referrer" />}
            <HeroAvatar.Fallback className="bg-accent-soft text-[13px] font-bold text-accent-text">{user.initials}</HeroAvatar.Fallback>
        </HeroAvatar>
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
        <header className={cn('flex flex-wrap items-end justify-between gap-x-8 gap-y-5 border-b border-line pb-8', className)}>
            <div className="min-w-0 space-y-3">
                {typeof title === 'string' ? (
                    // Judul tersingkap dengan warna terbalik di bawah kursor (efek lensa)
                    <h1 aria-label={title} className="m-0">
                        <MorphingText
                            align="start"
                            text={title}
                            hoverText={title}
                            size={150}
                            textClassName="display text-[clamp(32px,4.6vw,60px)] leading-[1.02] tracking-[-0.045em]"
                            circleClassName="bg-ink"
                            hoverClassName="!text-paper"
                        />
                    </h1>
                ) : (
                    <h1 className="display text-[clamp(32px,4.6vw,60px)] leading-[1.02] tracking-[-0.045em]">{title}</h1>
                )}
                {description && <p className="max-w-[62ch] text-[17px] leading-relaxed text-mute">{description}</p>}
            </div>
            {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </header>
    );
}

/**
 * Jendela nomor halaman bertahap: tiga nomor berurutan, bergeser satu per satu mengikuti halaman aktif
 * (1 2 3, lalu 2 3 4, 3 4 5, ...). Halaman terakhir selalu ada di ujung setelah "…".
 */
export function pageWindow(current: number, last: number, size = 3): number[] {
    const start = Math.min(Math.max(current - 1, 1), Math.max(last - size + 1, 1));
    const end = Math.min(last, start + size - 1);

    return Array.from({ length: end - start + 1 }, (_, i) => start + i);
}

/** Ubah satu tautan paginasi Laravel menjadi pembuat URL untuk halaman mana pun. */
function pageUrlBuilder(links: PaginationLink[]): (page: number) => string | null {
    const sample = links.find((link) => link.url)?.url;
    if (!sample) return () => null;

    return (page) => {
        const url = new URL(sample, window.location.origin);
        url.searchParams.set('page', String(page));

        return url.pathname + url.search;
    };
}

/**
 * Paginasi bertahap: ‹ [1] [2] [3] … [12] ›. Tiga nomor saja yang tampil dan bergeser satu per satu
 * (‹ 2 3 4 … 12 ›); halaman terakhir selalu di ujung. Memakai HeroUI Pagination dan berpindah halaman lewat Inertia.
 */
export function Pagination({ links, className }: { links: PaginationLink[]; className?: string }) {
    if (links.length <= 3) {
        return null;
    }

    const numeric = links.filter((link) => /^\d+$/.test(link.label));
    const current = Number(numeric.find((link) => link.active)?.label ?? 1);
    const last = Math.max(...numeric.map((link) => Number(link.label)));
    if (last <= 1) return null;

    const urlFor = pageUrlBuilder(links);
    const go = (page: number) => {
        const url = urlFor(page);
        if (url) router.get(url, {}, { preserveScroll: true, preserveState: true });
    };

    const pages = pageWindow(current, last);
    const end = pages[pages.length - 1];

    const number = (page: number) => (
        <HeroPagination.Item key={page}>
            <HeroPagination.Link isActive={page === current} aria-label={`Halaman ${page}`} aria-current={page === current ? 'page' : undefined} onPress={() => go(page)} className={cn('min-w-10 px-0', page === current && 'bg-ink font-bold text-paper hover:bg-ink')}>
                <span className="font-mono">{page}</span>
            </HeroPagination.Link>
        </HeroPagination.Item>
    );

    return (
        <HeroPagination aria-label="Halaman" className={cn('flex w-full flex-col items-center', className)}>
            <HeroPagination.Content className="mx-auto flex-wrap justify-center gap-0">
                <HeroPagination.Item>
                    <HeroPagination.Previous isDisabled={current <= 1} onPress={() => go(current - 1)} aria-label="Halaman sebelumnya">
                        <HeroPagination.PreviousIcon />
                    </HeroPagination.Previous>
                </HeroPagination.Item>

                {pages.map(number)}

                {end < last - 1 && (
                    <HeroPagination.Item>
                        <HeroPagination.Ellipsis />
                    </HeroPagination.Item>
                )}
                {end < last && number(last)}

                <HeroPagination.Item>
                    <HeroPagination.Next isDisabled={current >= last} onPress={() => go(current + 1)} aria-label="Halaman berikutnya">
                        <HeroPagination.NextIcon />
                    </HeroPagination.Next>
                </HeroPagination.Item>
            </HeroPagination.Content>
        </HeroPagination>
    );
}

/** Slot karcis kosong: garis putus-putus berbentuk karcis. */
export function EmptyState({ title, description, action }: { title: string; description: string; action?: ReactNode; icon?: ReactNode }) {
    return (
        <div className="rounded-[22px] border border-dashed border-line-strong px-6 py-14 text-center">
            <p className="display text-[22px]">{title}</p>
            <p className="mx-auto mt-2 max-w-[44ch] text-[16px] leading-relaxed text-mute">{description}</p>
            {action && <div className="mt-6">{action}</div>}
        </div>
    );
}

export function Skeleton({ className }: { className?: string }) {
    return <HeroSkeleton aria-hidden className={cn('rounded-lg', className)} />;
}

/**
 * Dialog konfirmasi (HeroUI Modal, berbasis React Aria): fokus terkunci, Esc menutup,
 * dan klik di luar menutup dialog.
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
    return (
        <Modal.Backdrop isOpen={open} onOpenChange={(next) => !next && onClose()}>
            <Modal.Container size="sm" placement="center">
                <Modal.Dialog className="rounded-3xl border border-line bg-surface text-ink">
                    <Modal.Header>
                        <Modal.Heading className="text-[20px] font-bold">{title}</Modal.Heading>
                    </Modal.Header>
                    <Modal.Body>
                        {description && <div className="text-[16px] leading-relaxed text-mute">{description}</div>}
                        {children && <div className="pt-3">{children}</div>}
                    </Modal.Body>
                    {onConfirm && (
                        <Modal.Footer className="flex justify-end gap-2">
                            <Button type="button" variant="secondary" onClick={onClose}>
                                Batal
                            </Button>
                            <Button type="button" variant={danger ? 'danger' : 'primary'} loading={loading} onClick={onConfirm}>
                                {confirmLabel}
                            </Button>
                        </Modal.Footer>
                    )}
                </Modal.Dialog>
            </Modal.Container>
        </Modal.Backdrop>
    );
}

/**
 * Dialog berisi formulir (tambah/ubah data) dengan tombol Batal & Simpan di bawah.
 * Di HP dialog hampir memenuhi layar dan isinya bisa digulir.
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
    const formRef = useRef<HTMLFormElement>(null);

    // Kursor langsung di isian pertama supaya bisa langsung mengetik
    useEffect(() => {
        if (!open) return;
        const timer = window.setTimeout(() => formRef.current?.querySelector<HTMLElement>('input:not([type=hidden]), textarea')?.focus(), 80);

        return () => window.clearTimeout(timer);
    }, [open]);

    return (
        <Modal.Backdrop isOpen={open} onOpenChange={(next) => !next && onClose()}>
            <Modal.Container size="md" placement="center" scroll="inside">
                <Modal.Dialog className="rounded-3xl border border-line bg-surface text-ink">
                    <form
                        ref={formRef}
                        onSubmit={(e) => {
                            e.preventDefault();
                            onSubmit();
                        }}
                        className="flex max-h-[88dvh] flex-col"
                    >
                        <Modal.Header className="space-y-1.5">
                            <Modal.Heading className="text-[20px] font-bold">{title}</Modal.Heading>
                            {description && <p className="text-[15px] leading-relaxed text-mute">{description}</p>}
                        </Modal.Header>
                        <Modal.Body className="flex-1 space-y-6 overflow-y-auto">{children}</Modal.Body>
                        <Modal.Footer className="flex justify-end gap-2">
                            <Button type="button" variant="secondary" onClick={onClose}>
                                Batal
                            </Button>
                            <Button type="submit" loading={loading}>
                                {submitLabel}
                            </Button>
                        </Modal.Footer>
                    </form>
                </Modal.Dialog>
            </Modal.Container>
        </Modal.Backdrop>
    );
}
