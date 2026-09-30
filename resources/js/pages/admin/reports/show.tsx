import { AiStatusBadge, StatusMark } from '@/components/badges';
import { AiPanel, StatusRail, StatusTimeline } from '@/components/report-parts';
import { Ticket } from '@/components/ticket';
import { Button } from '@/components/ui/button';
import { Field, Segmented, Select, Textarea } from '@/components/ui/field';
import { cn, formatDateTime, ticket } from '@/lib/utils';
import { useEnumLabels } from '@/lib/enums';
import type { Category, Report, ReportStatus } from '@/types';
import { Head, Link, router, useForm, usePoll } from '@inertiajs/react';
import { ChevronLeft, Mail, Phone, RefreshCw, UserRound } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';

/** Templat tanggapan: label pendek di tombol, teks lengkap masuk ke kolom tanggapan. */
const QUICK_REPLIES = [
    { label: 'Sudah diterima', text: 'Terima kasih, laporan sudah kami terima dan akan segera ditinjau.' },
    { label: 'Diteruskan ke dinas', text: 'Laporan sudah diteruskan ke dinas terkait. Tim akan meninjau lokasi minggu ini.' },
    { label: 'Sudah selesai', text: 'Masalah sudah selesai ditangani. Terima kasih atas partisipasinya.' },
];

export default function AdminReportsShow({ report, categories }: { report: Report; categories: Category[] }) {
    const { enums } = useEnumLabels();
    const [reanalyzing, setReanalyzing] = useState(false);

    const form = useForm({
        status: report.status as ReportStatus,
        category_id: report.category?.id ? String(report.category.id) : '',
        urgency: report.urgency ?? '',
        message: '',
    });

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

    const reanalyze = () =>
        router.post(route('admin.reports.reanalyze', report.id), {}, {
            preserveScroll: true,
            onStart: () => setReanalyzing(true),
            onFinish: () => setReanalyzing(false),
        });

    const busy = reanalyzing || report.ai_status === 'pending';

    return (
        <>
            <Head title={`${ticket(report.id)} · ${report.title}`} />

            <Link href={route('admin.reports.index')} className="mb-5 inline-flex min-h-10 items-center gap-1 text-[16px] font-semibold text-accent-text hover:underline">
                <ChevronLeft className="size-5" /> Semua laporan
            </Link>

            <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_420px]">
                <div className="min-w-0 space-y-6">
                    <Ticket
                        size="lg"
                        number={ticket(report.id)}
                        title={report.title}
                        date={report.created_at}
                        location={report.location}
                        category={report.category?.name ?? null}
                        urgency={report.urgency}
                        status={report.status}
                        torn={false}
                        className="shadow-lift"
                        footer={
                            <>
                                <div className="perforation" />
                                <dl className="grid gap-4 px-5 py-5 sm:grid-cols-2">
                                    <div>
                                        <dt className="flex items-center gap-1.5 text-[14px] text-mute">
                                            <UserRound className="size-4" /> Pelapor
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
                                                <Mail className="size-3.5 shrink-0" /> {report.user?.email}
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

                    <AiPanel
                        report={report}
                        action={
                            <Button type="button" size="sm" variant="secondary" onClick={reanalyze} disabled={busy} icon={<RefreshCw className={cn('size-4', busy && 'animate-spin')} />}>
                                Analisis ulang
                            </Button>
                        }
                    />
                    <p className="-mt-3 flex items-center gap-2 px-1 text-[14px] text-mute">
                        Status analisis: <AiStatusBadge status={report.ai_status} />
                    </p>

                    <section className="ticket p-5">
                        <h2 className="mb-4 text-[16px] font-bold">Riwayat karcis</h2>
                        <StatusTimeline report={report} />
                    </section>
                </div>

                {/* Loket tindak lanjut */}
                <aside className="space-y-6 xl:sticky xl:top-24 xl:self-start">
                    <form onSubmit={submit} className="ticket overflow-hidden shadow-lift">
                        <div className="px-5 pt-5 sm:px-6">
                            <h2 className="text-[20px] font-bold">Tindak lanjut</h2>
                            <p className="mt-1 text-[15px] text-mute">Warga menerima notifikasi & email setiap perubahan.</p>
                        </div>

                        <div className="space-y-5 px-5 py-5 sm:px-6">
                            <div className="space-y-2">
                                <p className="text-[15px] font-semibold">Ubah status</p>
                                <Segmented
                                    name="status"
                                    value={form.data.status}
                                    onChange={(value) => form.setData('status', value)}
                                    className="grid-cols-2! sm:grid-cols-4! xl:grid-cols-2!"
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

                            <Field label="Koreksi urgensi" error={form.errors.urgency}>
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
