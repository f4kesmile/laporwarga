import { AuthHeading } from '@/components/auth-parts';
import { Button } from '@/components/ui/button';
import { Field, Input } from '@/components/ui/field';
import { Head, useForm } from '@inertiajs/react';
import { useState, type FormEvent } from 'react';

export default function TwoFactorChallenge() {
    const [useRecovery, setUseRecovery] = useState(false);
    const form = useForm({ code: '', recovery_code: '' });

    const submit = (e: FormEvent) => {
        e.preventDefault();
        form.transform((data) => (useRecovery ? { recovery_code: data.recovery_code } : { code: data.code }));
        form.post(route('two-factor.login.store'), { onError: () => form.reset() });
    };

    return (
        <>
            <Head title="Verifikasi dua langkah" />
            <AuthHeading title={useRecovery ? 'Kode pemulihan' : 'Kode autentikator'}>
                {useRecovery
                    ? 'Masukkan salah satu kode pemulihan darurat yang Anda simpan saat mengaktifkan 2FA.'
                    : 'Buka aplikasi autentikator (Google Authenticator, Authy, dsb.) lalu masukkan 6 digit kode.'}
            </AuthHeading>

            <form onSubmit={submit} className="space-y-5">
                {useRecovery ? (
                    <Field label="Kode pemulihan" error={form.errors.recovery_code}>
                        {(f) => (
                            <Input
                                {...f}
                                name="recovery_code"
                                required
                                autoFocus
                                autoComplete="one-time-code"
                                
                                value={form.data.recovery_code}
                                onChange={(e) => form.setData('recovery_code', e.target.value)}
                            />
                        )}
                    </Field>
                ) : (
                    <Field label="Kode 6 digit" error={form.errors.code}>
                        {(f) => (
                            <Input
                                {...f}
                                name="code"
                                required
                                autoFocus
                                inputMode="numeric"
                                pattern="[0-9]{6}"
                                maxLength={6}
                                autoComplete="one-time-code"
                                className="h-14 text-center text-[24px] font-semibold tracking-[0.4em]"
                                value={form.data.code}
                                onChange={(e) => form.setData('code', e.target.value.replace(/\D/g, ''))}
                            />
                        )}
                    </Field>
                )}

                <Button type="submit" size="lg" className="w-full" loading={form.processing}>
                    Verifikasi
                </Button>
            </form>

            <button
                type="button"
                onClick={() => {
                    setUseRecovery(!useRecovery);
                    form.clearErrors();
                }}
                className="link mt-6 block w-full text-center text-[15px]"
            >
                {useRecovery ? 'Pakai kode autentikator' : 'Tidak bisa membuka aplikasi? Pakai kode pemulihan'}
            </button>
        </>
    );
}
