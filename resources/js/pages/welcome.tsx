import { NumberTicker } from '@/components/magicui/number-ticker';
import { Reveal, RevealText } from '@/components/motion/reveal';
import { CellMap } from '@/components/map/cell-map';
import { PublicFooter } from '@/components/public-shell';
import { SiteNavbar } from '@/components/site-navbar';
import { Ticket } from '@/components/ticket';
import { ButtonLink } from '@/components/ui/button';
import { Hero07 } from '@/components/ui/hero-07';
import { categoryTone } from '@/lib/enums';
import { cn, formatNumber } from '@/lib/utils';
import type { PublicStats, SharedData } from '@/types';
import { Accordion } from '@heroui/react';
import { Head, Link, usePage } from '@inertiajs/react';
import { ArrowUpRight, MapPin } from '@phosphor-icons/react';
import { AnimatePresence, motion, useScroll, useTransform } from 'motion/react';
import { useRef, useState } from 'react';

const STEPS = [
    { tone: 'text-coral-text', title: 'Laporkan', body: 'Tulis singkat, pasang pin lokasi, tambahkan foto. Cukup dari HP, tanpa antre di kantor.' },
    { tone: 'text-sun-text', title: 'Dipilah otomatis', body: 'Kategori dan tingkat mendesak dinilai otomatis. Laporan yang sama di satu titik digabung suaranya.' },
    { tone: 'text-mint-text', title: 'Petugas turun', body: 'Petugas ditugaskan dengan batas waktu yang jelas, lalu menunjukkan foto hasil kerjanya.' },
    { tone: 'text-azure-text', title: 'Anda memastikan', body: 'Anda yang menyatakan sudah beres. Belum? Laporan dibuka lagi dan petugas kembali.' },
];

const CATEGORIES = [
    { slug: 'jalan-infrastruktur', name: 'Jalan & Infrastruktur', example: 'Jalan berlubang, jembatan retak, trotoar rusak', photo: 'kategori-jalan' },
    { slug: 'air-drainase', name: 'Air & Drainase', example: 'Selokan tersumbat, genangan, banjir', photo: 'kategori-air' },
    { slug: 'listrik-penerangan', name: 'Listrik & Penerangan', example: 'Lampu jalan mati, kabel menjuntai', photo: 'kategori-listrik' },
    { slug: 'keamanan-ketertiban', name: 'Keamanan & Ketertiban', example: 'Parkir liar, keributan, hewan liar', photo: 'kategori-keamanan' },
    { slug: 'kebersihan-sampah', name: 'Kebersihan & Sampah', example: 'Sampah menumpuk, TPS penuh, bau', photo: 'kategori-kebersihan' },
    { slug: 'lainnya', name: 'Saran & lainnya', example: 'Usulan kegiatan atau perbaikan fasilitas', photo: 'kategori-lainnya' },
];

const FAQ = [
    { q: 'Apakah melapor itu gratis?', a: 'Ya. Mendaftar dan melapor tidak dipungut biaya. Anda hanya perlu akun dengan email yang sudah diverifikasi.' },
    { q: 'Apakah identitas saya terlihat orang lain?', a: 'Tidak. Warga lain dan pengunjung hanya melihat jumlah laporan per kawasan di peta. Nama, kontak, dan isi laporan hanya dilihat petugas yang menangani.' },
    { q: 'Berapa lama laporan ditangani?', a: 'Setiap laporan yang ditugaskan punya batas waktu sesuai tingkat mendesaknya. Jika terlewati, pimpinan otomatis diberi tahu.' },
    { q: 'Bagaimana kalau masalahnya belum beres?', a: 'Setelah petugas menandai selesai, Anda diminta mengonfirmasi. Pilih "Belum beres" dan laporan dibuka kembali untuk ditangani lagi.' },
    { q: 'Bagaimana kalau di dekat saya sudah ada laporan yang sama?', a: 'Saat menandai lokasi, aplikasi menampilkan laporan serupa di sekitar. Cukup tekan "Saya juga mengalami" agar prioritasnya naik, tanpa membuat laporan ganda.' },
];

