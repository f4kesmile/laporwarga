<?php

namespace App\Jobs;

use App\Enums\UserRole;
use App\Models\Report;
use App\Models\User;
use App\Notifications\NewReportSubmitted;
use App\Services\AiClassifier;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\Notification;

/**
 * Menjalankan klasifikasi AI di latar belakang agar warga tidak menunggu.
 * Dikirim dengan ->afterResponse() sehingga tetap berjalan tanpa queue worker.
 */
class ClassifyReport implements ShouldQueue
{
    use Queueable;

    public function __construct(
        public Report $report,
        public bool $notifyAdmins = false,
    ) {}

    public function handle(AiClassifier $classifier): void
    {
        $classifier->classify($this->report);

        if ($this->notifyAdmins) {
            Notification::send(
                User::where('role', UserRole::Admin)->get(),
                new NewReportSubmitted($this->report->fresh(['category', 'user'])),
            );
        }
    }
}
