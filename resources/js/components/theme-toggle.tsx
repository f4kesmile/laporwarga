import { useTheme, type ThemeChoice } from "@/lib/theme";
import { cn } from "@/lib/utils";
import { Monitor, Moon, Sun } from "lucide-react";

const OPTIONS: { value: ThemeChoice; label: string; icon: typeof Sun }[] = [
    { value: "light", label: "Terang", icon: Sun },
    { value: "dark", label: "Gelap", icon: Moon },
    { value: "system", label: "Sistem", icon: Monitor },
];

/** Pemilih tema tiga posisi. `compact` hanya menampilkan ikon. */
export function ThemeToggle({
    compact,
    className,
}: {
    compact?: boolean;
    className?: string;
}) {
    const { choice, setTheme } = useTheme();

    return (
        <div
            role="radiogroup"
            aria-label="Tema tampilan"
            className={cn(
                "inline-flex rounded-full bg-paper-2 p-0.5",
                className,
            )}
        >
            {OPTIONS.map(({ value, label, icon: Icon }) => {
                const active = choice === value;
                return (
                    <button
                        key={value}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        aria-label={label}
                        title={label}
                        onClick={() => setTheme(value)}
                        className={cn(
                            "inline-flex h-8 items-center gap-1.5 rounded-full text-[13px] font-semibold transition-colors",
                            compact ? "w-8 justify-center" : "px-3",
                            active
                                ? "bg-surface text-ink shadow-ticket"
                                : "text-mute hover:text-ink",
                        )}
                    >
                        <Icon className="size-4" />
                        {!compact && label}
                    </button>
                );
            })}
        </div>
    );
}
