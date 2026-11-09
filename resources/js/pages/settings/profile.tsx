import { ConfirmPasswordField, NewPasswordField } from '@/components/password-fields';
import { PushToggle } from '@/components/push-toggle';
import { SettingsNav, SettingsSection } from '@/components/settings-nav';
import { Button } from '@/components/ui/button';
import { Field, Input } from '@/components/ui/field';
import { ConfirmDialog, PageHeader } from '@/components/ui/misc';
import { useInstallPrompt } from '@/lib/pwa';
import type { SharedData } from '@/types';
import { Head, Link, useForm, usePage } from '@inertiajs/react';
import { Download, DeviceMobile } from '@phosphor-icons/react';
import { useState, type FormEvent } from 'react';

export default function Profile({ mustVerifyEmail, reportCount }: { mustVerifyEmail: boolean; reportCount: number }) {
    const { auth } = usePage<SharedData>().props;
    const user = auth.user!;
    const isAdmin = user.role !== 'warga';
    const pwa = useInstallPrompt();
    const [confirmDelete, setConfirmDelete] = useState(false);

    const profile = useForm({ name: user.name, email: user.email, phone: user.phone ?? '' });
    const password = useForm({ current_password: '', password: '', password_confirmation: '' });
    const destroy = useForm({ password: '' });

    const saveProfile = (e: FormEvent) => {
        e.preventDefault();
        profile.put(route('user-profile-information.update'), { errorBag: 'updateProfileInformation', preserveScroll: true });
    };

    const savePassword = (e: FormEvent) => {
        e.preventDefault();
        password.put(route('user-password.update'), {
            errorBag: 'updatePassword',
            preserveScroll: true,
            onFinish: () => password.reset(),
        });
    };

    const deleteAccount = () =>
        destroy.delete(route('profile.destroy'), { preserveScroll: true, onFinish: () => destroy.reset() });

    return (
        <>
            <Head title="Profil" />
            <PageHeader 
                title="Profil" 
                description={
                    isAdmin
                        ? "Data akun Anda."
                        : "Kontak yang dilihat petugas."
                } 
            />
            <SettingsNav />

            <SettingsSection 
                index="01" 
                title="Informasi profil" 
                description={
                    isAdmin
                        ? "Nama dan email untuk masuk."
                        : "Nama dan nomor HP untuk dihubungi petugas."
                }
            >
                <form onSubmit={saveProfile} className="space-y-7">
                    <Field label="Nama lengkap" error={profile.errors.name}>
                        {(f) => <Input {...f} required maxLength={100} autoComplete="name" value={profile.data.name} onChange={(e) => profile.setData('name', e.target.value)} />}
                    </Field>
                    <Field
                        label="Email"
                        error={profile.errors.email}
                        hint={
                            mustVerifyEmail && (
                                <>
                                    Email belum diverifikasi.{' '}
                                    <Link href={route('verification.send')} method="post" as="button" className="font-medium text-accent hover:underline">
                                        Kirim ulang tautan verifikasi
                                    </Link>
                                </>
                            )
                        }
                    >
                        {(f) => <Input {...f} type="email" required maxLength={254} autoComplete="email" value={profile.data.email} onChange={(e) => profile.setData('email', e.target.value)} />}
                    </Field>
                    <Field label="No. HP" optional error={profile.errors.phone}>
                        {(f) => (
                            <Input {...f} type="tel" inputMode="tel" autoComplete="tel" maxLength={24} placeholder="08xxxxxxxxxx" value={profile.data.phone} onChange={(e) => profile.setData('phone', e.target.value)} />
                        )}
                    </Field>
                    <div className="flex items-center gap-4">
                        <Button type="submit" loading={profile.processing} disabled={!profile.isDirty}>
                            Simpan profil
                        </Button>
                        {profile.recentlySuccessful && <p className="text-[15px] font-bold text-moss">Tersimpan.</p>}
                    </div>
                </form>
            </SettingsSection>

            <SettingsSection
                index="02"
                title={user.has_password ? 'Ganti password' : 'Buat password'}
                description={
                    user.has_password
                        ? 'Gunakan password panjang yang tidak dipakai di situs lain.'
                        : 'Belum ada password. Buat satu agar tetap bisa masuk tanpa Google.'
                }
            >
                <form onSubmit={savePassword} className="space-y-7">
                    {user.has_password && (
                        <Field label="Password saat ini" error={password.errors.current_password}>
                            {(f) => (
                                <Input {...f} type="password" required autoComplete="current-password" value={password.data.current_password} onChange={(e) => password.setData('current_password', e.target.value)} />
                            )}
                        </Field>
                    )}
                    <NewPasswordField
                        label="Password baru"
                        value={password.data.password}
                        onChange={(value) => password.setData('password', value)}
                        error={password.errors.password}
                    />
                    <ConfirmPasswordField
                        label="Ulangi password baru"
                        password={password.data.password}
                        value={password.data.password_confirmation}
                        onChange={(value) => password.setData('password_confirmation', value)}
                        error={password.errors.password_confirmation}
                    />
                    <div className="flex items-center gap-4">
                        <Button type="submit" loading={password.processing}>
                            {user.has_password ? 'Ganti password' : 'Simpan password'}
                        </Button>
                        {password.recentlySuccessful && <p className="text-[15px] font-bold text-moss">Password diganti.</p>}
                    </div>
                </form>
            </SettingsSection>

            <SettingsSection index="03" title="Aplikasi di HP" description="Buka seperti aplikasi biasa, juga saat sinyal lemah.">
                {pwa.installed ? (
                    <p className="inline-flex items-center gap-2 text-[15px] font-bold text-moss">
                        <DeviceMobile className="size-4" /> Lapor Warga sudah terpasang di perangkat ini.
                    </p>
                ) : pwa.canInstall ? (
                    <Button type="button" variant="outline" icon={<Download className="size-4" />} onClick={pwa.install}>
                        Pasang aplikasi
                    </Button>
                ) : (
                    <p className="text-[15px] leading-relaxed text-mute">
                        Di iPhone: buka menu Bagikan lalu pilih <strong className="text-ink">Tambah ke Layar Utama</strong>. Di Android/Chrome: buka menu ⋮ lalu pilih{' '}
                        <strong className="text-ink">Instal aplikasi</strong>.
                    </p>
                )}
            </SettingsSection>

            <SettingsSection index="04" title="Notifikasi di HP" description="Kabar langsung di layar HP saat laporan berubah.">
                <PushToggle />
            </SettingsSection>

            <SettingsSection index="05" title="Hapus akun" description="Akun dan laporan dihapus permanen.">
                <Button type="button" variant="danger" onClick={() => setConfirmDelete(true)}>
                    Hapus akun saya
                </Button>
            </SettingsSection>

            <ConfirmDialog
                open={confirmDelete}
                onClose={() => {
                    setConfirmDelete(false);
                    destroy.clearErrors();
                }}
                onConfirm={deleteAccount}
                loading={destroy.processing}
                danger
                title="Hapus akun?"
                confirmLabel="Hapus permanen"
                description={
                    isAdmin
                        ? "Tindakan ini tidak bisa dibatalkan."
                        : `${reportCount} laporan beserta fotonya akan ikut terhapus. Tindakan ini tidak bisa dibatalkan.`
                }
            >
                <Field label="Masukkan password untuk konfirmasi" error={destroy.errors.password}>
                    {(f) => <Input {...f} type="password" autoComplete="current-password" value={destroy.data.password} onChange={(e) => destroy.setData('password', e.target.value)} />}
                </Field>
            </ConfirmDialog>
        </>
    );
}
