<?php

namespace Tests\Feature;

use App\Enums\AiStatus;
use App\Enums\ReportStatus;
use App\Enums\Urgency;
use App\Jobs\ClassifyReport;
use App\Models\Category;
use App\Models\Report;
use App\Models\User;
use App\Notifications\ReportUpdated;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Bus;
use Illuminate\Support\Facades\Notification;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

/** Pengelolaan laporan oleh admin (F-06, F-07, F-08, F-09). */
class AdminReportTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seedCategories();
        $this->admin = User::factory()->admin()->create();
    }

    public function test_dashboard_shows_statistics_and_defers_charts(): void
    {
        Report::factory(2)->create();
        Report::factory()->create(['status' => ReportStatus::Selesai, 'resolved_at' => now()]);

        $this->actingAs($this->admin)
            ->get(route('admin.dashboard'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('admin/dashboard')
                ->where('stats.total', 3)
                ->where('stats.by_status.menunggu', 2)
                ->missing('trend') // dimuat belakangan (deferred)
                ->loadDeferredProps('charts', fn (Assert $reload) => $reload
                    ->has('trend', 30)
                    ->has('byCategory')
                    ->has('byUrgency', 4)));
    }

    public function test_reports_are_sorted_by_urgency(): void
    {
        Report::factory()->create(['urgency' => Urgency::Rendah]);
        Report::factory()->create(['urgency' => Urgency::Tinggi]);
        Report::factory()->create(['urgency' => Urgency::Sedang]);

        $this->actingAs($this->admin)
            ->get(route('admin.reports.index'))
            ->assertInertia(fn (Assert $page) => $page
                ->component('admin/reports/index')
                ->loadDeferredProps(fn (Assert $reload) => $reload
                    ->where('reports.data.0.urgency', 'tinggi')
                    ->where('reports.data.1.urgency', 'sedang')
                    ->where('reports.data.2.urgency', 'rendah')));
    }

    public function test_reports_can_be_filtered_by_category_and_status(): void
    {
        $road = Category::where('slug', 'jalan-infrastruktur')->first();
        Report::factory()->create(['category_id' => $road->id, 'status' => ReportStatus::Diproses]);
        Report::factory()->create(['category_id' => $road->id]);
        Report::factory()->create(['category_id' => Category::where('slug', 'lainnya')->value('id')]);

        $this->actingAs($this->admin)
            ->get(route('admin.reports.index', ['category' => $road->id, 'status' => 'diproses']))
            ->assertInertia(fn (Assert $page) => $page->loadDeferredProps(fn (Assert $reload) => $reload->has('reports.data', 1)->where('reports.meta.total', 1)));
    }

    public function test_list_is_paginated_ten_per_page(): void
    {
        Report::factory(12)->create();

        $this->actingAs($this->admin)
            ->get(route('admin.reports.index'))
            ->assertInertia(fn (Assert $page) => $page->loadDeferredProps(fn (Assert $reload) => $reload->has('reports.data', 10)->where('reports.meta.last_page', 2)));
    }

    public function test_page_size_and_column_sorting_are_applied(): void
    {
        Report::factory()->create(['title' => 'Bbb judul kedua', 'urgency' => Urgency::Tinggi]);
        Report::factory()->create(['title' => 'Aaa judul pertama', 'urgency' => Urgency::Rendah]);
        Report::factory(13)->create();

        $this->actingAs($this->admin)
            ->get(route('admin.reports.index', ['per_page' => 25, 'sort' => 'judul', 'dir' => 'asc']))
            ->assertInertia(fn (Assert $page) => $page
                ->loadDeferredProps(fn (Assert $reload) => $reload
                    ->has('reports.data', 15)
                    ->where('reports.meta.per_page', 25)
                    ->where('reports.data.0.title', fn ($title) => str_starts_with($title, 'A'))));

        $this->actingAs($this->admin)
            ->get(route('admin.reports.index', ['per_page' => 7]))
            ->assertSessionHasErrors('per_page');

        $this->actingAs($this->admin)
            ->get(route('admin.reports.index', ['sort' => 'password']))
            ->assertSessionHasErrors('sort');
    }

    public function test_admin_can_change_status_correct_category_and_reply(): void
    {
        Notification::fake();
        $report = Report::factory()->create();
        $water = Category::where('slug', 'air-drainase')->first();

        $this->actingAs($this->admin)->put(route('admin.reports.update', $report), [
            'status' => 'diproses',
            'category_id' => $water->id,
            'urgency' => 'tinggi',
            'message' => 'Tim akan meninjau lokasi besok pagi.',
        ])->assertRedirect();

        $report->refresh();
        $this->assertSame(ReportStatus::Diproses, $report->status);
        $this->assertSame($water->id, $report->category_id);
        $this->assertSame(Urgency::Tinggi, $report->urgency);
        $this->assertSame('Tim akan meninjau lokasi besok pagi.', $report->responses()->first()->message);

        $history = $report->statusHistories()->reorder()->latest('id')->first();
        $this->assertSame(ReportStatus::Menunggu, $history->from_status);
        $this->assertSame(ReportStatus::Diproses, $history->to_status);
        $this->assertTrue($history->user->is($this->admin));

        Notification::assertSentTo($report->user, ReportUpdated::class, fn (ReportUpdated $n) => $n->statusChanged);
    }

    public function test_marking_report_done_records_resolution_time(): void
    {
        Notification::fake();
        $report = Report::factory()->create(['status' => ReportStatus::Diproses]);

        $this->actingAs($this->admin)->put(route('admin.reports.update', $report), ['status' => 'selesai']);

        $this->assertNotNull($report->refresh()->resolved_at);
    }

    public function test_saving_without_changes_does_not_notify_the_citizen(): void
    {
        Notification::fake();
        $report = Report::factory()->create();

        $this->actingAs($this->admin)->put(route('admin.reports.update', $report), ['status' => 'menunggu']);

        Notification::assertNothingSent();
    }

    public function test_invalid_status_is_rejected(): void
    {
        $report = Report::factory()->create();

        $this->actingAs($this->admin)
            ->put(route('admin.reports.update', $report), ['status' => 'hilang'])
            ->assertSessionHasErrors('status');
    }

    public function test_admin_can_trigger_ai_reanalysis(): void
    {
        Bus::fake();
        $report = Report::factory()->unanalyzed()->create();

        $this->actingAs($this->admin)->post(route('admin.reports.reanalyze', $report))->assertRedirect();

        $this->assertSame(AiStatus::Pending, $report->refresh()->ai_status);
        Bus::assertDispatchedAfterResponse(ClassifyReport::class, fn (ClassifyReport $job) => ! $job->notifyAdmins);
    }

    public function test_admin_can_export_filtered_reports_to_csv(): void
    {
        Report::factory()->create(['title' => 'Laporan yang diekspor', 'status' => ReportStatus::Selesai]);
        Report::factory()->create(['title' => 'Laporan yang disaring', 'status' => ReportStatus::Menunggu]);

        $response = $this->actingAs($this->admin)->get(route('admin.reports.export', ['status' => 'selesai']));

        $response->assertOk()->assertDownload();
        $csv = $response->streamedContent();
        $this->assertStringContainsString('Laporan yang diekspor', $csv);
        $this->assertStringNotContainsString('Laporan yang disaring', $csv);
    }
}
