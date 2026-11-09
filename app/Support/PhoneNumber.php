<?php

namespace App\Support;

/** Merapikan nomor HP yang diketik warga: spasi, tanda hubung, titik, dan kurung dibuang. */
class PhoneNumber
{
    /** "0812-3456 7890" menjadi "081234567890"; "+62 812 3456 7890" menjadi "+6281234567890"; kosong menjadi null. */
    public static function normalize(mixed $value): ?string
    {
        if (! is_string($value)) {
            return null;
        }

        $value = trim($value);
        $plus = str_starts_with($value, '+') ? '+' : '';
        $digits = preg_replace('/\D+/', '', $value) ?? '';

        return $digits === '' ? null : $plus.$digits;
    }
}
