<?php

namespace Tests\Feature;

use App\Enums\AiStatus;
use App\Enums\Urgency;
use App\Jobs\ClassifyReport;
use App\Models\Report;
use App\Models\User;
use App\Notifications\NewReportSubmitted;
use App\Services\AiClassifier;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

/** Klasifikasi AI: kategori, urgensi, ringkasan (F-05) dan keandalan saat gagal (NF-04). */
class AiClassifierTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seedCategories();
        config(['ai.gemini.key' => 'kunci-uji']);
    }

    private function fakeGemini(array $answer): void
    {
        Http::fake([
            'generativelanguage.googleapis.com/*' => Http::response([
                'candidates' => [['content' => ['parts' => [['text' => json_encode($answer)]]]]],
            ]),
        ]);
    }

    public function test_successful_classification_updates_the_report(): void
    {
        $this->fakeGemini(['kategori' => 'Air & Drainase', 'urgensi' => 'tinggi', 'ringkasan' => 'Selokan meluap ke rumah warga.']);
        $report = Report::factory()->unanalyzed(AiStatus::Pending)->create();

        $this->assertTrue(app(AiClassifier::class)->classify($report));

        $report->refresh();
        $this->assertSame('Air & Drainase', $report->category->name);
        $this->assertSame(Urgency::Tinggi, $report->urgency);
        $this->assertSame('Selokan meluap ke rumah warga.', $report->ai_summary);
        $this->assertSame(AiStatus::Done, $report->ai_status);
        $this->assertNotNull($report->ai_analyzed_at);
    }

    public function test_request_uses_structured_output_with_allowed_categories(): void
    {
        $this->fakeGemini(['kategori' => 'Lainnya', 'urgensi' => 'rendah', 'ringkasan' => 'Usulan kegiatan.']);

        app(AiClassifier::class)->classify(Report::factory()->unanalyzed()->create());

        Http::assertSent(fn (Request $request) => $request->hasHeader('x-goog-api-key', 'kunci-uji')
            && $request['generationConfig']['responseMimeType'] === 'application/json'
            && in_array('Air & Drainase', $request['generationConfig']['responseSchema']['properties']['kategori']['enum'], true));
    }

    public function test_unknown_category_falls_back_to_lainnya_and_invalid_urgency_to_sedang(): void
    {
        $this->fakeGemini(['kategori' => 'Kategori Karangan', 'urgensi' => 'darurat', 'ringkasan' => 'Sesuatu.']);
        $report = Report::factory()->unanalyzed()->create();

        app(AiClassifier::class)->classify($report);

        $report->refresh();
        $this->assertSame('lainnya', $report->category->slug);
        $this->assertSame(Urgency::Sedang, $report->urgency);
    }

    public function test_api_error_keeps_report_and_marks_it_failed(): void
    {
        Http::fake(['*' => Http::response('Server error', 500)]);
        $report = Report::factory()->unanalyzed(AiStatus::Pending)->create();

        $this->assertFalse(app(AiClassifier::class)->classify($report));

        $report->refresh();
        $this->assertModelExists($report);
        $this->assertSame(AiStatus::Failed, $report->ai_status);
        $this->assertNull($report->category_id);
    }

    public function test_missing_api_key_marks_report_failed_without_calling_api(): void
    {
        config(['ai.gemini.key' => null]);
        Http::fake();
        $report = Report::factory()->unanalyzed(AiStatus::Pending)->create();

        $this->assertFalse(app(AiClassifier::class)->classify($report));

        Http::assertNothingSent();
        $this->assertSame(AiStatus::Failed, $report->refresh()->ai_status);
    }

    public function test_job_notifies_admins_about_new_reports(): void
    {
        Notification::fake();
        $this->fakeGemini(['kategori' => 'Air & Drainase', 'urgensi' => 'tinggi', 'ringkasan' => 'Banjir.']);
        $admin = User::factory()->admin()->create();
        $report = Report::factory()->unanalyzed(AiStatus::Pending)->create();

        (new ClassifyReport($report, notifyAdmins: true))->handle(app(AiClassifier::class));

        Notification::assertSentTo($admin, NewReportSubmitted::class, fn ($notification) => $notification->toArray($admin)['kind'] === 'urgent');
    }
}
