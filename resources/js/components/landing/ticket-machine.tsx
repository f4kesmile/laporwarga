import { Ticket } from '@/components/ticket';
import type { Urgency } from '@/types';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Sparkles } from 'lucide-react';
import { useEffect, useState } from 'react';

/* Data peraga — diberi label "Contoh" di karcis */
const SAMPLES: { number: string; title: string; category: string; urgency: Urgency; location: string }[] = [
    { number: 'LW-0042', title: 'Selokan meluap, tiga rumah terendam semalam', category: 'Air & Drainase', urgency: 'tinggi', location: 'Jl. Kenanga RT 03/RW 02' },
    { number: 'LW-0043', title: 'Lampu jalan di Gang Melati mati dua minggu', category: 'Listrik & Penerangan', urgency: 'sedang', location: 'Gang Melati RT 05' },
    { number: 'LW-0044', title: 'Usul tambah tempat sampah di taman', category: 'Kebersihan & Sampah', urgency: 'rendah', location: 'Taman RW 03' },
];

type Phase = 'printing' | 'sorting' | 'stamped';

/** Interaksi khas: mesin mencetak karcis, AI memilah, lalu cap status mendarat. */
export function TicketMachine() {
    const reduced = useReducedMotion();
    const [index, setIndex] = useState(0);
    const [phase, setPhase] = useState<Phase>(reduced ? 'stamped' : 'printing');
    const sample = SAMPLES[index];

    useEffect(() => {
        if (reduced) {
            setPhase('stamped');
            return;
        }
        setPhase('printing');
        const toSorting = setTimeout(() => setPhase('sorting'), 900);
        const toStamped = setTimeout(() => setPhase('stamped'), 2100);
        return () => {
            clearTimeout(toSorting);
            clearTimeout(toStamped);
        };
    }, [index, reduced]);

    const next = () => setIndex((i) => (i + 1) % SAMPLES.length);

    return (
        <div className="relative mx-auto w-full max-w-[460px]">
            {/* Badan mesin karcis */}
            <div className="relative z-10 rounded-[30px] bg-paper-3 p-5 shadow-lift ring-1 ring-line-strong">
                {/* Layar nomor */}
                <div className="rounded-2xl bg-board px-5 py-4 text-board-ink shadow-[inset_0_2px_6px_rgb(0_0_0/0.5)]">
                    <p className="text-[13px] font-semibold text-board-mute">Nomor berikutnya</p>
                    <p className="mt-1 font-mono text-[40px] leading-none font-bold text-board-lit">{sample.number}</p>
                </div>

                {/* Tombol keras */}
                <div className="mt-5 flex items-center gap-4">
                    <button
                        type="button"
                        onClick={next}
                        className="group flex h-16 flex-1 items-center justify-center gap-3 rounded-2xl bg-ink text-[18px] font-bold text-paper shadow-[0_3px_8px_-2px_rgb(22_19_31/0.35)] transition-[transform,box-shadow] active:translate-y-1 active:shadow-[0_1px_3px_-1px_rgb(22_19_31/0.3)]"
                    >
                        <span className="size-2.5 rounded-full bg-accent shadow-[0_0_10px_var(--c-violet)]" aria-hidden />
                        Ambil karcis
                    </button>
                    <span className="w-20 text-[13px] leading-snug text-mute">Tekan untuk mencoba</span>
                </div>

                {/* Celah keluarnya karcis */}
                <div className="mt-5 h-3 rounded-full bg-board shadow-[inset_0_2px_4px_rgb(0_0_0/0.6)]" />
            </div>

            {/* Karcis yang keluar dari celah */}
            <div className="relative -mt-2.5 overflow-hidden px-5 pb-6">
                <AnimatePresence mode="popLayout" initial={false}>
                    <motion.div
                        key={sample.number}
                        initial={reduced ? false : { y: '-100%' }}
                        animate={{ y: 0 }}
                        exit={{ opacity: 0, x: 60, rotate: 6 }}
                        transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
                    >
                        <Ticket
                            label="Contoh karcis"
                            number={sample.number}
                            title={sample.title}
                            location={sample.location}
                            category={phase === 'printing' ? undefined : sample.category}
                            urgency={phase === 'printing' ? undefined : sample.urgency}
                            status={phase === 'stamped' ? 'menunggu' : null}
                            className="shadow-lift"
                        />
                    </motion.div>
                </AnimatePresence>
                <p className="mt-3 flex items-center justify-center gap-1.5 text-[14px] text-mute" aria-live="polite">
                    <Sparkles className="size-4 text-accent-text" />
                    {phase === 'printing' && 'Mencetak karcis…'}
                    {phase === 'sorting' && 'AI menandai kategori & urgensi…'}
                    {phase === 'stamped' && 'Masuk antrean petugas.'}
                </p>
            </div>
        </div>
    );
}
