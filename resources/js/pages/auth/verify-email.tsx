import { AuthHeading, StatusNote } from '@/components/auth-parts';
import { Button } from '@/components/ui/button';
import type { SharedData } from '@/types';
import { Head, Link, useForm, usePage } from '@inertiajs/react';
import type { FormEvent } from 'react';

export default function VerifyEmail({ status, devVerifyUrl }: { status?: string; devVerifyUrl?: string | null }) {
    const email = usePage<SharedData>().props.auth.user?.email;
    const form = useForm({});

    const submit = (e: FormEvent) => {
        e.preventDefault();
        form.post(route('verification.send'));
    };

    return (
        <>
            <Head title="Verifikasi email" />
            <AuthHeading title="Cek email Anda">
                Kami mengirim tautan verifikasi ke <strong className="text-ink">{email}</strong>. Klik tautan itu untuk memastikan email ini milik Anda, sehingga pemberitahuan status
                laporan bisa sampai. Belum ketemu? Cek juga folder spam.
            </AuthHeading>

            <ol aria-label="Tahapan pendaftaran" className="mb-6 flex items-center gap-2 text-[13px] font-semibold text-mute">
                <li className="flex items-center gap-2">
                    <span aria-hidden className="grid size-6 place-items-center rounded-full bg-mint-soft text-mint-text">✓</span> Akun dibuat
                </li>
                <span aria-hidden className="h-px w-6 bg-line-strong" />
                <li aria-current="step" className="flex items-center gap-2 text-ink">
                    <span aria-hidden className="grid size-6 place-items-center rounded-full bg-ink font-mono text-[12px] text-paper">2</span> Verifikasi email
                </li>
                <span aria-hidden className="h-px w-6 bg-line-strong" />
                <li className="flex items-center gap-2">
                    <span aria-hidden className="grid size-6 place-items-center rounded-full bg-paper-2 font-mono text-[12px]">3</span> Mulai melapor
                </li>
            </ol>

            {status === 'verification-link-sent' && <StatusNote>Tautan verifikasi baru sudah dikirim ke email Anda.</StatusNote>}

            {devVerifyUrl && (
                <div className="mb-6 space-y-3 rounded-2xl border-2 border-dashed border-line-strong p-4">
                    <p className="text-[15px] leading-relaxed text-mute">
                        <strong className="text-ink">Mode pengembangan.</strong> Email tidak dikirim ke kotak masuk sungguhan (<code className="font-mono">MAIL_MAILER=log</code>); isinya hanya
                        ditulis ke <code className="font-mono">storage/logs/laravel.log</code>. Tombol ini membuka tautan verifikasi yang sama.
                    </p>
                    <a
                        href={devVerifyUrl}
                        className="inline-flex h-11 w-full items-center justify-center rounded-xl bg-surface px-5 text-[15px] font-semibold text-ink ring-1 ring-line-strong hover:ring-ink/40"
                    >
                        Buka tautan verifikasi
                    </a>
                </div>
            )}

            <form onSubmit={submit} className="space-y-4">
                <Button type="submit" size="lg" className="w-full" loading={form.processing}>
                    Kirim ulang email verifikasi
                </Button>
                <div className="flex items-center justify-between text-[15px]">
                    <Link href={route('dashboard')} className="link">
                        Nanti saja (belum bisa melapor)
                    </Link>
                    <Link href={route('logout')} method="post" as="button" className="link">
                        Keluar
                    </Link>
                </div>
            </form>
        </>
    );
}
