<?php

namespace App\Models;

use App\Enums\Urgency;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Str;

/**
 * Wilayah layanan: satu kelurahan atau desa. Saat ini satu instalasi melayani satu wilayah aktif
 * (Region::current()). Kolom region_id di users, laporan, dan fasilitas memungkinkan kelak satu sistem
 * melayani banyak desa: cukup mengganti cara Region::resolve() memilih wilayah (subdomain atau akun).
 */
class Region extends Model
{
    public const CONTAINER_KEY = 'region.current';

    protected $fillable = [
        'name', 'slug', 'type', 'district', 'city', 'province',
        'latitude', 'longitude', 'zoom',
        'sla_tinggi_hours', 'sla_sedang_hours', 'sla_rendah_hours', 'is_active',
    ];

    protected function casts(): array
    {
        return [
            'latitude' => 'float',
            'longitude' => 'float',
            'zoom' => 'integer',
            'sla_tinggi_hours' => 'integer',
            'sla_sedang_hours' => 'integer',
            'sla_rendah_hours' => 'integer',
            'is_active' => 'boolean',
        ];
    }

    protected static function booted(): void
    {
        static::saving(function (Region $region) {
            if (blank($region->slug)) {
                $region->slug = Str::slug($region->name);
            }
        });

        static::saved(fn () => app()->forgetInstance(self::CONTAINER_KEY));
    }

    /** Wilayah yang sedang dilayani (sekali per request). */
    public static function current(): self
    {
        return app(self::CONTAINER_KEY);
    }

    /** Memilih wilayah aktif. Titik penyesuaian bila kelak satu sistem melayani banyak desa. */
    public static function resolve(): self
    {
        return static::query()->where('is_active', true)->orderBy('id')->first()
            ?? static::create(static::defaults());
    }

    /**
     * Nilai wilayah bawaan dari config/region.php (diisi lewat REGION_* di .env).
     *
     * @return array<string, mixed>
     */
    public static function defaults(): array
    {
        $config = config('region');

        return [
            'name' => $config['name'],
            'slug' => Str::slug($config['name']),
            'type' => $config['type'],
            'district' => $config['district'],
            'city' => $config['city'],
            'province' => $config['province'],
            'latitude' => $config['latitude'],
            'longitude' => $config['longitude'],
            'zoom' => $config['zoom'],
            'sla_tinggi_hours' => $config['sla']['tinggi'],
            'sla_sedang_hours' => $config['sla']['sedang'],
            'sla_rendah_hours' => $config['sla']['rendah'],
        ];
    }

    public function facilities(): HasMany
    {
        return $this->hasMany(Facility::class);
    }

    /** Batas waktu penanganan (jam) menurut urgensi. */
    public function slaHours(Urgency $urgency): int
    {
        return match ($urgency) {
            Urgency::Tinggi => $this->sla_tinggi_hours,
            Urgency::Sedang => $this->sla_sedang_hours,
            Urgency::Rendah => $this->sla_rendah_hours,
        };
    }

    /** "kelurahan" atau "desa", untuk kalimat di antarmuka. */
    public function typeLabel(): string
    {
        return $this->type === 'desa' ? 'desa' : 'kelurahan';
    }

    /**
     * @return array<string, mixed>
     */
    public function toPublicArray(): array
    {
        return [
            'name' => $this->name,
            'type' => $this->type,
            'district' => $this->district,
            'city' => $this->city,
            'province' => $this->province,
            'latitude' => $this->latitude,
            'longitude' => $this->longitude,
            'zoom' => $this->zoom,
            'sla' => [
                'tinggi' => $this->sla_tinggi_hours,
                'sedang' => $this->sla_sedang_hours,
                'rendah' => $this->sla_rendah_hours,
            ],
        ];
    }
}
