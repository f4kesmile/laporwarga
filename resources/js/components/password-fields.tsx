import { Field, Input } from '@/components/ui/field';
import { cn } from '@/lib/utils';
import type { SharedData } from '@/types';
import { usePage } from '@inertiajs/react';
import { Check, Circle, CheckCircle, Info } from '@phosphor-icons/react';

/** Syarat password dari server (app/Support/PasswordPolicy.php), dicek langsung saat mengetik. */
function usePasswordChecks(value: string) {
    const policy = usePage<SharedData>().props.passwordPolicy;

    const items = [
        { label: `Minimal ${policy.min} karakter`, met: value.length >= policy.min },
        ...(policy.mixedCase ? [{ label: 'Ada huruf besar (A–Z) dan huruf kecil (a–z)', met: /\p{Ll}/u.test(value) && /\p{Lu}/u.test(value) }] : []),
        ...(policy.numbers ? [{ label: 'Ada minimal satu angka (0–9)', met: /\p{N}/u.test(value) }] : []),
    ];

    return { items, policy };
}

export function PasswordChecklist({ value, id, hideWhenEmpty }: { value: string; id?: string; hideWhenEmpty?: boolean }) {
    const { items, policy } = usePasswordChecks(value);

    if (hideWhenEmpty && !value) return null;

    return (
        <div id={id} className="space-y-1.5 pt-1">
            <p className="text-[14px] text-mute">Password harus:</p>
            <ul className="space-y-1">
                {items.map((item) => (
                    <li key={item.label} className={cn('flex items-start gap-2 text-[14px] leading-snug transition-colors', item.met ? 'font-semibold text-moss' : 'text-mute')}>
                        {item.met ? <CheckCircle aria-hidden className="mt-px size-4 shrink-0" /> : <Circle aria-hidden className="mt-px size-4 shrink-0" />}
                        <span>
                            {item.label}
                            <span className="sr-only">{item.met ? ', sudah terpenuhi' : ', belum terpenuhi'}</span>
                        </span>
                    </li>
                ))}
                {policy.uncompromised && (
                    <li className="flex items-start gap-2 text-[14px] leading-snug text-mute">
                        <Info aria-hidden className="mt-px size-4 shrink-0" />
                        <span>Bukan password yang pernah bocor di internet (diperiksa saat dikirim)</span>
                    </li>
                )}
            </ul>
        </div>
    );
}

interface NewPasswordFieldProps {
    value: string;
    onChange: (value: string) => void;
    error?: string;
    label?: string;
    name?: string;
    optional?: boolean;
    autoFocus?: boolean;
}

/** Kolom password baru beserta daftar syaratnya. Bila `optional`, daftar baru muncul setelah mengetik. */
export function NewPasswordField({ value, onChange, error, label = 'Password', name = 'password', optional, autoFocus }: NewPasswordFieldProps) {
    return (
        <Field label={label} optional={optional} error={error}>
            {(f) => (
                <>
                    <Input
                        {...f}
                        describedBy={[f.describedBy, `${f.id}-rules`].filter(Boolean).join(' ')}
                        type="password"
                        name={name}
                        required={!optional}
                        autoFocus={autoFocus}
                        autoComplete="new-password"
                        value={value}
                        onChange={(e) => onChange(e.target.value)}
                    />
                    <PasswordChecklist id={`${f.id}-rules`} value={value} hideWhenEmpty={optional} />
                </>
            )}
        </Field>
    );
}

interface ConfirmPasswordFieldProps {
    password: string;
    value: string;
    onChange: (value: string) => void;
    error?: string;
    label?: string;
    name?: string;
}

/** Kolom "Ulangi password" yang langsung memberi tahu apakah isinya sudah sama. */
export function ConfirmPasswordField({ password, value, onChange, error, label = 'Ulangi password', name = 'password_confirmation' }: ConfirmPasswordFieldProps) {
    const matches = value.length > 0 && value === password;

    return (
        <Field
            label={label}
            error={error}
            hint={
                value ? (
                    <span className={cn('inline-flex items-center gap-1.5', matches && 'font-semibold text-moss')}>
                        {matches ? <Check aria-hidden className="size-4" /> : <Circle aria-hidden className="size-4" />}
                        {matches ? 'Password sama' : 'Belum sama dengan password di atas'}
                    </span>
                ) : undefined
            }
        >
            {(f) => <Input {...f} type="password" name={name} required autoComplete="new-password" value={value} onChange={(e) => onChange(e.target.value)} />}
        </Field>
    );
}
