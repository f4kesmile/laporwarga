import { NewPasswordField } from '@/components/password-fields';
import { Button } from '@/components/ui/button';
import { Checkbox, Field, Input, Segmented } from '@/components/ui/field';
import { Avatar, ConfirmDialog, EmptyState, FormDialog, PageHeader } from '@/components/ui/misc';
import { formatDate } from '@/lib/utils';
import type { PaginationLink, Role } from '@/types';
import { ListFooter, ListSkeleton, ResultsBar, SortColumn, sortToParam, type SortOption } from '@/components/ui/list-controls';
import { Table } from '@heroui/react';
import { Deferred, Head, router, useForm } from '@inertiajs/react';
import { WarningCircle, PencilSimple, Plus, MagnifyingGlass, ShieldCheck, Trash } from '@phosphor-icons/react';
import { useEffect, useRef, useState } from 'react';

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
    users?: { data: UserRow[]; links: PaginationLink[]; total: number; from: number | null; to: number | null; per_page: number; prev_page_url: string | null; next_page_url: string | null };
    filters: { search?: string; role?: Role; per_page?: string; sort?: string; dir?: string };
    counts: { all: number; warga: number; petugas: number; lurah: number; admin: number };
}

const ROLE_LABEL: Record<Role, string> = { warga: 'Warga', petugas: 'Petugas lapangan', lurah: 'Lurah / pimpinan', admin: 'Admin' };

type FormData = { name: string; email: string; phone: string; role: Role; password: string; email_verified: boolean };
const EMPTY: FormData = { name: '', email: '', phone: '', role: 'warga', password: '', email_verified: true };

const SORT_OPTIONS: SortOption[] = [
    { value: '', label: 'Terbaru' },
    { value: 'bergabung:asc', label: 'Terlama' },
    { value: 'nama:asc', label: 'Nama A–Z' },
    { value: 'nama:desc', label: 'Nama Z–A' },
    { value: 'laporan:desc', label: 'Laporan terbanyak' },
    { value: 'peran:asc', label: 'Peran' },
];

