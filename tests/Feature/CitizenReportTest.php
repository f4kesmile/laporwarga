<?php

namespace Tests\Feature;

use App\Enums\AiStatus;
use App\Enums\ReportStatus;
use App\Jobs\ClassifyReport;
use App\Models\Report;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Bus;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

/** CRUD laporan milik warga (F-03, F-04) dan aturan kepemilikan. */
class CitizenReportTest extends TestCase
{
    use RefreshDatabase;

    private User $warga;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seedCategories();
        $this->warga = User::factory()->create();
    }

    public function test_warga_only_sees_their_own_reports(): void
    {
        Report::factory(2)->for($this->warga)->create();
        Report::factory(3)->create(); // milik warga lain

        $this->actingAs($this->warga)
            ->get(route('reports.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('reports/index')
                ->where('counts.menunggu', 2)
                ->loadDeferredProps(fn (Assert $reload) => $reload->has('reports.data', 2)));
    }

    public function test_waiting_report_shows_how_many_tickets_are_ahead_in_the_queue(): void
    {
        Report::factory()->create(['urgency' => 'tinggi', 'created_at' => now()->subDays(2)]); // lebih mendesak
        Report::factory()->create(['urgency' => 'sedang', 'created_at' => now()->subDays(3)]); // sama urgensi, lebih lama
        Report::factory()->create(['urgency' => 'rendah', 'created_at' => now()->subDays(5)]); // kurang mendesak
        Report::factory()->create(['urgency' => 'tinggi', 'status' => ReportStatus::Diproses]); // sudah dipanggil
        Report::factory()->for($this->warga)->create(['urgency' => 'sedang', 'created_at' => now()->subDay()]);

        $this->actingAs($this->warga)
            ->get(route('reports.index'))
            ->assertInertia(fn (Assert $page) => $page->where('queueAhead', 2));
    }

    public function test_queue_position_is_hidden_once_the_ticket_is_called(): void
    {
        Report::factory()->for($this->warga)->create(['status' => ReportStatus::Diproses]);

        $this->actingAs($this->warga)
            ->get(route('reports.index'))
            ->assertInertia(fn (Assert $page) => $page->where('queueAhead', null));
    }

    public function test_reports_can_be_filtered_by_status(): void
    {
        Report::factory()->for($this->warga)->create();
        Report::factory()->for($this->warga)->create(['status' => ReportStatus::Selesai]);

        $this->actingAs($this->warga)
            ->get(route('reports.index', ['status' => 'selesai']))
            ->assertInertia(fn (Assert $page) => $page->loadDeferredProps(fn (Assert $reload) => $reload->has('reports.data', 1)->where('reports.data.0.status', 'selesai')));
    }

    public function test_warga_can_submit_a_report_with_photo(): void
    {
        Storage::fake('public');
        Bus::fake();

        $response = $this->actingAs($this->warga)->post(route('reports.store'), [
            'title' => 'Lampu jalan mati di Gang Melati',
            'content' => 'Sudah dua minggu lampu jalan mati sehingga gang gelap dan rawan.',
            'location' => 'Gang Melati RT 02',
            'photo' => UploadedFile::fake()->image('lampu.jpg')->size(500),
        ]);

        $report = Report::sole();

        $response->assertRedirect(route('reports.show', $report));
        $this->assertSame($this->warga->id, $report->user_id);
        $this->assertSame(ReportStatus::Menunggu, $report->status);
        $this->assertSame(AiStatus::Pending, $report->ai_status);
        Storage::disk('public')->assertExists($report->photo);

        // Riwayat status pertama tercatat otomatis
        $this->assertSame(1, $report->statusHistories()->count());

        // Analisis AI dijalankan setelah respons terkirim, dengan notifikasi ke admin
        Bus::assertDispatchedAfterResponse(ClassifyReport::class, fn (ClassifyReport $job) => $job->report->is($report) && $job->notifyAdmins);
    }

    public function test_report_requires_content_and_a_missing_title_is_derived_from_it(): void
    {
        $this->actingAs($this->warga)
            ->post(route('reports.store'), ['title' => '', 'content' => 'pendek'])
            ->assertSessionHasErrors(['content']);

        $this->assertDatabaseCount('reports', 0);

        $this->actingAs($this->warga)->post(route('reports.store'), [
            'title' => '',
            'content' => 'Lampu jalan di gang melati mati sejak seminggu. Warga takut lewat malam hari.',
        ])->assertSessionHasNoErrors();

        $this->assertDatabaseHas('reports', ['title' => 'Lampu jalan di gang melati mati sejak seminggu']);
    }

    public function test_photo_larger_than_two_megabytes_is_rejected(): void
    {
        Storage::fake('public');

        $this->actingAs($this->warga)->post(route('reports.store'), [
            'title' => 'Jalan rusak parah',
            'content' => 'Jalan berlubang besar di depan pasar sejak minggu lalu.',
            'photo' => UploadedFile::fake()->image('besar.jpg')->size(3000),
        ])->assertSessionHasErrors('photo');
    }

    public function test_warga_can_view_their_report_with_history_and_responses(): void
    {
        $report = Report::factory()->for($this->warga)->create();

        $this->actingAs($this->warga)
            ->get(route('reports.show', $report))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('reports/show')
                ->where('report.id', $report->id)
                ->where('report.can.update', true)
                ->has('report.histories', 1)
                ->has('report.responses', 0));
    }

    public function test_warga_cannot_view_someone_elses_report(): void
    {
        $report = Report::factory()->create();

        $this->actingAs($this->warga)->get(route('reports.show', $report))->assertForbidden();
    }

    public function test_warga_can_update_a_waiting_report_and_it_is_reanalyzed(): void
    {
        Bus::fake();
        $report = Report::factory()->for($this->warga)->create();

        $this->actingAs($this->warga)->put(route('reports.update', $report), [
            'title' => 'Judul yang diperbarui',
            'content' => 'Isi laporan diperbarui dengan detail tambahan yang cukup panjang.',
        ])->assertRedirect(route('reports.show', $report));

        $report->refresh();
        $this->assertSame('Judul yang diperbarui', $report->title);
        $this->assertSame(AiStatus::Pending, $report->ai_status);
        Bus::assertDispatchedAfterResponse(ClassifyReport::class);
    }

    public function test_processed_report_cannot_be_edited_or_deleted(): void
    {
        $report = Report::factory()->for($this->warga)->create(['status' => ReportStatus::Diproses]);

        $this->actingAs($this->warga)->get(route('reports.edit', $report))->assertForbidden();
        $this->actingAs($this->warga)->delete(route('reports.destroy', $report))->assertForbidden();
        $this->assertModelExists($report);
    }

    public function test_warga_can_delete_a_waiting_report_and_its_photo(): void
    {
        Storage::fake('public');
        $path = UploadedFile::fake()->image('foto.jpg')->store('reports', 'public');
        $report = Report::factory()->for($this->warga)->create(['photo' => $path]);

        $this->actingAs($this->warga)->delete(route('reports.destroy', $report))->assertRedirect(route('reports.index'));

        $this->assertModelMissing($report);
        Storage::disk('public')->assertMissing($path);
    }

    public function test_admin_cannot_create_citizen_reports(): void
    {
        $admin = User::factory()->admin()->create();

        // Halaman warga tidak menampilkan error: petugas diarahkan ke daftar semua laporan
        $this->actingAs($admin)->get(route('reports.create'))->assertRedirect(route('admin.reports.index'));
        $this->actingAs($admin)->get(route('reports.index'))->assertRedirect(route('admin.reports.index'));
        $this->actingAs($admin)->post(route('reports.store'), ['title' => 'Lampu jalan mati', 'content' => 'Lampu jalan di depan balai warga mati sejak tiga hari lalu.'])->assertForbidden();
    }

    public function test_admin_opening_a_citizen_ticket_lands_on_the_follow_up_page(): void
    {
        $report = Report::factory()->create();

        $this->actingAs(User::factory()->admin()->create())
            ->get(route('reports.show', $report))
            ->assertRedirect(route('admin.reports.show', $report));
    }
}
