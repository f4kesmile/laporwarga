import { CellMap } from '@/components/map/cell-map';
import { NumberTicker } from '@/components/magicui/number-ticker';
import { Magnetic } from '@/components/motion/magnetic';
import { Reveal, RevealText } from '@/components/motion/reveal';
import { ScrubText } from '@/components/motion/scrub-text';
import { PublicFooter } from '@/components/public-shell';
import { Seo } from '@/components/seo';
import { SiteNavbar } from '@/components/site-navbar';
import { ButtonLink } from '@/components/ui/button';
import { categoryTone } from '@/lib/enums';
import { gsap, MOTION_OK, ScrollTrigger, useGSAP } from '@/lib/gsap';
import { cn, formatNumber } from '@/lib/utils';
import type { PublicStats, SharedData } from '@/types';
import { Accordion } from '@heroui/react';
import { Link, usePage } from '@inertiajs/react';
import { ArrowDown, ArrowRight, ArrowUpRight } from '@phosphor-icons/react';
import { useRef, useState } from 'react';

const STEPS = [
    { title: 'Laporkan', body: 'Tulis singkat, pasang pin lokasi, tambahkan foto. Cukup dari HP.' },
    { title: 'Dipilah otomatis', body: 'Kategori dan tingkat mendesak dinilai otomatis.' },
    { title: 'Petugas turun', body: 'Ditugaskan dengan batas waktu, lengkap dengan foto hasil.' },
    { title: 'Anda memastikan', body: 'Belum beres? Laporan dibuka lagi dan petugas kembali.' },
];

const CATEGORIES = [
    { slug: 'jalan-infrastruktur', name: 'Jalan & Infrastruktur', example: 'Jalan berlubang, jembatan retak', photo: 'kategori-jalan' },
    { slug: 'air-drainase', name: 'Air & Drainase', example: 'Selokan tersumbat, banjir', photo: 'kategori-air' },
    { slug: 'listrik-penerangan', name: 'Listrik & Penerangan', example: 'Lampu jalan mati', photo: 'kategori-listrik' },
    { slug: 'keamanan-ketertiban', name: 'Keamanan & Ketertiban', example: 'Parkir liar, keributan', photo: 'kategori-keamanan' },
    { slug: 'kebersihan-sampah', name: 'Kebersihan & Sampah', example: 'Sampah menumpuk, TPS penuh', photo: 'kategori-kebersihan' },
    { slug: 'lainnya', name: 'Saran & lainnya', example: 'Usulan dan perbaikan fasilitas', photo: 'kategori-lainnya' },
];

const FAQ = [
    { q: 'Apakah melapor itu gratis?', a: 'Ya. Cukup akun dengan email yang sudah diverifikasi.' },
    { q: 'Apakah identitas saya terlihat orang lain?', a: 'Tidak. Warga lain hanya melihat jumlah laporan per kawasan di peta. Isi laporan hanya dilihat petugas yang menangani.' },
    { q: 'Berapa lama laporan ditangani?', a: 'Setiap laporan punya batas waktu sesuai tingkat mendesaknya. Jika terlewati, pimpinan otomatis diberi tahu.' },
    { q: 'Bagaimana kalau belum beres?', a: 'Pilih "Belum beres" saat mengonfirmasi, dan laporan dibuka kembali.' },
];

/** Lebar isi halaman: seragam di semua bagian, dengan sisi lega seperti situs arsitektur. */
const WRAP = 'mx-auto w-full max-w-[1400px] px-4 sm:px-8 lg:px-10';

function formatHours(hours: number): { value: number; unit: string } {
    return hours % 24 === 0 ? { value: hours / 24, unit: 'hari' } : { value: hours, unit: 'jam' };
}

/** Penanda bagian: nomor dan nama bagian di satu garis tipis. */
function SectionMark({ index, label }: { index: string; label: string }) {
    return (
        <div className="flex items-center gap-4 text-[13px] text-mute">
            <span className="font-mono">{index}</span>
            <span aria-hidden className="h-px flex-1 bg-line" />
            <span>{label}</span>
        </div>
    );
}