export default function AdminUsersIndex({ users, filters, counts }: Props) {
    const [search, setSearch] = useState(filters.search ?? '');
    const firstRender = useRef(true);
    const [editing, setEditing] = useState<UserRow | 'new' | null>(null);
    const [deleting, setDeleting] = useState<UserRow | null>(null);
    const [removing, setRemoving] = useState(false);
    const form = useForm<FormData>(EMPTY);

    const sortValue = filters.sort ? `${filters.sort}:${filters.dir ?? 'desc'}` : '';
    const sortDescriptor = filters.sort ? { column: filters.sort, direction: (filters.dir === 'asc' ? 'ascending' : 'descending') as 'ascending' | 'descending' } : undefined;
    const setSort = (value: string) => {
        const [sort, dir] = value.split(':');
        apply({ sort: sort || undefined, dir: dir || undefined });
    };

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
            <Button type="button" variant="secondary" size="sm" icon={<PencilSimple className="size-4" />} onClick={() => openForm(user)}>
                Ubah
            </Button>
            {user.is_self ? (
                <span aria-hidden className="size-11" />
            ) : (
                <button
                    type="button"
                    onClick={() => setDeleting(user)}
                    aria-label={`Hapus akun ${user.name}`}
                    title="Hapus akun"
                    className="grid size-11 place-items-center rounded-xl text-mute transition-colors hover:bg-signal-soft hover:text-signal"
                >
                    <Trash className="size-[18px]" />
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
                {user.phone && <p className="truncate font-mono text-[13px] text-mute">{user.phone}</p>}
                {!user.email_verified && (
                    <p className="mt-0.5 inline-flex items-center gap-1 text-[13px] font-semibold text-ochre">
                        <WarningCircle className="size-3.5" /> Email belum diverifikasi
                    </p>
                )}
            </div>
        </div>
    );

    const role = (user: UserRow) => (
        <span className="inline-flex items-center gap-1.5 text-[15px] font-semibold whitespace-nowrap text-ink-2">
            {user.role !== 'warga' && <ShieldCheck className="size-4 text-accent-text" />}
            {ROLE_LABEL[user.role]}
        </span>
    );

    return (
        <>
            <Head title="Pengguna" />

            <PageHeader
                title="Pengguna"
                description="Kelola akun warga, petugas, lurah, dan admin."
                actions={
                    <Button type="button" icon={<Plus className="size-4" />} onClick={() => openForm('new')}>
                        Tambah akun
                    </Button>
                }
            />

            <div className="mt-6 flex flex-col gap-2.5 xl:flex-row xl:items-center">
                <div className="relative flex-1">
                    <MagnifyingGlass aria-hidden className="pointer-events-none absolute top-1/2 left-4 z-10 size-4 -translate-y-1/2 text-mute" />
                    <Input
                        type="search"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Cari nama, email, HP"
                        aria-label="Cari pengguna"
                        className="rounded-full pl-11"
                    />
                </div>
                <Segmented label="Saring menurut peran"
                    name="role"
                    className="xl:w-[40rem]"
                    value={filters.role ?? ''}
                    onChange={(value) => apply({ role: (value || undefined) as Role | undefined })}
                    options={[
                        { value: '', label: <>Semua <span className="font-mono text-mute">{counts.all}</span></> },
                        { value: 'warga', label: <>Warga <span className="font-mono text-mute">{counts.warga}</span></> },
                        { value: 'petugas', label: <>Petugas <span className="font-mono text-mute">{counts.petugas}</span></> },
                        { value: 'lurah', label: <>Lurah <span className="font-mono text-mute">{counts.lurah}</span></> },
                        { value: 'admin', label: <>Admin <span className="font-mono text-mute">{counts.admin}</span></> },
                    ]}
                />
            </div>

            <Deferred data="users" fallback={<div className="mt-6"><ListSkeleton /></div>}>
                {users && (
                    <>
            <ResultsBar
                className="mt-6 mb-4"
                total={users.total}
                noun="akun"
                sort={sortValue}
                onSort={setSort}
                sortOptions={SORT_OPTIONS}
            />

            {users.data.length === 0 ? (
                <EmptyState title="Tidak ada yang cocok" description="Coba kata kunci lain, atau pilih “Semua”." />
            ) : (
                <>
                    {/* Tabel desktop */}
                    <div className="hidden lg:block">
                        <Table>
                            <Table.ScrollContainer>
                                <Table.Content aria-label="Daftar pengguna" sortDescriptor={sortDescriptor} onSortChange={(descriptor) => setSort(sortToParam(descriptor))}>
                                    <Table.Header>
                                        <SortColumn id="nama" label="Nama" isRowHeader />
                                        <SortColumn id="peran" label="Peran" />
                                        <SortColumn id="laporan" label="Laporan" className="text-right" />
                                        <SortColumn id="bergabung" label="Bergabung" />
                                        <Table.Column>
                                            <span className="sr-only">Aksi</span>
                                        </Table.Column>
                                    </Table.Header>
                                    <Table.Body>
                                        {users.data.map((user) => (
                                            <Table.Row key={user.id} id={String(user.id)}>
                                                <Table.Cell className="max-w-[360px]">{identity(user)}</Table.Cell>
                                                <Table.Cell>{role(user)}</Table.Cell>
                                                <Table.Cell className="text-right font-mono text-[14px]">{user.reports_count}</Table.Cell>
                                                <Table.Cell className="font-mono text-[14px] whitespace-nowrap text-mute">{formatDate(user.created_at)}</Table.Cell>
                                                <Table.Cell>
                                                    <div className="flex justify-end">{actions(user)}</div>
                                                </Table.Cell>
                                            </Table.Row>
                                        ))}
                                    </Table.Body>
                                </Table.Content>
                            </Table.ScrollContainer>
                        </Table>
                    </div>

                    {/* Daftar HP & tablet */}
                    <ul className="ticket divide-y divide-line lg:hidden">
                        {users.data.map((user) => (
                            <li key={user.id} className="flex flex-col gap-3 px-4 py-4 sm:px-5">
                                <div className="min-w-0 flex-1">{identity(user)}</div>
                                <div className="flex flex-wrap items-center justify-between gap-2 pl-[52px]">
                                    <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[14px] text-mute">
                                        <span>{role(user)}</span>
                                        <span>
                                            <span className="font-mono">{user.reports_count}</span> laporan
                                        </span>
                                    </p>
                                    {actions(user)}
                                </div>
                            </li>
                        ))}
                    </ul>

                    <ListFooter from={users.from} to={users.to} total={users.total} noun="akun" perPage={users.per_page} onPerPage={(value) => apply({ per_page: value === 10 ? undefined : String(value) })} links={users.links} />
                </>
            )}
                    </>
                )}
            </Deferred>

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
                    {(f) => <Input {...f} type="email" required maxLength={254} autoComplete="off" value={form.data.email} onChange={(e) => form.setData('email', e.target.value)} />}
                </Field>
                <Field label="No. HP" optional error={form.errors.phone}>
                    {(f) => (
                        <Input {...f} type="tel" inputMode="tel" maxLength={24} placeholder="08xxxxxxxxxx" value={form.data.phone} onChange={(e) => form.setData('phone', e.target.value)} />
                    )}
                </Field>
                <div className="space-y-2">
                    <p className="text-[15px] font-semibold">Peran</p>
                    {editingSelf ? (
                        <p className="text-[15px] text-mute">Anda tidak bisa mengubah peran akun sendiri.</p>
                    ) : (
                        <Segmented label="Peran akun"
                            name="form-role"
                            value={form.data.role}
                            onChange={(value) => form.setData('role', value)}
                            className="grid-cols-2! sm:grid-cols-4!"
                            options={[
                                { value: 'warga', label: 'Warga' },
                                { value: 'petugas', label: 'Petugas' },
                                { value: 'lurah', label: 'Lurah' },
                                { value: 'admin', label: 'Admin' },
                            ]}
                        />
                    )}
                    {form.errors.role && <p className="text-[14px] font-semibold text-signal">{form.errors.role}</p>}
                </div>
                <NewPasswordField
                    label={editing === 'new' ? 'Password' : 'Password baru'}
                    optional={editing !== 'new'}
                    value={form.data.password}
                    onChange={(value) => form.setData('password', value)}
                    error={form.errors.password}
                />
                {editing !== 'new' && !form.data.password && <p className="-mt-3 text-[14px] text-mute">Kosongkan bila tidak ingin mengganti password.</p>}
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
