<?php

namespace App\Policies;

use App\Models\Report;
use App\Models\User;
use Illuminate\Auth\Access\Response;

/**
 * Aturan akses laporan:
 * - warga hanya melihat laporannya sendiri, dan hanya bisa mengubah/menghapus selama status "Menunggu";
 * - petugas lapangan hanya melihat dan mengerjakan laporan yang ditugaskan kepadanya;
 * - lurah melihat semua laporan (baca saja); admin melihat dan mengelola semuanya.
 */
class ReportPolicy
{
    public function view(User $user, Report $report): Response
    {
        if ($user->canOverview() || $report->user_id === $user->id) {
            return Response::allow();
        }

        if ($user->isPetugas() && $report->assigned_to === $user->id) {
            return Response::allow();
        }

        return Response::deny('Laporan ini milik warga lain, jadi tidak bisa Anda buka.');
    }

    public function create(User $user): Response
    {
        return $user->isStaff()
            ? Response::deny('Laporan dibuat oleh warga. Akun petugas menindaklanjuti laporan.')
            : Response::allow();
    }

    public function update(User $user, Report $report): Response
    {
        if ($report->user_id !== $user->id) {
            return Response::deny('Laporan ini milik warga lain, jadi tidak bisa Anda ubah.');
        }

        return $report->isEditable()
            ? Response::allow()
            : Response::deny('Laporan yang sudah ditangani petugas tidak bisa diubah atau dihapus lagi.');
    }

    public function delete(User $user, Report $report): Response
    {
        return $this->update($user, $report);
    }

    /** Ubah status, koreksi kategori, beri tanggapan, tugaskan, analisis ulang. */
    public function manage(User $user, Report $report): bool
    {
        return $user->isAdmin();
    }

    /** Mengerjakan tugas: petugas yang ditugaskan (atau admin) saat laporan masih terbuka. */
    public function work(User $user, Report $report): bool
    {
        if (! $report->isOpen()) {
            return false;
        }

        return $user->isAdmin() || ($user->isPetugas() && $report->assigned_to === $user->id);
    }

    /** Warga lain menekan "Saya juga mengalami" pada laporan terbuka. */
    public function support(User $user, Report $report): Response
    {
        if ($user->isStaff()) {
            return Response::deny('Dukungan hanya diberikan oleh warga.');
        }

        if ($report->user_id === $user->id) {
            return Response::deny('Ini laporan Anda sendiri.');
        }

        return $report->isOpen() ? Response::allow() : Response::deny('Laporan ini sudah tidak dalam antrean.');
    }

    /** Pelapor menjawab apakah masalahnya benar-benar sudah beres. */
    public function confirm(User $user, Report $report): Response
    {
        if ($report->user_id !== $user->id) {
            return Response::deny('Hanya pelapor yang bisa mengonfirmasi penanganan.');
        }

        return $report->awaitingConfirmation()
            ? Response::allow()
            : Response::deny('Laporan ini tidak sedang menunggu konfirmasi.');
    }
}