/** Kepala bagian: penanda lalu judul besar berbobot ringan. */
function SectionHead({ index, label, title, className }: { index: string; label: string; title: string; className?: string }) {
    return (
        <div className={className}>
            <SectionMark index={index} label={label} />
            <RevealText as="h2" className="mt-10 max-w-[16ch] text-[clamp(36px,6.4vw,96px)] leading-[1] font-normal tracking-[-0.045em] lg:mt-14">
                {title}
            </RevealText>
        </div>
    );
}

export default function Welcome({ stats }: { stats: PublicStats }) {
    const { auth, region } = usePage<SharedData>().props;
    const primaryHref = auth.user ? route('dashboard') : route('register');
    const counts = Object.fromEntries(stats.categories.map((category) => [category.name, category.total]));
    const [hoverCategory, setHoverCategory] = useState(CATEGORIES[0].slug);
    const hasData = stats.total > 0;

    const page = useRef<HTMLElement>(null);
    const listRef = useRef<HTMLDivElement>(null);
    const previewRef = useRef<HTMLDivElement>(null);

    // Gerak halaman (GSAP): pembuka hero, langkah yang menyala, foto kategori yang mengikuti kursor, paralaks
    useGSAP(
        () => {
            gsap.matchMedia().add(MOTION_OK, () => {
                // Pembuka hero: foto menyingkap dan mengecil pelan, garis tergambar, baris judul naik dari balik garis
                const hero = document.querySelector('[data-hero]');
                if (hero) {
                    const intro = gsap.timeline({ defaults: { ease: 'power3.out' } });
                    intro
                        .fromTo('[data-hero-img]', { scale: 1.22, opacity: 0.4 }, { scale: 1.08, opacity: 1, duration: 2, ease: 'power2.out' }, 0)
                        .fromTo('[data-hero-rule]', { scaleX: 0 }, { scaleX: 1, duration: 1.2, ease: 'power3.inOut' }, 0.2)
                        .fromTo('[data-line]', { yPercent: 108 }, { yPercent: 0, duration: 1.1, stagger: 0.12 }, 0.35)
                        .fromTo('[data-hero-in]', { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.9, stagger: 0.1, clearProps: 'transform,opacity' }, 0.7);

                    // Foto bergeser lebih lambat dari halaman saat digulir
                    gsap.to('[data-hero-img]', { yPercent: 10, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
                }

                // Langkah cara kerja: yang sedang di tengah layar menyala, yang lain meredup
                gsap.utils.toArray<HTMLElement>('[data-step]').forEach((step) => {
                    const dim = () => gsap.to(step, { opacity: 0.35, duration: 0.4, overwrite: 'auto' });
                    const lit = () => gsap.to(step, { opacity: 1, duration: 0.4, overwrite: 'auto' });
                    gsap.set(step, { opacity: 0.35 });
                    ScrollTrigger.create({ trigger: step, start: 'top 62%', end: 'bottom 38%', onEnter: lit, onEnterBack: lit, onLeave: dim, onLeaveBack: dim });
                });

                // Foto pratinjau kategori: tersingkap dari tengah dan mengikuti kursor, miring mengikuti arah gerak
                const list = listRef.current;
                const preview = previewRef.current;
                if (list && preview) {
                    gsap.matchMedia().add('(hover: hover) and (pointer: fine) and (min-width: 1024px)', () => {
                        const hidden = { opacity: 0, scale: 0.8, clipPath: 'inset(50% 50% 50% 50% round 16px)' };
                        gsap.set(preview, { xPercent: -50, yPercent: -50, ...hidden });
                        const xTo = gsap.quickTo(preview, 'x', { duration: 0.6, ease: 'power3' });
                        const yTo = gsap.quickTo(preview, 'y', { duration: 0.6, ease: 'power3' });
                        const rotTo = gsap.quickTo(preview, 'rotation', { duration: 0.5, ease: 'power3' });
                        let lastX = 0;
                        let settle = 0;

                        const move = (event: PointerEvent) => {
                            const box = list.getBoundingClientRect();
                            const x = event.clientX - box.left;
                            xTo(gsap.utils.clamp(box.width * 0.55, box.width - 160, x + 340));
                            yTo(event.clientY - box.top);
                            rotTo(gsap.utils.clamp(-6, 6, (x - lastX) * 0.2));
                            lastX = x;
                            window.clearTimeout(settle);
                            settle = window.setTimeout(() => rotTo(0), 120);
                        };
                        const enter = () => gsap.to(preview, { opacity: 1, scale: 1, clipPath: 'inset(0% 0% 0% 0% round 16px)', duration: 0.55, ease: 'power3.out', overwrite: 'auto' });
                        const leave = () => gsap.to(preview, { ...hidden, duration: 0.35, ease: 'power2.in', overwrite: 'auto' });

                        list.addEventListener('pointermove', move);
                        list.addEventListener('pointerenter', enter);
                        list.addEventListener('pointerleave', leave);

                        return () => {
                            window.clearTimeout(settle);
                            list.removeEventListener('pointermove', move);
                            list.removeEventListener('pointerenter', enter);
                            list.removeEventListener('pointerleave', leave);
                        };
                    });
                }

                // Foto penuh lebar bergeser lebih lambat dari halaman
                gsap.utils.toArray<HTMLElement>('[data-parallax]').forEach((img) => {
                    gsap.fromTo(img, { yPercent: -8 }, { yPercent: 8, ease: 'none', scrollTrigger: { trigger: img.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } });
                });
            });
        },
        { scope: page },
    );

    const sla = [
        { label: 'Mendesak', note: 'Mengancam keselamatan', ...formatHours(region.sla.tinggi) },
        { label: 'Sedang', note: 'Mengganggu aktivitas', ...formatHours(region.sla.sedang) },
        { label: 'Biasa', note: 'Saran atau masalah kecil', ...formatHours(region.sla.rendah) },
    ];

    const avg = stats.avg_resolution_hours;
    const figures = [
        { value: stats.total, suffix: '', label: 'laporan diterima' },
        { value: stats.resolved_rate, suffix: '%', label: 'sudah selesai' },
        {
            value: avg === null ? 0 : avg >= 48 ? Math.round(avg / 24) : Math.round(avg),
            suffix: avg !== null && avg >= 48 ? ' hari' : ' jam',
            label: 'rata-rata penanganan',
        },
        { value: stats.this_month, suffix: '', label: 'masuk bulan ini' },
    ];

    return (
        <>
            <Seo
                title={`Pengaduan warga ${region.name}`}
                description={`Laporkan jalan rusak, lampu mati, sampah, dan masalah lingkungan lain di ${region.name} dari HP. Petugas turun ke lokasi dan Anda memantau penanganannya sampai tuntas.`}
            />

            <SiteNavbar
                overlay
                items={[
                    { label: 'Cara kerja', href: '#cara-kerja' },
                    { label: 'Kategori', href: '#kategori' },
                    { label: 'Pertanyaan', href: '#faq' },
                    { label: 'Peta laporan', href: route('map'), page: true },
                ]}
            />

            <main id="konten" ref={page}>
                {/* Hero: foto penuh layar, judul besar berbobot ringan di bawah garis tipis */}
                <section data-hero className="relative isolate flex min-h-[100svh] flex-col justify-end overflow-hidden bg-black text-white">
                    <img
                        data-hero-img
                        src="/images/landing/hero-kampung.webp?v=20261109"
                        alt="Jalan kampung yang tertata dengan rumah dan tanaman di kiri-kanannya"
                        width={1600}
                        height={1059}
                        fetchPriority="high"
                        className="absolute inset-0 -z-20 size-full scale-[1.08] object-cover"
                    />
                    <div aria-hidden className="absolute inset-0 -z-10 bg-linear-to-t from-black/75 via-black/10 to-black/50" />

                    <div className={cn(WRAP, 'pb-8 sm:pb-12 lg:pb-14')}>
                        <div data-hero-in className="flex items-center justify-between text-[13px] text-white/80">
                            <span>Layanan pengaduan · {region.name}</span>
                            <span className="hidden items-center gap-2 sm:flex">
                                Gulir <ArrowDown aria-hidden weight="bold" className="size-3.5" />
                            </span>
                        </div>
                        <div data-hero-rule aria-hidden className="mt-4 h-px origin-left bg-white/50" />

                        <h1 aria-label="Ada yang rusak? Laporkan." data-morph-text="Kami kawal sampai tuntas." className="mt-6 text-[clamp(48px,11vw,176px)] leading-[0.92] font-normal tracking-[-0.05em] sm:mt-8">
                            <span aria-hidden className="block overflow-hidden pb-[0.06em]">
                                <span data-line className="block">
                                    Ada yang rusak?
                                </span>
                            </span>
                            <span aria-hidden className="block overflow-hidden pb-[0.1em]">
                                <span data-line className="block">
                                    Laporkan.
                                </span>
                            </span>
                        </h1>

                        <div className="mt-8 flex flex-wrap items-end justify-between gap-x-10 gap-y-6 sm:mt-10">
                            <p data-hero-in className="max-w-[32ch] text-[17px] leading-relaxed text-white/85 sm:text-[19px]">
                                Kirim dari HP. Petugas turun ke lokasi, Anda memantau sampai tuntas.
                            </p>
                            <div data-hero-in className="flex items-center gap-7">
                                <Magnetic>
                                    <Link
                                        href={primaryHref}
                                        className="inline-flex h-12 items-center gap-2 rounded-full bg-white px-7 text-[15px] font-medium text-black transition-colors hover:bg-white/90"
                                    >
                                        {auth.user ? 'Buka laporan saya' : 'Buat laporan'} <ArrowRight aria-hidden weight="bold" className="size-4" />
                                    </Link>
                                </Magnetic>
                                <Link href={route('map')} data-cursor="Peta" className="text-[15px] underline decoration-white/40 underline-offset-[6px] transition-colors hover:decoration-white">
                                    Lihat peta laporan
                                </Link>
                            </div>
                        </div>
                    </div>
                </section>

                {/* Pernyataan: menyala kata demi kata mengikuti gulir */}
                <section className="py-28 lg:py-44">
                    <div className={WRAP}>
                        <SectionMark index="01" label="Tentang layanan" />
                        <ScrubText className="mt-10 max-w-[24ch] text-[clamp(30px,5.2vw,76px)] leading-[1.08] font-normal tracking-[-0.04em] lg:mt-14">
                            Warga melapor dari HP. Sistem memilah kategori dan tingkat mendesak. Petugas turun ke lokasi dengan batas waktu yang jelas, lalu warga yang memastikan masalahnya benar-benar beres.
                        </ScrubText>
                    </div>
                </section>

                {/* Cara kerja */}
                <section id="cara-kerja" className="pb-28 lg:pb-44">
                    <div className={WRAP}>
                        <SectionHead index="02" label="Cara kerja" title="Dari laporan sampai beres." />

                        <ol className="mt-14 border-t border-line lg:mt-20">
                            {STEPS.map((step, i) => (
                                <li key={step.title} data-step className="border-b border-line">
                                    <div className="grid grid-cols-[3rem_minmax(0,1fr)] gap-x-4 gap-y-3 py-8 sm:py-11 lg:grid-cols-[8rem_minmax(0,1.3fr)_minmax(0,1fr)] lg:items-baseline">
                                        <span className="font-mono text-[13px] text-mute">{String(i + 1).padStart(2, '0')}</span>
                                        <h3 className="text-[clamp(30px,4.6vw,68px)] leading-none font-normal tracking-[-0.04em]">{step.title}</h3>
                                        <p className="col-start-2 max-w-[36ch] text-[17px] leading-relaxed text-ink-2 lg:col-start-3">{step.body}</p>
                                    </div>
                                </li>
                            ))}
                        </ol>
                    </div>
                </section>

                {/* Dalam angka */}
                <section className="border-y border-line py-20 lg:py-28">
                    <div className={WRAP}>
                        <SectionMark index="03" label="Dalam angka" />
                        <div className="mt-12 grid grid-cols-2 gap-x-6 gap-y-14 lg:mt-16 lg:grid-cols-4">
                            {figures.map((item, i) => (
                                <Reveal key={item.label} delay={0.07 * i} distance={18}>
                                    <p className="text-[clamp(52px,8.6vw,132px)] leading-none font-light tracking-[-0.05em]">
                                        {hasData ? (
                                            <>
                                                <NumberTicker value={item.value} />
                                                <span className="text-[0.4em] tracking-normal text-ink-2">{item.suffix}</span>
                                            </>
                                        ) : (
                                            '-'
                                        )}
                                    </p>
                                    <p className="mt-4 text-[15px] text-mute">{item.label}</p>
                                </Reveal>
                            ))}
                        </div>
                    </div>
                </section>

                {/* Kategori: daftar besar; foto muncul dan mengikuti kursor saat satu baris disorot */}
                <section id="kategori" className="py-28 lg:py-44">
                    <div className={WRAP}>
                        <SectionHead index="04" label="Kategori" title="Apa saja yang bisa dilaporkan?" />

                        <div ref={listRef} className="relative mt-14 lg:mt-20">
                            <ul className="border-t border-line lg:[&:focus-within>li:not(:focus-within)]:opacity-30 lg:[&:hover>li:not(:hover)]:opacity-30">
                                {CATEGORIES.map((category) => {
                                    const tone = categoryTone({ slug: category.slug });
                                    const total = counts[category.name] ?? counts[category.name.replace('Saran & lainnya', 'Lainnya')] ?? 0;

                                    return (
                                        <li
                                            key={category.slug}
                                            className="border-b border-line transition-opacity duration-300"
                                            onMouseEnter={() => setHoverCategory(category.slug)}
                                            onFocus={() => setHoverCategory(category.slug)}
                                        >
                                            <Link href={primaryHref} data-cursor="Lapor" className="group flex items-center gap-4 py-6 transition-[padding] duration-500 hover:pl-3 focus-visible:pl-3 lg:py-8">
                                                <img
                                                    src={`/images/landing/${category.photo}.webp?v=20261109`}
                                                    alt=""
                                                    loading="lazy"
                                                    width={96}
                                                    height={72}
                                                    className="size-16 shrink-0 rounded-xl object-cover lg:hidden"
                                                />
                                                <span className="min-w-0 flex-1">
                                                    <span className="block text-[clamp(26px,4.4vw,64px)] leading-none font-normal tracking-[-0.04em]">
                                                        <span aria-hidden className={cn('mr-3 inline-block size-2 rounded-full align-middle lg:size-2.5', tone.dot)} />
                                                        {category.name}
                                                    </span>
                                                    <span className="mt-2 block text-[14px] text-mute">{category.example}</span>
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

                            {/* Foto pratinjau: mengikuti kursor, tersingkap dari tengah (hanya mouse di layar lebar) */}
                            <div
                                ref={previewRef}
                                aria-hidden
                                className="pointer-events-none absolute top-0 left-0 z-20 hidden h-[340px] w-[260px] overflow-hidden rounded-2xl bg-paper-3 opacity-0 lg:block"
                            >
                                {CATEGORIES.map((category) => (
                                    <img
                                        key={category.slug}
                                        src={`/images/landing/${category.photo}.webp?v=20261109`}
                                        alt=""
                                        loading="lazy"
                                        className={cn(
                                            'absolute inset-0 size-full object-cover transition-[opacity,transform] duration-500 ease-out',
                                            hoverCategory === category.slug ? 'scale-100 opacity-100' : 'scale-[1.08] opacity-0',
                                        )}
                                    />
                                ))}
                            </div>
                        </div>
                    </div>
                </section>

                {/* Peta transparansi */}
                <section className="border-t border-line py-28 lg:py-44">
                    <div className={WRAP}>
                        <SectionHead index="05" label="Peta" title="Peta yang terbuka untuk semua." />

                        <div className="mt-14 grid grid-cols-1 gap-12 lg:mt-20 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)] lg:items-end">
                            <Reveal>
                                <CellMap cells={stats.cells} region={region} interactive={false} className="h-[360px] sm:h-[480px] lg:h-[540px]" />
                            </Reveal>
                            <Reveal delay={0.1}>
                                <p className="max-w-[30ch] text-[clamp(20px,2vw,28px)] leading-snug tracking-[-0.02em]">Titik rawan terlihat per kawasan, tanpa identitas pelapor.</p>

                                {stats.hotspots.length > 0 && (
                                    <ol className="mt-8 border-t border-line">
                                        {stats.hotspots.slice(0, 3).map((cell, i) => (
                                            <li key={`${cell.lat}:${cell.lng}`} className="flex items-center gap-4 border-b border-line py-4">
                                                <span className="font-mono text-[13px] text-mute">{String(i + 1).padStart(2, '0')}</span>
                                                <span className="min-w-0 flex-1 truncate text-[16px]">{cell.label ?? `Sekitar ${cell.lat.toFixed(3)}, ${cell.lng.toFixed(3)}`}</span>
                                                <span className="font-mono text-[13px] text-ink-2">{cell.total} laporan</span>
                                            </li>
                                        ))}
                                    </ol>
                                )}

                                <ButtonLink href={route('map')} variant="outline" size="lg" magnetic className="mt-8" icon={<ArrowUpRight aria-hidden className="size-5" />}>
                                    Buka peta lengkap
                                </ButtonLink>
                            </Reveal>
                        </div>
                    </div>
                </section>

                {/* Batas waktu penanganan */}
                <section className="border-t border-line py-28 lg:py-44">
                    <div className={WRAP}>
                        <SectionHead index="06" label="Batas waktu" title="Batas waktu yang jelas." />

                        <div className="mt-14 grid grid-cols-1 gap-12 sm:grid-cols-3 lg:mt-20">
                            {sla.map((item, i) => (
                                <Reveal key={item.label} delay={0.08 * i} distance={18}>
                                    <div className="border-t border-line pt-5">
                                        <p className="text-[15px] text-mute">{item.label}</p>
                                        <p className="mt-6 text-[clamp(64px,9vw,136px)] leading-none font-light tracking-[-0.05em]">
                                            {item.value}
                                            <span className="ml-2 text-[0.26em] tracking-normal text-ink-2">{item.unit}</span>
                                        </p>
                                        <p className="mt-5 max-w-[26ch] text-[15px] leading-snug text-ink-2">{item.note}</p>
                                    </div>
                                </Reveal>
                            ))}
                        </div>
                    </div>
                </section>

                {/* Pertanyaan umum */}
                <section id="faq" className="border-t border-line py-28 lg:py-44">
                    <div className={cn(WRAP, 'grid grid-cols-1 gap-12 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-20')}>
                        <SectionHead index="07" label="Pertanyaan" title="Pertanyaan umum." />
                        <Reveal delay={0.1} className="lg:pt-24">
                            <Accordion className="w-full">
                                {FAQ.map((item, i) => (
                                    <Accordion.Item key={item.q} id={`faq-${i}`}>
                                        <Accordion.Heading>
                                            <Accordion.Trigger className="py-6 text-left text-[clamp(18px,1.8vw,24px)] font-normal tracking-[-0.02em]">
                                                {item.q}
                                                <Accordion.Indicator />
                                            </Accordion.Trigger>
                                        </Accordion.Heading>
                                        <Accordion.Panel>
                                            <Accordion.Body className="pb-6 text-[16px] leading-relaxed text-ink-2">{item.a}</Accordion.Body>
                                        </Accordion.Panel>
                                    </Accordion.Item>
                                ))}
                            </Accordion>
                        </Reveal>
                    </div>
                </section>

                {/* Ajakan penutup: foto penuh lebar berparalaks */}
                <section className="relative isolate flex min-h-[88svh] items-end overflow-hidden bg-black text-white">
                    <img data-parallax src="/images/landing/pagi-desa.webp?v=20261109" alt="" loading="lazy" width={1400} height={1050} className="absolute inset-x-0 -top-[10%] -z-20 h-[120%] w-full object-cover" />
                    <div aria-hidden className="absolute inset-0 -z-10 bg-linear-to-t from-black/75 via-black/20 to-black/40" />
                    <div className={cn(WRAP, 'pb-12 sm:pb-16 lg:pb-20')}>
                        <RevealText as="h2" morphText="Suara warga." className="max-w-[14ch] text-[clamp(44px,9vw,148px)] leading-[0.95] font-normal tracking-[-0.05em]">
                            Mulai dari satu laporan.
                        </RevealText>
                        <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-5">
                            <Magnetic>
                                <Link
                                    href={primaryHref}
                                    data-cursor="Mulai"
                                    className="inline-flex h-14 items-center gap-2 rounded-full bg-white px-9 text-[16px] font-medium text-black transition-colors hover:bg-white/90"
                                >
                                    {auth.user ? 'Buat laporan baru' : 'Daftar dan melapor'} <ArrowRight aria-hidden weight="bold" className="size-4" />
                                </Link>
                            </Magnetic>
                            <Link href={route('map')} className="text-[15px] underline decoration-white/40 underline-offset-[6px] transition-colors hover:decoration-white">
                                Lihat peta laporan
                            </Link>
                        </div>
                    </div>
                </section>
            </main>

            <PublicFooter />
        </>
    );
}
