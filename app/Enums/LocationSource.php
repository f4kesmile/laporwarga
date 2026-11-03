<?php

namespace App\Enums;

/** Cara koordinat laporan didapat. */
enum LocationSource: string
{
    case Gps = 'gps';
    case Pin = 'pin';
    case Exif = 'exif';
    case Teks = 'teks';

    public function label(): string
    {
        return match ($this) {
            self::Gps => 'GPS perangkat',
            self::Pin => 'Pin di peta',
            self::Exif => 'Lokasi foto',
            self::Teks => 'Alamat tertulis',
        };
    }
}
