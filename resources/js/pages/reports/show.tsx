import { SlaBadge } from '@/components/badges';
import { PinMap } from '@/components/map/pin-map';
import { AiPanel, NextStepCard, ResolutionCard, StatusRail, StatusTimeline } from '@/components/report-parts';
import { Ticket } from '@/components/ticket';
import { Button, ButtonLink } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/misc';
import { formatDateTime, ticket } from '@/lib/utils';
import type { Report } from '@/types';
import { Head, Link, router, usePoll } from '@inertiajs/react';
import { CaretLeft, Lock, PencilSimple, Trash, User, Users } from '@phosphor-icons/react';
import { useEffect, useState } from 'react';

export default function ReportsShow({ report }: { report: Report }) {
    const [confirming, setConfirming] = useState(false);
    const [deleting, setDeleting] = useState(false);

    // Selama AI masih bekerja, muat ulang data laporan tiap 2,5 detik
    const { start, stop } = usePoll(2500, { only: ['report'] }, { autoStart: false });
    useEffect(() => {
        if (report.ai_status === 'pending') start();
        else stop();
        return stop;
    }, [report.ai_status]); // eslint-disable-line react-hooks/exhaustive-deps

    const destroy = () =>
        router.delete(route('reports.destroy', report.id), {
            onStart: () => setDeleting(true),
            onFinish: () => setDeleting(false),
        });

    return (
        <>
            <Head title={`${ticket(report.id)} · ${report.title}`} />

            {/* Baris atas: kembali di kiri, aksi pada laporan di kanan (Hapus sengaja lebih kecil karena tidak bisa dibatalkan) */}
            <div className="mb-5 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                <Link href={route('reports.index')} className="inline-flex min-h-11 items-center gap-1 text-[16px] font-semibold text-accent-text hover:underline">
                    <CaretLeft className="size-5" /> Laporan saya
                </Link>

                {report.can.update && (
                    <div className="flex items-center gap-1">
                        <ButtonLink href={route('reports.edit', report.id)} variant="secondary" size="sm" icon={<PencilSimple aria-hidden className="size-4" />}>
                            Ubah
                        </ButtonLink>
                        <Button type="button" variant="ghost" size="sm" className="text-signal hover:bg-signal-soft" icon={<Trash aria-hidden className="size-4" />} onClick={() => setConfirming(true)}>
                            Hapus
                        </Button>
                    </div>
                )}
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
                <div className="min-w-0 space-y-6">
                    <Ticket
                        size="lg"
                        number={ticket(report.id)}
                        title={report.title}
                        date={report.created_at}
                        location={report.location}
                        category={report.category?.name ?? (report.ai_status === 'pending' ? 'Sedang dianalisis…' : null)}
                        categoryInfo={report.category}
                        urgency={report.urgency}
                        status={report.status}
                        className="shadow-lift"
                        footer={
                            <>
                                <div className="perforation" />
                                <div className="px-5 py-6">
                                    <StatusRail status={report.status} />
                                </div>
                                <div className="perforation" />
                                <div className="space-y-5 px-5 py-6">
                                    <p className="max-w-[65ch] text-[18px] leading-[1.7] whitespace-pre-line text-ink-2">{report.content}</p>
                                    {report.photo_url && (
                                        <figure>
                                            <img src={report.photo_url} alt={`Foto pendukung: ${report.title}`} loading="lazy" className="max-h-[480px] w-full rounded-xl object-cover" />
                                            <figcaption className="mt-2 text-[14px] text-mute">Foto dari pelapor</figcaption>
                                        </figure>
                                    )}
                                </div>
                            </>
                        }
                    />

                    <NextStepCard report={report} />
                    <ResolutionCard report={report} />

                    <section>
                        <h2 className="text-[20px] font-bold">
                            Tanggapan petugas <span className="font-mono text-mute">{report.responses?.length ?? 0}</span>
                        </h2>
                        <div className="mt-4 space-y-3">
                            {report.responses?.length ? (
                                report.responses.map((response) => (
                                    <div key={response.id} className="flex gap-3">
                                        <span className="mt-1 grid size-9 shrink-0 place-items-center rounded-full bg-accent-soft text-[14px] font-bold text-accent-text">
                                            {response.author.charAt(0)}
                                        </span>
                                        <div className="min-w-0 flex-1 rounded-2xl rounded-tl-md bg-surface px-4 py-3 shadow-ticket">
                                            <p className="text-[14px] text-mute">
                                                <span className="font-bold text-ink">{response.author}</span> · {formatDateTime(response.created_at)}
                                            </p>
                                            <p className="mt-1 text-[16px] leading-relaxed whitespace-pre-line">{response.message}</p>
                                        </div>
                                    </div>
                                ))
                            ) : (
                                <p className="text-[16px] text-mute">Belum ada tanggapan. Anda akan diberi tahu lewat notifikasi dan email saat petugas menanggapi.</p>
                            )}
                        </div>
                    </section>
                </div>

                <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
                    <AiPanel report={report} />

                    {(report.assignee || (report.supports_count ?? 0) > 0) && (
                        <section className="ticket space-y-3 p-5">
                            {report.assignee && (
                                <div className="flex items-start gap-3">
                                    <User className="mt-0.5 size-5 shrink-0 text-accent-text" />
                                    <div className="min-w-0">
                                        <p className="text-[16px] font-bold">Ditangani oleh {report.assignee.name}</p>
                                        <p className="mt-1 text-[14px] text-mute">
                                            {report.assigned_at && `Ditugaskan ${formatDateTime(report.assigned_at)}`}
                                        </p>
                                        <SlaBadge sla={report.sla} className="mt-2" />
                                    </div>
                                </div>
                            )}
                            {(report.supports_count ?? 0) > 0 && (
                                <p className="flex items-center gap-3 text-[15px] text-ink-2">
                                    <Users className="size-5 shrink-0 text-accent-text" />
                                    <span>
                                        <span className="font-mono font-bold text-ink">{report.supports_count}</span> warga lain mengalami hal yang sama
                                    </span>
                                </p>
                            )}
                        </section>
                    )}

                    {report.latitude !== null && report.longitude !== null && (
                        <section className="ticket p-4">
                            <h2 className="mb-3 text-[16px] font-bold">Lokasi di peta</h2>
                            <PinMap latitude={report.latitude} longitude={report.longitude} label={report.location} />
                        </section>
                    )}

                    <section className="ticket p-5">
                        <h2 className="mb-4 text-[16px] font-bold">Riwayat laporan</h2>
                        <StatusTimeline report={report} />
                    </section>

                    {!report.can.update && (
                        <p className="flex items-start gap-2 px-1 text-[15px] leading-relaxed text-mute">
                            <Lock aria-hidden className="mt-1 size-4 shrink-0" />
                            Laporan yang sudah ditangani petugas tidak bisa diubah atau dihapus.
                        </p>
                    )}
                </aside>
            </div>

            <ConfirmDialog
                open={confirming}
                onClose={() => setConfirming(false)}
                onConfirm={destroy}
                loading={deleting}
                danger
                title="Hapus laporan ini?"
                description="Laporan beserta fotonya akan dihapus permanen dan tidak bisa dikembalikan."
                confirmLabel="Hapus"
            />
        </>
    );
}
