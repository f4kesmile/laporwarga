import { AuthHeading } from '@/components/auth-parts';
import { Button } from '@/components/ui/button';
import { Field, Input } from '@/components/ui/field';
import { Head, Link, useForm } from '@inertiajs/react';
import { ShieldCheck } from 'lucide-react';
import type { FormEvent } from 'react';

export default function ConfirmPassword() {
    const form = useForm({ password: '' });

    const submit = (e: FormEvent) => {
        e.preventDefault();
        form.post(route('password.confirm.store'), { onFinish: () => form.reset('password') });
    };

    return (
        <>
            <Head title="Konfirmasi password" />
            <ShieldCheck className="mb-5 size-12 rounded-xl bg-accent-soft p-2.5 text-accent-text" />
            <AuthHeading title="Konfirmasi password">
                Demi keamanan, masukkan password Anda sebelum mengubah pengaturan keamanan akun.
            </AuthHeading>

            <form onSubmit={submit} className="space-y-5">
                <Field label="Password" error={form.errors.password}>
                    {(f) => (
                        <Input
                            {...f}
                            type="password"
                            name="password"
                            required
                            autoFocus
                            autoComplete="current-password"
                            value={form.data.password}
                            onChange={(e) => form.setData('password', e.target.value)}
                        />
                    )}
                </Field>
                <Button type="submit" size="lg" className="w-full" loading={form.processing}>
                    Konfirmasi
                </Button>
                <p className="text-[15px] leading-relaxed text-mute">
                    Akun Anda dibuat lewat Google dan belum punya password?{' '}
                    <Link href={route('profile.edit')} className="link">
                        Buat password di Pengaturan → Profil
                    </Link>
                    .
                </p>
            </form>
        </>
    );
}
