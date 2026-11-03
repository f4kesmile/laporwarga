<?php

namespace App\Enums;

enum UserRole: string
{
    case Warga = 'warga';
    case Petugas = 'petugas';
    case Lurah = 'lurah';
    case Admin = 'admin';

    public function label(): string
    {
        return match ($this) {
            self::Warga => 'Warga',
            self::Petugas => 'Petugas lapangan',
            self::Lurah => 'Lurah / pimpinan',
            self::Admin => 'Admin',
        };
    }

    /** Peran yang bekerja di sisi kelurahan (bukan pelapor). */
    public function isStaff(): bool
    {
        return $this !== self::Warga;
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
