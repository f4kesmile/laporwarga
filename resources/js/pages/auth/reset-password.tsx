import { AuthHeading } from '@/components/auth-parts';
import { Button } from '@/components/ui/button';
import { Field, Input } from '@/components/ui/field';
import { Head, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';

export default function ResetPassword({ email, token }: { email: string; token: string }) {
    const form = useForm({ token, email, password: '', password_confirmation: '' });

    const submit = (e: FormEvent) => {
        e.preventDefault();
        form.post(route('password.update'), { onFinish: () => form.reset('password', 'password_confirmation') });
    };

    return (
        <>
            <Head title="Buat password baru" />
            <AuthHeading title="Buat password baru" />

            <form onSubmit={submit} className="space-y-5">
                <Field label="Email" error={form.errors.email}>
                    {(f) => <Input {...f} type="email" name="email" readOnly value={form.data.email} className="text-mute" />}
                </Field>
                <Field label="Password baru" error={form.errors.password} hint="Minimal 8 karakter.">
                    {(f) => (
                        <Input
                            {...f}
                            type="password"
                            name="password"
                            required
                            minLength={8}
                            autoFocus
                            autoComplete="new-password"
                            value={form.data.password}
                            onChange={(e) => form.setData('password', e.target.value)}
                        />
                    )}
                </Field>
                <Field label="Ulangi password" error={form.errors.password_confirmation}>
                    {(f) => (
                        <Input
                            {...f}
                            type="password"
                            name="password_confirmation"
                            required
                            autoComplete="new-password"
                            value={form.data.password_confirmation}
                            onChange={(e) => form.setData('password_confirmation', e.target.value)}
                        />
                    )}
                </Field>
                <Button type="submit" size="lg" className="w-full" loading={form.processing}>
                    Simpan password
                </Button>
            </form>
        </>
    );
}
