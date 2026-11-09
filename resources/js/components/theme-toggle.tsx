import { useTheme, type ThemeChoice } from "@/lib/theme";
import { cn } from "@/lib/utils";
import { Monitor, Moon, Sun } from "@phosphor-icons/react";

const OPTIONS: { value: ThemeChoice; label: string; icon: typeof Sun }[] = [
    { value: "light", label: "Terang", icon: Sun },
    { value: "dark", label: "Gelap", icon: Moon },
    { value: "system", label: "Sistem", icon: Monitor },
];

/**
 * Pemilih tema dari radio asli (panah keyboard dan pembaca layar bekerja bawaan browser).
 * `compact` hanya ikon; `fill` membagi lebar kontainer jadi tiga bagian sama besar
 * (dipakai di panel menu HP supaya tidak pernah melebihi kontainernya).
 */
export function ThemeToggle({ compact, fill, className }: { compact?: boolean; fill?: boolean; className?: string }) {
    const { choice, setTheme } = useTheme();

    return (
        <div role="radiogroup" aria-label="Tema tampilan" className={cn("rounded-full bg-paper-2 p-1", fill ? "grid w-full min-w-0 grid-cols-3" : "inline-flex", className)}>
            {OPTIONS.map(({ value, label, icon: Icon }) => {
                const active = choice === value;

                return (
                    <label
                        key={value}
                        title={label}
                        className={cn(
                            "flex cursor-pointer items-center justify-center gap-1.5 rounded-full text-[13px] font-semibold transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-azure",
                            fill ? "min-h-11 min-w-0 px-1" : compact ? "size-10" : "h-10 px-3",
                            active ? "bg-surface text-ink shadow-ticket" : "text-mute hover:text-ink",
                        )}
                    >
                        <input type="radio" name="tema" value={value} checked={active} onChange={(event) => {
                            // Lingkaran perubahan tema melebar dari tombol yang ditekan
                            const box = event.currentTarget.parentElement?.getBoundingClientRect();
                            setTheme(value, box ? { x: box.left + box.width / 2, y: box.top + box.height / 2 } : undefined);
                        }} aria-label={label} className="sr-only" />
                        <Icon aria-hidden className="size-4 shrink-0" />
                        {!compact && <span className="truncate">{label}</span>}
                    </label>
                );
            })}
        </div>
    );
}
