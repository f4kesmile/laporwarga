import { SettingsNav, SettingsSection } from '@/components/settings-nav';
import { Button } from '@/components/ui/button';
import { Field, Input } from '@/components/ui/field';
import { ConfirmDialog, PageHeader } from '@/components/ui/misc';
import { formatDate, timeAgo } from '@/lib/utils';
import { Head, router, useForm } from '@inertiajs/react';
import { usePasskeyRegister } from '@laravel/passkeys/react';
import { Copy, Fingerprint, KeyRound, ShieldCheck, ShieldOff, Trash2 } from 'lucide-react';
import { GoogleMark } from '@/components/auth-parts';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { toast } from 'sonner';

interface Props {
    twoFactorEnabled: boolean;
    twoFactorPending: boolean;
    google: { enabled: boolean; linked: boolean; email: string | null; canDisconnect: boolean };
    passkeysEnabled: boolean;
    passkeys: { id: number; name: string; created_at: string | null; last_used_at: string | null }[];
}

async function getJson<T>(url: string): Promise<T> {
    const response = await fetch(url, { headers: { Accept: 'application/json' }, credentials: 'same-origin' });
    if (!response.ok) throw new Error(String(response.status));
    return response.json() as Promise<T>;
}

function RecoveryCodes() {
    const [codes, setCodes] = useState<string[] | null>(null);

    const load = useCallback(() => getJson<string[]>(route('two-factor.recovery-codes')).then(setCodes), []);

    const regenerate = () =>
        router.post(route('two-factor.regenerate-recovery-codes'), {}, { preserveScroll: true, onSuccess: () => load() });

    return codes ? (
        <div className="space-y-4">
            <div className="grid grid-cols-2 gap-2 rounded-xl bg-paper-2 p-4 font-[ui-monospace,SFMono-Regular,Menlo,Consolas,monospace] text-[13px]">
                {codes.map((code) => (
                    <span key={code}>{code}</span>
                ))}
            </div>
            <p className="text-[15px] text-mute">Simpan kode ini di tempat aman. Setiap kode hanya bisa dipakai sekali bila Anda kehilangan akses ke aplikasi autentikator.</p>
            <div className="flex flex-wrap gap-2">
                <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    icon={<Copy className="size-3.5" />}
                    onClick={() => navigator.clipboard.writeText(codes.join('\n')).then(() => toast.success('Kode pemulihan disalin.'))}
                >
                    Salin
                </Button>
                <Button type="button" size="sm" variant="ghost" onClick={regenerate}>
                    Buat kode baru
                </Button>
            </div>
        </div>
    ) : (
        <Button type="button" size="sm" variant="outline" icon={<KeyRound className="size-3.5" />} onClick={load}>
            Tampilkan kode pemulihan
        </Button>
    );
}

