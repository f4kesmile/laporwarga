import { AuthHeading, StatusNote } from '@/components/auth-parts';
import { Button } from '@/components/ui/button';
import { Field, Input } from '@/components/ui/field';
import { Head, Link, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';

export default function ForgotPassword({ status }: { status?: string }) {
    const form = useForm({ email: '' });

    const submit = (e: FormEvent) => {
        e.preventDefault();
        form.post(route('password.email'));
    };

    return (
        <>
            <Head title="Lupa password" />
            <AuthHeading title="Lupa password?">
                Masukkan email akun Anda. Kami kirimkan tautan untuk membuat password baru.
            </AuthHeading>

            {status && <StatusNote>{status}</StatusNote>}

            <form onSubmit={submit} className="space-y-5">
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
                            value={form.data.email}
                            onChange={(e) => form.setData('email', e.target.value)}
                        />
                    )}
                </Field>
                <Button type="submit" size="lg" className="w-full" loading={form.processing}>
                    Kirim tautan
                </Button>
            </form>

            <p className="mt-8 text-center text-[15px] text-mute">
                Ingat password?{' '}
                <Link href={route('login')} className="link">
                    Kembali masuk
                </Link>
            </p>
        </>
    );
}
