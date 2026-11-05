import { Magnetic } from '@/components/motion/magnetic';
import { cn } from '@/lib/utils';
import { Button as HeroButton } from '@heroui/react';
import { buttonVariants } from '@heroui/styles';
import { Link, type InertiaLinkProps } from '@inertiajs/react';
import { ArrowRight, CircleNotch } from '@phosphor-icons/react';
import type { ButtonHTMLAttributes, ReactNode } from 'react';

type Variant = 'primary' | 'dark' | 'color' | 'secondary' | 'outline' | 'ghost' | 'danger';
type Size = 'sm' | 'md' | 'lg';

/*
 * Tombol memakai HeroUI Button (React Aria: fokus, tekan, dan keyboard sudah ditangani).
 * Bentuk kapsul dan tinggi minimal 44px (md/lg) ditambahkan di atas gaya bawaan HeroUI;
 * "color" adalah tombol primer dengan warna kuning untuk satu sorotan di halaman pemasaran.
 */
const HERO_VARIANT = {
    primary: 'primary',
    dark: 'primary',
    color: 'primary',
    secondary: 'secondary',
    outline: 'outline',
    ghost: 'ghost',
    danger: 'danger-soft',
} as const;

const extra: Partial<Record<Variant, string>> = {
    outline: 'border-line-strong bg-surface text-ink hover:bg-paper-2',
    color: 'bg-sun text-sun-ink hover:bg-sun hover:brightness-95',
};

const sizes: Record<Size, string> = {
    sm: 'h-10 px-4 text-[14px]',
    md: 'h-11 px-6 text-[15px]',
    lg: 'h-14 px-8 text-[16px]',
};

const base = 'group/btn gap-2 rounded-full font-semibold whitespace-nowrap select-none active:scale-[0.97]';

/* Tombol nonaktif tetap terbaca (bukan sekadar pudar): latar abu, teks abu tua, kursor menandakan tidak bisa ditekan */
const inactive = 'data-[disabled=true]:cursor-not-allowed data-[disabled=true]:bg-paper-3 data-[disabled=true]:text-mute data-[disabled=true]:opacity-100 data-[disabled=true]:shadow-none data-[disabled=true]:ring-0 data-[disabled=true]:active:scale-100 disabled:bg-paper-3 disabled:text-mute disabled:opacity-100';

interface CommonProps {
    variant?: Variant;
    size?: Size;
    arrow?: boolean;
    /** Tombol ikut tertarik ke kursor (GSAP); untuk tombol ajakan di halaman pemasaran. */
    magnetic?: boolean;
    loading?: boolean;
    icon?: ReactNode;
    className?: string;
    children?: ReactNode;
}

function Inner({ arrow, loading, icon, children }: CommonProps) {
    return (
        <>
            {loading ? <CircleNotch aria-hidden className="size-[18px] animate-spin" /> : icon}
            {children}
            {arrow && <ArrowRight aria-hidden weight="bold" className="size-4 transition-transform duration-300 group-hover/btn:translate-x-1" />}
        </>
    );
}

export function Button({
    variant = 'primary',
    size = 'md',
    arrow,
    loading,
    icon,
    className,
    children,
    disabled,
    type = 'button',
    onClick,
    ...props
}: CommonProps & ButtonHTMLAttributes<HTMLButtonElement>) {
    return (
        <HeroButton
            variant={HERO_VARIANT[variant]}
            type={type}
            isDisabled={disabled || loading}
            aria-busy={loading || undefined}
            onClick={onClick as never}
            className={cn(base, !loading && inactive, loading && 'data-[disabled=true]:opacity-90', sizes[size], extra[variant], className)}
            {...(props as object)}
        >
            <Inner arrow={arrow} loading={loading} icon={icon}>
                {children}
            </Inner>
        </HeroButton>
    );
}

export function ButtonLink({
    variant = 'primary',
    size = 'md',
    arrow,
    magnetic,
    icon,
    className,
    children,
    ...props
}: CommonProps & Omit<InertiaLinkProps, 'size'>) {
    const link = (
        <Link
            className={cn(buttonVariants({ variant: HERO_VARIANT[variant], size }), base, 'inline-flex items-center justify-center', sizes[size], extra[variant], className)}
            {...props}
        >
            <Inner arrow={arrow} icon={icon}>
                {children}
            </Inner>
        </Link>
    );

    return magnetic ? <Magnetic>{link}</Magnetic> : link;
}
