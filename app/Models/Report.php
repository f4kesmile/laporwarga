<?php

namespace App\Models;

use App\Enums\AiStatus;
use App\Enums\ReportStatus;
use App\Enums\Urgency;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Facades\Storage;

class Report extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id', 'category_id', 'title', 'content', 'location', 'photo',
        'urgency', 'ai_summary', 'ai_status', 'ai_analyzed_at', 'status', 'resolved_at',
    ];

    protected $attributes = [
        'status' => 'menunggu',
        'ai_status' => 'pending',
    ];

    protected function casts(): array
    {
        return [
            'status' => ReportStatus::class,
            'urgency' => Urgency::class,
            'ai_status' => AiStatus::class,
            'ai_analyzed_at' => 'datetime',
            'resolved_at' => 'datetime',
        ];
    }

    protected static function booted(): void
    {
        static::created(function (Report $report) {
            $report->statusHistories()->create([
                'user_id' => $report->user_id,
                'from_status' => null,
                'to_status' => $report->status,
            ]);
        });

        static::deleted(function (Report $report) {
            if ($report->photo) {
                Storage::disk(self::photoDisk())->delete($report->photo);
            }
        });
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    public function responses(): HasMany
    {
        return $this->hasMany(ReportResponse::class)->latest();
    }

    public function statusHistories(): HasMany
    {
        return $this->hasMany(ReportStatusHistory::class)->oldest()->orderBy('id');
    }

    /** Nomor karcis, contoh: LW-0013. */
    public function ticketNumber(): string
    {
        return 'LW-'.str_pad((string) $this->id, 4, '0', STR_PAD_LEFT);
    }

    /** Warga hanya boleh mengedit/menghapus laporan yang belum diproses. */
    public function isEditable(): bool
    {
        return $this->status === ReportStatus::Menunggu;
    }

    /**
     * Ubah status dan catat riwayatnya. Mengembalikan false jika status tidak berubah.
     */
    public function transitionTo(ReportStatus $status, ?User $actor = null): bool
    {
        $from = $this->status;

        if ($from === $status) {
            return false;
        }

        $this->forceFill([
            'status' => $status,
            'resolved_at' => $status === ReportStatus::Selesai ? now() : null,
        ])->save();

        $this->statusHistories()->create([
            'user_id' => $actor?->id,
            'from_status' => $from,
            'to_status' => $status,
        ]);

        return true;
    }

    public static function photoDisk(): string
    {
        return config('filesystems.media');
    }

    protected function photoUrl(): Attribute
    {
        return Attribute::get(fn () => $this->photo ? Storage::disk(self::photoDisk())->url($this->photo) : null);
    }

    /**
     * Filter dari query string: search, category, status, urgency, ai_status.
     *
     * @param  array<string, mixed>  $filters
     */
    public function scopeFilter(Builder $query, array $filters): Builder
    {
        return $query
            ->when($filters['search'] ?? null, function (Builder $query, string $search) {
                $query->where(function (Builder $query) use ($search) {
                    $query->whereLike('title', "%{$search}%")
                        ->orWhereLike('location', "%{$search}%")
                        ->orWhereHas('user', fn (Builder $user) => $user->whereLike('name', "%{$search}%"));
                });
            })
            ->when($filters['category'] ?? null, fn (Builder $query, $id) => $query->where('category_id', $id))
            ->when($filters['status'] ?? null, fn (Builder $query, $status) => $query->where('status', $status))
            ->when($filters['urgency'] ?? null, fn (Builder $query, $urgency) => $query->where('urgency', $urgency))
            ->when($filters['ai_status'] ?? null, fn (Builder $query, $aiStatus) => $query->where('ai_status', $aiStatus));
    }

    /** Urutkan tinggi -> sedang -> rendah -> belum dianalisis. SQL standar: MySQL, PostgreSQL, SQLite. */
    public function scopeOrderByUrgency(Builder $query): Builder
    {
        return $query->orderByRaw(
            "CASE urgency WHEN 'tinggi' THEN 1 WHEN 'sedang' THEN 2 WHEN 'rendah' THEN 3 ELSE 4 END"
        );
    }
}
