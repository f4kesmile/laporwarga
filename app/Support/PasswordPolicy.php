<?php

namespace App\Support;

use Illuminate\Support\Facades\App;
use Illuminate\Validation\Rules\Password;

/**
 * Satu-satunya sumber aturan password. Dipakai validasi (Password::defaults) dan
 * dikirim ke halaman React agar daftar syarat di layar selalu sama dengan aturan di server.
 */
class PasswordPolicy
{
    public const MIN_LENGTH = 8;

    public static function rule(): Password
    {
        $rule = Password::min(self::MIN_LENGTH)->mixedCase()->numbers();

        // Pengecekan "pernah bocor" memanggil layanan online, jadi hanya di production
        return self::checksLeaks() ? $rule->uncompromised() : $rule;
    }

    /**
     * @return array{min: int, mixedCase: bool, numbers: bool, uncompromised: bool}
     */
    public static function toArray(): array
    {
        return [
            'min' => self::MIN_LENGTH,
            'mixedCase' => true,
            'numbers' => true,
            'uncompromised' => self::checksLeaks(),
        ];
    }

    private static function checksLeaks(): bool
    {
        return App::isProduction();
    }
}
