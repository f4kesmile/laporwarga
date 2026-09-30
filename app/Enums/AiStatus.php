<?php

namespace App\Enums;

/**
 * Status proses klasifikasi AI pada sebuah laporan.
 */
enum AiStatus: string
{
    case Pending = 'pending';
    case Done = 'done';
    case Failed = 'failed';

    public function label(): string
    {
        return match ($this) {
            self::Pending => 'Sedang dianalisis',
            self::Done => 'Berhasil',
            self::Failed => 'Belum dianalisis',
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
