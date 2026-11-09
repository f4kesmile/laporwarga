import { NotificationMenu, UserMenu } from "@/components/menus";
import { PageTransition, StatusBanners } from "@/components/shell";
import { Wordmark } from "@/components/ui/misc";
import { cn } from "@/lib/utils";
import type { SharedData } from "@/types";
import { Link, usePage } from "@inertiajs/react";
import { Bell, MapTrifold, Plus, Ticket, User } from "@phosphor-icons/react";
import { motion } from "motion/react";
import type { ReactNode } from "react";

/**
 * Layout warga: bilah atas bersih dan, di HP, navigasi bawah berbentuk kapsul melayang
 * dengan penanda aktif yang bergeser halus. "Buat laporan" berada di tengah.
 */
export default function AppLayout({ children }: { children: ReactNode }) {
    const { notifications, region } = usePage<SharedData>().props;
    const isActive = (name: string) => route().current(name);
    const wizard = Boolean(route().current('reports.create') || route().current('reports.edit'));

    const links = [
        { name: "reports.index", match: "reports.index", label: "Laporan saya" },
        { name: "map", match: "map", label: "Peta laporan" },
        { name: "notifications.index", match: "notifications.*", label: "Notifikasi" },
    ];

    // Lima slot berimbang: "Buat" tepat di tengah, dua tujuan di kiri dan dua di kanan
    const dock = [
        { name: "reports.index", match: "reports.index", label: "Laporan", icon: Ticket },
        { name: "map", match: "map", label: "Peta", icon: MapTrifold },
        { name: "reports.create", match: "reports.create", label: "Buat", icon: Plus, primary: true },
        { name: "notifications.index", match: "notifications.*", label: "Kabar", icon: Bell },
        { name: "profile.edit", match: "profile.*", label: "Akun", icon: User },
    ];

    return (
        <div className="min-h-dvh">
            <a href="#konten" className="skip-link">
                Lewati ke konten utama
            </a>
            <StatusBanners />

            <header className="sticky top-0 z-40 border-b border-line bg-paper">
                <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-6 px-4 sm:px-6">
                    <Link
                        href={route("home")}
                        aria-label={`Lapor Warga ${region.name}, beranda`}
                        className="min-w-0"
                    >
                        <Wordmark region={region.name} />
                    </Link>

                    <nav
                        aria-label="Navigasi utama"
                        className="hidden items-center gap-1 md:flex"
                    >
                        {links.map((item) => (
                            <Link
                                key={item.name}
                                href={route(item.name)}
                                prefetch
                                className={cn(
                                    "relative px-4 py-2 text-[15px] font-medium transition-colors after:absolute after:inset-x-4 after:bottom-0.5 after:h-px after:origin-left after:scale-x-0 after:bg-ink after:transition-transform after:duration-300",
                                    isActive(item.match)
                                        ? "text-ink after:scale-x-100"
                                        : "text-mute hover:text-ink hover:after:scale-x-100",
                                )}
                                aria-current={
                                    isActive(item.match) ? "page" : undefined
                                }
                            >
                                {item.label}
                                {item.name === "notifications.index" &&
                                    (notifications?.unread ?? 0) > 0 && (
                                        <span className="ml-2 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-coral px-1 font-sans text-[12px] leading-none font-bold text-white dark:text-black tabular-nums">
                                            {notifications!.unread > 9
                                                ? "9+"
                                                : notifications!.unread}
                                        </span>
                                    )}
                            </Link>
                        ))}
                    </nav>

                    <div className="flex items-center gap-2">
                        <Link
                            href={route("reports.create")}
                            className="hidden h-10 items-center gap-1.5 rounded-full bg-accent px-5 text-[15px] font-semibold text-accent-ink transition-transform hover:bg-accent-hover active:scale-[0.97] md:inline-flex"
                        >
                            <Plus weight="bold" className="size-4" /> Buat
                            laporan
                        </Link>
                        <div className="hidden md:block">
                            <NotificationMenu />
                        </div>
                        <UserMenu />
                    </div>
                </div>
            </header>

            <main
                id="konten"
                className={cn("mx-auto max-w-6xl px-4 pt-8 sm:px-6 md:pt-12 md:pb-24", wizard ? "pb-32" : "pb-28")}
            >
                <PageTransition>{children}</PageTransition>
            </main>

            {/* Navigasi bawah HP: bilah menempel penuh di dasar layar (tidak melayang), lima slot sama lebar.
                Saat mengisi laporan bilah ini disembunyikan agar tidak bertabrakan dengan tombol langkah. */}
            {!wizard && (
                <nav aria-label="Navigasi bawah" className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] md:hidden">
                    <ul className="mx-auto grid max-w-md grid-cols-5 items-stretch">
                        {dock.map((item) => {
                            const active = isActive(item.match);
                            const Icon = item.icon;
                            const badge = item.name === "notifications.index" ? (notifications?.unread ?? 0) : 0;

                            return (
                                <li key={item.name} className="flex">
                                    <Link
                                        href={route(item.name)}
                                        aria-current={active ? "page" : undefined}
                                        aria-label={badge > 0 ? `${item.label}, ${badge} belum dibaca` : item.label}
                                        className={cn(
                                            "relative flex min-h-16 w-full flex-col items-center justify-center gap-1 text-[12px] font-semibold transition-colors",
                                            active || item.primary ? "text-ink" : "text-mute",
                                        )}
                                    >
                                        {active && !item.primary && (
                                            <motion.span
                                                layoutId="dock-limelight"
                                                className="absolute top-0 h-[3px] w-10 rounded-b-full bg-ink"
                                                transition={{ type: "spring", stiffness: 420, damping: 34 }}
                                            />
                                        )}

                                        {item.primary ? (
                                            <span className="grid h-9 w-14 place-items-center rounded-full bg-accent text-accent-ink">
                                                <Icon aria-hidden weight="bold" className="size-5" />
                                            </span>
                                        ) : (
                                            <span className="relative">
                                                <Icon aria-hidden weight={active ? "fill" : "regular"} className="size-6" />
                                                {badge > 0 && (
                                                    <span className="absolute -top-1 -right-2 inline-flex size-4 items-center justify-center rounded-full bg-coral font-sans text-[10px] leading-none font-bold text-white tabular-nums dark:text-black">
                                                        {badge > 9 ? "9+" : badge}
                                                    </span>
                                                )}
                                            </span>
                                        )}
                                        <span>{item.label}</span>
                                    </Link>
                                </li>
                            );
                        })}
                    </ul>
                </nav>
            )}
        </div>
    );
}
