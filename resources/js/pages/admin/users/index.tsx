import { Button } from '@/components/ui/button';
import { Checkbox, Field, Input, Segmented } from '@/components/ui/field';
import { Avatar, ConfirmDialog, EmptyState, FormDialog, PageHeader } from '@/components/ui/misc';
import { formatDate } from '@/lib/utils';
import type { PaginationLink, Role } from '@/types';
import { Head, Link, router, useForm } from '@inertiajs/react';
import { ChevronLeft, ChevronRight, CircleAlert, Pencil, Plus, Search, ShieldCheck, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';

interface UserRow {
    id: number;
    name: string;
    email: string;
    phone: string | null;
    role: Role;
    avatar: string | null;
    initials: string;
    email_verified: boolean;
    two_factor: boolean;
    google_linked: boolean;
    reports_count: number;
    created_at: string;
    is_self: boolean;
}

interface Props {
    users: { data: UserRow[]; links: PaginationLink[]; total: number; from: number | null; to: number | null; prev_page_url: string | null; next_page_url: string | null };
    filters: { search?: string; role?: Role };
    counts: { all: number; warga: number; admin: number };
}

const ROLE_LABEL: Record<Role, string> = { warga: 'Warga', admin: 'Admin kelurahan' };

type FormData = { name: string; email: string; phone: string; role: Role; password: string; email_verified: boolean };
const EMPTY: FormData = { name: '', email: '', phone: '', role: 'warga', password: '', email_verified: true };

export default function AdminUsersIndex({ users, filters, counts }: Props) {
    const [search, setSearch] = useState(filters.search ?? '');
    const firstRender = useRef(true);
    const [editing, setEditing] = useState<UserRow | 'new' | null>(null);
    const [deleting, setDeleting] = useState<UserRow | null>(null);
    const [removing, setRemoving] = useState(false);
    const form = useForm<FormData>(EMPTY);

    const apply = (next: Props['filters']) => {
        const query = Object.fromEntries(Object.entries({ ...filters, ...next }).filter(([, v]) => v));
        router.get(route('admin.users.index'), query, { preserveState: true, preserveScroll: true, replace: true, only: ['users', 'filters'] });
    };

    useEffect(() => {
        if (firstRender.current) {
            firstRender.current = false;
            return;
        }
        const timer = setTimeout(() => apply({ search }), 350);
        return () => clearTimeout(timer);
    }, [search]); // eslint-disable-line react-hooks/exhaustive-deps

    const openForm = (user: UserRow | 'new') => {
        form.clearErrors();
        form.setData(
            user === 'new'
                ? EMPTY
                : { name: user.name, email: user.email, phone: user.phone ?? '', role: user.role, password: '', email_verified: user.email_verified },
        );
        setEditing(user);
    };

    const closeForm = () => {
        setEditing(null);
        form.reset();
    };

    const save = () => {
        const options = { preserveScroll: true, onSuccess: closeForm };
        if (editing === 'new') form.post(route('admin.users.store'), options);
        else if (editing) form.put(route('admin.users.update', editing.id), options);
    };

    const destroy = () => {
        if (!deleting) return;
        router.delete(route('admin.users.destroy', deleting.id), {
            preserveScroll: true,
            onStart: () => setRemoving(true),
            onFinish: () => {
                setRemoving(false);
                setDeleting(null);
            },
        });
    };

    const editingSelf = editing !== null && editing !== 'new' && editing.is_self;

    const actions = (user: UserRow) => (
        <div className="flex items-center gap-1">
            <Button type="button" variant="secondary" size="sm" icon={<Pencil className="size-4" />} onClick={() => openForm(user)}>
                Ubah
            </Button>
            {user.is_self ? (
                <span aria-hidden className="size-9" />
            ) : (
                <button
                    type="button"
                    onClick={() => setDeleting(user)}
                    aria-label={`Hapus akun ${user.name}`}
                    title="Hapus akun"
                    className="grid size-9 place-items-center rounded-xl text-mute transition-colors hover:bg-signal-soft hover:text-signal"
                >
                    <Trash2 className="size-[18px]" />
                </button>
            )}
        </div>
    );

    const identity = (user: UserRow) => (
        <div className="flex min-w-0 items-center gap-3">
            <Avatar user={user} className="size-10" />
            <div className="min-w-0">
                <p className="truncate text-[16px] font-bold">
                    {user.name}
                    {user.is_self && <span className="ml-2 text-[14px] font-semibold text-mute">(Anda)</span>}
                </p>
                <p className="truncate text-[14px] text-mute">{user.email}</p>
                {!user.email_verified && (
                    <p className="mt-0.5 inline-flex items-center gap-1 text-[13px] font-semibold text-ochre">
                        <CircleAlert className="size-3.5" /> Email belum diverifikasi
                    </p>
                )}
            </div>
        </div>
    );

    const role = (user: UserRow) => (
        <span className="inline-flex items-center gap-1.5 text-[15px] font-semibold whitespace-nowrap text-ink-2">
            {user.role === 'admin' && <ShieldCheck className="size-4 text-accent-text" />}
            {ROLE_LABEL[user.role]}
        </span>
    );

    return (
        <>
            <Head title="Pengguna" />

            <PageHeader
                title="Pengguna"
                description="Akun warga yang melapor dan petugas kelurahan yang menanggapi."
                actions={
                    <Button type="button" icon={<Plus className="size-4" />} onClick={() => openForm('new')}>
                        Tambah akun
                    </Button>
                }
            />

            <div className="mt-6 flex flex-col gap-2.5 md:flex-row">
                <label className="relative flex-1">
                    <Search className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-mute" />
                    <input
                        type="search"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Cari nama, email, atau No. HP"
                        aria-label="Cari pengguna"
                        className="h-12 w-full rounded-xl border border-line-strong bg-surface pr-3 pl-11 text-[16px] outline-none placeholder:text-mute focus:border-accent focus:shadow-[0_0_0_4px_var(--c-violet-soft)]"
                    />
                </label>
                <Segmented
                    name="role"
                    className="md:w-[420px]"
                    value={filters.role ?? ''}
                    onChange={(value) => apply({ role: (value || undefined) as Role | undefined })}
                    options={[
                        { value: '', label: <>Semua <span className="font-mono text-mute">{counts.all}</span></> },
                        { value: 'warga', label: <>Warga <span className="font-mono text-mute">{counts.warga}</span></> },
                        { value: 'admin', label: <>Admin <span className="font-mono text-mute">{counts.admin}</span></> },
                    ]}
                />
            </div>

            <p className="mt-5 mb-3 text-[15px] text-mute">{users.total > 0 ? `${users.from}–${users.to} dari ${users.total} akun` : 'Tidak ada akun'}</p>

            {users.data.length === 0 ? (
                <EmptyState title="Tidak ada yang cocok" description="Coba kata kunci lain, atau pilih “Semua”." />
            ) : (
                <>
                    {/* Tabel desktop */}
                    <div className="ticket hidden overflow-hidden lg:block">
                        <table className="w-full text-left text-[15px]">
                            <thead className="border-b border-line bg-paper-2 text-[14px] text-mute">
                                <tr>
                                    <th className="px-5 py-3 font-semibold">Nama</th>
                                    <th className="px-3 py-3 font-semibold">Peran</th>
                                    <th className="px-3 py-3 font-semibold">No. HP</th>
                                    <th className="px-3 py-3 text-right font-semibold">Laporan</th>
                                    <th className="px-3 py-3 font-semibold">Bergabung</th>
                                    <th className="px-5 py-3">
                                        <span className="sr-only">Aksi</span>
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {users.data.map((user) => (
                                    <tr key={user.id} className="border-t border-line first:border-0">
                                        <td className="max-w-[360px] px-5 py-3.5">{identity(user)}</td>
                                        <td className="px-3 py-3.5">{role(user)}</td>
                                        <td className="px-3 py-3.5 font-mono text-[14px] whitespace-nowrap text-ink-2">{user.phone ?? <span className="text-mute">-</span>}</td>
                                        <td className="px-3 py-3.5 text-right font-mono text-[14px]">{user.reports_count}</td>
                                        <td className="px-3 py-3.5 font-mono text-[14px] whitespace-nowrap text-mute">{formatDate(user.created_at)}</td>
                                        <td className="px-5 py-3.5">
                                            <div className="flex justify-end">{actions(user)}</div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {/* Daftar HP & tablet */}
                    <ul className="ticket divide-y divide-line lg:hidden">
                        {users.data.map((user) => (
                            <li key={user.id} className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:gap-6 sm:px-5">
                                <div className="min-w-0 flex-1">{identity(user)}</div>
                                <div className="flex flex-wrap items-center justify-between gap-2 pl-[52px] sm:gap-6 sm:pl-0">
                                    <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[14px] text-mute">
                                        <span className="sm:w-40">{role(user)}</span>
                                        <span className="sm:w-20 sm:text-right">
                                            <span className="font-mono">{user.reports_count}</span> laporan
                                        </span>
                                    </p>
                                    {actions(user)}
                                </div>
                            </li>
                        ))}
                    </ul>

                    {(users.prev_page_url || users.next_page_url) && (
                        <nav aria-label="Halaman" className="mt-6 flex items-center justify-between gap-2">
                            <PageLink href={users.prev_page_url} label="Sebelumnya" icon={<ChevronLeft className="size-4" />} />
                            <PageLink href={users.next_page_url} label="Berikutnya" icon={<ChevronRight className="size-4" />} trailing />
                        </nav>
                    )}
                </>
            )}

            <FormDialog
                open={editing !== null}
                onClose={closeForm}
                onSubmit={save}
                loading={form.processing}
                title={editing === 'new' ? 'Tambah akun' : `Ubah akun ${editing?.name ?? ''}`}
                description={editing === 'new' ? 'Berikan email dan password ini ke pemilik akun untuk masuk pertama kali.' : undefined}
                submitLabel={editing === 'new' ? 'Buat akun' : 'Simpan perubahan'}
            >
                <Field label="Nama lengkap" error={form.errors.name}>
                    {(f) => <Input {...f} required maxLength={100} autoComplete="off" value={form.data.name} onChange={(e) => form.setData('name', e.target.value)} />}
                </Field>
                <Field label="Email" error={form.errors.email}>
                    {(f) => <Input {...f} type="email" required autoComplete="off" value={form.data.email} onChange={(e) => form.setData('email', e.target.value)} />}
                </Field>
                <Field label="No. HP" optional error={form.errors.phone}>
                    {(f) => (
                        <Input {...f} type="tel" inputMode="tel" placeholder="08xxxxxxxxxx" value={form.data.phone} onChange={(e) => form.setData('phone', e.target.value)} />
                    )}
                </Field>
                <div className="space-y-2">
                    <p className="text-[15px] font-semibold">Peran</p>
                    {editingSelf ? (
                        <p className="text-[15px] text-mute">Anda tidak bisa mengubah peran akun sendiri.</p>
                    ) : (
                        <Segmented
                            name="form-role"
                            value={form.data.role}
                            onChange={(value) => form.setData('role', value)}
                            options={[
                                { value: 'warga', label: 'Warga' },
                                { value: 'admin', label: 'Admin kelurahan' },
                            ]}
                        />
                    )}
                    {form.errors.role && <p className="text-[14px] font-semibold text-signal">{form.errors.role}</p>}
                </div>
                <Field
                    label={editing === 'new' ? 'Password' : 'Password baru'}
                    optional={editing !== 'new'}
                    error={form.errors.password}
                    hint={editing === 'new' ? 'Minimal 8 karakter.' : 'Kosongkan bila tidak ingin mengganti password.'}
                >
                    {(f) => (
                        <Input
                            {...f}
                            type="password"
                            required={editing === 'new'}
                            minLength={8}
                            autoComplete="new-password"
                            value={form.data.password}
                            onChange={(e) => form.setData('password', e.target.value)}
                        />
                    )}
                </Field>
                <Checkbox label="Email sudah diverifikasi" checked={form.data.email_verified} onChange={(e) => form.setData('email_verified', e.target.checked)} />
            </FormDialog>

            <ConfirmDialog
                open={deleting !== null}
                onClose={() => setDeleting(null)}
                onConfirm={destroy}
                loading={removing}
                danger
                title={`Hapus akun ${deleting?.name}?`}
                description={
                    deleting && deleting.reports_count > 0
                        ? `${deleting.reports_count} laporan milik akun ini juga akan terhapus permanen.`
                        : 'Akun ini akan dihapus permanen.'
                }
                confirmLabel="Hapus akun"
            />
        </>
    );
}

function PageLink({ href, label, icon, trailing }: { href: string | null; label: string; icon: ReactNode; trailing?: boolean }) {
    const cls = 'inline-flex h-11 items-center gap-1.5 rounded-xl px-4 text-[15px] font-semibold';
    if (!href) return <span aria-hidden className={`${cls} opacity-0`} />;

    return (
        <Link href={href} preserveScroll className={`${cls} text-ink-2 hover:bg-paper-2 hover:text-ink`}>
            {!trailing && icon}
            {label}
            {trailing && icon}
        </Link>
    );
}
