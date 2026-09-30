import { cn } from '@/lib/utils';
import { Link, type InertiaLinkProps } from '@inertiajs/react';
import { ChevronRight, LoaderCircle } from 'lucide-react';
import type { ButtonHTMLAttributes, ReactNode } from 'react';

type Variant = 'primary' | 'signal' | 'dark' | 'secondary' | 'outline' | 'ghost' | 'danger';
type Size = 'sm' | 'md' | 'lg';

/* Tombol mesin karcis: sudut membulat, bayangan bawah tipis agar terasa bisa ditekan */
const base =
    'group/btn inline-flex items-center justify-center gap-2 rounded-xl font-semibold whitespace-nowrap transition-[background-color,color,box-shadow,transform] duration-150 ease-out active:translate-y-px disabled:pointer-events-none disabled:opacity-45 select-none';

const variants: Record<Variant, string> = {
    primary: 'bg-accent text-accent-ink shadow-[0_2px_6px_-2px_rgb(91_50_224/0.45)] hover:bg-accent-hover active:shadow-none',
    signal: 'bg-accent text-accent-ink shadow-[0_2px_6px_-2px_rgb(91_50_224/0.45)] hover:bg-accent-hover active:shadow-none',
    dark: 'bg-ink text-paper hover:opacity-90',
    secondary: 'bg-paper-2 text-ink hover:bg-paper-3',
    outline: 'bg-surface text-ink ring-1 ring-line-strong hover:ring-ink/40',
    ghost: 'text-accent-text hover:bg-accent-soft',
    danger: 'bg-signal-soft text-signal hover:ring-1 hover:ring-signal/40',
};

const sizes: Record<Size, string> = {
    sm: 'h-9 px-3.5 text-[14px]',
    md: 'h-11 px-5 text-[15px]',
    lg: 'h-13 px-6 text-[16px]',
};

interface CommonProps {
    variant?: Variant;
    size?: Size;
    arrow?: boolean;
    loading?: boolean;
    icon?: ReactNode;
    className?: string;
    children?: ReactNode;
}

function Inner({ arrow, loading, icon, children }: CommonProps) {
    return (
        <>
            {loading ? <LoaderCircle className="size-4 animate-spin" /> : icon}
            {children}
            {arrow && <ChevronRight aria-hidden className="-mr-1 size-4 transition-transform duration-200 group-hover/btn:translate-x-0.5" />}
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
    ...props
}: CommonProps & ButtonHTMLAttributes<HTMLButtonElement>) {
    return (
        <button className={cn(base, variants[variant], sizes[size], className)} disabled={disabled || loading} aria-busy={loading || undefined} {...props}>
            <Inner arrow={arrow} loading={loading} icon={icon}>
                {children}
            </Inner>
        </button>
    );
}

export function ButtonLink({
    variant = 'primary',
    size = 'md',
    arrow,
    icon,
    className,
    children,
    ...props
}: CommonProps & Omit<InertiaLinkProps, 'size'>) {
    return (
        <Link className={cn(base, variants[variant], sizes[size], className)} {...props}>
            <Inner arrow={arrow} icon={icon}>
                {children}
            </Inner>
        </Link>
    );
}
