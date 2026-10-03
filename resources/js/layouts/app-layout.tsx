import { NotificationMenu, UserMenu } from "@/components/menus";
import { PageTransition, StatusBanners } from "@/components/shell";
import { Wordmark } from "@/components/ui/misc";
import { cn } from "@/lib/utils";
import type { SharedData } from "@/types";
import { Link, usePage } from "@inertiajs/react";
import { Bell, Plus, Ticket } from "lucide-react";
import type { ReactNode } from "react";

/** Layout warga: bilah atas berkaca akrilik; di HP, tab bar dengan tombol "Buat" di tengah. */
export default function AppLayout({ children }: { children: ReactNode }) {
    const { notifications } = usePage<SharedData>().props;
    const isActive = (name: string) => route().current(name);

    // Tiga tab supaya "Buat" benar-benar di tengah; Profil ada di avatar pojok kanan atas.
    const nav = [
        {
            name: "reports.index",
            match: "reports.index",
            label: "Karcis saya",
            icon: Ticket,
        },
        {
            name: "reports.create",
            match: "reports.create",
            label: "Buat laporan",
            icon: Plus,
        },
        {
            name: "notifications.index",
            match: "notifications.*",
            label: "Notifikasi",
            icon: Bell,
        },
    ];

    return (
        <div className="min-h-dvh">
            <StatusBanners />

            <header className="glass sticky top-0 z-40 border-b border-line">
                <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-6 px-4 sm:px-6">
                    <Link
                        href={route("home")}
                        aria-label="LaporWarga - halaman depan"
                    >
                        <Wordmark />
                    </Link>

                    <nav
                        aria-label="Navigasi utama"
                        className="hidden items-center gap-1 md:flex"
                    >
                        {nav
                            .filter((item) => item.name !== "reports.create")
                            .map((item) => (
                                <Link
                                    key={item.name}
                                    href={route(item.name)}
                                    prefetch
                                    className={cn(
                                        "rounded-lg px-3.5 py-2 text-[15px] font-semibold transition-colors",
                                        isActive(item.match)
                                            ? "text-ink"
                                            : "text-mute hover:text-ink",
                                    )}
                                    aria-current={
                                        isActive(item.match)
                                            ? "page"
                                            : undefined
                                    }
                                >
                                    {item.label}
                                </Link>
                            ))}
                    </nav>

                    <div className="flex items-center gap-2">
                        <Link
                            href={route("reports.create")}
                            className="hidden h-10 items-center gap-1.5 rounded-xl px-4 text-[15px] font-semibold text-ink ring-1 ring-line-strong hover:ring-ink/40 md:inline-flex"
                        >
                            <Plus className="size-4" /> Buat laporan
                        </Link>
                        <div className="hidden md:block">
                            <NotificationMenu />
                        </div>
                        <UserMenu />
                    </div>
                </div>
            </header>

            <main className="mx-auto max-w-5xl px-4 pt-6 pb-32 sm:px-6 md:pt-10 md:pb-20">
                <PageTransition>{children}</PageTransition>
            </main>

            {/* Tab bar HP */}
            <nav
                aria-label="Navigasi bawah"
                className="glass fixed inset-x-0 bottom-0 z-40 border-t border-line pb-[env(safe-area-inset-bottom)] md:hidden"
            >
                <div className="mx-auto grid h-[68px] max-w-md grid-cols-3">
                    {nav.map((item) => {
                        const active = isActive(item.match);
                        const Icon = item.icon;
                        const badge =
                            item.name === "notifications.index"
                                ? (notifications?.unread ?? 0)
                                : 0;
                        const isCreate = item.name === "reports.create";

                        return (
                            <Link
                                key={item.name}
                                href={route(item.name)}
                                aria-current={active ? "page" : undefined}
                                className={cn(
                                    "relative flex flex-col items-center justify-center gap-1 text-[12px] font-semibold",
                                    isCreate
                                        ? "text-accent-text"
                                        : active
                                          ? "text-ink"
                                          : "text-mute",
                                )}
                            >
                                {isCreate ? (
                                    <span className="grid h-9 w-16 place-items-center rounded-2xl bg-accent text-accent-ink shadow-[0_2px_6px_-2px_rgb(91_50_224/0.45)]">
                                        <Icon
                                            className="size-[22px]"
                                            strokeWidth={2.4}
                                        />
                                    </span>
                                ) : (
                                    <Icon
                                        className="size-[22px]"
                                        strokeWidth={active ? 2.4 : 1.8}
                                    />
                                )}
                                {item.label}
                                {badge > 0 && (
                                    <span className="absolute top-1.5 left-[calc(50%+6px)] grid h-[18px] min-w-[18px] place-items-center rounded-full bg-ink px-1 font-mono text-[12px] font-bold text-paper">
                                        {badge > 9 ? "9+" : badge}
                                    </span>
                                )}
                            </Link>
                        );
                    })}
                </div>
            </nav>
        </div>
    );
}
