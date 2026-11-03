import { cn } from '@/lib/utils';
import { Checkbox as HeroCheckbox, Input as HeroInput, ListBox, Select as HeroSelect, TextArea as HeroTextArea } from '@heroui/react';
import { Eye, EyeSlash, WarningCircle } from '@phosphor-icons/react';
import {
    Children,
    Fragment,
    isValidElement,
    useId,
    useState,
    type FocusEvent,
    type InputHTMLAttributes,
    type ReactElement,
    type ReactNode,
    type SelectHTMLAttributes,
    type TextareaHTMLAttributes,
} from 'react';

/*
 * Kontrol formulir dibangun dari HeroUI (Input, TextArea, Select, Checkbox, ToggleButtonGroup).
 * Antarmuka lama dipertahankan: nilai berupa string dan onChange memberi event-like { target }.
 */
const control =
    'w-full rounded-2xl border border-line-strong bg-surface text-[16px] text-ink shadow-none placeholder:text-mute hover:border-mute focus:border-ink focus-visible:border-ink focus-visible:shadow-[0_0_0_4px_var(--c-azure-soft)] focus-visible:outline-none';

interface FieldProps {
    label: string;
    error?: string;
    hint?: ReactNode;
    optional?: boolean;
    className?: string;
    children: (props: { id: string; describedBy?: string; invalid: boolean; labelledBy: string }) => ReactNode;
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
                <label id={`${id}-label`} htmlFor={id} className="text-[15px] font-semibold text-ink">
                    {label}
                    {optional && <span className="ml-1.5 font-normal text-mute">(boleh dikosongkan)</span>}
                </label>
                {trailing}
            </div>
            {children({ id, describedBy, invalid: Boolean(error), labelledBy: `${id}-label` })}
            {error ? (
                <p id={errorId} role="alert" className="flex items-center gap-1.5 text-[14px] font-semibold text-signal">
                    <WarningCircle aria-hidden className="size-4 shrink-0" />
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
function syncAria(event: FocusEvent<HTMLInputElement | HTMLTextAreaElement>) {
    const el = event.currentTarget;
    if (el.matches(':user-invalid')) {
        el.setAttribute('aria-invalid', 'true');
    }
}

type ControlBase = { invalid?: boolean; describedBy?: string; labelledBy?: string };

export function Input({ className, invalid, describedBy, labelledBy: _labelledBy, onBlur, type, ...props }: ControlBase & InputHTMLAttributes<HTMLInputElement>) {
    const [revealed, setRevealed] = useState(false);
    const isPassword = type === 'password';

    const input = (
        <HeroInput
            fullWidth
            type={isPassword && revealed ? 'text' : type}
            className={cn(control, 'h-12 px-4', isPassword && 'pr-14', className)}
            aria-invalid={invalid || undefined}
            aria-describedby={describedBy}
            onBlur={(e) => {
                syncAria(e);
                onBlur?.(e);
            }}
            {...(props as object)}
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
                {revealed ? <EyeSlash className="size-5" /> : <Eye className="size-5" />}
            </button>
        </div>
    );
}

export function Textarea({ className, invalid, describedBy, labelledBy: _labelledBy, onBlur, ...props }: ControlBase & TextareaHTMLAttributes<HTMLTextAreaElement>) {
    return (
        <HeroTextArea
            fullWidth
            className={cn(control, 'field-sizing-content min-h-40 resize-none px-4 py-3 leading-relaxed', className)}
            aria-invalid={invalid || undefined}
            aria-describedby={describedBy}
            onBlur={(e) => {
                syncAria(e);
                onBlur?.(e);
            }}
            {...(props as object)}
        />
    );
}

/** Ambil pasangan nilai/label dari anak <option> (termasuk yang dihasilkan map dan fragment). */
function collectOptions(children: ReactNode): { value: string; label: ReactNode; disabled?: boolean }[] {
    const result: { value: string; label: ReactNode; disabled?: boolean }[] = [];

    Children.forEach(children, (child) => {
        if (!isValidElement(child)) return;
        const element = child as ReactElement<{ value?: string | number; children?: ReactNode; disabled?: boolean }>;

        if (element.type === Fragment) {
            result.push(...collectOptions(element.props.children));
        } else if (element.type === 'option') {
            result.push({ value: String(element.props.value ?? element.props.children ?? ''), label: element.props.children, disabled: element.props.disabled });
        }
    });

    return result;
}

const EMPTY_KEY = '__kosong__';

type SelectProps = ControlBase &
    Omit<SelectHTMLAttributes<HTMLSelectElement>, 'onChange' | 'value'> & {
        value?: string | number | null;
        onChange?: (event: { target: { value: string } }) => void;
    };

/** Pilihan dropdown HeroUI dengan antarmuka mirip <select>: <option> sebagai anak, onChange(e.target.value). */
export function Select({ className, invalid, describedBy, labelledBy, children, value, onChange, disabled, name, required, ...props }: SelectProps) {
    const options = collectOptions(children);
    const toKey = (v: string) => (v === '' ? EMPTY_KEY : v);
    const current = value === undefined || value === null ? null : toKey(String(value));

    return (
        <HeroSelect
            fullWidth
            aria-label={labelledBy ? undefined : (props['aria-label'] ?? 'Pilihan')}
            aria-labelledby={labelledBy}
            aria-describedby={describedBy}
            isInvalid={invalid}
            isDisabled={disabled}
            isRequired={required}
            name={name}
            value={current}
            onChange={(key) => onChange?.({ target: { value: key === EMPTY_KEY ? '' : String(key ?? '') } })}
            className={className}
        >
            <HeroSelect.Trigger className={cn(control, 'flex h-12 items-center justify-between gap-2 px-4 text-left')}>
                <HeroSelect.Value className="min-w-0 flex-1 truncate" />
                <HeroSelect.Indicator className="shrink-0 text-mute" />
            </HeroSelect.Trigger>
            <HeroSelect.Popover>
                <ListBox>
                    {options.map((option) => (
                        <ListBox.Item key={option.value} id={toKey(option.value)} textValue={String(option.label)} isDisabled={option.disabled}>
                            {option.label}
                            <ListBox.ItemIndicator />
                        </ListBox.Item>
                    ))}
                </ListBox>
            </HeroSelect.Popover>
        </HeroSelect>
    );
}

export function Checkbox({ label, checked, onChange, disabled, name }: { label: ReactNode } & Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'checked'> & {
        checked?: boolean;
        onChange?: (event: { target: { checked: boolean } }) => void;
    }) {
    return (
        <HeroCheckbox className="inline-flex flex-row items-center gap-2.5" isSelected={checked} isDisabled={disabled} name={name} onChange={(selected: boolean) => onChange?.({ target: { checked: selected } })}>
            <HeroCheckbox.Control className="size-5 shrink-0 rounded-[6px]! border border-line-strong">
                <HeroCheckbox.Indicator />
            </HeroCheckbox.Control>
            <HeroCheckbox.Content className="p-0">
                <span className="text-[15px] text-ink-2 select-none">{label}</span>
            </HeroCheckbox.Content>
        </HeroCheckbox>
    );
}

/**
 * Kontrol tersegmentasi untuk memilih satu dari beberapa pilihan. Dibangun dari radio asli
 * (panah keyboard, pembaca layar, dan formulir bekerja bawaan browser) dengan tata letak grid
 * yang membungkus otomatis: di layar sempit pilihan turun ke baris berikutnya, tidak pernah
 * terpotong atau perlu digeser.
 */
export function Segmented<T extends string>({
    options,
    value,
    onChange,
    name,
    label,
    className,
}: {
    options: { value: T; label: ReactNode }[];
    value: T;
    onChange: (value: T) => void;
    name?: string;
    /** Nama kelompok untuk pembaca layar bila tidak ada judul yang terlihat. */
    label?: string;
    wrap?: boolean;
    className?: string;
}) {
    const group = useId();

    return (
        <div
            role="radiogroup"
            aria-label={label}
            className={cn('grid gap-1 rounded-2xl bg-paper-2 p-1', className)}
            style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 7.5rem), 1fr))' }}
        >
            {options.map((option) => {
                const selected = value === option.value;

                return (
                    <label
                        key={option.value}
                        className={cn(
                            'flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-xl px-3 text-center text-[14px] leading-tight font-semibold transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-azure',
                            selected ? 'bg-surface text-ink shadow-ticket' : 'text-mute hover:text-ink',
                        )}
                    >
                        <input type="radio" name={name ?? group} value={option.value} checked={selected} onChange={() => onChange(option.value)} className="sr-only" />
                        {option.label}
                    </label>
                );
            })}
        </div>
    );
}
