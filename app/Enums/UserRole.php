<?php

namespace App\Enums;

enum UserRole: string
{
    case Warga = 'warga';
    case Admin = 'admin';

    public function label(): string
    {
        return match ($this) {
            self::Warga => 'Warga',
            self::Admin => 'Admin kelurahan',
        };
    }
}
