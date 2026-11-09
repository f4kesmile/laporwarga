import { AuthHeading, Divider, GoogleButton } from '@/components/auth-parts';
import { Button } from '@/components/ui/button';
import { ConfirmPasswordField, NewPasswordField } from '@/components/password-fields';
import { Field, Input } from '@/components/ui/field';
import { Head, Link, useForm } from '@inertiajs/react';
import { focusFirstError } from '@/lib/utils';
import type { FormEvent } from 'react';
import { toast } from 'sonner';

export default function Register({ googleEnabled }: { googleEnabled: boolean }) {
    const form = useForm({ name: '', email: '', phone: '', password: '', password_confirmation: '' });

    const submit = (e: FormEvent) => {
        e.preventDefault();
        form.post(route('register.store'), {
            onError: (errors) => {
                // Kosongkan password hanya bila password yang bermasalah; selain itu pengguna tak perlu mengetik ulang
                if (errors.password || errors.password_confirmation) form.reset('password', 'password_confirmation');
                toast.error('Akun belum dibuat. Periksa isian yang ditandai merah.');
                focusFirstError();
            },
        });
    };

    const input = (name: keyof typeof form.data, props: Record<string, unknown>) =>
        (f: { id: string; describedBy?: string; invalid: boolean }) => (
            <Input
                id={f.id}
                describedBy={f.describedBy}
                invalid={f.invalid}
                name={name}
                value={form.data[name]}
                onChange={(e) => form.setData(name, e.target.value)}
                {...props}
            />
        );

    return (
        <>
            <Head title="Daftar" />
            <AuthHeading title="Buat akun warga">
                Sudah punya akun?{' '}
                <Link href={route('login')} className="link">
                    Masuk
                </Link>
            </AuthHeading>

            <ol aria-label="Tahapan pendaftaran" className="mb-4 flex [@media(max-height:820px)]:hidden items-center gap-2 text-[13px] font-semibold text-mute">
                <li className="flex items-center gap-2 text-ink">
                    <span aria-hidden className="grid size-6 place-items-center rounded-full bg-ink font-mono text-[12px] text-paper">1</span> Buat akun
                </li>
                <span aria-hidden className="h-px w-6 bg-line-strong" />
                <li className="flex items-center gap-2">
                    <span aria-hidden className="grid size-6 place-items-center rounded-full bg-paper-2 font-mono text-[12px]">2</span> Verifikasi email
                </li>
                <span aria-hidden className="h-px w-6 bg-line-strong" />
                <li className="flex items-center gap-2">
                    <span aria-hidden className="grid size-6 place-items-center rounded-full bg-paper-2 font-mono text-[12px]">3</span> Mulai melapor
                </li>
            </ol>

            {googleEnabled && (
                <>
                    <GoogleButton label="Daftar dengan Google" />
                    <Divider>atau dengan email</Divider>
                </>
            )}

            <form onSubmit={submit} className="grid grid-cols-1 gap-x-4 gap-y-4 sm:grid-cols-2">
                <Field label="Nama lengkap" error={form.errors.name}>
                    {input('name', { required: true, autoFocus: true, autoComplete: 'name', maxLength: 100 })}
                </Field>
                <Field label="Email" error={form.errors.email}>
                    {input('email', { type: 'email', required: true, maxLength: 254, autoComplete: 'email' })}
                </Field>
                <Field className="sm:col-span-2" label="No. HP" optional error={form.errors.phone} hint="Dipakai petugas bila perlu konfirmasi lokasi. Boleh pakai spasi atau tanda hubung.">
                    {input('phone', { type: 'tel', inputMode: 'tel', autoComplete: 'tel', placeholder: '08xxxxxxxxxx', maxLength: 24 })}
                </Field>
                <NewPasswordField value={form.data.password} onChange={(value) => form.setData('password', value)} error={form.errors.password} />
                <ConfirmPasswordField
                    password={form.data.password}
                    value={form.data.password_confirmation}
                    onChange={(value) => form.setData('password_confirmation', value)}
                    error={form.errors.password_confirmation}
                />

                <Button type="submit" size="lg" className="mt-1 w-full sm:col-span-2" loading={form.processing}>
                    Daftar
                </Button>
                <p className="text-center text-[12px] leading-relaxed text-mute sm:col-span-2">
                    Dengan mendaftar, Anda setuju laporan Anda diproses petugas dan dianalisis AI untuk menentukan kategori.
                </p>
            </form>
        </>
    );
}
