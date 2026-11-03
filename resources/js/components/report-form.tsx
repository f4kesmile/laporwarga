import { LocationPicker, type PickedLocation } from '@/components/map/location-picker';
import { Button } from '@/components/ui/button';
import { ProgressBar } from '@heroui/react';
import { Field, Input, Textarea } from '@/components/ui/field';
import { shrinkImage } from '@/lib/image';
import { cn, ticket, timeAgo } from '@/lib/utils';
import type { LocationSource, Report, SharedData } from '@/types';
import { router, useForm, usePage } from '@inertiajs/react';
import exifr from 'exifr';
import { ArrowLeft, ArrowRight, Camera, CheckCircle, MapPinArea, PencilSimple, Sparkle, Users, X } from '@phosphor-icons/react';
import { useEffect, useRef, useState, type DragEvent, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { toast } from 'sonner';

const STEPS = [
    { n: 1 as const, label: 'Ceritakan' },
    { n: 2 as const, label: 'Lokasi' },
    { n: 3 as const, label: 'Periksa & kirim' },
];

const DRAFT_KEY = 'laporwarga:draft';
const MAX_BYTES = 2 * 1024 * 1024;
const MAX_CONTENT = 3000;

type Draft = { title: string; content: string; location: string; latitude?: number | null; longitude?: number | null; location_source?: LocationSource | null };

interface SimilarReport {
    id: number;
    category: string | null;
    status: string;
    distance: number;
    supports_count: number;
    created_at: string;
    supported: boolean;
}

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

function useMediaQuery(query: string): boolean {
    const [matches, setMatches] = useState(() => typeof window !== 'undefined' && window.matchMedia(query).matches);

    useEffect(() => {
        const media = window.matchMedia(query);
        const onChange = () => setMatches(media.matches);
        media.addEventListener('change', onChange);

        return () => media.removeEventListener('change', onChange);
    }, [query]);

    return matches;
}

export function ReportForm({ report }: { report?: Report }) {
    const { region } = usePage<SharedData>().props;
    const editing = Boolean(report);

    const form = useForm<{
        title: string;
        content: string;
        location: string;
        latitude: number | null;
        longitude: number | null;
        location_source: LocationSource | null;
        photo: File | null;
        remove_photo: boolean;
        _method?: string;
    }>({
        title: report?.title ?? '',
        content: report?.content ?? '',
        location: report?.location ?? '',
        latitude: report?.latitude ?? null,
        longitude: report?.longitude ?? null,
        location_source: report?.location_source === 'teks' ? null : (report?.location_source ?? null),
        photo: null,
        remove_photo: false,
        ...(editing ? { _method: 'put' } : {}),
    });

    const [preview, setPreview] = useState<string | null>(report?.photo_url ?? null);
    const [dragging, setDragging] = useState(false);
    const [photoError, setPhotoError] = useState<string | null>(null);
    const [restored, setRestored] = useState(false);
    const [similar, setSimilar] = useState<SimilarReport[]>([]);
    const [autoAddress, setAutoAddress] = useState(false);
    const [step, setStep] = useState<1 | 2 | 3>(1);
    const isMobile = useMediaQuery('(max-width: 767px)');
    const addressEdited = useRef(Boolean(report?.location));
    const fileInput = useRef<HTMLInputElement>(null);

    const firstStep = useRef(true);

    // Pindah langkah: kembali ke atas formulir supaya isian baru langsung terlihat
    useEffect(() => {
        if (firstStep.current) {
            firstStep.current = false;
            return;
        }
        document.getElementById('konten')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, [step]);

    const canContinue = editing || step !== 1 || form.data.content.trim().length >= 15;

    // Error dari server: kembali ke langkah yang memuat isian bermasalah
    useEffect(() => {
        if (editing) return;
        const keys = Object.keys(form.errors);
        if (keys.some((key) => ['content', 'title', 'photo'].includes(key))) setStep(1);
        else if (keys.some((key) => ['latitude', 'longitude', 'location'].includes(key))) setStep(2);
    }, [form.errors]); // eslint-disable-line react-hooks/exhaustive-deps

    const place: PickedLocation | null =
        form.data.latitude !== null && form.data.longitude !== null
            ? { latitude: form.data.latitude, longitude: form.data.longitude, source: form.data.location_source ?? 'pin' }
            : null;

    const setPlace = (value: PickedLocation | null) =>
        form.setData((data) => ({
            ...data,
            latitude: value ? Number(value.latitude.toFixed(7)) : null,
            longitude: value ? Number(value.longitude.toFixed(7)) : null,
            location_source: value?.source ?? null,
        }));

    // Pulihkan draf (hanya untuk laporan baru)
    useEffect(() => {
        if (editing) return;
        const draft = readDraft();
        if (draft && (draft.title || draft.content)) {
            form.setData((data) => ({
                ...data,
                title: draft.title ?? '',
                content: draft.content ?? '',
                location: draft.location ?? '',
                latitude: draft.latitude ?? null,
                longitude: draft.longitude ?? null,
                location_source: draft.location_source ?? null,
            }));
            if (draft.location) addressEdited.current = true;
            setRestored(true);
        }
    }, []); // eslint-disable-line react-hooks/exhaustive-deps

    // Simpan draf otomatis setiap kali isian berubah
    useEffect(() => {
        if (editing) return;
        const { title, content, location, latitude, longitude, location_source } = form.data;
        writeDraft(title || content || location ? { title, content, location, latitude, longitude, location_source } : null);
    }, [form.data.title, form.data.content, form.data.location, form.data.latitude, form.data.longitude]); // eslint-disable-line react-hooks/exhaustive-deps

    // Cari laporan serupa di sekitar pin supaya warga bisa mendukung, bukan membuat laporan ganda
    useEffect(() => {
        if (editing || form.data.latitude === null || form.data.longitude === null) {
            setSimilar([]);
            return;
        }

        const controller = new AbortController();
        const timer = window.setTimeout(async () => {
            try {
                const url = route('reports.similar', { latitude: form.data.latitude, longitude: form.data.longitude });
                const response = await fetch(url, { headers: { Accept: 'application/json' }, credentials: 'same-origin', signal: controller.signal });
                if (response.ok) setSimilar(((await response.json()) as { data: SimilarReport[] }).data);
            } catch {
                // jaringan putus atau dibatalkan: saran laporan serupa bersifat tambahan
            }
        }, 500);

        return () => {
            controller.abort();
            window.clearTimeout(timer);
        };
    }, [form.data.latitude, form.data.longitude, editing]);

    // Isi "Patokan alamat" otomatis dari OpenStreetMap sesuai pin; berhenti bila warga mengetik sendiri
    useEffect(() => {
        if (editing || form.data.latitude === null || form.data.longitude === null || addressEdited.current) return;

        const controller = new AbortController();
        const timer = window.setTimeout(async () => {
            try {
                const url = route('reports.address', { latitude: form.data.latitude, longitude: form.data.longitude });
                const response = await fetch(url, { headers: { Accept: 'application/json' }, credentials: 'same-origin', signal: controller.signal });
                const { address } = (await response.json()) as { address: string | null };
                if (address && !addressEdited.current) {
                    form.setData('location', address);
                    setAutoAddress(true);
                }
            } catch {
                // layanan peta tidak merespons: warga tetap bisa mengetik alamat sendiri
            }
        }, 700);

        return () => {
            controller.abort();
            window.clearTimeout(timer);
        };
    }, [form.data.latitude, form.data.longitude, editing]); // eslint-disable-line react-hooks/exhaustive-deps

    useEffect(() => () => {
        if (preview?.startsWith('blob:')) URL.revokeObjectURL(preview);
    }, [preview]);

    const pickFile = async (original: File | undefined) => {
        if (!original) return;
        if (!original.type.startsWith('image/')) {
            setPhotoError('File harus berupa gambar (JPG, PNG, atau WEBP).');
            return;
        }

        // Koordinat dibaca dari foto asli, sebelum dikecilkan (hasil kompresi tidak membawa EXIF)
        if (!place) {
            try {
                const gps = await exifr.gps(original);
                if (gps && Number.isFinite(gps.latitude) && Number.isFinite(gps.longitude)) {
                    setPlace({ latitude: gps.latitude, longitude: gps.longitude, source: 'exif' });
                    toast.success('Lokasi diambil dari foto. Geser pin bila kurang tepat.');
                }
            } catch {
                // foto tanpa data lokasi: tidak masalah
            }
        }

        let file = original;
        try {
            file = await shrinkImage(original, MAX_BYTES);
        } catch {
            // browser lama tanpa createImageBitmap: pakai berkas asli lalu validasi ukuran di bawah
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
        void pickFile(e.dataTransfer.files[0]);
    };

    const submit = (e: FormEvent) => {
        e.preventDefault();
        if (!editing && step < 3) {
            if (canContinue) setStep((step + 1) as 2 | 3);
            return;
        }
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

    const support = (id: number) =>
        router.post(route('reports.support', id), {}, {
            preserveScroll: true,
            onSuccess: () => setSimilar((items) => items.map((item) => (item.id === id ? { ...item, supported: true, supports_count: item.supports_count + 1 } : item))),
        });

    // Tombol langkah: di HP menempel penuh di dasar layar (bukan melayang) dan dirender di body agar tidak terpengaruh transformasi halaman
    const actionBar = (
        <div
            className={cn(
                'border-t border-line',
                isMobile ? 'fixed inset-x-0 bottom-0 z-40 bg-surface px-4 pt-3 pb-[calc(env(safe-area-inset-bottom)+12px)]' : 'px-5 py-4 sm:px-7',
            )}
        >
            <div className="mx-auto flex max-w-md items-center justify-between gap-3 md:max-w-none">
                {!editing && step > 1 ? (
                    <Button type="button" variant="ghost" icon={<ArrowLeft aria-hidden className="size-4" />} onClick={() => setStep((step - 1) as 1 | 2)}>
                        Kembali
                    </Button>
                ) : (
                    <span />
                )}

                {!editing && step < 3 ? (
                    <div className="flex items-center gap-3">
                        {step === 1 && !canContinue && <span className="text-[13px] text-mute">Tulis minimal 15 huruf</span>}
                        <Button type="button" disabled={!canContinue} onClick={() => setStep((step + 1) as 2 | 3)}>
                            Lanjut <ArrowRight aria-hidden weight="bold" className="size-4" />
                        </Button>
                    </div>
                ) : (
                    <Button type="submit" form="laporan-form" size="lg" loading={form.processing}>
                        {editing ? 'Simpan perubahan' : 'Kirim laporan'}
                    </Button>
                )}
            </div>
        </div>
    );

    return (
        <form id="laporan-form" onSubmit={submit} className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_300px] lg:items-start">
            <div className="ticket overflow-clip shadow-lift">
                <div className="flex items-center justify-between gap-3 px-5 pt-4 sm:px-7">
                    <span className="text-[13px] font-semibold text-mute">{editing ? 'Ubah laporan' : 'Laporan baru'}</span>
                    <span className="font-mono text-[15px] font-bold text-mute">{editing ? ticket(report!.id) : 'LW-····'}</span>
                </div>

                {!editing && (
                    <div className="px-5 pt-4 sm:px-7">
                        <ol className="flex items-center gap-2 text-[13px] font-semibold" aria-label="Langkah membuat laporan">
                            {STEPS.map((item) => (
                                <li key={item.n} className="flex min-w-0 flex-1 items-center gap-2">
                                    <button
                                        type="button"
                                        disabled={item.n > step}
                                        onClick={() => setStep(item.n)}
                                        aria-current={item.n === step ? 'step' : undefined}
                                        className={cn('flex min-h-11 min-w-0 items-center gap-2 rounded-full pr-2 transition-colors', item.n === step ? 'text-ink' : item.n < step ? 'text-accent-text' : 'text-mute')}
                                    >
                                        <span className={cn('grid size-6 shrink-0 place-items-center rounded-full font-mono text-[12px]', item.n === step ? 'bg-ink text-paper' : item.n < step ? 'bg-accent-soft text-accent-text' : 'bg-paper-2')}>
                                            {item.n < step ? <CheckCircle aria-hidden weight="fill" className="size-4" /> : item.n}
                                        </span>
                                        <span className="truncate max-sm:hidden">{item.label}</span>
                                    </button>
                                </li>
                            ))}
                        </ol>
                        <p className="mt-2 text-[14px] font-semibold text-ink sm:hidden">
                            Langkah {step} dari {STEPS.length}: {STEPS[step - 1].label}
                        </p>
                        <ProgressBar aria-label="Kemajuan pengisian" value={(step / STEPS.length) * 100} size="sm" className="mt-2">
                            <ProgressBar.Track className="h-1 bg-paper-2">
                                <ProgressBar.Fill className="rounded-full bg-ink" />
                            </ProgressBar.Track>
                        </ProgressBar>
                    </div>
                )}

                <div className="space-y-7 px-5 pt-4 pb-7 sm:px-7">
                    {restored && (
                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-ochre-soft px-4 py-3 text-[15px] text-ochre">
                            <span>Draf yang belum terkirim dipulihkan dari perangkat ini.</span>
                            <button type="button" onClick={discardDraft} className="font-bold underline underline-offset-2">
                                Buang draf
                            </button>
                        </div>
                    )}

                    {(editing || step === 1) && (
                        <div className="space-y-7">
                    <Field
                        label="Apa masalahnya?"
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
                                autoFocus={!editing}
                                minLength={15}
                                maxLength={MAX_CONTENT}
                                rows={7}
                                placeholder="Lubang di jalan makin lebar sejak musim hujan. Pagi tadi ada pengendara motor yang jatuh…"
                                value={form.data.content}
                                onChange={(e) => form.setData('content', e.target.value)}
                            />
                        )}
                    </Field>

                    <Field label="Judul singkat" optional error={form.errors.title} hint="Kosongkan saja, judul diambil dari kalimat pertama ceritamu.">
                        {(f) => (
                            <Input
                                {...f}
                                name="title"
                                maxLength={150}
                                placeholder="Contoh: Jalan berlubang di depan SD Negeri 3"
                                className="h-12"
                                value={form.data.title}
                                onChange={(e) => form.setData('title', e.target.value)}
                            />
                        )}
                    </Field>

                    <div className="space-y-2">
                        <p className="text-[15px] font-semibold text-ink">
                            Foto pendukung <span className="ml-1.5 font-normal text-mute">(boleh dikosongkan; foto besar dikecilkan otomatis)</span>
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
                                    <span className="block text-[14px] text-mute">Ketuk untuk membuka kamera atau galeri. Bila foto membawa lokasi, pin terisi otomatis.</span>
                                </span>
                                <input
                                    ref={fileInput}
                                    type="file"
                                    name="photo"
                                    accept="image/jpeg,image/png,image/webp"
                                    className="sr-only"
                                    onChange={(e) => void pickFile(e.target.files?.[0])}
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
                    )}
                    {(editing || step === 2) && (
                        <div className="space-y-7">
                    <section aria-labelledby="lokasi-heading" className="space-y-4">
                        <div>
                            <h2 id="lokasi-heading" className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[15px] font-semibold text-ink">
                                <MapPinArea className="size-5 text-accent-text" /> Di mana lokasinya?
                                <span className="font-normal text-mute">(boleh dikosongkan)</span>
                            </h2>
                            <p className="mt-1 text-[14px] text-mute">Pin di peta membantu petugas langsung menemukan tempatnya.</p>
                        </div>

                        <LocationPicker region={region} value={place} onChange={setPlace} />

                        {(form.errors.latitude || form.errors.longitude) && (
                            <p role="alert" className="text-[14px] font-semibold text-signal">
                                {form.errors.latitude ?? form.errors.longitude}
                            </p>
                        )}

                        <Field label="Patokan alamat" optional error={form.errors.location} hint={autoAddress ? 'Terisi otomatis dari OpenStreetMap sesuai pin. Tambahkan patokan seperti "depan warung Bu Sri" bila perlu.' : 'Contoh: depan warung Bu Sri, dekat tiang listrik.'}>
                            {(f) => (
                                <Input
                                    {...f}
                                    name="location"
                                    maxLength={150}
                                    autoComplete="street-address"
                                    placeholder="Jl. Mawar RT 02/RW 05"
                                    value={form.data.location}
                                    onChange={(e) => {
                                        addressEdited.current = true;
                                        setAutoAddress(false);
                                        form.setData('location', e.target.value);
                                    }}
                                />
                            )}
                        </Field>

                        {similar.length > 0 && (
                            <div role="region" aria-label="Laporan serupa di sekitar" className="rounded-xl bg-sun-soft p-4">
                                <p className="flex items-center gap-2 text-[15px] font-bold text-ink">
                                    <Users className="size-5 text-sun-text" /> Sudah ada laporan di dekat sini
                                </p>
                                <p className="mt-1 text-[14px] text-ink-2">Kalau masalahnya sama, cukup dukung laporan itu. Dukungan Anda menaikkan prioritasnya.</p>
                                <ul className="mt-3 space-y-2">
                                    {similar.map((item) => (
                                        <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-surface px-3 py-2.5">
                                            <span className="min-w-0">
                                                <span className="block truncate text-[15px] font-semibold">{item.category ?? 'Laporan belum berkategori'}</span>
                                                <span className="text-[13px] text-mute">
                                                    {timeAgo(item.created_at)} · {item.distance} m dari pin · {item.supports_count} warga mendukung
                                                </span>
                                            </span>
                                            <Button type="button" size="sm" variant={item.supported ? 'secondary' : 'outline'} disabled={item.supported} onClick={() => support(item.id)}>
                                                {item.supported ? 'Sudah didukung' : 'Saya juga mengalami'}
                                            </Button>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}
                    </section>

                        </div>
                    )}
                    {step === 3 && !editing && (
                        <div className="space-y-4">
                            <p className="text-[15px] text-ink-2">Periksa sebentar sebelum dikirim. Ketuk "Ubah" bila ada yang ingin diperbaiki.</p>
                            <dl className="divide-y divide-line rounded-2xl border border-line">
                                {[
                                    { label: 'Masalah', value: form.data.content, at: 1 as const },
                                    { label: 'Lokasi', value: form.data.latitude !== null ? (form.data.location || 'Pin sudah ditandai di peta') : 'Belum ditandai (boleh)', at: 2 as const },
                                ].map((row) => (
                                    <div key={row.label} className="flex items-start justify-between gap-3 px-4 py-3.5">
                                        <div className="min-w-0">
                                            <dt className="text-[13px] font-semibold text-mute">{row.label}</dt>
                                            <dd className="mt-0.5 line-clamp-3 text-[15px] text-ink">{row.value}</dd>
                                        </div>
                                        <button type="button" onClick={() => setStep(row.at)} className="inline-flex shrink-0 items-center gap-1 text-[14px] font-semibold text-accent-text">
                                            <PencilSimple aria-hidden className="size-4" /> Ubah
                                        </button>
                                    </div>
                                ))}
                                <div className="flex items-center justify-between gap-3 px-4 py-3.5">
                                    <div className="flex min-w-0 items-center gap-3">
                                        {preview ? <img src={preview} alt="" className="size-14 rounded-xl object-cover" /> : <span aria-hidden className="grid size-14 place-items-center rounded-xl bg-paper-2 text-mute"><Camera className="size-6" /></span>}
                                        <div>
                                            <dt className="text-[13px] font-semibold text-mute">Foto</dt>
                                            <dd className="text-[15px] text-ink">{preview ? 'Foto terlampir' : 'Tanpa foto'}</dd>
                                        </div>
                                    </div>
                                    <button type="button" onClick={() => setStep(1)} className="inline-flex shrink-0 items-center gap-1 text-[14px] font-semibold text-accent-text">
                                        <PencilSimple aria-hidden className="size-4" /> Ubah
                                    </button>
                                </div>
                            </dl>
                            <div className="flex items-start gap-3 rounded-2xl bg-paper-2 p-4">
                                <Sparkle aria-hidden className="mt-0.5 size-5 shrink-0 text-accent-text" />
                                <p className="text-[14px] leading-relaxed text-ink-2">
                                    <strong className="text-ink">Setelah dikirim:</strong> AI menilai kategori dan tingkat mendesak, petugas ditugaskan, lalu Anda mendapat kabar di setiap langkah.
                                </p>
                            </div>
                        </div>
                    )}
                </div>

                <div className="perforation" />
                {(editing || step === 1) && (
                <div className="flex items-start gap-3 px-5 py-5 sm:px-7">
                    <Sparkle className="mt-0.5 size-5 shrink-0 text-accent-text" />
                    <p className="text-[15px] leading-relaxed text-ink-2">
                        <strong className="font-bold text-ink">Tidak perlu memilih kategori.</strong> Setelah laporan dikirim, AI menilai kategori dan dampaknya, lalu petugas
                        menindaklanjuti yang paling mendesak
                        {editing ? ' - laporan yang diubah akan dianalisis ulang.' : '.'}
                    </p>
                </div>
                )}

                {!isMobile && actionBar}
            </div>

            <aside className="space-y-3 lg:sticky lg:top-24">
                <div className="hidden rounded-3xl border border-line bg-surface p-5 lg:block">
                    <p className="text-[15px] font-bold">Supaya cepat ditangani</p>
                    <ul className="mt-3 space-y-3 text-[14px] leading-relaxed text-ink-2">
                        <li className="flex gap-2.5">
                            <span aria-hidden className="mt-2 size-1.5 shrink-0 rounded-full bg-coral" />
                            Sebut apa yang rusak dan seberapa parah.
                        </li>
                        <li className="flex gap-2.5">
                            <span aria-hidden className="mt-2 size-1.5 shrink-0 rounded-full bg-sun" />
                            Pasang pin di peta agar petugas tidak salah lokasi.
                        </li>
                        <li className="flex gap-2.5">
                            <span aria-hidden className="mt-2 size-1.5 shrink-0 rounded-full bg-mint" />
                            Tambahkan foto yang jelas dari jarak dekat.
                        </li>
                    </ul>
                </div>
                {!editing && <p className="px-1 text-center text-[13px] text-mute">Draf tersimpan otomatis di perangkat ini, juga saat sinyal hilang.</p>}
            </aside>
            {isMobile && createPortal(actionBar, document.body)}
        </form>
    );
}
