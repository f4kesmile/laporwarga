import { cn } from '@/lib/utils';
import { CircleAlert, Eye, EyeOff } from 'lucide-react';
import {
    useId,
    useState,
    type FocusEvent,
    type InputHTMLAttributes,
    type ReactNode,
    type SelectHTMLAttributes,
    type TextareaHTMLAttributes,
} from 'react';

const control =
    'field-control w-full rounded-xl border border-line-strong bg-surface px-4 text-[16px] text-ink placeholder:text-mute transition-[border-color,box-shadow] duration-150 hover:border-mute focus:border-accent focus:shadow-[0_0_0_4px_var(--c-violet-soft)] focus:outline-none focus-visible:outline-none';

interface FieldProps {
    label: string;
    error?: string;
    hint?: ReactNode;
    optional?: boolean;
    className?: string;
    children: (props: { id: string; describedBy?: string; invalid: boolean }) => ReactNode;
    trailing?: ReactNode;
}

/**
 * Pembungkus label + kontrol + pesan error.
 * Error server ditandai aria-invalid; validasi browser memakai :user-invalid
 * sehingga isian kosong tidak langsung merah saat halaman dibuka.
 */
export function Field({ label, error, hint, optional, className, children, trailing }: FieldProps) {
    const id = useId();
    const errorId = `${id}-error`;
    const hintId = `${id}-hint`;
    const describedBy = [error ? errorId : null, hint ? hintId : null].filter(Boolean).join(' ') || undefined;

    return (
        <div className={cn('space-y-2', className)}>
            <div className="flex items-baseline justify-between gap-3">
                <label htmlFor={id} className="text-[15px] font-semibold text-ink">
                    {label}
                    {optional && <span className="ml-1.5 font-normal text-mute">(boleh dikosongkan)</span>}
                </label>
                {trailing}
            </div>
            {children({ id, describedBy, invalid: Boolean(error) })}
            {error ? (
                <p id={errorId} role="alert" className="flex items-center gap-1.5 text-[14px] font-semibold text-signal">
                    <CircleAlert aria-hidden className="size-4 shrink-0" />
                    {error}
                </p>
            ) : (
                hint && (
                    <p id={hintId} className="text-[14px] text-mute">
                        {hint}
                    </p>
                )
            )}
        </div>
    );
}

/** Sinkronkan aria-invalid dengan status :user-invalid (untuk pembaca layar). */
function syncAria(event: FocusEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) {
    const el = event.currentTarget;
    if (el.matches(':user-invalid')) {
        el.setAttribute('aria-invalid', 'true');
    }
}

type ControlBase = { invalid?: boolean; describedBy?: string };

export function Input({ className, invalid, describedBy, onBlur, type, ...props }: ControlBase & InputHTMLAttributes<HTMLInputElement>) {
    const [revealed, setRevealed] = useState(false);
    const isPassword = type === 'password';

    const input = (
        <input
            type={isPassword && revealed ? 'text' : type}
            className={cn(control, 'h-12', isPassword && 'pr-14', className)}
            aria-invalid={invalid || undefined}
            aria-describedby={describedBy}
            onBlur={(e) => {
                syncAria(e);
                onBlur?.(e);
            }}
            {...props}
        />
    );

    if (!isPassword) return input;

    // Tombol mata: warga bisa memastikan password yang diketik sudah benar.
    return (
        <div className="relative">
            {input}
            <button
                type="button"
                onClick={() => setRevealed(!revealed)}
                aria-label={revealed ? 'Sembunyikan password' : 'Tampilkan password'}
                aria-pressed={revealed}
                title={revealed ? 'Sembunyikan password' : 'Tampilkan password'}
                className="absolute inset-y-0 right-0 grid w-12 place-items-center rounded-r-xl text-mute transition-colors hover:text-ink focus-visible:text-ink focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-accent"
            >
                {revealed ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
            </button>
        </div>
    );
}

export function Textarea({ className, invalid, describedBy, onBlur, ...props }: ControlBase & TextareaHTMLAttributes<HTMLTextAreaElement>) {
    return (
        <textarea
            className={cn(control, 'field-sizing-content min-h-40 resize-none py-3 leading-relaxed', className)}
            aria-invalid={invalid || undefined}
            aria-describedby={describedBy}
            onBlur={(e) => {
                syncAria(e);
                onBlur?.(e);
            }}
            {...props}
        />
    );
}

export function Select({ className, invalid, describedBy, children, ...props }: ControlBase & SelectHTMLAttributes<HTMLSelectElement>) {
    return (
        <div className="relative">
            <select
                className={cn(control, 'h-12 cursor-pointer appearance-none pr-10', className)}
                aria-invalid={invalid || undefined}
                aria-describedby={describedBy}
                {...props}
            >
                {children}
            </select>
            <svg aria-hidden viewBox="0 0 10 16" className="pointer-events-none absolute top-1/2 right-4 h-4 w-2.5 -translate-y-1/2 text-mute">
                <path d="M1 6l4-4 4 4M1 10l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
        </div>
    );
}

export function Checkbox({ label, ...props }: { label: ReactNode } & InputHTMLAttributes<HTMLInputElement>) {
    return (
        <label className="inline-flex cursor-pointer items-center gap-2.5 text-[15px] text-ink-2 select-none">
            <input type="checkbox" className="size-5 cursor-pointer rounded-md accent-accent" {...props} />
            {label}
        </label>
    );
}

/** Kontrol tersegmentasi (pengganti tab/radio). */
export function Segmented<T extends string>({
    options,
    value,
    onChange,
    name,
    className,
}: {
    options: { value: T; label: ReactNode }[];
    value: T;
    onChange: (value: T) => void;
    name: string;
    className?: string;
}) {
    return (
        <div role="radiogroup" className={cn('grid gap-1 rounded-xl bg-paper-2 p-1', className)} style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
            {options.map((option) => (
                <label
                    key={option.value}
                    className={cn(
                        'flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-lg px-2 text-[14px] font-semibold transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent',
                        value === option.value ? 'bg-surface text-ink shadow-ticket' : 'text-mute hover:text-ink',
                    )}
                >
                    <input type="radio" name={name} value={option.value} checked={value === option.value} onChange={() => onChange(option.value)} className="sr-only" />
                    {option.label}
                </label>
            ))}
        </div>
    );
}
