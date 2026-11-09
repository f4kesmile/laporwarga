import { AuthHeading, Divider, GoogleButton, StatusNote } from '@/components/auth-parts';
import { Button } from '@/components/ui/button';
import { Checkbox, Field, Input } from '@/components/ui/field';
import { Head, Link, router, useForm } from '@inertiajs/react';
import { usePasskeyVerify } from '@laravel/passkeys/react';
import { Fingerprint } from '@phosphor-icons/react';
import type { FormEvent } from 'react';

interface Props {
    canResetPassword: boolean;
    canRegister: boolean;
    canUsePasskeys: boolean;
    googleEnabled: boolean;
    demoAccounts: boolean;
    status?: string;
}

export default function Login({ canResetPassword, canRegister, canUsePasskeys, googleEnabled, demoAccounts, status }: Props) {
    const form = useForm({ email: '', password: '', remember: false });

    const passkey = usePasskeyVerify({
        remember: () => form.data.remember,
        onSuccess: (response) => router.visit(response.redirect ?? route('dashboard')),
    });

    const submit = (e: FormEvent) => {
        e.preventDefault();
        form.post(route('login.store'), { onFinish: () => form.reset('password') });
    };

    const fillDemo = (email: string) => form.setData({ ...form.data, email, password: 'password' });

    return (
        <>
            <Head title="Masuk" />
            <AuthHeading title="Masuk ke Lapor Warga">
                {canRegister && (
                    <>
                        Belum punya akun?{' '}
                        <Link href={route('register')} className="link">
                            Daftar sebagai warga
                        </Link>
                    </>
                )}
            </AuthHeading>

            {status && <StatusNote>{status}</StatusNote>}

            <form onSubmit={submit} className="space-y-4">
                <Field label="Email" error={form.errors.email}>
                    {(f) => (
                        <Input
                            {...f}
                            type="email"
                            name="email"
                            required
                            maxLength={254}
                            autoFocus
                            autoComplete="email"
                            placeholder="nama@email.com"
                            value={form.data.email}
                            onChange={(e) => form.setData('email', e.target.value)}
                        />
                    )}
                </Field>

                <Field
                    label="Password"
                    error={form.errors.password}
                    trailing={
                        canResetPassword && (
                            <Link href={route('password.request')} className="link text-[14px]">
                                Lupa password?
                            </Link>
                        )
                    }
                >
                    {(f) => (
                        <Input
                            {...f}
                            type="password"
                            name="password"
                            required
                            autoComplete="current-password"
                            value={form.data.password}
                            onChange={(e) => form.setData('password', e.target.value)}
                        />
                    )}
                </Field>

                <Checkbox label="Ingat saya" checked={form.data.remember} onChange={(e) => form.setData('remember', e.target.checked)} />

                <Button type="submit" size="lg" className="w-full" loading={form.processing}>
                    Masuk
                </Button>
            </form>

            {(canUsePasskeys || googleEnabled) && (
                <>
                    <Divider>atau</Divider>
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                        {canUsePasskeys && passkey.isSupported && (
                            <Button type="button" variant="outline" size="lg" className="w-full" loading={passkey.isLoading} onClick={passkey.verify} icon={<Fingerprint className="size-[18px]" />}>
                                Passkey
                            </Button>
                        )}
                        {googleEnabled && <GoogleButton label="Google" />}
                    </div>
                    {passkey.error && <p className="mt-3 text-center text-[13px] text-signal">{passkey.error}</p>}
                </>
            )}

            {demoAccounts && (
                <div className="mt-5 rounded-xl border border-dashed border-line-strong p-3">
                    <p className="text-[13px] text-mute">
                        Akun demo - kata sandi: <span className="font-mono font-bold text-ink">password</span>
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                        {['warga@demo.test', 'petugas@demo.test', 'lurah@demo.test', 'admin@demo.test'].map((email) => (
                            <button
                                key={email}
                                type="button"
                                onClick={() => fillDemo(email)}
                                className="rounded-lg bg-paper-2 px-2.5 py-1.5 font-mono text-[12px] font-bold text-accent-text transition-colors hover:bg-accent-soft"
                            >
                                {email}
                            </button>
                        ))}
                    </div>
                </div>
            )}
        </>
    );
}
