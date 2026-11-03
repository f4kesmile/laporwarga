<?php

namespace App\Models;

use App\Enums\UserRole;
use Illuminate\Auth\Notifications\VerifyEmail;
use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Fortify\Contracts\PasskeyUser;
use Laravel\Fortify\PasskeyAuthenticatable;
use Laravel\Fortify\TwoFactorAuthenticatable;
use NotificationChannels\WebPush\HasPushSubscriptions;
use Throwable;

class User extends Authenticatable implements MustVerifyEmail, PasskeyUser
{
    use HasFactory, HasPushSubscriptions, Notifiable, PasskeyAuthenticatable, TwoFactorAuthenticatable;

    protected $fillable = ['name', 'email', 'password', 'role', 'region_id', 'phone', 'google_id', 'avatar'];

    protected $hidden = [
        'password',
        'remember_token',
        'two_factor_secret',
        'two_factor_recovery_codes',
        'google_id',
    ];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'two_factor_confirmed_at' => 'datetime',
            'password' => 'hashed',
            'password_is_random' => 'boolean',
            'role' => UserRole::class,
        ];
    }

    /**
     * Gagal mengirim email (SMTP salah atau diblokir hosting) tidak boleh menggagalkan pendaftaran:
     * error dicatat ke log dan halaman verifikasi memberi tahu pengguna agar mencoba kirim ulang.
     */
    public function sendEmailVerificationNotification(): void
    {
        try {
            $this->notify(new VerifyEmail);
        } catch (Throwable $e) {
            report($e);
            session()->now('mail_failed', true);
        }
    }

    protected static function booted(): void
    {
        // Setiap kali password diganti (reset, ganti, atau oleh admin) berarti pemiliknya sudah
        // punya password sendiri. Kode yang sengaja mengisi password acak mengatur penanda ini bersamaan.
        static::saving(function (User $user) {
            if ($user->isDirty('password') && ! $user->isDirty('password_is_random')) {
                $user->password_is_random = false;
            }
        });

        static::creating(function (User $user) {
            $user->region_id ??= Region::current()->id;
        });
    }

    public function hasGoogleLinked(): bool
    {
        return $this->google_id !== null;
    }

    /** Google hanya boleh diputuskan bila masih ada cara lain untuk masuk. */
    public function canUnlinkGoogle(): bool
    {
        return ! $this->password_is_random || $this->passkeys()->exists();
    }

    /** Admin: mengelola semua data, penugasan, dan pengaturan wilayah. */
    public function isAdmin(): bool
    {
        return $this->role === UserRole::Admin;
    }

    public function isLurah(): bool
    {
        return $this->role === UserRole::Lurah;
    }

    public function isPetugas(): bool
    {
        return $this->role === UserRole::Petugas;
    }

    /** Bekerja di sisi kelurahan (admin, lurah, atau petugas lapangan), bukan pelapor. */
    public function isStaff(): bool
    {
        return $this->role->isStaff();
    }

    /** Boleh melihat papan, peta, dan semua laporan (admin dan lurah). */
    public function canOverview(): bool
    {
        return $this->isAdmin() || $this->isLurah();
    }

    /** Nama rute halaman kerja staf: petugas ke daftar tugas, admin dan lurah ke daftar laporan. */
    public function staffHome(): string
    {
        return $this->isPetugas() ? 'tasks.index' : 'admin.reports.index';
    }

    public function region(): BelongsTo
    {
        return $this->belongsTo(Region::class);
    }

    /** Laporan warga lain yang didukung lewat "Saya juga mengalami". */
    public function supportedReports(): BelongsToMany
    {
        return $this->belongsToMany(Report::class, 'report_supports')->withTimestamps();
    }

    /** Laporan yang ditugaskan kepada petugas ini. */
    public function assignedReports(): HasMany
    {
        return $this->hasMany(Report::class, 'assigned_to');
    }

    /** Inisial nama untuk avatar, contoh: "Siti Aminah" -> "SA". */
    protected function initials(): Attribute
    {
        return Attribute::get(fn () => collect(explode(' ', trim($this->name)))
            ->filter()
            ->take(2)
            ->map(fn (string $word) => mb_strtoupper(mb_substr($word, 0, 1)))
            ->implode(''));
    }

    /** Laporan yang dibuat user (warga). */
    public function reports(): HasMany
    {
        return $this->hasMany(Report::class);
    }

    /** Tanggapan yang ditulis user (admin). */
    public function responses(): HasMany
    {
        return $this->hasMany(ReportResponse::class);
    }
}