function formatHours(hours: number): { value: number; unit: string } {
    return hours % 24 === 0 ? { value: hours / 24, unit: 'hari' } : { value: hours, unit: 'jam' };
}

export default function Welcome({ stats }: { stats: PublicStats }) {
    const { auth, region } = usePage<SharedData>().props;
    const primaryHref = auth.user ? route('dashboard') : route('register');
    const counts = Object.fromEntries(stats.categories.map((category) => [category.name, category.total]));
    const [hoverCategory, setHoverCategory] = useState(CATEGORIES[0].slug);
    const hasData = stats.total > 0;

    const ctaRef = useRef<HTMLElement>(null);
    const { scrollYProgress: ctaProgress } = useScroll({ target: ctaRef, offset: ['start end', 'end start'] });
    const ctaY = useTransform(ctaProgress, [0, 1], ['-8%', '8%']);

    const sla = [
        { label: 'Mendesak', note: 'Mengancam keselamatan atau berdampak luas', ...formatHours(region.sla.tinggi), bar: 'bg-coral' },
        { label: 'Sedang', note: 'Mengganggu aktivitas warga sehari-hari', ...formatHours(region.sla.sedang), bar: 'bg-sun' },
        { label: 'Biasa', note: 'Saran atau masalah kecil', ...formatHours(region.sla.rendah), bar: 'bg-teal' },
    ];

    const avg = stats.avg_resolution_hours;
    const figures = [
        { value: stats.total, suffix: '', label: 'laporan diterima', dot: 'bg-coral' },
        { value: stats.resolved_rate, suffix: '%', label: 'sudah selesai', dot: 'bg-mint' },
        {
            value: avg === null ? 0 : avg >= 48 ? Math.round(avg / 24) : Math.round(avg),
            suffix: avg !== null && avg >= 48 ? ' hari' : ' jam',
            label: 'rata-rata penanganan',
            dot: 'bg-sun',
        },
    ];

    return (
        <>
            <Head title={`Pengaduan warga ${region.name}`} />

            <SiteNavbar
                items={[
                    { label: 'Cara kerja', href: '#cara-kerja' },
                    { label: 'Kategori', href: '#kategori' },
                    { label: 'Pertanyaan', href: '#faq' },
                    { label: 'Peta laporan', href: route('map'), page: true },
                ]}
            />

            <main id="konten">
                {/* Hero editorial (21st.dev Hero07 yang disesuaikan): foto lebar memudar ke latar, teks di bawahnya */}
                <Hero07
                    animation="subtle"
                    tagline={
                        <>
                            Layanan pengaduan
                            <span className="block text-ink">{region.name}</span>
                        </>
                    }
                    title="Ada yang rusak di lingkungan? Laporkan, kami *kawal* sampai tuntas."
                    description="Kirim dari HP dalam hitungan menit. Petugas turun ke lokasi, Anda memantau prosesnya."
                    landscapeImage="/images/landing/hero-kampung.webp"
                    landscapeAlt="Jalan kampung yang tertata dengan rumah dan tanaman di kiri-kanannya"
                    primaryCTA={{ text: auth.user ? 'Buka laporan saya' : 'Buat laporan sekarang', href: primaryHref }}
                    secondaryCTA={{ text: 'Lihat peta laporan', href: route('map'), icon: <MapPin aria-hidden weight="duotone" className="size-5" /> }}
                >
                    {/* Angka layanan: dari database, bukan karangan */}
                    <div className="mt-6 grid grid-cols-3 divide-x divide-line border-y border-line sm:mt-10">
                        {figures.map((item, i) => (
                            <Reveal key={item.label} inView delay={0.08 * i} distance={10}>
                                <div className="px-3 py-6 first:pl-0 sm:px-8 sm:py-8">
                                    <p className="font-display text-[30px] font-semibold leading-none tracking-[-0.02em] sm:text-[52px]">
                                        {hasData ? (
                                            <>
                                                <NumberTicker value={item.value} />
                                                <span className="text-[0.5em] text-ink-2">{item.suffix}</span>
                                            </>
                                        ) : (
                                            '-'
                                        )}
                                    </p>
                                    <p className="mt-3 flex items-center gap-2 text-[13px] text-mute sm:text-[15px]">
                                        <span aria-hidden className={cn('size-2 shrink-0 rounded-full', item.dot)} /> {item.label}
                                    </p>
                                </div>
                            </Reveal>
                        ))}
                    </div>
                </Hero07>

                {/* Cara kerja */}
                <section id="cara-kerja" className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:py-28">
                    <div className="grid grid-cols-1 gap-12 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
                        <div className="lg:sticky lg:top-32 lg:self-start">
                            <Reveal inView>
                                <RevealText as="h2" className="display text-[30px] sm:text-[42px]">
                                    Dari laporan sampai *beres*, semuanya terlihat.
                                </RevealText>
                                <p className="mt-5 max-w-[40ch] text-[17px] leading-relaxed text-ink-2">Empat langkah yang sama untuk setiap laporan, dan Anda bisa melihat posisinya kapan saja.</p>
                            </Reveal>

                            {/* Contoh karcis: setiap laporan punya nomor dan status seperti ini */}
                            <Reveal inView delay={0.1} distance={18} className="mt-10 hidden max-w-sm lg:block">
                                <Ticket
                                    label="Contoh tampilan"
                                    number="LW-0042"
                                    title="Lampu jalan mati di Gang Melati"
                                    category="Listrik & Penerangan"
                                    categoryInfo={{ slug: 'listrik-penerangan', name: 'Listrik & Penerangan' }}
                                    urgency="sedang"
                                    status="diproses"
                                    stampAnimate={false}
                                />
                            </Reveal>
                        </div>

                        <ol className="divide-y divide-line border-y border-line">
                            {STEPS.map((step, i) => (
                                <li key={step.title}>
                                    <Reveal inView delay={0.05} offset={14}>
                                        <div className="grid grid-cols-[72px_minmax(0,1fr)] gap-4 py-8 sm:grid-cols-[104px_minmax(0,1fr)]">
                                            <span aria-hidden className={cn('font-display font-semibold text-[56px] leading-none sm:text-[80px]', step.tone)}>
                                                {String(i + 1).padStart(2, '0')}
                                            </span>
                                            <div>
                                                <h3 className="text-[22px] font-bold tracking-[-0.02em]">{step.title}</h3>
                                                <p className="mt-2 max-w-[52ch] text-[16px] leading-relaxed text-ink-2">{step.body}</p>
                                            </div>
                                        </div>
                                    </Reveal>
                                </li>
                            ))}
                        </ol>
                    </div>
                </section>

                {/* Kategori: daftar editorial dengan foto yang berganti */}
                <section id="kategori" className="bg-paper-2 py-20 lg:py-28">
                    <div className="mx-auto max-w-6xl px-4 sm:px-6">
                        <Reveal inView>
                            <RevealText as="h2" className="display max-w-[18ch] text-[30px] sm:text-[42px]">
                                Apa saja yang bisa *dilaporkan*?
                            </RevealText>
                        </Reveal>

                        <div className="mt-12 grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
                            <ul className="divide-y divide-line-strong border-y border-line-strong">
                                {CATEGORIES.map((category) => {
                                    const tone = categoryTone({ slug: category.slug });
                                    const total = counts[category.name] ?? counts[category.name.replace('Saran & lainnya', 'Lainnya')] ?? 0;
                                    const active = hoverCategory === category.slug;

                                    return (
                                        <li key={category.slug} onMouseEnter={() => setHoverCategory(category.slug)} onFocus={() => setHoverCategory(category.slug)}>
                                            <Link href={primaryHref} className="group flex items-center gap-4 py-5 transition-[padding] duration-300 hover:pl-3 focus-visible:pl-3">
                                                <img
                                                    src={`/images/landing/${category.photo}.webp`}
                                                    alt=""
                                                    loading="lazy"
                                                    width={96}
                                                    height={72}
                                                    className="size-16 shrink-0 rounded-2xl object-cover lg:hidden"
                                                />
                                                <span className="min-w-0 flex-1">
                                                    <span className={cn('display block text-[22px] font-semibold leading-tight transition-colors sm:text-[28px]', active ? 'text-ink' : 'text-ink-2')}>
                                                        <span aria-hidden className={cn('mr-3 inline-block size-2.5 rounded-full align-middle', tone.dot)} />
                                                        {category.name}
                                                    </span>
                                                    <span className="mt-1 block text-[14px] text-mute">{category.example}</span>
                                                </span>
                                                {total > 0 && <span className="font-mono text-[14px] text-mute">{formatNumber(total)}</span>}
                                                <ArrowUpRight
                                                    aria-hidden
                                                    className="size-5 shrink-0 text-line-strong transition-all duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-ink"
                                                />
                                            </Link>
                                        </li>
                                    );
                                })}
                            </ul>

                            <div className="relative hidden aspect-[4/5] overflow-hidden rounded-[32px] bg-paper-3 lg:block" aria-hidden>
                                <AnimatePresence mode="popLayout" initial={false}>
                                    <motion.img
                                        key={hoverCategory}
                                        src={`/images/landing/${CATEGORIES.find((category) => category.slug === hoverCategory)!.photo}.webp`}
                                        alt=""
                                        initial={{ opacity: 0, scale: 1.08 }}
                                        animate={{ opacity: 1, scale: 1 }}
                                        exit={{ opacity: 0 }}
                                        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                                        className="absolute inset-0 size-full object-cover"
                                    />
                                </AnimatePresence>
                            </div>
                        </div>
                    </div>
                </section>

                {/* Peta transparansi */}
                <section className="bg-mint-soft py-20 lg:py-28">
                    <div className="mx-auto grid grid-cols-1 max-w-6xl gap-10 px-4 sm:px-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)] lg:items-center">
                        <Reveal inView>
                            <CellMap cells={stats.cells} region={region} interactive={false} className="h-[340px] rounded-[32px] sm:h-[440px]" />
                        </Reveal>
                        <Reveal inView delay={0.1}>
                            <RevealText as="h2" className="display text-[30px] sm:text-[40px]">
                                Terbuka untuk *semua* warga.
                            </RevealText>
                            <p className="mt-4 text-[17px] leading-relaxed text-ink-2">
                                Peta ini menunjukkan di mana laporan paling sering muncul, supaya kawasan yang berulang kali bermasalah tidak luput dari perhatian. Data diringkas per
                                kawasan; identitas pelapor tidak pernah ditampilkan.
                            </p>

                            {stats.hotspots.length > 0 && (
                                <ol className="mt-6 divide-y divide-ink/10 border-y border-ink/10">
                                    {stats.hotspots.slice(0, 3).map((cell, i) => (
                                        <li key={`${cell.lat}:${cell.lng}`} className="flex items-center gap-3 py-3">
                                            <span className="font-mono text-[14px] text-mute">{String(i + 1).padStart(2, '0')}</span>
                                            <span className="min-w-0 flex-1 truncate text-[16px] font-semibold">{cell.label ?? `Sekitar ${cell.lat.toFixed(3)}, ${cell.lng.toFixed(3)}`}</span>
                                            <span className="font-mono text-[14px] text-ink-2">{cell.total} laporan</span>
                                        </li>
                                    ))}
                                </ol>
                            )}

                            <ButtonLink href={route('map')} variant="outline" size="lg" className="mt-7" icon={<ArrowUpRight aria-hidden className="size-5" />}>
                                Buka peta lengkap
                            </ButtonLink>
                        </Reveal>
                    </div>
                </section>

                {/* Janji layanan */}
                <section className="bg-sun-soft py-20 lg:py-28">
                    <div className="mx-auto max-w-6xl px-4 sm:px-6">
                        <Reveal inView>
                            <RevealText as="h2" className="display max-w-[20ch] text-[30px] sm:text-[42px]">
                                Batas waktu penanganan yang *jelas*.
                            </RevealText>
                            <p className="mt-5 max-w-[56ch] text-[17px] leading-relaxed text-ink-2">
                                Setiap laporan yang ditugaskan punya jam batas. Bila terlewati, pimpinan {region.type === 'desa' ? 'desa' : 'kelurahan'} otomatis diberi tahu.
                            </p>
                        </Reveal>

                        <div className="mt-14 grid grid-cols-1 gap-x-10 gap-y-12 sm:grid-cols-3">
                            {sla.map((item, i) => (
                                <Reveal key={item.label} inView delay={0.08 * i} offset={14}>
                                    <div>
                                        <span aria-hidden className={cn('block h-1 w-14 rounded-full', item.bar)} />
                                        <p className="mt-5 text-[16px] font-bold">{item.label}</p>
                                        <p className="mt-2 font-display font-semibold text-[72px] leading-none tracking-[-0.03em]">
                                            {item.value}
                                            <span className="ml-2 text-[0.3em] tracking-normal text-ink-2">{item.unit}</span>
                                        </p>
                                        <p className="mt-3 max-w-[30ch] text-[15px] leading-snug text-ink-2">{item.note}</p>
                                    </div>
                                </Reveal>
                            ))}
                        </div>
                    </div>
                </section>

                {/* Pertanyaan umum */}
                <section id="faq" className="mx-auto grid grid-cols-1 max-w-6xl gap-10 px-4 py-20 sm:px-6 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-14 lg:py-28">
                    <Reveal inView>
                        <RevealText as="h2" className="display text-[30px] sm:text-[42px]">
                            Pertanyaan yang sering *muncul*.
                        </RevealText>
                    </Reveal>
                    <Reveal inView delay={0.1}>
                        <Accordion className="w-full">
                            {FAQ.map((item, i) => (
                                <Accordion.Item key={item.q} id={`faq-${i}`}>
                                    <Accordion.Heading>
                                        <Accordion.Trigger className="py-5 text-left text-[18px] font-semibold">
                                            {item.q}
                                            <Accordion.Indicator />
                                        </Accordion.Trigger>
                                    </Accordion.Heading>
                                    <Accordion.Panel>
                                        <Accordion.Body className="pb-5 text-[16px] leading-relaxed text-ink-2">{item.a}</Accordion.Body>
                                    </Accordion.Panel>
                                </Accordion.Item>
                            ))}
                        </Accordion>
                    </Reveal>
                </section>

                {/* Ajakan penutup dengan foto berparalaks */}
                <section ref={ctaRef} className="mx-auto max-w-6xl px-4 pb-20 sm:px-6 lg:pb-28">
                    <div className="relative isolate overflow-hidden rounded-[36px]">
                        <motion.img
                            src="/images/landing/pagi-desa.webp"
                            alt=""
                            loading="lazy"
                            width={1400}
                            height={1050}
                            style={{ y: ctaY }}
                            className="absolute inset-0 -z-10 h-[120%] w-full -translate-y-[8%] object-cover"
                        />
                        <div className="absolute inset-0 -z-10 bg-black/55" />
                        <div className="flex min-h-[420px] flex-col justify-end gap-6 px-6 py-10 sm:px-14 sm:py-14">
                            <RevealText as="h2" className="display max-w-[18ch] text-[32px] text-white sm:text-[48px]">
                                Lingkungan baik dimulai dari *satu laporan*.
                            </RevealText>
                            <div>
                                <ButtonLink href={primaryHref} size="lg" variant="color" arrow>
                                    {auth.user ? 'Buat laporan baru' : 'Daftar dan melapor'}
                                </ButtonLink>
                            </div>
                        </div>
                    </div>
                </section>
            </main>

            <PublicFooter />
        </>
    );
}
