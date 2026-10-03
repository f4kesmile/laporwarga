import { AuthHeading } from '@/components/auth-parts';
import { Button } from '@/components/ui/button';
import { ConfirmPasswordField, NewPasswordField } from '@/components/password-fields';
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
                <NewPasswordField
                    label="Password baru"
                    value={form.data.password}
                    onChange={(value) => form.setData('password', value)}
                    error={form.errors.password}
                    autoFocus
                />
                <ConfirmPasswordField
                    label="Ulangi password baru"
                    password={form.data.password}
                    value={form.data.password_confirmation}
                    onChange={(value) => form.setData('password_confirmation', value)}
                    error={form.errors.password_confirmation}
                />
                <Button type="submit" size="lg" className="w-full" loading={form.processing}>
                    Simpan password
                </Button>
            </form>
        </>
    );
}
