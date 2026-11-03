<?php

namespace Tests\Feature;

use App\Enums\ReportStatus;
use App\Enums\Urgency;
use App\Models\Region;
use App\Models\Report;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Tests\TestCase;

/** Perbaikan hasil audit: batasan penugasan, privasi laporan serupa, dan keamanan data publik. */
class AuditFixesTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seedCategories();
    }

    public function test_closed_reports_cannot_be_assigned(): void
    {
        $admin = User::factory()->admin()->create();
        $petugas = User::factory()->petugas()->create();
        $report = Report::factory()->create(['status' => ReportStatus::Selesai, 'resolved_at' => now(), 'urgency' => Urgency::Sedang]);

        $this->actingAs($admin)
            ->put(route('admin.reports.assign', $report), ['assigned_to' => $petugas->id])
            ->assertSessionHas('warning');

        $this->assertNull($report->refresh()->assigned_to);
        $this->assertSame(ReportStatus::Selesai, $report->status);
    }

    public function test_similar_reports_never_expose_titles_or_content_of_other_citizens(): void
    {
        $region = Region::current();
        Report::factory()->create([
            'title' => 'Rumah Pak Budi No. 12 kebanjiran',
            'latitude' => $region->latitude,
            'longitude' => $region->longitude,
        ]);

        $response = $this->actingAs(User::factory()->create())
            ->getJson(route('reports.similar', ['latitude' => $region->latitude, 'longitude' => $region->longitude]))
            ->assertOk()
            ->assertJsonCount(1, 'data');

        $this->assertStringNotContainsString('Pak Budi', $response->getContent());
        $this->assertArrayNotHasKey('title', $response->json('data.0'));
    }

    public function test_unverified_citizens_cannot_support_reports(): void
    {
        $report = Report::factory()->create(['status' => ReportStatus::Menunggu]);
        $unverified = User::factory()->unverified()->create();

        $this->actingAs($unverified)->post(route('reports.support', $report))->assertRedirect();

        $this->assertSame(0, $report->supporters()->count());
    }

    public function test_report_closed_by_admin_without_proof_still_asks_the_citizen_to_confirm(): void
    {
        $admin = User::factory()->admin()->create();
        $report = Report::factory()->create();

        $this->actingAs($admin)->put(route('admin.reports.update', $report), ['status' => 'selesai'])->assertRedirect();

        $this->actingAs($report->user)->get(route('reports.show', $report))
            ->assertInertia(fn ($page) => $page
                ->where('report.resolution.awaiting', true)
                ->where('report.can.confirm', true));
    }

    public function test_officer_with_open_tasks_cannot_be_deleted_or_demoted(): void
    {
        $admin = User::factory()->admin()->create();
        $petugas = User::factory()->petugas()->create();
        Report::factory()->create(['status' => ReportStatus::Diproses, 'assigned_to' => $petugas->id, 'urgency' => Urgency::Sedang]);

        $this->actingAs($admin)->delete(route('admin.users.destroy', $petugas))->assertSessionHas('warning');
        $this->assertModelExists($petugas);

        $this->actingAs($admin)->put(route('admin.users.update', $petugas), [
            'name' => $petugas->name,
            'email' => $petugas->email,
            'role' => 'warga',
        ])->assertSessionHas('warning');
        $this->assertSame('petugas', $petugas->refresh()->role->value);
    }

    public function test_street_names_appear_publicly_only_when_two_reports_agree(): void
    {
        $region = Region::current();

        // Dua laporan di satu kotak dengan teks lokasi berbeda: tidak ada nama yang boleh tampil
        Report::factory()->create(['latitude' => $region->latitude, 'longitude' => $region->longitude, 'location' => 'Depan rumah Bu Sari']);
        Report::factory()->create(['latitude' => $region->latitude, 'longitude' => $region->longitude, 'location' => 'Samping warung Pak Joko']);

        $this->assertNull($this->getJson(route('map.data'))->json('cells.0.label'));

        // Nama yang sama disebut dua laporan: boleh tampil
        Report::factory()->create(['latitude' => $region->latitude, 'longitude' => $region->longitude, 'location' => 'Jl. Melati RT 1/RW 2']);
        Report::factory()->create(['latitude' => $region->latitude, 'longitude' => $region->longitude, 'location' => 'Jl. Melati RT 4/RW 2']);
        Cache::flush();

        $this->assertSame('Jl. Melati', $this->getJson(route('map.data'))->json('cells.0.label'));
    }
}
