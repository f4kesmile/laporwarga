import { AiPanel, StatusRail, StatusTimeline } from '@/components/report-parts';
import { Ticket } from '@/components/ticket';
import { Button, ButtonLink } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/misc';
import { formatDateTime, ticket } from '@/lib/utils';
import type { Report } from '@/types';
import { Head, Link, router, usePoll } from '@inertiajs/react';
import { ChevronLeft, Lock, Pencil, Trash2 } from 'lucide-react';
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

            <Link href={route('reports.index')} className="mb-5 inline-flex min-h-10 items-center gap-1 text-[16px] font-semibold text-accent-text hover:underline">
                <ChevronLeft className="size-5" /> Karcis saya
            </Link>

            <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
                <div className="min-w-0 space-y-6">
                    <Ticket
                        size="lg"
                        number={ticket(report.id)}
                        title={report.title}
                        date={report.created_at}
                        location={report.location}
                        category={report.category?.name ?? (report.ai_status === 'pending' ? 'Sedang dianalisis…' : null)}
                        urgency={report.urgency}
                        status={report.status}
                        torn={false}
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

                    {/* Tanggapan petugas */}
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
                                <p className="text-[16px] text-mute">Belum ada tanggapan. Kamu akan diberi tahu lewat notifikasi dan email saat petugas menanggapi.</p>
                            )}
                        </div>
                    </section>
                </div>

                <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
                    <AiPanel report={report} />

                    <section className="ticket p-5">
                        <h2 className="mb-4 text-[16px] font-bold">Riwayat karcis</h2>
                        <StatusTimeline report={report} />
                    </section>

                    {report.can.update ? (
                        <div className="grid grid-cols-2 gap-2">
                            <ButtonLink href={route('reports.edit', report.id)} variant="secondary" icon={<Pencil className="size-4" />}>
                                Ubah
                            </ButtonLink>
                            <Button type="button" variant="danger" icon={<Trash2 className="size-4" />} onClick={() => setConfirming(true)}>
                                Hapus
                            </Button>
                        </div>
                    ) : (
                        <p className="flex items-start gap-2 px-1 text-[15px] leading-relaxed text-mute">
                            <Lock className="mt-1 size-4 shrink-0" />
                            Karcis yang sudah dipanggil petugas tidak bisa diubah atau dihapus.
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
                title="Hapus karcis ini?"
                description="Laporan beserta fotonya akan dihapus permanen dan tidak bisa dikembalikan."
                confirmLabel="Hapus"
            />
        </>
    );
}
