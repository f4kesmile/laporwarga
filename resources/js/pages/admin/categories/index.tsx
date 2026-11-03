import { Button } from '@/components/ui/button';
import { Field, Input, Select, Textarea } from '@/components/ui/field';
import { CategoryTag } from '@/components/badges';
import { ConfirmDialog, EmptyState, FormDialog, PageHeader } from '@/components/ui/misc';
import { Head, Link, router, useForm } from '@inertiajs/react';
import { CaretRight, WarningCircle, PencilSimple, Plus, Trash } from '@phosphor-icons/react';
import { useState } from 'react';

interface CategoryRow {
    id: number;
    name: string;
    description: string | null;
    slug: string;
    priority_weight: number;
    reports_count: number;
    is_fallback: boolean;
}

export default function AdminCategoriesIndex({ categories }: { categories: CategoryRow[] }) {
    // null = dialog tertutup, 'new' = tambah, objek = ubah kategori itu
    const [editing, setEditing] = useState<CategoryRow | 'new' | null>(null);
    const [deleting, setDeleting] = useState<CategoryRow | null>(null);
    const [removing, setRemoving] = useState(false);

    const form = useForm({ name: '', description: '', priority_weight: '0' });

    const openForm = (category: CategoryRow | 'new') => {
        form.clearErrors();
        form.setData(category === 'new' ? { name: '', description: '', priority_weight: '0' } : { name: category.name, description: category.description ?? '', priority_weight: String(category.priority_weight) });
        setEditing(category);
    };

    const closeForm = () => {
        setEditing(null);
        form.reset();
    };

    const save = () => {
        const options = { preserveScroll: true, onSuccess: closeForm };
        if (editing === 'new') form.post(route('admin.categories.store'), options);
        else if (editing) form.put(route('admin.categories.update', editing.id), options);
    };

    const destroy = () => {
        if (!deleting) return;
        router.delete(route('admin.categories.destroy', deleting.id), {
            preserveScroll: true,
            onStart: () => setRemoving(true),
            onFinish: () => {
                setRemoving(false);
                setDeleting(null);
            },
        });
    };

    return (
        <>
            <Head title="Kategori" />

            <PageHeader
                title="Kategori"
                description="Dipakai AI untuk memilah laporan. Contoh masalah di deskripsi membuatnya lebih tepat."
                actions={
                    <Button type="button" icon={<Plus className="size-4" />} onClick={() => openForm('new')}>
                        Tambah kategori
                    </Button>
                }
            />

            {categories.length === 0 ? (
                <div className="mt-8">
                    <EmptyState title="Belum ada kategori" description="Tambahkan kategori pertama agar AI bisa mulai memilah laporan warga." />
                </div>
            ) : (
                <ul className="ticket mt-8 divide-y divide-line">
                    {categories.map((category) => (
                        <li key={category.id} className="flex flex-col gap-4 px-5 py-5 sm:flex-row sm:items-center sm:gap-6">
                            <div className="min-w-0 flex-1">
                                <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[18px] font-bold">
                                    <CategoryTag category={category} name={category.name} className="text-[18px]" />
                                    {category.is_fallback && <span className="text-[14px] font-semibold text-mute">· cadangan bila AI ragu</span>}
                                </p>
                                {category.description ? (
                                    <p className="mt-1 max-w-[70ch] text-[15px] leading-relaxed text-mute">{category.description}</p>
                                ) : (
                                    <p className="mt-1 inline-flex items-center gap-1.5 text-[15px] font-semibold text-ochre">
                                        <WarningCircle className="size-4 shrink-0" /> Belum ada deskripsi, AI akan sulit mengenali kategori ini.
                                    </p>
                                )}
                            </div>

                            <div className="flex items-center justify-between gap-2 sm:justify-end">
                                <Link
                                    href={route('admin.reports.index', { category: category.id })}
                                    className="inline-flex h-11 items-center gap-1 rounded-xl px-3 text-[15px] font-semibold whitespace-nowrap text-ink-2 hover:bg-paper-2 hover:text-ink"
                                    title="Lihat laporan di kategori ini"
                                >
                                    <span className="font-mono">{category.reports_count}</span> laporan
                                    <CaretRight className="size-4 text-mute" />
                                </Link>
                                <div className="flex items-center gap-1">
                                    <Button type="button" variant="secondary" icon={<PencilSimple className="size-4" />} onClick={() => openForm(category)}>
                                        Ubah
                                    </Button>
                                    {category.is_fallback ? (
                                        <span aria-hidden className="size-11" />
                                    ) : (
                                        <button
                                            type="button"
                                            onClick={() => setDeleting(category)}
                                            aria-label={`Hapus kategori ${category.name}`}
                                            title="Hapus kategori"
                                            className="grid size-11 place-items-center rounded-xl text-mute transition-colors hover:bg-signal-soft hover:text-signal"
                                        >
                                            <Trash className="size-[18px]" />
                                        </button>
                                    )}
                                </div>
                            </div>
                        </li>
                    ))}
                </ul>
            )}

            <FormDialog
                open={editing !== null}
                onClose={closeForm}
                onSubmit={save}
                loading={form.processing}
                title={editing === 'new' ? 'Tambah kategori' : 'Ubah kategori'}
                submitLabel={editing === 'new' ? 'Tambah' : 'Simpan perubahan'}
            >
                <Field label="Nama kategori" error={form.errors.name}>
                    {(f) => <Input {...f} required maxLength={100} placeholder="Contoh: Air & Drainase" value={form.data.name} onChange={(e) => form.setData('name', e.target.value)} />}
                </Field>
                <Field
                    label="Bobot prioritas"
                    error={form.errors.priority_weight}
                    hint="Tambahan skor untuk kategori yang berbahaya (listrik, banjir). 0 = tidak ada tambahan, 5 = paling berat."
                >
                    {(f) => (
                        <Select {...f} value={form.data.priority_weight} onChange={(e) => form.setData('priority_weight', e.target.value)}>
                            {[0, 1, 2, 3, 4, 5].map((weight) => (
                                <option key={weight} value={weight}>
                                    {weight}
                                    {weight === 0 ? ' (tanpa tambahan)' : weight === 5 ? ' (paling berat)' : ''}
                                </option>
                            ))}
                        </Select>
                    )}
                </Field>
                <Field
                    label="Contoh masalah (untuk AI)"
                    optional
                    error={form.errors.description}
                    hint={`Pisahkan dengan koma. ${form.data.description.length}/255 karakter.`}
                >
                    {(f) => (
                        <Textarea
                            {...f}
                            maxLength={255}
                            className="min-h-28"
                            placeholder="Contoh: selokan tersumbat, banjir, genangan, air PDAM mati"
                            value={form.data.description}
                            onChange={(e) => form.setData('description', e.target.value)}
                        />
                    )}
                </Field>
            </FormDialog>

            <ConfirmDialog
                open={deleting !== null}
                onClose={() => setDeleting(null)}
                onConfirm={destroy}
                loading={removing}
                danger
                title={`Hapus kategori "${deleting?.name}"?`}
                description={
                    deleting && deleting.reports_count > 0
                        ? `${deleting.reports_count} laporan di kategori ini akan dipindah ke "Lainnya". Laporannya tidak ikut terhapus.`
                        : 'Belum ada laporan di kategori ini.'
                }
                confirmLabel="Hapus kategori"
            />
        </>
    );
}
