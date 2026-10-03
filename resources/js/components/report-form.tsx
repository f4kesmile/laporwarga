import { Button } from '@/components/ui/button';
import { Field, Input, Textarea } from '@/components/ui/field';
import { cn, ticket } from '@/lib/utils';
import type { Report } from '@/types';
import { useForm } from '@inertiajs/react';
import { Camera, Sparkles, X } from 'lucide-react';
import { useEffect, useRef, useState, type DragEvent, type FormEvent } from 'react';
import { toast } from 'sonner';

const DRAFT_KEY = 'laporwarga:draft';
const MAX_BYTES = 2 * 1024 * 1024;
const MAX_CONTENT = 3000;

type Draft = { title: string; content: string; location: string };

function readDraft(): Draft | null {
    try {
        const raw = localStorage.getItem(DRAFT_KEY);
        return raw ? (JSON.parse(raw) as Draft) : null;
    } catch {
        return null;
    }
}

function writeDraft(draft: Draft | null) {
    try {
        if (draft) localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
        else localStorage.removeItem(DRAFT_KEY);
    } catch {
        // penyimpanan lokal tidak tersedia (mode privat) - abaikan
    }
}

export function ReportForm({ report }: { report?: Report }) {
    const editing = Boolean(report);
    const form = useForm<{
        title: string;
        content: string;
        location: string;
        photo: File | null;
        remove_photo: boolean;
        _method?: string;
    }>({
        title: report?.title ?? '',
        content: report?.content ?? '',
        location: report?.location ?? '',
        photo: null,
        remove_photo: false,
        ...(editing ? { _method: 'put' } : {}),
    });

    const [preview, setPreview] = useState<string | null>(report?.photo_url ?? null);
    const [dragging, setDragging] = useState(false);
    const [photoError, setPhotoError] = useState<string | null>(null);
    const [restored, setRestored] = useState(false);
    const fileInput = useRef<HTMLInputElement>(null);

    // Pulihkan draf (hanya untuk laporan baru)
    useEffect(() => {
        if (editing) return;
        const draft = readDraft();
        if (draft && (draft.title || draft.content)) {
            form.setData((data) => ({ ...data, ...draft }));
            setRestored(true);
        }
    }, []); // eslint-disable-line react-hooks/exhaustive-deps

    // Simpan draf otomatis setiap kali isian berubah
    useEffect(() => {
        if (editing) return;
        const { title, content, location } = form.data;
        writeDraft(title || content || location ? { title, content, location } : null);
    }, [form.data.title, form.data.content, form.data.location]); // eslint-disable-line react-hooks/exhaustive-deps

    useEffect(() => () => {
        if (preview?.startsWith('blob:')) URL.revokeObjectURL(preview);
    }, [preview]);

    const pickFile = (file: File | undefined) => {
        if (!file) return;
        if (!file.type.startsWith('image/')) {
            setPhotoError('File harus berupa gambar (JPG, PNG, atau WEBP).');
            return;
        }
        if (file.size > MAX_BYTES) {
            setPhotoError(`Ukuran foto ${(file.size / 1024 / 1024).toFixed(1)} MB. Maksimal 2 MB.`);
            return;
        }
        setPhotoError(null);
        form.setData((data) => ({ ...data, photo: file, remove_photo: false }));
        setPreview(URL.createObjectURL(file));
    };

    const removePhoto = () => {
        form.setData((data) => ({ ...data, photo: null, remove_photo: editing }));
        setPreview(null);
        if (fileInput.current) fileInput.current.value = '';
    };

    const onDrop = (e: DragEvent) => {
        e.preventDefault();
        setDragging(false);
        pickFile(e.dataTransfer.files[0]);
    };

    const submit = (e: FormEvent) => {
        e.preventDefault();
        const url = editing ? route('reports.update', report!.id) : route('reports.store');

        form.post(url, {
            forceFormData: true,
            // Tetap di posisi yang sama hanya jika ada error validasi
            preserveScroll: (page) => Object.keys(page.props.errors ?? {}).length > 0,
            onSuccess: () => !editing && writeDraft(null),
            onError: () => toast.error('Periksa kembali isian yang ditandai.'),
        });
    };

    const discardDraft = () => {
        writeDraft(null);
        form.reset();
        setRestored(false);
    };

    return (
        <form onSubmit={submit} className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px] lg:items-start">
            <div className="ticket overflow-hidden shadow-lift">
                <div className="flex items-center justify-between gap-3 px-5 pt-4 sm:px-7">
                    <span className="text-[13px] font-semibold text-mute">{editing ? 'Ubah karcis' : 'Karcis baru'}</span>
                    <span className="font-mono text-[15px] font-bold text-mute">{editing ? ticket(report!.id) : 'LW-····'}</span>
                </div>

                <div className="space-y-6 px-5 pt-4 pb-7 sm:px-7">
                    {restored && (
                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-ochre-soft px-4 py-3 text-[15px] text-ochre">
                            <span>Draf yang belum terkirim dipulihkan dari perangkat ini.</span>
                            <button type="button" onClick={discardDraft} className="font-bold underline underline-offset-2">
                                Buang draf
                            </button>
                        </div>
                    )}

                    <Field label="Judul laporan" error={form.errors.title}>
                        {(f) => (
                            <Input
                                {...f}
                                name="title"
                                required
                                minLength={5}
                                maxLength={150}
                                autoFocus={!editing}
                                placeholder="Contoh: Jalan berlubang di depan SD Negeri 3"
                                className="h-14 text-[18px] font-semibold"
                                value={form.data.title}
                                onChange={(e) => form.setData('title', e.target.value)}
                            />
                        )}
                    </Field>

                    <Field
                        label="Ceritakan masalahnya"
                        error={form.errors.content}
                        trailing={
                            <span className={cn('font-mono text-[13px]', form.data.content.length > MAX_CONTENT * 0.9 ? 'text-signal' : 'text-mute')}>
                                {form.data.content.length}/{MAX_CONTENT}
                            </span>
                        }
                        hint="Pakai bahasa sehari-hari: apa yang terjadi, sejak kapan, dan dampaknya."
                    >
                        {(f) => (
                            <Textarea
                                {...f}
                                name="content"
                                required
                                minLength={15}
                                maxLength={MAX_CONTENT}
                                rows={7}
                                placeholder="Lubang di jalan makin lebar sejak musim hujan. Pagi tadi ada pengendara motor yang jatuh…"
                                value={form.data.content}
                                onChange={(e) => form.setData('content', e.target.value)}
                            />
                        )}
                    </Field>

                    <Field label="Lokasi" optional error={form.errors.location}>
                        {(f) => (
                            <Input
                                {...f}
                                name="location"
                                maxLength={150}
                                autoComplete="street-address"
                                placeholder="Jl. Mawar RT 02/RW 05"
                                value={form.data.location}
                                onChange={(e) => form.setData('location', e.target.value)}
                            />
                        )}
                    </Field>

                    <div className="space-y-2">
                        <p className="text-[15px] font-semibold text-ink">
                            Foto pendukung <span className="ml-1.5 font-normal text-mute">(boleh dikosongkan, maks. 2 MB)</span>
                        </p>

                        {preview ? (
                            <div className="relative overflow-hidden rounded-xl">
                                <img src={preview} alt="Pratinjau foto laporan" className="max-h-[360px] w-full object-cover" />
                                <button
                                    type="button"
                                    onClick={removePhoto}
                                    className="absolute top-3 right-3 inline-flex h-10 items-center gap-1.5 rounded-xl bg-ink/80 px-3.5 text-[14px] font-semibold text-paper backdrop-blur"
                                >
                                    <X className="size-4" /> Hapus foto
                                </button>
                                {form.progress && (
                                    <div className="absolute inset-x-0 bottom-0 h-1.5 bg-ink/30">
                                        <div className="h-full bg-accent transition-[width]" style={{ width: `${form.progress.percentage}%` }} />
                                    </div>
                                )}
                            </div>
                        ) : (
                            <label
                                onDragOver={(e) => {
                                    e.preventDefault();
                                    setDragging(true);
                                }}
                                onDragLeave={() => setDragging(false)}
                                onDrop={onDrop}
                                className={cn(
                                    'flex cursor-pointer items-center gap-4 rounded-xl border-2 border-dashed px-5 py-5 transition-colors',
                                    dragging ? 'border-accent bg-accent-soft' : 'border-line-strong hover:border-accent hover:bg-accent-soft/50',
                                )}
                            >
                                <Camera className="size-7 shrink-0 text-accent-text" />
                                <span>
                                    <span className="block text-[16px] font-bold text-accent-text">Ambil atau pilih foto</span>
                                    <span className="block text-[14px] text-mute">Ketuk untuk membuka kamera atau galeri, atau seret gambar ke sini.</span>
                                </span>
                                <input
                                    ref={fileInput}
                                    type="file"
                                    name="photo"
                                    accept="image/jpeg,image/png,image/webp"
                                    capture="environment"
                                    className="sr-only"
                                    onChange={(e) => pickFile(e.target.files?.[0])}
                                />
                            </label>
                        )}
                        {(photoError || form.errors.photo) && (
                            <p role="alert" className="text-[14px] font-semibold text-signal">
                                {photoError ?? form.errors.photo}
                            </p>
                        )}
                    </div>
                </div>

                <div className="perforation" />
                <div className="flex items-start gap-3 px-5 py-5 sm:px-7">
                    <Sparkles className="mt-0.5 size-5 shrink-0 text-accent-text" />
                    <p className="text-[15px] leading-relaxed text-ink-2">
                        <strong className="font-bold text-ink">Tidak perlu memilih kategori.</strong> Setelah karcis dikirim, AI menandai kategori dan tingkat urgensinya
                        {editing ? ' - laporan yang diubah akan dianalisis ulang.' : '.'}
                    </p>
                </div>
            </div>

            <aside className="space-y-3 lg:sticky lg:top-24">
                <Button type="submit" size="lg" className="w-full" loading={form.processing}>
                    {editing ? 'Simpan perubahan' : 'Kirim laporan'}
                </Button>
                {!editing && <p className="text-center text-[14px] text-mute">Draf tersimpan otomatis di perangkat ini, juga saat sinyal hilang.</p>}
            </aside>
        </form>
    );
}
