import { AiStatusBadge, SlaBadge, StatusMark } from '@/components/badges';
import { PinMap } from '@/components/map/pin-map';
import { PriorityPanel } from '@/components/priority-panel';
import { AiPanel, ResolutionCard, StatusRail, StatusTimeline } from '@/components/report-parts';
import { Ticket } from '@/components/ticket';
import { Button } from '@/components/ui/button';
import { Field, Segmented, Select, Textarea } from '@/components/ui/field';
import { useEnumLabels } from '@/lib/enums';
import { cn, formatDateTime, ticket } from '@/lib/utils';
import type { Assignee, Category, Report, ReportStatus } from '@/types';
import { Head, Link, router, useForm, usePoll } from '@inertiajs/react';
import { CaretLeft, Eye, HardHat, Envelope, Phone, ArrowsClockwise, User } from '@phosphor-icons/react';
import { useEffect, useState, type FormEvent } from 'react';

/** Templat tanggapan: label pendek di tombol, teks lengkap masuk ke kolom tanggapan. */
const QUICK_REPLIES = [
    { label: 'Sudah diterima', text: 'Terima kasih, laporan sudah kami terima dan akan segera ditinjau.' },
    { label: 'Diteruskan ke dinas', text: 'Laporan sudah diteruskan ke dinas terkait. Tim akan meninjau lokasi minggu ini.' },
    { label: 'Sudah selesai', text: 'Masalah sudah selesai ditangani. Terima kasih atas partisipasinya.' },
];

