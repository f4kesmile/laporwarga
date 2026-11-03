<?php

namespace App\Models;

use App\Enums\FacilityType;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Facility extends Model
{
    protected $fillable = ['region_id', 'name', 'type', 'latitude', 'longitude', 'source', 'osm_id'];

    protected function casts(): array
    {
        return [
            'type' => FacilityType::class,
            'latitude' => 'float',
            'longitude' => 'float',
        ];
    }

    public function region(): BelongsTo
    {
        return $this->belongsTo(Region::class);
    }
}
