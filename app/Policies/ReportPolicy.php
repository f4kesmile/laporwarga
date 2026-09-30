<?php

namespace App\Policies;

use App\Models\Report;
use App\Models\User;
use Illuminate\Auth\Access\Response;

/**
 * Aturan akses laporan:
 * - warga hanya melihat laporannya sendiri, dan hanya bisa mengubah/menghapus selama status "Menunggu";
 * - admin melihat dan mengelola semua laporan.
 */
class ReportPolicy
{
    public function view(User $user, Report $report): Response
    {
        return $user->isAdmin() || $report->user_id === $user->id
            ? Response::allow()
            : Response::deny('Karcis ini milik warga lain, jadi tidak bisa kamu buka.');
    }

    public function create(User $user): Response
    {
        return $user->isAdmin()
            ? Response::deny('Laporan dibuat oleh warga. Akun petugas menindaklanjuti laporan.')
            : Response::allow();
    }

    public function update(User $user, Report $report): Response
    {
        if ($report->user_id !== $user->id) {
            return Response::deny('Karcis ini milik warga lain, jadi tidak bisa kamu ubah.');
        }

        return $report->isEditable()
            ? Response::allow()
            : Response::deny('Karcis yang sudah dipanggil petugas tidak bisa diubah atau dihapus lagi.');
    }

    public function delete(User $user, Report $report): Response
    {
        return $this->update($user, $report);
    }

    /** Ubah status, koreksi kategori, beri tanggapan, analisis ulang. */
    public function manage(User $user, Report $report): bool
    {
        return $user->isAdmin();
    }
}
