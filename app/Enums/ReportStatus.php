<?php

namespace App\Enums;

/**
 * Status tindak lanjut laporan oleh petugas kelurahan.
 */
enum ReportStatus: string
{
    case Menunggu = 'menunggu';
    case Diproses = 'diproses';
    case Selesai = 'selesai';
    case Ditolak = 'ditolak';

    public function label(): string
    {
        return match ($this) {
            self::Menunggu => 'Menunggu',
            self::Diproses => 'Diproses',
            self::Selesai => 'Selesai',
            self::Ditolak => 'Ditolak',
        };
    }

    public function description(): string
    {
        return match ($this) {
            self::Menunggu => 'Laporan diterima dan menunggu ditinjau petugas.',
            self::Diproses => 'Petugas sedang menindaklanjuti laporan.',
            self::Selesai => 'Masalah sudah ditangani.',
            self::Ditolak => 'Laporan tidak dapat ditindaklanjuti.',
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
