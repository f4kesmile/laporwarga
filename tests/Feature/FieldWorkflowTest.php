<?php

namespace Tests\Feature;

use App\Enums\ReportStatus;
use App\Enums\Urgency;
use App\Models\Region;
use App\Models\Report;
use App\Models\User;
use App\Notifications\ReportEvent;
use App\Notifications\ReportUpdated;
use App\Services\SlaMonitor;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

/** Penugasan petugas lapangan, bukti penanganan, konfirmasi warga, dan SLA. */
class FieldWorkflowTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    private User $lurah;

    private User $petugas;

    private User $warga;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seedCategories();
        Storage::fake(config('filesystems.media'));

        $this->admin = User::factory()->admin()->create();
        $this->lurah = User::factory()->lurah()->create();
        $this->petugas = User::factory()->petugas()->create();
        $this->warga = User::factory()->create();
    }

    private function openReport(array $attributes = []): Report
    {
        return Report::factory()->for($this->warga)->create(['urgency' => Urgency::Tinggi, ...$attributes]);
    }

    // ---------- Penugasan ----------

    public function test_admin_assigns_a_report_to_a_field_officer(): void
    {
        Notification::fake();
        $report = $this->openReport();

        $this->actingAs($this->admin)
            ->put(route('admin.reports.assign', $report), ['assigned_to' => $this->petugas->id])
            ->assertSessionHas('success');

        $report->refresh();
        $this->assertSame($this->petugas->id, $report->assigned_to);
        $this->assertSame(ReportStatus::Diproses, $report->status);
        $this->assertNotNull($report->assigned_at);
        $this->assertEqualsWithDelta(24, $report->assigned_at->diffInHours($report->due_at), 0.1);

        Notification::assertSentTo($this->petugas, ReportEvent::class, fn ($n) => $n->toArray($this->petugas)['kind'] === 'assigned');
        Notification::assertSentTo($this->warga, ReportUpdated::class);
    }

    public function test_deadline_follows_the_regions_sla_for_the_urgency(): void
    {
        Region::current()->update(['sla_sedang_hours' => 48]);
        $report = $this->openReport(['urgency' => Urgency::Sedang]);

        $this->actingAs($this->admin)->put(route('admin.reports.assign', $report), ['assigned_to' => $this->petugas->id]);

        $report->refresh();
        $this->assertEqualsWithDelta(48, $report->assigned_at->diffInHours($report->due_at), 0.1);
    }

    public function test_only_field_officers_can_be_assigned(): void
    {
        $report = $this->openReport();

        $this->actingAs($this->admin)
            ->put(route('admin.reports.assign', $report), ['assigned_to' => $this->warga->id])
            ->assertSessionHasErrors('assigned_to');

        $this->assertNull($report->refresh()->assigned_to);
    }

    public function test_lurah_can_view_but_not_manage(): void
    {
        $report = $this->openReport();

        $this->actingAs($this->lurah)->get(route('admin.dashboard'))->assertOk();
        $this->actingAs($this->lurah)->get(route('admin.reports.show', $report))->assertOk();
        $this->actingAs($this->lurah)->get(route('admin.map'))->assertOk();

        $this->actingAs($this->lurah)->put(route('admin.reports.assign', $report), ['assigned_to' => $this->petugas->id])->assertForbidden();
        $this->actingAs($this->lurah)->put(route('admin.reports.update', $report), ['status' => 'selesai'])->assertForbidden();
        $this->actingAs($this->lurah)->get(route('admin.users.index'))->assertForbidden();
        $this->actingAs($this->lurah)->get(route('admin.region.edit'))->assertForbidden();
    }

    public function test_dashboard_redirects_each_role_to_its_home(): void
    {
        $this->actingAs($this->warga)->get(route('dashboard'))->assertRedirect(route('reports.index'));
        $this->actingAs($this->petugas)->get(route('dashboard'))->assertRedirect(route('tasks.index'));
        $this->actingAs($this->lurah)->get(route('dashboard'))->assertRedirect(route('admin.dashboard'));
        $this->actingAs($this->admin)->get(route('dashboard'))->assertRedirect(route('admin.dashboard'));
    }

    // ---------- Petugas lapangan ----------

    public function test_field_officer_only_sees_their_own_tasks(): void
    {
        $mine = $this->openReport();
        $mine->assignTo($this->petugas, $this->admin);
        $other = $this->openReport();
        $other->assignTo(User::factory()->petugas()->create(), $this->admin);

        $this->actingAs($this->petugas)->get(route('tasks.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('tasks/index')->where('stats.open', 1)->loadDeferredProps(fn ($reload) => $reload->has('open.data', 1)->where('open.data.0.id', $mine->id)));

        $this->actingAs($this->petugas)->get(route('tasks.show', $mine))->assertOk();
        $this->actingAs($this->petugas)->get(route('tasks.show', $other))->assertForbidden();
    }

    public function test_citizens_and_admins_cannot_open_the_task_pages(): void
    {
        $this->actingAs($this->warga)->get(route('tasks.index'))->assertForbidden();
        $this->actingAs($this->admin)->get(route('tasks.index'))->assertForbidden();
    }

    public function test_finishing_a_task_requires_note_and_photo(): void
    {
        $report = $this->openReport();
        $report->assignTo($this->petugas, $this->admin);

        $this->actingAs($this->petugas)
            ->post(route('tasks.update', $report), ['action' => 'selesai', 'note' => 'Sudah diperbaiki di lokasi.'])
            ->assertSessionHasErrors('photo');

        $this->actingAs($this->petugas)
            ->post(route('tasks.update', $report), ['action' => 'selesai', 'note' => '', 'photo' => UploadedFile::fake()->image('sesudah.jpg')])
            ->assertSessionHasErrors('note');

        $this->assertSame(ReportStatus::Diproses, $report->refresh()->status);
    }

    public function test_finishing_a_task_records_proof_and_asks_the_citizen_to_confirm(): void
    {
        Notification::fake();
        $report = $this->openReport();
        $report->assignTo($this->petugas, $this->admin);

        $this->actingAs($this->petugas)
            ->post(route('tasks.update', $report), [
                'action' => 'selesai',
                'note' => 'Lubang sudah ditambal dan dipadatkan.',
                'photo' => UploadedFile::fake()->image('sesudah.jpg'),
            ])
            ->assertRedirect(route('tasks.index'));

        $report->refresh();
        $this->assertSame(ReportStatus::Selesai, $report->status);
        $this->assertSame('Lubang sudah ditambal dan dipadatkan.', $report->resolution_note);
        $this->assertNotNull($report->resolution_photo);
        Storage::disk(config('filesystems.media'))->assertExists($report->resolution_photo);
        $this->assertTrue($report->awaitingConfirmation());

        Notification::assertSentTo($this->warga, ReportEvent::class, fn ($n) => $n->toArray($this->warga)['kind'] === 'handled');
    }

    public function test_progress_note_is_sent_to_the_reporter_without_closing(): void
    {
        Notification::fake();
        $report = $this->openReport();
        $report->assignTo($this->petugas, $this->admin);

        $this->actingAs($this->petugas)
            ->post(route('tasks.update', $report), ['action' => 'progress', 'note' => 'Material datang besok pagi.'])
            ->assertSessionHas('success');

        $this->assertSame(ReportStatus::Diproses, $report->refresh()->status);
        $this->assertDatabaseHas('report_responses', ['report_id' => $report->id, 'message' => 'Material datang besok pagi.']);
        Notification::assertSentTo($this->warga, ReportUpdated::class);
    }

    public function test_officer_cannot_work_on_a_task_that_is_not_theirs(): void
    {
        $report = $this->openReport();
        $report->assignTo(User::factory()->petugas()->create(), $this->admin);

        $this->actingAs($this->petugas)
            ->post(route('tasks.update', $report), ['action' => 'progress', 'note' => 'Saya kerjakan.'])
            ->assertForbidden();
    }

    // ---------- Konfirmasi warga ----------

    private function handledReport(): Report
    {
        $report = $this->openReport();
        $report->assignTo($this->petugas, $this->admin);
        $report->markHandled('Sudah beres.', 'resolved/bukti.jpg', $this->petugas);

        return $report->refresh();
    }

    public function test_citizen_confirms_the_problem_is_fixed(): void
    {
        $report = $this->handledReport();

        $this->actingAs($this->warga)
            ->post(route('reports.confirm', $report), ['resolved' => true])
            ->assertSessionHas('success');

        $report->refresh();
        $this->assertSame('beres', $report->citizen_confirmation);
        $this->assertNotNull($report->confirmed_at);
        $this->assertSame(ReportStatus::Selesai, $report->status);
        $this->assertFalse($report->awaitingConfirmation());
    }

    public function test_citizen_rejecting_the_result_reopens_the_report(): void
    {
        Notification::fake();
        $report = $this->handledReport();

        $this->actingAs($this->warga)
            ->post(route('reports.confirm', $report), ['resolved' => false, 'comment' => 'Lubangnya masih ada.'])
            ->assertSessionHas('warning');

        $report->refresh();
        $this->assertSame(ReportStatus::Diproses, $report->status);
        $this->assertSame(1, $report->reopened_count);
        $this->assertNull($report->resolved_at);
        $this->assertTrue($report->due_at->isFuture());
        $this->assertDatabaseHas('report_responses', ['report_id' => $report->id, 'message' => 'Warga menyatakan masalah belum beres. Lubangnya masih ada.']);

        Notification::assertSentTo($this->petugas, ReportEvent::class, fn ($n) => $n->toArray($this->petugas)['kind'] === 'reopened');
        Notification::assertSentTo($this->admin, ReportEvent::class);
    }

    public function test_only_the_reporter_can_confirm(): void
    {
        $report = $this->handledReport();

        $this->actingAs(User::factory()->create())
            ->post(route('reports.confirm', $report), ['resolved' => true])
            ->assertForbidden();

        $this->assertNull($report->refresh()->citizen_confirmation);
    }

    public function test_confirmation_is_only_possible_after_handling(): void
    {
        $report = $this->openReport();

        $this->actingAs($this->warga)
            ->post(route('reports.confirm', $report), ['resolved' => true])
            ->assertForbidden();
    }

    // ---------- SLA ----------

    private function assignedAt(int $hoursAgo, int $slaHours = 24): Report
    {
        $report = $this->openReport();
        $report->forceFill([
            'status' => ReportStatus::Diproses,
            'assigned_to' => $this->petugas->id,
            'assigned_at' => now()->subHours($hoursAgo),
            'due_at' => now()->subHours($hoursAgo)->addHours($slaHours),
        ])->save();

        return $report;
    }

    public function test_sla_warns_at_seventy_five_percent_once(): void
    {
        Notification::fake();
        $report = $this->assignedAt(19); // 19 dari 24 jam = 79%

        $result = app(SlaMonitor::class)->run();
        app(SlaMonitor::class)->run();

        $this->assertSame(1, $result['warned']);
        $this->assertNotNull($report->refresh()->warned_at);
        $this->assertNull($report->escalated_at);
        Notification::assertSentToTimes($this->petugas, ReportEvent::class, 1);
        Notification::assertSentToTimes($this->admin, ReportEvent::class, 1);
        Notification::assertNotSentTo($this->lurah, ReportEvent::class);
    }

    public function test_sla_breach_escalates_to_admin_and_lurah_once(): void
    {
        Notification::fake();
        $report = $this->assignedAt(30);

        $result = app(SlaMonitor::class)->run();
        app(SlaMonitor::class)->run();

        $this->assertSame(1, $result['escalated']);
        $this->assertNotNull($report->refresh()->escalated_at);
        Notification::assertSentToTimes($this->lurah, ReportEvent::class, 1);
        Notification::assertSentToTimes($this->admin, ReportEvent::class, 1);
        Notification::assertSentToTimes($this->petugas, ReportEvent::class, 1);
    }

    public function test_reports_within_the_deadline_are_left_alone(): void
    {
        Notification::fake();
        $this->assignedAt(2);

        $result = app(SlaMonitor::class)->run();

        $this->assertSame(['warned' => 0, 'escalated' => 0], $result);
        Notification::assertNothingSent();
    }

    public function test_resource_exposes_the_sla_state(): void
    {
        $report = $this->assignedAt(30);

        $this->actingAs($this->admin)->get(route('admin.reports.show', $report))
            ->assertInertia(fn ($page) => $page
                ->where('report.sla.state', 'overdue')
                ->where('report.assignee.id', $this->petugas->id));
    }

    // ---------- Dukungan warga ----------

    public function test_another_citizen_can_support_a_report_and_raise_its_priority(): void
    {
        $report = $this->openReport(['priority_breakdown' => ['impact' => ['keselamatan' => 1, 'terdampak' => 1, 'memburuk' => 0, 'rentan' => 0]]]);
        $supporter = User::factory()->create();

        $this->actingAs($supporter)->post(route('reports.support', $report))->assertSessionHas('success');

        $this->assertTrue($report->supporters()->where('users.id', $supporter->id)->exists());
        $this->assertSame(2, $report->refresh()->priority_breakdown['parts']['serupa']);

        // Menekan dua kali tidak menggandakan dukungan
        $this->actingAs($supporter)->post(route('reports.support', $report));
        $this->assertSame(1, $report->supporters()->count());

        $this->actingAs($supporter)->delete(route('reports.unsupport', $report));
        $this->assertSame(0, $report->supporters()->count());
    }

    public function test_reporters_and_staff_cannot_support(): void
    {
        $report = $this->openReport();

        $this->actingAs($this->warga)->post(route('reports.support', $report))->assertForbidden();
        $this->actingAs($this->admin)->post(route('reports.support', $report))->assertForbidden();
    }

    public function test_similar_reports_endpoint_lists_nearby_reports_of_other_citizens(): void
    {
        $region = Region::current();
        $nearby = $this->openReport(['latitude' => $region->latitude + 0.0004, 'longitude' => $region->longitude]);
        $this->openReport(['latitude' => $region->latitude + 0.05, 'longitude' => $region->longitude]); // jauh
        $viewer = User::factory()->create();
        Report::factory()->for($viewer)->create(['latitude' => $region->latitude, 'longitude' => $region->longitude]); // milik sendiri

        $this->actingAs($viewer)
            ->getJson(route('reports.similar', ['latitude' => $region->latitude, 'longitude' => $region->longitude]))
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $nearby->id)
            ->assertJsonPath('data.0.supported', false);
    }
}
