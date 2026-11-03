<?php

namespace App\Models;

use App\Enums\AiStatus;
use App\Enums\LocationSource;
use App\Enums\ReportStatus;
use App\Enums\Urgency;
use App\Support\Geo;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Storage;

class Report extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id', 'region_id', 'category_id', 'title', 'content', 'location', 'latitude', 'longitude', 'location_source', 'photo',
        'urgency', 'priority_score', 'priority_breakdown', 'priority_scored_at', 'urgency_locked',
        'ai_summary', 'ai_status', 'ai_analyzed_at', 'status', 'resolved_at',
        'assigned_to', 'assigned_at', 'due_at', 'warned_at', 'escalated_at',
        'resolution_note', 'resolution_photo', 'citizen_confirmation', 'confirmed_at', 'reopened_count',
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
            'latitude' => 'float',
            'longitude' => 'float',
            'location_source' => LocationSource::class,
            'priority_score' => 'integer',
            'priority_breakdown' => 'array',
            'priority_scored_at' => 'datetime',
            'urgency_locked' => 'boolean',
            'assigned_at' => 'datetime',
            'due_at' => 'datetime',
            'warned_at' => 'datetime',
            'escalated_at' => 'datetime',
            'confirmed_at' => 'datetime',
            'reopened_count' => 'integer',
        ];
    }

    protected static function booted(): void
    {
        static::creating(function (Report $report) {
            $report->region_id ??= Region::current()->id;
        });

        static::created(function (Report $report) {
            $report->statusHistories()->create([
                'user_id' => $report->user_id,
                'from_status' => null,
                'to_status' => $report->status,
            ]);
        });

        static::deleted(function (Report $report) {
            $files = array_values(array_filter([$report->photo, $report->resolution_photo]));

            if ($files !== []) {
                Storage::disk(self::photoDisk())->delete($files);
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

    public function region(): BelongsTo
    {
        return $this->belongsTo(Region::class);
    }

    /** Petugas lapangan yang ditugaskan menangani laporan. */
    public function assignee(): BelongsTo
    {
        return $this->belongsTo(User::class, 'assigned_to');
    }

    /** Warga lain yang menekan "Saya juga mengalami". */
    public function supporters(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'report_supports')->withTimestamps();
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

    protected function resolutionPhotoUrl(): Attribute
    {
        return Attribute::get(fn () => $this->resolution_photo ? Storage::disk(self::photoDisk())->url($this->resolution_photo) : null);
    }

    public function hasCoordinates(): bool
    {
        return $this->latitude !== null && $this->longitude !== null;
    }

    /** Masih dalam antrean penanganan (belum selesai atau ditolak). */
    public function isOpen(): bool
    {
        return in_array($this->status, [ReportStatus::Menunggu, ReportStatus::Diproses], true);
    }

    public function isOverdue(): bool
    {
        return $this->isOpen() && $this->due_at !== null && $this->due_at->isPast();
    }

    /** Petugas sudah melapor selesai dan menunggu jawaban warga. */
    public function awaitingConfirmation(): bool
    {
        return $this->status === ReportStatus::Selesai && $this->resolved_at !== null && $this->citizen_confirmation === null;
    }

    /** Tugaskan ke petugas lapangan. Status menjadi "Diproses" dan jam SLA mulai berjalan. */
    public function assignTo(User $assignee, ?User $actor = null): void
    {
        $this->forceFill([
            'assigned_to' => $assignee->id,
            'assigned_at' => now(),
            'due_at' => $this->newDueAt(),
            'warned_at' => null,
            'escalated_at' => null,
        ])->save();

        $this->transitionTo(ReportStatus::Diproses, $actor);
    }

    /** Petugas melapor selesai beserta bukti penanganan. */
    public function markHandled(string $note, ?string $photoPath, User $actor): void
    {
        $this->forceFill([
            'resolution_note' => $note,
            'resolution_photo' => $photoPath ?? $this->resolution_photo,
            'citizen_confirmation' => null,
            'confirmed_at' => null,
        ])->save();

        $this->transitionTo(ReportStatus::Selesai, $actor);
    }

    /** Jawaban warga atas penanganan: "beres" menutup laporan, "belum" membukanya kembali. */
    public function confirmByCitizen(bool $resolved, User $actor, ?string $comment = null): void
    {
        if ($resolved) {
            $this->forceFill(['citizen_confirmation' => 'beres', 'confirmed_at' => now()])->save();

            return;
        }

        $this->forceFill([
            'citizen_confirmation' => null,
            'confirmed_at' => null,
            'reopened_count' => $this->reopened_count + 1,
            'due_at' => $this->newDueAt(),
            'warned_at' => null,
            'escalated_at' => null,
        ])->save();

        $this->transitionTo(ReportStatus::Diproses, $actor);

        $this->responses()->create([
            'user_id' => $actor->id,
            'message' => 'Warga menyatakan masalah belum beres.'.($comment ? " {$comment}" : ''),
        ]);
    }

    /** Hitung ulang batas waktu bila urgensi berubah selama laporan masih ditangani. */
    public function syncDueAt(): void
    {
        if ($this->assigned_at !== null && $this->isOpen()) {
            $this->forceFill([
                'due_at' => $this->assigned_at->copy()->addHours(Region::current()->slaHours($this->urgency ?? Urgency::Sedang)),
            ])->save();
        }
    }

    private function newDueAt(): Carbon
    {
        return now()->addHours(Region::current()->slaHours($this->urgency ?? Urgency::Sedang));
    }

    /**
     * Laporan terbuka lain di sekitar titik (kategori sama bila diberikan), terdekat lebih dulu.
     * Atribut "distance" (meter) ditambahkan ke setiap hasil.
     *
     * @return Collection<int, Report>
     */
    public static function nearby(float $lat, float $lng, float $meters = 150, ?int $categoryId = null, ?int $exceptId = null, int $days = 14): Collection
    {
        $box = Geo::box($lat, $lng, $meters);

        return static::query()
            ->whereBetween('latitude', [$box['minLat'], $box['maxLat']])
            ->whereBetween('longitude', [$box['minLng'], $box['maxLng']])
            ->open()
            ->where('created_at', '>=', now()->subDays($days))
            ->when($categoryId, fn (Builder $query, int $id) => $query->where('category_id', $id))
            ->when($exceptId, fn (Builder $query, int $id) => $query->whereKeyNot($id))
            ->withCount('supporters')
            ->get()
            ->each(function (Report $report) use ($lat, $lng) {
                // Atribut bantu (bukan kolom): ditandai "tidak berubah" agar tidak ikut tersimpan
                $report->setAttribute('distance', Geo::distance($lat, $lng, $report->latitude, $report->longitude));
                $report->syncOriginalAttribute('distance');
            })
            ->filter(fn (Report $report) => $report->distance <= $meters)
            ->sortBy('distance')
            ->values();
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
            ->when($filters['ai_status'] ?? null, fn (Builder $query, $aiStatus) => $query->where('ai_status', $aiStatus))
            ->when($filters['assignee'] ?? null, fn (Builder $query, $id) => $query->where('assigned_to', $id))
            ->when($filters['overdue'] ?? null, fn (Builder $query) => $query->open()->whereNotNull('due_at')->where('due_at', '<', now()));
    }

    /**
     * Urutan papan panggilan: skor prioritas tertinggi dulu. Laporan yang belum punya skor dihitung
     * dari urgensinya; yang belum dianalisis ditaruh paling bawah. SQL standar: MySQL, PostgreSQL, SQLite.
     */
    public function scopeOrderByPriority(Builder $query): Builder
    {
        return $query->orderByRaw(
            "COALESCE(priority_score, CASE urgency WHEN 'tinggi' THEN 80 WHEN 'sedang' THEN 50 WHEN 'rendah' THEN 20 ELSE -1 END) DESC"
        );
    }

    /**
     * Urutan daftar yang dipilih pengguna (kolom tabel). Kunci di luar daftar putih jatuh ke urutan prioritas.
     * Urgensi diurutkan menurut bobot (tinggi > sedang > rendah), bukan abjad.
     */
    public function scopeSortedBy(Builder $query, ?string $key, string $direction = 'desc'): Builder
    {
        $direction = $direction === 'asc' ? 'asc' : 'desc';

        return match ($key) {
            'tanggal' => $query->orderBy('created_at', $direction),
            'judul' => $query->orderBy('title', $direction)->orderByDesc('created_at'),
            'status' => $query->orderBy('status', $direction)->orderByDesc('created_at'),
            'urgensi' => $query->orderByRaw("CASE urgency WHEN 'tinggi' THEN 3 WHEN 'sedang' THEN 2 WHEN 'rendah' THEN 1 ELSE 0 END {$direction}")->orderByDesc('created_at'),
            default => $query->orderByPriority()->latest(),
        };
    }

    /** Masih dalam antrean: menunggu atau diproses. */
    public function scopeOpen(Builder $query): Builder
    {
        return $query->whereIn('status', [ReportStatus::Menunggu, ReportStatus::Diproses]);
    }
}
