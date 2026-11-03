<?php

namespace App\Enums;

/**
 * Jenis titik penting di sekitar laporan. Bobot dipakai skor prioritas:
 * masalah di dekat sekolah atau puskesmas lebih mendesak daripada di jalan sepi.
 */
enum FacilityType: string
{
    case Sekolah = 'sekolah';
    case Kesehatan = 'kesehatan';
    case Pasar = 'pasar';
    case Ibadah = 'ibadah';
    case Kantor = 'kantor';
    case Lainnya = 'lainnya';

    public function label(): string
    {
        return match ($this) {
            self::Sekolah => 'Sekolah',
            self::Kesehatan => 'Fasilitas kesehatan',
            self::Pasar => 'Pasar',
            self::Ibadah => 'Tempat ibadah',
            self::Kantor => 'Kantor pelayanan',
            self::Lainnya => 'Lainnya',
        };
    }

    /** Poin tambahan (0-10) pada skor prioritas. */
    public function weight(): int
    {
        return match ($this) {
            self::Sekolah, self::Kesehatan => 10,
            self::Pasar => 7,
            self::Ibadah, self::Kantor => 6,
            self::Lainnya => 4,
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
