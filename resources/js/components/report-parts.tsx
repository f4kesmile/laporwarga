import { AiStatusBadge, CategoryTag, PriorityScore, SlaBadge, StatusBadge, StatusMark, UrgencyBadge } from '@/components/badges';
import { URGENCY_STYLE, categoryTone, useEnumLabels } from '@/lib/enums';
import { cn, formatDate, formatDateTime, ticket, timeAgo } from '@/lib/utils';
import type { Report, ReportStatus } from '@/types';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/field';
import { FormDialog } from '@/components/ui/misc';
import { Link, router } from '@inertiajs/react';
import { SealCheck, CheckCircle, CaretRight, ClipboardText, MapPin, ArrowCounterClockwise, Sparkle, User } from '@phosphor-icons/react';
import { motion } from 'motion/react';
import { useState, type CSSProperties, type ReactNode } from 'react';

/** Sobekan karcis dalam daftar: kolom nomor, garis sobek, lalu isi laporan. */
export function ReportCard({ report, href, index = 0, showReporter }: { report: Report; href: string; index?: number; showReporter?: boolean }) {
    const tone = categoryTone(report.category);
    const style = { '--tone': tone.hex, '--tone-soft': tone.hexSoft, '--stub': '84px' } as CSSProperties;

    return (
        <motion.li
            initial={{ opacity: 0, y: 14, filter: 'blur(6px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            transition={{ duration: 0.5, delay: Math.min(index, 8) * 0.05, ease: [0.16, 1, 0.3, 1] }}
        >
            <Link href={href} prefetch className="group block rounded-[22px] transition-transform duration-300 ease-out hover:-translate-y-0.5">
                <div className="ticket-wrap">
                    <div className="ticket-shape" style={style}>
                        <div className="ticket-stub">
                            <span className="ticket-serial !text-[13px]">{ticket(report.id)}</span>
                            <time dateTime={report.created_at} className="font-mono text-[11px] text-mute max-sm:order-first">
                                {formatDate(report.created_at)}
                            </time>
                        </div>
                        <div className="flex min-w-0 items-center gap-3 px-4 py-4 sm:px-5">
                            <div className="min-w-0 flex-1 space-y-2.5">
                                <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
                                    <h2 className="text-[17px] leading-snug font-semibold text-ink">{report.title}</h2>
                                    <StatusBadge status={report.status} />
                                </div>
                                <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[14px] text-mute">
                                    <CategoryTag
                                        category={report.category}
                                        name={report.category ? undefined : report.ai_status === 'pending' ? 'Sedang dianalisis…' : null}
                                    />
                                    <UrgencyBadge urgency={report.urgency} />
                                    {showReporter && <PriorityScore score={report.priority?.score} />}
                                    <SlaBadge sla={report.sla} />
                                    {showReporter && report.user && <span className="text-ink-2">{report.user.name}</span>}
                                    {report.assignee && (
                                        <span className="inline-flex items-center gap-1">
                                            <User aria-hidden className="size-3.5" /> {report.assignee.name}
                                        </span>
                                    )}
                                    {report.location && (
                                        <span className="inline-flex items-center gap-1">
                                            <MapPin aria-hidden className="size-3.5" /> {report.location}
                                        </span>
                                    )}
                                </div>
                            </div>
                            <CaretRight aria-hidden className="size-5 shrink-0 text-line-strong transition-transform duration-300 group-hover:translate-x-1 group-hover:text-ink" />
                        </div>
                    </div>
                </div>
            </Link>
        </motion.li>
    );
}

const FLOW: ReportStatus[] = ['menunggu', 'diproses', 'selesai'];

/** Rel status tiga stasiun dengan penanda "Sekarang" yang bergerak ke posisi laporan. */
export function StatusRail({ status }: { status: ReportStatus }) {
    const labels = useEnumLabels();
    const rejected = status === 'ditolak';
    const current = rejected ? 0 : FLOW.indexOf(status);
    const position = `${(current / (FLOW.length - 1)) * 100}%`;

    return (
        <div aria-label={`Status laporan: ${labels.status(status)}`} role="img" className="px-3">
            <div className="relative h-14">
                {/* rel */}
                <div className="absolute top-9 right-0 left-0 h-1 rounded-full bg-line" />
                <motion.div
                    className={cn('absolute top-9 left-0 h-1 rounded-full', rejected ? 'bg-coral' : 'bg-azure')}
                    initial={{ width: 0 }}
                    animate={{ width: rejected ? '0%' : position }}
                    transition={{ duration: 0.8, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
                />
                {/* stasiun */}
                {FLOW.map((step, i) => (
                    <span
                        key={step}
                        className={cn(
                            'absolute top-[30px] size-4 -translate-x-1/2 rounded-full border-[3px] bg-surface',
                            !rejected && i <= current ? 'border-azure' : 'border-line-strong',
                            !rejected && i < current && 'bg-azure',
                        )}
                        style={{ left: `${(i / (FLOW.length - 1)) * 100}%` }}
                    />
                ))}
                {/* penanda "Sekarang" */}
                <motion.span
                    className={cn(
                        'absolute top-0 rounded-md px-2 py-0.5 text-[12px] font-bold whitespace-nowrap',
                        rejected ? 'bg-coral-soft text-coral-text' : 'bg-azure text-white dark:text-black',
                    )}
                    // Penanda tidak boleh keluar dari tepi: rata kiri di stasiun pertama, rata kanan di terakhir
                    initial={{ left: '0%', x: '0%' }}
                    animate={{ left: position, x: current === 0 ? '0%' : current === FLOW.length - 1 ? '-100%' : '-50%' }}
                    transition={{ duration: 0.8, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
                >
                    {rejected ? 'Ditolak' : 'Sekarang'}
                </motion.span>
            </div>
            <div className="mt-1 grid grid-cols-3 text-[14px] font-semibold">
                {FLOW.map((step, i) => (
                    <span key={step} className={cn(i === 0 ? 'text-left' : i === 1 ? 'text-center' : 'text-right', !rejected && i <= current ? 'text-ink' : 'text-mute')}>
                        {labels.status(step)}
                    </span>
                ))}
            </div>
        </div>
    );
}

/** Riwayat perubahan status beserta waktunya. */
export function StatusTimeline({ report }: { report: Report }) {
    const labels = useEnumLabels();
    const items = [...(report.histories ?? [])].reverse();

    return (
        <ol className="space-y-4">
            {items.map((history, i) => (
                <li key={history.id} className="flex gap-3">
                    <span className="flex flex-col items-center">
                        <StatusMark status={history.to} className={cn('mt-0.5', i > 0 && 'opacity-60')} />
                        {i < items.length - 1 && <span className="mt-1 w-0 flex-1 border-l-2 border-dotted border-line-strong" />}
                    </span>
                    <div className="pb-1">
                        <p className="text-[15px] font-semibold">{history.from ? `${labels.status(history.from)} → ${labels.status(history.to)}` : 'Laporan dibuat'}</p>
                        <p className="mt-0.5 text-[14px] text-mute">
                            {formatDateTime(history.created_at)}
                            {history.actor && history.from && ` · ${history.actor}`}
                        </p>
                    </div>
                </li>
            ))}
        </ol>
    );
}

/** Hasil pemilahan AI. */
export function AiPanel({ report, action }: { report: Report; action?: ReactNode }) {
    return (
        <section className="ticket p-5">
            <div className="flex items-center justify-between gap-3">
                <h2 className="flex items-center gap-2 text-[16px] font-bold">
                    <Sparkle className="size-5 text-lilac-text" /> Dipilah oleh AI
                </h2>
                {action}
            </div>

            {report.ai_status === 'done' ? (
                <div className="mt-4 space-y-3">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                        <CategoryTag category={report.category} />
                        <UrgencyBadge urgency={report.urgency} prefix />
                    </div>
                    <blockquote className="border-l-0 text-[18px] leading-snug font-semibold text-ink">“{report.ai_summary}”</blockquote>
                    {report.ai_analyzed_at && <p className="text-[14px] text-mute">Dianalisis {timeAgo(report.ai_analyzed_at)}</p>}
                </div>
            ) : report.ai_status === 'pending' ? (
                <div className="mt-4 space-y-3" aria-live="polite">
                    <p className="text-[15px] text-mute">AI sedang membaca laporan dan menentukan kategori serta urgensinya…</p>
                    <div className="space-y-2">
                        {[82, 64, 40].map((w) => (
                            <div key={w} className="h-3 animate-pulse rounded-full bg-paper-2" style={{ width: `${w}%` }} />
                        ))}
                    </div>
                </div>
            ) : (
                <div className="mt-4 space-y-2">
                    <AiStatusBadge status="failed" />
                    <p className="text-[15px] leading-relaxed text-mute">Laporan belum berhasil dianalisis otomatis. Laporan tetap tersimpan dan petugas akan memeriksanya secara manual.</p>
                </div>
            )}
        </section>
    );
}

export function urgencyTone(report: Report) {
    return URGENCY_STYLE[report.urgency ?? 'none'];
}

/**
 * Bukti penanganan: catatan petugas, foto sebelum dan sesudah, lalu konfirmasi warga.
 * Pelapor menjawab "Sudah beres" atau "Belum beres"; yang kedua membuka laporan kembali.
 */
export function ResolutionCard({ report }: { report: Report }) {
    const [reopening, setReopening] = useState(false);
    const [comment, setComment] = useState('');
    const [busy, setBusy] = useState(false);
    const resolution = report.resolution;

    // Admin bisa menutup laporan tanpa catatan/foto; kartu tetap tampil agar pelapor bisa mengonfirmasi
    if (!resolution || (!resolution.note && !resolution.photo_url && !resolution.awaiting && resolution.confirmation !== 'beres')) return null;

    const answer = (resolved: boolean) =>
        router.post(
            route('reports.confirm', report.id),
            { resolved, comment: resolved ? undefined : comment || undefined },
            {
                preserveScroll: true,
                onStart: () => setBusy(true),
                onFinish: () => setBusy(false),
                onSuccess: () => setReopening(false),
            },
        );

    const confirmed = resolution.confirmation === 'beres';

    return (
        <section aria-labelledby="bukti-penanganan" className="ticket overflow-hidden">
            <div className="flex items-center gap-2.5 px-5 pt-5">
                {confirmed ? <SealCheck className="size-5 text-moss" /> : <ClipboardText className="size-5 text-azure-text" />}
                <h2 id="bukti-penanganan" className="text-[18px] font-bold">
                    {confirmed ? 'Masalah ini sudah beres' : resolution.note || resolution.photo_url ? 'Bukti penanganan' : 'Penanganan selesai'}
                </h2>
            </div>

            <div className="space-y-4 px-5 pt-3 pb-5">
                {resolution.note && <p className="max-w-[65ch] text-[16px] leading-relaxed whitespace-pre-line text-ink-2">{resolution.note}</p>}

                {(report.photo_url || resolution.photo_url) && (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        {report.photo_url && (
                            <figure>
                                <img src={report.photo_url} alt="Foto kondisi saat dilaporkan" loading="lazy" className="aspect-[4/3] w-full rounded-xl object-cover" />
                                <figcaption className="mt-1.5 text-[14px] font-semibold text-mute">Sebelum</figcaption>
                            </figure>
                        )}
                        {resolution.photo_url && (
                            <figure>
                                <img src={resolution.photo_url} alt="Foto hasil penanganan oleh petugas" loading="lazy" className="aspect-[4/3] w-full rounded-xl object-cover" />
                                <figcaption className="mt-1.5 text-[14px] font-semibold text-moss">Sesudah</figcaption>
                            </figure>
                        )}
                    </div>
                )}

                {report.can.confirm && (
                    <div className="rounded-xl bg-accent-soft p-4">
                        <p className="text-[16px] font-bold text-ink">Apakah masalahnya sudah beres?</p>
                        <p className="mt-1 text-[15px] text-ink-2">Jawaban Anda menutup laporan, atau meminta petugas datang lagi.</p>
                        <div className="mt-3 flex flex-wrap gap-2">
                            <Button type="button" icon={<CheckCircle className="size-4" />} loading={busy && !reopening} onClick={() => answer(true)}>
                                Sudah beres
                            </Button>
                            <Button type="button" variant="outline" icon={<ArrowCounterClockwise className="size-4" />} onClick={() => setReopening(true)}>
                                Belum beres
                            </Button>
                        </div>
                    </div>
                )}

                {!confirmed && !report.can.confirm && resolution.awaiting && (
                    <p className="text-[15px] font-semibold text-ochre">Menunggu konfirmasi dari pelapor.</p>
                )}
                {confirmed && resolution.confirmed_at && <p className="text-[14px] text-mute">Dikonfirmasi pelapor {formatDateTime(resolution.confirmed_at)}.</p>}
                {report.reopened_count > 0 && <p className="text-[14px] text-mute">Dibuka kembali {report.reopened_count} kali oleh pelapor.</p>}
            </div>

            <FormDialog
                open={reopening}
                onClose={() => setReopening(false)}
                onSubmit={() => answer(false)}
                title="Apa yang masih kurang?"
                description="Petugas akan menerima pesan ini dan laporan kembali diproses."
                submitLabel="Buka kembali laporan"
                loading={busy}
            >
                <Textarea
                    rows={4}
                    maxLength={500}
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Contoh: Lubangnya sudah ditambal tapi masih bergelombang."
                    aria-label="Keterangan"
                />
            </FormDialog>
        </section>
    );
}


/**
 * "Apa selanjutnya?": menjawab pertanyaan warga setelah melapor (siapa yang bertindak, kapan, dan
 * apa yang diminta dari mereka) supaya tidak perlu menebak. Hanya untuk laporan yang masih berjalan.
 */
export function NextStepCard({ report }: { report: Report }) {
    if (report.status !== 'menunggu' && report.status !== 'diproses') return null;

    const assigned = Boolean(report.assignee);
    const steps = [
        { label: 'Laporan diterima', done: true },
        { label: assigned ? `Petugas ${report.assignee!.name} ditugaskan` : 'Admin menugaskan petugas', done: assigned },
        { label: 'Petugas menangani di lokasi', done: false },
        { label: 'Anda mengonfirmasi hasilnya', done: false },
    ];
    const currentIndex = steps.findIndex((step) => !step.done);

    return (
        <section aria-labelledby="langkah-berikutnya" className="rounded-3xl border border-line bg-surface p-5 sm:p-6">
            <h2 id="langkah-berikutnya" className="text-[18px] font-bold">
                Apa selanjutnya?
            </h2>
            <p className="mt-1 text-[15px] leading-relaxed text-ink-2">
                {assigned
                    ? 'Petugas sudah ditugaskan. Anda tidak perlu berbuat apa-apa; kabar masuk ke notifikasi di setiap langkah.'
                    : 'Laporan Anda sudah antre. Anda tidak perlu berbuat apa-apa; kabar masuk ke notifikasi saat petugas ditugaskan.'}
            </p>

            <ol className="mt-4 space-y-3">
                {steps.map((step, index) => (
                    <li key={step.label} aria-current={index === currentIndex ? 'step' : undefined} className="flex items-center gap-3 text-[15px]">
                        <span
                            aria-hidden
                            className={cn(
                                'grid size-7 shrink-0 place-items-center rounded-full font-mono text-[13px] font-bold',
                                step.done ? 'bg-mint-soft text-mint-text' : index === currentIndex ? 'bg-ink text-paper' : 'bg-paper-2 text-mute',
                            )}
                        >
                            {step.done ? <CheckCircle weight="fill" className="size-5" /> : index + 1}
                        </span>
                        <span className={cn(step.done ? 'text-ink-2' : index === currentIndex ? 'font-semibold text-ink' : 'text-mute')}>
                            {step.label}
                            <span className="sr-only">{step.done ? ' (selesai)' : index === currentIndex ? ' (sedang berjalan)' : ' (menunggu)'}</span>
                        </span>
                    </li>
                ))}
            </ol>

            <SlaBadge sla={report.sla} className="mt-4" />
        </section>
    );
}
