<?php

namespace App\Enums;

/**
 * Tingkat urgensi laporan hasil analisis AI.
 */
enum Urgency: string
{
    case Tinggi = 'tinggi';
    case Sedang = 'sedang';
    case Rendah = 'rendah';

    public function label(): string
    {
        return match ($this) {
            self::Tinggi => 'Tinggi',
            self::Sedang => 'Sedang',
            self::Rendah => 'Rendah',
        };
    }

    /** Urutan sortir: makin kecil makin mendesak. */
    public function rank(): int
    {
        return match ($this) {
            self::Tinggi => 1,
            self::Sedang => 2,
            self::Rendah => 3,
        };
    }

    /**
     * @return array<int, array{value: string, label: string}>
     */
    public static function options(): array
    {
        return array_map(
            fn (self $case) => ['value' => $case->value, 'label' => $case->label()],
            self::cases(),
        );
    }
}
