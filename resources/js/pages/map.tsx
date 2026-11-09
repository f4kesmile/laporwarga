import { CellLegend, CellMap } from "@/components/map/cell-map";
import { PublicFooter } from "@/components/public-shell";
import { Seo } from "@/components/seo";
import { SiteNavbar } from "@/components/site-navbar";
import { Reveal } from "@/components/motion/reveal";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/misc";
import { cn, formatNumber } from "@/lib/utils";
import type { MapCell, PublicStats, SharedData } from "@/types";
import { usePage } from "@inertiajs/react";
import { useState } from "react";

export default function PublicMap({ stats }: { stats: PublicStats }) {
    const { auth, region } = usePage<SharedData>().props;
    const [selected, setSelected] = useState<MapCell | null>(null);
    const hasCells = stats.cells.length > 0;

    return (
        <>
            <Seo
                title={`Peta laporan ${region.name}`}
                description={`Sebaran laporan warga ${region.name} dalam 90 hari terakhir, diringkas per kawasan tanpa identitas pelapor, lengkap dengan fasilitas penting di sekitarnya.`}
            />

            <SiteNavbar
                items={[
                    { label: "Beranda", href: route("home"), page: true },
                    { label: "Daftar", href: route("register"), page: true },
                ]}
            />

            <main
                id="konten"
                className="mx-auto max-w-6xl px-4 pt-24 pb-12 sm:px-6 sm:pt-28 lg:pb-16"
            >
                <Reveal>
                    <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-5">
                        <div>
                            <h1 className="display text-[32px] sm:text-[44px]">
                                Peta laporan warga
                            </h1>
                            <p className="mt-3 max-w-[56ch] text-[16px] leading-relaxed text-mute">
                                Sebaran 90 hari terakhir di {region.name},
                                diringkas per kawasan ±275 m tanpa identitas
                                pelapor.
                            </p>
                        </div>
                        <ButtonLink
                            href={
                                auth.user
                                    ? route("reports.create")
                                    : route("register")
                            }
                            magnetic
                            arrow
                        >
                            Laporkan masalah
                        </ButtonLink>
                    </div>
                </Reveal>

                {/* Angka: satu baris bersekat garis, tanpa kartu */}
                <Reveal delay={0.08}>
                    <dl className="mt-10 grid grid-cols-2 divide-x divide-line border-y border-line lg:grid-cols-4">
                        {[
                            {
                                label: "laporan diterima",
                                value: formatNumber(stats.total),
                            },
                            {
                                label: "sedang ditangani",
                                value: formatNumber(stats.in_progress),
                            },
                            {
                                label: "sudah selesai",
                                value: `${stats.resolved_rate}%`,
                            },
                            {
                                label: "masuk bulan ini",
                                value: formatNumber(stats.this_month),
                            },
                        ].map((item, i) => (
                            <div
                                key={item.label}
                                className={cn(
                                    "px-4 py-5 sm:px-6",
                                    i % 2 === 0 && "max-lg:pl-0",
                                    i >= 2 &&
                                        "max-lg:border-t max-lg:border-line",
                                )}
                            >
                                <dd className="font-display text-[30px] leading-none font-semibold tracking-[-0.02em] sm:text-[40px]">
                                    {item.value}
                                </dd>
                                <dt className="mt-2 text-[13px] text-mute">
                                    {item.label}
                                </dt>
                            </div>
                        ))}
                    </dl>
                </Reveal>

                <Reveal delay={0.12}>
                    <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
                        <div className="space-y-3">
                            {hasCells ? (
                                <>
                                    <CellMap
                                        cells={stats.cells}
                                        facilities={stats.facilities}
                                        region={region}
                                        selected={selected}
                                        onSelect={setSelected}
                                        className="h-[60vh] min-h-[380px]"
                                    />
                                    <CellLegend />
                                </>
                            ) : (
                                <EmptyState
                                    title="Belum ada laporan bertitik lokasi"
                                    description="Peta akan terisi begitu warga melaporkan masalah dengan menandai lokasinya."
                                    action={
                                        <ButtonLink
                                            href={
                                                auth.user
                                                    ? route("reports.create")
                                                    : route("register")
                                            }
                                            variant="outline"
                                        >
                                            Jadi yang pertama melapor
                                        </ButtonLink>
                                    }
                                />
                            )}
                        </div>

                        <aside className="min-w-0 space-y-10">
                            <section aria-labelledby="rawan">
                                <h2
                                    id="rawan"
                                    className="font-mono text-[12px] tracking-wide text-mute uppercase"
                                >
                                    Paling sering bermasalah
                                </h2>
                                {stats.hotspots.length > 0 ? (
                                    <ol className="mt-3 border-t border-line">
                                        {stats.hotspots.map((cell, i) => {
                                            const active =
                                                selected?.lat === cell.lat &&
                                                selected?.lng === cell.lng;
                                            return (
                                                <li
                                                    key={`${cell.lat}:${cell.lng}`}
                                                >
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            setSelected(cell)
                                                        }
                                                        aria-pressed={active}
                                                        className={cn(
                                                            "grid w-full grid-cols-[1.75rem_minmax(0,1fr)_auto] items-baseline gap-x-3 border-b border-line py-3.5 text-left transition-[padding,background-color] duration-300 hover:pl-2 focus-visible:pl-2",
                                                            active &&
                                                                "bg-paper-2 pl-2 shadow-[inset_2px_0_0_var(--c-ink)] hover:pl-3",
                                                        )}
                                                    >
                                                        <span className="font-mono text-[12px] text-mute">
                                                            {String(
                                                                i + 1,
                                                            ).padStart(2, "0")}
                                                        </span>
                                                        <span className="min-w-0">
                                                            <span className="block truncate text-[15px] font-semibold">
                                                                {cell.label ??
                                                                    "Kawasan tanpa nama jalan"}
                                                            </span>
                                                            <span className="block truncate text-[13px] text-mute">
                                                                {cell.category ??
                                                                    "Beragam masalah"}{" "}
                                                                · {cell.open}{" "}
                                                                belum selesai
                                                            </span>
                                                        </span>
                                                        <span className="font-display text-[24px] leading-none font-semibold">
                                                            {cell.total}
                                                        </span>
                                                    </button>
                                                </li>
                                            );
                                        })}
                                    </ol>
                                ) : (
                                    <p className="mt-3 text-[15px] text-mute">
                                        Peringkat muncul setelah ada beberapa
                                        laporan.
                                    </p>
                                )}
                            </section>

                            <section aria-labelledby="kategori-peta">
                                <h2
                                    id="kategori-peta"
                                    className="font-mono text-[12px] tracking-wide text-mute uppercase"
                                >
                                    Menurut kategori
                                </h2>
                                <ul className="mt-3 border-t border-line">
                                    {(() => {
                                        const rows = stats.categories
                                            .filter(
                                                (category) =>
                                                    category.total > 0,
                                            )
                                            .sort((a, b) => b.total - a.total);
                                        const max = Math.max(
                                            1,
                                            ...rows.map(
                                                (category) => category.total,
                                            ),
                                        );

                                        return rows.map((category) => (
                                            <li
                                                key={category.id}
                                                className="border-b border-line py-3"
                                            >
                                                <div className="flex items-baseline justify-between gap-3 text-[15px]">
                                                    <span>{category.name}</span>
                                                    <span className="font-mono text-[13px] text-ink-2">
                                                        {formatNumber(
                                                            category.total,
                                                        )}
                                                    </span>
                                                </div>
                                                <div
                                                    aria-hidden
                                                    className="mt-2 h-1 bg-paper-3"
                                                >
                                                    <div
                                                        className="h-full bg-ink"
                                                        style={{
                                                            width: `${(category.total / max) * 100}%`,
                                                        }}
                                                    />
                                                </div>
                                            </li>
                                        ));
                                    })()}
                                </ul>
                            </section>
                        </aside>
                    </div>
                </Reveal>
            </main>

            <PublicFooter />
        </>
    );
}