export default function AdminReportsShow({ report, categories, assignees }: { report: Report; categories: Category[]; assignees: Assignee[] }) {
    const { enums } = useEnumLabels();
    const [reanalyzing, setReanalyzing] = useState(false);
    const canManage = report.can.manage;

    const form = useForm({
        status: report.status as ReportStatus,
        category_id: report.category?.id ? String(report.category.id) : '',
        urgency: report.urgency ?? '',
        message: '',
    });

    const assign = useForm({ assigned_to: report.assignee?.id ? String(report.assignee.id) : '' });

    // Sinkronkan form ketika data AI berubah (setelah analisis ulang)
    useEffect(() => {
        form.setDefaults({
            status: report.status,
            category_id: report.category?.id ? String(report.category.id) : '',
            urgency: report.urgency ?? '',
            message: '',
        });
        form.setData((data) => ({ ...data, category_id: report.category?.id ? String(report.category.id) : '', urgency: report.urgency ?? '' }));
    }, [report.category?.id, report.urgency]); // eslint-disable-line react-hooks/exhaustive-deps

    const { start, stop } = usePoll(2500, { only: ['report'] }, { autoStart: false });
    useEffect(() => {
        if (report.ai_status === 'pending') start();
        else stop();
        return stop;
    }, [report.ai_status]); // eslint-disable-line react-hooks/exhaustive-deps

    const submit = (e: FormEvent) => {
        e.preventDefault();
        form.transform((data) => ({ ...data, category_id: data.category_id || null, urgency: data.urgency || null }));
        form.put(route('admin.reports.update', report.id), { preserveScroll: true, onSuccess: () => form.reset('message') });
    };

    const submitAssign = (e: FormEvent) => {
        e.preventDefault();
        assign.put(route('admin.reports.assign', report.id), { preserveScroll: true });
    };

    const reanalyze = () =>
        router.post(route('admin.reports.reanalyze', report.id), {}, {
            preserveScroll: true,
            onStart: () => setReanalyzing(true),
            onFinish: () => setReanalyzing(false),
        });

    const busy = reanalyzing || report.ai_status === 'pending';
    const closed = report.status === 'selesai' || report.status === 'ditolak';

    return (
        <>
            <Head title={`${ticket(report.id)} · ${report.title}`} />

            <Link href={route('admin.reports.index')} className="mb-5 inline-flex min-h-10 items-center gap-1 text-[16px] font-semibold text-accent-text hover:underline">
                <CaretLeft className="size-5" /> Semua laporan
            </Link>

            <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_420px]">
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
                                <dl className="grid grid-cols-1 gap-4 px-5 py-5 sm:grid-cols-2">
                                    <div>
                                        <dt className="flex items-center gap-1.5 text-[14px] text-mute">
                                            <User className="size-4" /> Pelapor
                                        </dt>
                                        <dd className="mt-1 text-[16px] font-bold">{report.user?.name}</dd>
                                    </div>
                                    <div>
                                        <dt className="flex items-center gap-1.5 text-[14px] text-mute">
                                            <Phone className="size-4" /> Kontak
                                        </dt>
                                        <dd className="mt-1 space-y-0.5 text-[15px]">
                                            {report.user?.phone && (
                                                <a href={`tel:${report.user.phone}`} className="link block font-mono">
                                                    {report.user.phone}
                                                </a>
                                            )}
                                            <a href={`mailto:${report.user?.email}`} className="link inline-flex items-center gap-1 break-all">
                                                <Envelope className="size-3.5 shrink-0" /> {report.user?.email}
                                            </a>
                                        </dd>
                                    </div>
                                </dl>
                                <div className="perforation" />
                                <div className="space-y-5 px-5 py-6">
                                    <StatusRail status={report.status} />
                                    <p className="max-w-[65ch] pt-2 text-[18px] leading-[1.7] whitespace-pre-line text-ink-2">{report.content}</p>
                                    {report.photo_url && (
                                        <a href={report.photo_url} target="_blank" rel="noreferrer" className="block">
                                            <img src={report.photo_url} alt={`Foto dari pelapor: ${report.title}`} loading="lazy" className="max-h-[480px] w-full rounded-xl object-cover" />
                                        </a>
                                    )}
                                </div>
                            </>
                        }
                    />

                    <ResolutionCard report={report} />

                    <AiPanel
                        report={report}
                        action={
                            canManage && (
                                <Button type="button" size="sm" variant="secondary" onClick={reanalyze} disabled={busy} icon={<ArrowsClockwise className={cn('size-4', busy && 'animate-spin')} />}>
                                    Analisis ulang
                                </Button>
                            )
                        }
                    />
                    <p className="-mt-3 flex items-center gap-2 px-1 text-[14px] text-mute">
                        Status analisis: <AiStatusBadge status={report.ai_status} />
                    </p>

                    <section className="ticket p-5">
                        <h2 className="mb-4 text-[16px] font-bold">Riwayat laporan</h2>
                        <StatusTimeline report={report} />
                    </section>
                </div>

                {/* Loket tindak lanjut */}
                <aside className="space-y-6 xl:sticky xl:top-24 xl:self-start">
                    <section className="ticket overflow-hidden">
                        <div className="flex items-center gap-2.5 px-5 pt-5 sm:px-6">
                            <HardHat className="size-5 text-azure-text" />
                            <h2 className="text-[18px] font-bold">Petugas lapangan</h2>
                        </div>
                        <div className="space-y-3 px-5 py-4 sm:px-6">
                            {report.assignee ? (
                                <p className="text-[16px]">
                                    Ditangani oleh <strong>{report.assignee.name}</strong>
                                    {report.assignee.phone && (
                                        <>
                                            {' · '}
                                            <a href={`tel:${report.assignee.phone}`} className="link font-mono">
                                                {report.assignee.phone}
                                            </a>
                                        </>
                                    )}
                                </p>
                            ) : (
                                <p className="text-[15px] text-mute">Belum ditugaskan. Pilih petugas agar jam batas waktu mulai berjalan.</p>
                            )}
                            <SlaBadge sla={report.sla} />

                            {canManage && !closed && (
                                <form onSubmit={submitAssign} className="flex flex-wrap items-end gap-2 pt-1">
                                    <div className="min-w-0 flex-1">
                                        <Field label={report.assignee ? 'Alihkan ke petugas lain' : 'Tugaskan ke'} error={assign.errors.assigned_to}>
                                            {(f) => (
                                                <Select {...f} value={assign.data.assigned_to} onChange={(e) => assign.setData('assigned_to', e.target.value)}>
                                                    <option value="">Pilih petugas…</option>
                                                    {assignees.map((person) => (
                                                        <option key={person.id} value={person.id}>
                                                            {person.name} ({person.open} tugas)
                                                        </option>
                                                    ))}
                                                </Select>
                                            )}
                                        </Field>
                                    </div>
                                    <Button type="submit" loading={assign.processing} disabled={!assign.data.assigned_to || assign.data.assigned_to === String(report.assignee?.id ?? '')}>
                                        Tugaskan
                                    </Button>
                                </form>
                            )}
                            {canManage && assignees.length === 0 && (
                                <p className="text-[14px] text-mute">
                                    Belum ada akun petugas. Buat di{' '}
                                    <Link href={route('admin.users.index')} className="link">
                                        menu Pengguna
                                    </Link>{' '}
                                    dengan peran Petugas lapangan.
                                </p>
                            )}
                        </div>
                    </section>

                    <PriorityPanel report={report} />

                    {report.latitude !== null && report.longitude !== null && (
                        <section className="ticket p-4">
                            <h2 className="mb-3 text-[16px] font-bold">Lokasi di peta</h2>
                            <PinMap latitude={report.latitude} longitude={report.longitude} label={report.location} />
                        </section>
                    )}

                    {!canManage && (
                        <p className="flex items-start gap-2 rounded-xl bg-paper-2 px-4 py-3 text-[15px] leading-relaxed text-ink-2">
                            <Eye className="mt-1 size-4 shrink-0" /> Anda melihat laporan ini dalam mode baca. Perubahan dilakukan oleh admin.
                        </p>
                    )}

                    {canManage && (
                        <form onSubmit={submit} className="ticket overflow-hidden shadow-lift">
                            <div className="px-5 pt-5 sm:px-6">
                                <h2 className="text-[20px] font-bold">Tindak lanjut</h2>
                                <p className="mt-1 text-[15px] text-mute">Warga menerima notifikasi & email setiap perubahan.</p>
                            </div>

                            <div className="space-y-5 px-5 py-5 sm:px-6">
                                <div className="space-y-2">
                                    <p className="text-[15px] font-semibold">Ubah status</p>
                                    <Segmented
                                        label="Status laporan"
                                        name="status"
                                        value={form.data.status}
                                        onChange={(value) => form.setData('status', value)}
                                        options={enums.statuses.map((option) => ({
                                            value: option.value,
                                            label: (
                                                <>
                                                    <StatusMark status={option.value} />
                                                    {option.label}
                                                </>
                                            ),
                                        }))}
                                    />
                                </div>

                                <Field label="Koreksi kategori (jika AI keliru)" error={form.errors.category_id}>
                                    {(f) => (
                                        <Select {...f} value={form.data.category_id} onChange={(e) => form.setData('category_id', e.target.value)}>
                                            <option value="">Belum berkategori</option>
                                            {categories.map((category) => (
                                                <option key={category.id} value={category.id}>
                                                    {category.name}
                                                </option>
                                            ))}
                                        </Select>
                                    )}
                                </Field>

                                <Field label="Koreksi urgensi" error={form.errors.urgency} hint={report.urgency_locked ? 'Urgensi dikunci hasil koreksi admin.' : undefined}>
                                    {(f) => (
                                        <Select {...f} value={form.data.urgency} onChange={(e) => form.setData('urgency', e.target.value as typeof form.data.urgency)}>
                                            <option value="">Belum dianalisis</option>
                                            {enums.urgencies.map((option) => (
                                                <option key={option.value} value={option.value}>
                                                    {option.label}
                                                </option>
                                            ))}
                                        </Select>
                                    )}
                                </Field>

                                <Field label="Tanggapan untuk warga" optional error={form.errors.message}>
                                    {(f) => (
                                        <Textarea
                                            {...f}
                                            rows={4}
                                            maxLength={1000}
                                            className="min-h-28"
                                            placeholder="Tulis tanggapan…"
                                            value={form.data.message}
                                            onChange={(e) => form.setData('message', e.target.value)}
                                        />
                                    )}
                                </Field>
                                <div className="-mt-2 flex flex-wrap items-center gap-1.5">
                                    <span className="mr-1 text-[14px] text-mute">Pakai templat:</span>
                                    {QUICK_REPLIES.map((reply) => (
                                        <button
                                            key={reply.label}
                                            type="button"
                                            onClick={() => form.setData('message', reply.text)}
                                            className="min-h-9 rounded-lg bg-paper-2 px-3 text-[14px] font-semibold text-ink-2 hover:bg-accent-soft hover:text-accent-text"
                                            title={reply.text}
                                        >
                                            {reply.label}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className="perforation" />
                            <div className="px-5 py-5 sm:px-6">
                                <Button type="submit" size="lg" className="w-full" loading={form.processing} disabled={!form.isDirty}>
                                    Simpan & beri tahu warga
                                </Button>
                                {!form.isDirty && <p className="mt-2 text-center text-[14px] text-mute">Ubah status atau tulis tanggapan dulu untuk menyimpan.</p>}
                            </div>
                        </form>
                    )}

                    <section>
                        <h2 className="mb-3 text-[18px] font-bold">
                            Riwayat tanggapan <span className="font-mono text-mute">{report.responses?.length ?? 0}</span>
                        </h2>
                        <div className="space-y-3">
                            {report.responses?.length ? (
                                report.responses.map((response) => (
                                    <div key={response.id} className="rounded-2xl rounded-tl-md bg-surface px-4 py-3 shadow-ticket">
                                        <p className="text-[14px] text-mute">
                                            <span className="font-bold text-ink">{response.author}</span> · {formatDateTime(response.created_at)}
                                        </p>
                                        <p className="mt-1 text-[15px] leading-relaxed whitespace-pre-line">{response.message}</p>
                                    </div>
                                ))
                            ) : (
                                <p className="text-[15px] text-mute">Belum ada tanggapan.</p>
                            )}
                        </div>
                    </section>
                </aside>
            </div>
        </>
    );
}
