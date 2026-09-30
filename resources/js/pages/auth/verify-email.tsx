import { AuthHeading, StatusNote } from '@/components/auth-parts';
import { Button } from '@/components/ui/button';
import { Head, Link, useForm } from '@inertiajs/react';
import { MailCheck } from 'lucide-react';
import type { FormEvent } from 'react';

export default function VerifyEmail({ status }: { status?: string }) {
    const form = useForm({});

    const submit = (e: FormEvent) => {
        e.preventDefault();
        form.post(route('verification.send'));
    };

    return (
        <>
            <Head title="Verifikasi email" />
            <MailCheck className="mb-5 size-12 rounded-xl bg-accent-soft p-2.5 text-accent-text" />
            <AuthHeading title="Cek email Anda">
                Kami sudah mengirim tautan verifikasi. Klik tautan itu untuk memastikan email ini milik Anda, sehingga pemberitahuan status laporan bisa sampai.
            </AuthHeading>

            {status === 'verification-link-sent' && <StatusNote>Tautan verifikasi baru sudah dikirim ke email Anda.</StatusNote>}

            <form onSubmit={submit} className="space-y-4">
                <Button type="submit" size="lg" className="w-full" loading={form.processing}>
                    Kirim ulang email verifikasi
                </Button>
                <div className="flex items-center justify-between text-[15px]">
                    <Link href={route('dashboard')} className="link">
                        Nanti saja
                    </Link>
                    <Link href={route('logout')} method="post" as="button" className="link">
                        Keluar
                    </Link>
                </div>
            </form>
        </>
    );
}
