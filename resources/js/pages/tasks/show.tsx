import { SlaBadge } from '@/components/badges';
import { PinMap } from '@/components/map/pin-map';
import { ResolutionCard, StatusTimeline } from '@/components/report-parts';
import { Ticket } from '@/components/ticket';
import { Button } from '@/components/ui/button';
import { Field, Segmented, Textarea } from '@/components/ui/field';
import { shrinkImage } from '@/lib/image';
import { cn, formatDateTime, ticket } from '@/lib/utils';
import type { Report } from '@/types';
import { Head, Link, useForm } from '@inertiajs/react';
import { Camera, CheckCircle, CaretLeft, ChatCircleText, Phone, User, X } from '@phosphor-icons/react';
import { useEffect, useRef, useState, type FormEvent } from 'react';

const MAX_BYTES = 4 * 1024 * 1024;

export default function TasksShow({ report }: { report: Report }) {
    const form = useForm<{ action: 'progress' | 'selesai'; note: string; photo: File | null }>({ action: 'selesai', note: '', photo: null });
    const [preview, setPreview] = useState<string | null>(null);
    const [photoError, setPhotoError] = useState<string | null>(null);
    const fileInput = useRef<HTMLInputElement>(null);
    const canWork = report.can.work;
    const [formVisible, setFormVisible] = useState(false);

    // Tombol melayang di HP disembunyikan saat formulirnya sudah terlihat
    useEffect(() => {
        const form = document.getElementById('hasil-kerja');
        if (!form) return;

        const observer = new IntersectionObserver(([entry]) => setFormVisible(entry.isIntersecting), { threshold: 0.15 });
        observer.observe(form);

        return () => observer.disconnect();
    }, [canWork]);

    useEffect(
        () => () => {
            if (preview) URL.revokeObjectURL(preview);
        },
        [preview],
    );

    const pickPhoto = async (original: File | undefined) => {
        if (!original) return;
        if (!original.type.startsWith('image/')) {
            setPhotoError('Berkas harus berupa foto (JPG, PNG, atau WebP).');
            return;
        }

        let file = original;
        try {
            file = await shrinkImage(original, MAX_BYTES);
        } catch {
            // browser lama: pakai berkas asli
        }

        if (file.size > MAX_BYTES) {
            setPhotoError(`Ukuran foto ${(file.size / 1024 / 1024).toFixed(1)} MB. Maksimal 4 MB.`);
            return;
        }

        setPhotoError(null);
        setPreview(URL.createObjectURL(file));
        form.setData('photo', file);
    };

    const clearPhoto = () => {
        setPreview(null);
        form.setData('photo', null);
        if (fileInput.current) fileInput.current.value = '';
    };

    const submit = (e: FormEvent) => {
        e.preventDefault();
        form.post(route('tasks.update', report.id), {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                form.reset();
                clearPhoto();
            },
        });
    };

    const finishing = form.data.action === 'selesai';

    return (
        <>
            <Head title={`${ticket(report.id)} · ${report.title}`} />

            <Link href={route('tasks.index')} className="mb-5 inline-flex min-h-10 items-center gap-1 text-[16px] font-semibold text-accent-text hover:underline">
                <CaretLeft className="size-5" /> Tugas saya
            </Link>

            {canWork && !formVisible && (
                <a
                    href="#hasil-kerja"
                    className="fixed inset-x-4 bottom-4 z-30 flex h-14 items-center justify-center gap-2 rounded-2xl bg-accent text-[16px] font-bold text-accent-ink shadow-lift xl:hidden"
                >
                    <CheckCircle className="size-5" /> Laporkan hasil kerja
                </a>
            )}

            <div className="grid grid-cols-1 gap-6 pb-20 xl:grid-cols-[minmax(0,1fr)_420px] xl:pb-0">
                <div className="min-w-0 space-y-6">
                    <Ticket
                        size="lg"
                        number={ticket(report.id)}
                        title={report.title}
                        date={report.created_at}
                        location={report.location}
                        category={report.category?.name ?? null}
                        categoryInfo={report.category}
                        urgency={report.urgency}
                        status={report.status}
                        className="shadow-lift"
                        footer={
                            <>
                                <div className="perforation" />
                                <div className="flex flex-wrap items-center gap-x-5 gap-y-2 px-5 py-4">
                                    <SlaBadge sla={report.sla} />
                                    {report.due_at && <span className="text-[14px] text-mute">Batas: {formatDateTime(report.due_at)}</span>}
                                </div>
                                <div className="perforation" />
                                <dl className="grid grid-cols-1 gap-4 px-5 py-5 sm:grid-cols-2">
                                    <div>
                                        <dt className="flex items-center gap-1.5 text-[14px] text-mute">
                                            <User className="size-4" /> Pelapor
                                        </dt>
                                        <dd className="mt-1 text-[16px] font-bold">{report.user?.name}</dd>
                                    </div>
                                    {report.user?.phone && (
                                        <div>
                                            <dt className="flex items-center gap-1.5 text-[14px] text-mute">
                                                <Phone className="size-4" /> Kontak
                                            </dt>
                                            <dd className="mt-1">
                                                <a href={`tel:${report.user.phone}`} className="link font-mono text-[16px]">
                                                    {report.user.phone}
                                                </a>
                                            </dd>
                                        </div>
                                    )}
                                </dl>
                                <div className="perforation" />
                                <div className="space-y-5 px-5 py-6">
                                    <p className="max-w-[65ch] text-[18px] leading-[1.7] whitespace-pre-line text-ink-2">{report.content}</p>
                                    {report.photo_url && (
                                        <a href={report.photo_url} target="_blank" rel="noreferrer" className="block">
                                            <img src={report.photo_url} alt={`Foto dari pelapor: ${report.title}`} loading="lazy" className="max-h-[420px] w-full rounded-xl object-cover" />
                                        </a>
                                    )}
                                </div>
                            </>
                        }
                    />

                    {report.latitude !== null && report.longitude !== null && (
                        <section className="ticket p-4">
                            <h2 className="mb-3 text-[16px] font-bold">Lokasi</h2>
                            <PinMap latitude={report.latitude} longitude={report.longitude} label={report.location} />
                        </section>
                    )}

                    <ResolutionCard report={report} />
                </div>

                <aside className="space-y-6 xl:sticky xl:top-24 xl:self-start">
                    {canWork ? (
                        <form id="hasil-kerja" onSubmit={submit} className="ticket scroll-mt-24 overflow-hidden shadow-lift">
                            <div className="px-5 pt-5 sm:px-6">
                                <h2 className="text-[20px] font-bold">Laporkan hasil kerja</h2>
                                <p className="mt-1 text-[15px] text-mute">Pelapor langsung diberi tahu dan diminta mengonfirmasi.</p>
                            </div>

                            <div className="space-y-5 px-5 py-5 sm:px-6">
                                <Segmented label="Jenis laporan"
                                    name="action"
                                    value={form.data.action}
                                    onChange={(value) => form.setData('action', value)}
                                    options={[
                                        { value: 'selesai', label: 'Sudah selesai' },
                                        { value: 'progress', label: 'Kabar perkembangan' },
                                    ]}
                                />

                                <Field
                                    label={finishing ? 'Apa yang sudah dikerjakan?' : 'Kabar untuk pelapor'}
                                    error={form.errors.note}
                                    hint={finishing ? 'Contoh: Lubang sudah ditambal dan dipadatkan.' : 'Contoh: Material datang besok pagi, pengerjaan dilanjutkan.'}
                                >
                                    {(f) => (
                                        <Textarea
                                            {...f}
                                            rows={4}
                                            minLength={5}
                                            maxLength={1000}
                                            required
                                            className="min-h-28"
                                            value={form.data.note}
                                            onChange={(e) => form.setData('note', e.target.value)}
                                        />
                                    )}
                                </Field>

                                {finishing && (
                                    <div className="space-y-2">
                                        <p className="text-[15px] font-semibold">
                                            Foto sesudah penanganan <span className="font-normal text-signal">(wajib)</span>
                                        </p>
                                        {preview ? (
                                            <div className="relative overflow-hidden rounded-xl">
                                                <img src={preview} alt="Pratinjau foto sesudah" className="max-h-[320px] w-full object-cover" />
                                                <button
                                                    type="button"
                                                    onClick={clearPhoto}
                                                    className="absolute top-3 right-3 inline-flex h-10 items-center gap-1.5 rounded-xl bg-ink/80 px-3.5 text-[14px] font-semibold text-paper backdrop-blur"
                                                >
                                                    <X className="size-4" /> Ganti foto
                                                </button>
                                            </div>
                                        ) : (
                                            <label
                                                className={cn(
                                                    'flex cursor-pointer items-center gap-4 rounded-xl border-2 border-dashed px-5 py-5 transition-colors',
                                                    'border-line-strong hover:border-accent hover:bg-accent-soft/50',
                                                )}
                                            >
                                                <Camera className="size-7 shrink-0 text-accent-text" />
                                                <span>
                                                    <span className="block text-[16px] font-bold text-accent-text">Ambil foto bukti</span>
                                                    <span className="block text-[14px] text-mute">Kamera terbuka langsung. Foto besar dikecilkan otomatis.</span>
                                                </span>
                                                <input
                                                    ref={fileInput}
                                                    type="file"
                                                    accept="image/jpeg,image/png,image/webp"
                                                    capture="environment"
                                                    className="sr-only"
                                                    onChange={(e) => void pickPhoto(e.target.files?.[0])}
                                                />
                                            </label>
                                        )}
                                        {(photoError || form.errors.photo) && (
                                            <p role="alert" className="text-[14px] font-semibold text-signal">
                                                {photoError ?? form.errors.photo}
                                            </p>
                                        )}
                                    </div>
                                )}
                            </div>

                            <div className="perforation" />
                            <div className="px-5 py-5 sm:px-6">
                                <Button
                                    type="submit"
                                    size="lg"
                                    className="w-full"
                                    loading={form.processing}
                                    icon={finishing ? <CheckCircle className="size-5" /> : <ChatCircleText className="size-5" />}
                                    disabled={form.data.note.trim().length < 5 || (finishing && !form.data.photo)}
                                >
                                    {finishing ? 'Tandai selesai' : 'Kirim kabar'}
                                </Button>
                            </div>
                        </form>
                    ) : (
                        <p className="rounded-xl bg-paper-2 px-4 py-3 text-[15px] leading-relaxed text-ink-2">
                            {report.status === 'selesai' ? 'Tugas ini sudah Anda selesaikan.' : 'Tugas ini tidak lagi berada dalam antrean Anda.'}
                        </p>
                    )}

                    <section className="ticket p-5">
                        <h2 className="mb-4 text-[16px] font-bold">Riwayat laporan</h2>
                        <StatusTimeline report={report} />
                    </section>
                </aside>
            </div>
        </>
    );
}