function TwoFactorSetup() {
    const [qr, setQr] = useState<string | null>(null);
    const [secret, setSecret] = useState<string | null>(null);
    const form = useForm({ code: '' });

    useEffect(() => {
        getJson<{ svg: string }>(route('two-factor.qr-code')).then((data) => setQr(data.svg));
        getJson<{ secretKey: string }>(route('two-factor.secret-key')).then((data) => setSecret(data.secretKey));
    }, []);

    const confirm = (e: FormEvent) => {
        e.preventDefault();
        form.post(route('two-factor.confirm'), { errorBag: 'confirmTwoFactorAuthentication', preserveScroll: true });
    };

    return (
        <div className="space-y-6">
            <p className="text-[16px] leading-relaxed">Pindai QR code berikut dengan aplikasi autentikator, lalu masukkan 6 digit kode untuk mengonfirmasi.</p>
            <div className="flex flex-wrap items-start gap-6">
                <div className="grid size-48 place-items-center rounded-xl bg-[#ffffff] p-3 ring-1 ring-line-strong">
                    {qr ? (
                        // Dirender sebagai gambar, bukan innerHTML, agar tidak ada markup yang dieksekusi
                        <img src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(qr)}`} alt="QR code untuk aplikasi autentikator" className="size-full" />
                    ) : (
                        <div className="size-full animate-pulse bg-paper-2" />
                    )}
                </div>
                {secret && (
                    <div className="space-y-1.5">
                        <p className="text-[14px] text-mute">Atau masukkan kunci manual</p>
                        <code className="mt-1 block font-[ui-monospace,SFMono-Regular,Menlo,Consolas,monospace] text-[14px] break-all">{secret}</code>
                    </div>
                )}
            </div>
            <form onSubmit={confirm} className="flex flex-wrap items-end gap-3">
                <Field label="Kode 6 digit" error={form.errors.code} className="w-44">
                    {(f) => (
                        <Input
                            {...f}
                            inputMode="numeric"
                            pattern="[0-9]{6}"
                            maxLength={6}
                            required
                            autoComplete="one-time-code"
                            className="text-center text-xl font-semibold tracking-[0.35em]"
                            value={form.data.code}
                            onChange={(e) => form.setData('code', e.target.value.replace(/\D/g, ''))}
                        />
                    )}
                </Field>
                <Button type="submit" loading={form.processing}>
                    Konfirmasi
                </Button>
            </form>
        </div>
    );
}

function Passkeys({ passkeys }: { passkeys: Props['passkeys'] }) {
    const [name, setName] = useState('');
    const [removing, setRemoving] = useState<Props['passkeys'][number] | null>(null);
    const passkey = usePasskeyRegister({
        onSuccess: () => {
            setName('');
            toast.success('Passkey ditambahkan.');
            router.reload({ only: ['passkeys'] });
        },
    });

    if (!passkey.isSupported) {
        return <p className="text-[15px] text-mute">Browser ini belum mendukung passkey.</p>;
    }

    return (
        <div className="space-y-6">
            {passkeys.length > 0 && (
                <ul className="-mt-2">
                    {passkeys.map((item) => (
                        <li key={item.id} className="flex items-center gap-4 border-b border-line py-3.5">
                            <span className="grid size-9 place-items-center rounded-xl bg-accent-soft text-accent-text"><Fingerprint className="size-[18px]" /></span>
                            <div className="min-w-0 flex-1">
                                <p className="truncate font-medium">{item.name}</p>
                                <p className="text-[12px] text-mute">
                                    Dibuat {formatDate(item.created_at)} · {item.last_used_at ? `dipakai ${timeAgo(item.last_used_at)}` : 'belum pernah dipakai'}
                                </p>
                            </div>
                            <button type="button" onClick={() => setRemoving(item)} className="rounded-full p-2 text-mute hover:bg-signal-soft hover:text-signal" aria-label={`Hapus ${item.name}`}>
                                <Trash2 className="size-4" />
                            </button>
                        </li>
                    ))}
                </ul>
            )}

            <form
                onSubmit={(e) => {
                    e.preventDefault();
                    passkey.register(name);
                }}
                className="flex flex-wrap items-end gap-3"
            >
                <Field label="Nama perangkat" className="min-w-52 flex-1">
                    {(f) => <Input {...f} required maxLength={60} placeholder="Contoh: HP Android saya" value={name} onChange={(e) => setName(e.target.value)} />}
                </Field>
                <Button type="submit" variant="outline" loading={passkey.isLoading} disabled={!name} icon={<Fingerprint className="size-4" />}>
                    Tambah passkey
                </Button>
            </form>
            {passkey.error && <p className="text-[13px] text-signal">{passkey.error}</p>}

            <ConfirmDialog
                open={removing !== null}
                onClose={() => setRemoving(null)}
                onConfirm={() =>
                    removing &&
                    router.delete(route('passkey.destroy', removing.id), {
                        preserveScroll: true,
                        onSuccess: () => {
                            setRemoving(null);
                            toast.success('Passkey dihapus.');
                        },
                    })
                }
                danger
                title="Hapus passkey?"
                description={`Anda tidak bisa lagi masuk memakai "${removing?.name}".`}
                confirmLabel="Hapus"
            />
        </div>
    );
}

export default function Security({ twoFactorEnabled, twoFactorPending, google, passkeysEnabled, passkeys }: Props) {
    const [disabling, setDisabling] = useState(false);
    const [disconnecting, setDisconnecting] = useState(false);

    const enable = () => router.post(route('two-factor.enable'), {}, { preserveScroll: true });
    const disable = () => router.delete(route('two-factor.disable'), { preserveScroll: true, onFinish: () => setDisabling(false) });
    const disconnectGoogle = () => router.delete(route('google.disconnect'), { preserveScroll: true, onFinish: () => setDisconnecting(false) });

    return (
        <>
            <Head title="Keamanan" />
            <PageHeader title="Keamanan akun" />
            <SettingsNav />

            <SettingsSection
                index="01"
                title="Verifikasi dua langkah (2FA)"
                description="Selain password, masuk juga membutuhkan kode dari aplikasi autentikator di HP Anda. Sangat disarankan untuk akun admin."
            >
                {twoFactorEnabled ? (
                    <div className="space-y-6">
                        <p className="inline-flex items-center gap-2 text-[15px] font-bold text-moss">
                            <ShieldCheck className="size-4" /> 2FA aktif
                        </p>
                        <RecoveryCodes />
                        <Button type="button" variant="danger" size="sm" icon={<ShieldOff className="size-3.5" />} onClick={() => setDisabling(true)}>
                            Nonaktifkan 2FA
                        </Button>
                    </div>
                ) : twoFactorPending ? (
                    <TwoFactorSetup />
                ) : (
                    <Button type="button" icon={<ShieldCheck className="size-4" />} onClick={enable}>
                        Aktifkan 2FA
                    </Button>
                )}
            </SettingsSection>

            {passkeysEnabled && (
                <SettingsSection
                    index="02"
                    title="Passkey"
                    description="Masuk tanpa password memakai sidik jari, wajah, atau PIN perangkat. Lebih aman dari password karena tidak bisa dicuri lewat phishing."
                >
                    <Passkeys passkeys={passkeys} />
                </SettingsSection>
            )}

            {google.enabled && (
                <SettingsSection
                    index="03"
                    title="Masuk dengan Google"
                    description="Hubungkan akun Google agar bisa masuk dengan satu ketukan. Akun tidak pernah ditautkan otomatis: hanya Anda, setelah masuk dengan password, yang bisa menghubungkannya."
                >
                    {google.linked ? (
                        <div className="space-y-4">
                            <p className="inline-flex items-center gap-2 text-[15px] font-bold text-moss">
                                <ShieldCheck className="size-4" /> Terhubung{google.email ? ` sebagai ${google.email}` : ''}
                            </p>
                            {!google.canDisconnect && (
                                <p className="text-[15px] leading-relaxed text-mute">
                                    Untuk memutuskan Google, buat password dulu di <strong className="text-ink">Pengaturan → Profil</strong> agar Anda tetap punya cara masuk.
                                </p>
                            )}
                            <Button type="button" variant="danger" size="sm" disabled={!google.canDisconnect} onClick={() => setDisconnecting(true)}>
                                Putuskan Google
                            </Button>
                        </div>
                    ) : (
                        <a
                            href={route('google.connect')}
                            className="inline-flex h-11 items-center justify-center gap-2.5 rounded-xl bg-surface px-5 text-[15px] font-semibold text-ink ring-1 ring-line-strong hover:ring-ink/40"
                        >
                            <GoogleMark /> Hubungkan akun Google
                        </a>
                    )}
                </SettingsSection>
            )}

            <ConfirmDialog
                open={disconnecting}
                onClose={() => setDisconnecting(false)}
                onConfirm={disconnectGoogle}
                danger
                title="Putuskan akun Google?"
                description="Setelah ini Anda masuk dengan email dan password. Anda bisa menghubungkan Google lagi kapan saja."
                confirmLabel="Putuskan"
            />

            <ConfirmDialog
                open={disabling}
                onClose={() => setDisabling(false)}
                onConfirm={disable}
                danger
                title="Nonaktifkan 2FA?"
                description="Akun Anda hanya akan dilindungi password."
                confirmLabel="Nonaktifkan"
            />
        </>
    );
}
