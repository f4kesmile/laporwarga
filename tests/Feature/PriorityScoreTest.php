<?php

namespace Tests\Feature;

use App\Enums\AiStatus;
use App\Enums\FacilityType;
use App\Enums\ReportStatus;
use App\Enums\Urgency;
use App\Models\Category;
use App\Models\Facility;
use App\Models\Region;
use App\Models\Report;
use App\Models\User;
use App\Services\AiClassifier;
use App\Services\PriorityScorer;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

/** Skor prioritas 0-100: dampak dari AI, laporan serupa, umur terhadap SLA, fasilitas penting. */
class PriorityScoreTest extends TestCase
{
    use RefreshDatabase;

    private PriorityScorer $scorer;

    private Region $region;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seedCategories();
        $this->scorer = app(PriorityScorer::class);
        $this->region = Region::current();
    }

    /** @param array<string, mixed> $attributes */
    private function report(string $slug, array $impact, array $attributes = []): Report
    {
        return Report::factory()->create([
            'category_id' => Category::where('slug', $slug)->value('id'),
            'urgency' => null,
            'priority_score' => null,
            'priority_breakdown' => ['impact' => $impact],
            'latitude' => $this->region->latitude,
            'longitude' => $this->region->longitude,
            ...$attributes,
        ]);
    }

    public function test_life_threatening_report_is_high_priority(): void
    {
        $report = $this->report('listrik-penerangan', ['keselamatan' => 3, 'terdampak' => 1, 'memburuk' => 2, 'rentan' => 1, 'alasan' => 'Kabel putus menjuntai.']);

        $result = $this->scorer->score($report);

        $this->assertSame('tinggi', $result['level']);
        $this->assertGreaterThanOrEqual(50, $result['score']);
        $this->assertContains('Kabel putus menjuntai.', $result['reasons']);
    }

    public function test_plain_suggestion_is_low_priority(): void
    {
        $report = $this->report('lainnya', ['keselamatan' => 0, 'terdampak' => 0, 'memburuk' => 0, 'rentan' => 0]);

        $result = $this->scorer->score($report);

        $this->assertSame('rendah', $result['level']);
        $this->assertLessThan(22, $result['score']);
    }

    public function test_everyday_nuisance_is_medium_priority(): void
    {
        $report = $this->report('kebersihan-sampah', ['keselamatan' => 1, 'terdampak' => 2, 'memburuk' => 1, 'rentan' => 0]);

        $this->assertSame('sedang', $this->scorer->score($report)['level']);
    }

    public function test_similar_reports_nearby_raise_the_score(): void
    {
        $impact = ['keselamatan' => 1, 'terdampak' => 1, 'memburuk' => 0, 'rentan' => 0];
        $report = $this->report('jalan-infrastruktur', $impact);
        $before = $this->scorer->score($report);

        $this->report('jalan-infrastruktur', $impact, ['latitude' => $this->region->latitude + 0.0005]);
        $this->report('jalan-infrastruktur', $impact, ['longitude' => $this->region->longitude + 0.0006]);

        $after = $this->scorer->score($report);

        $this->assertSame(0, $before['parts']['serupa']);
        $this->assertSame(8, $after['parts']['serupa']);
        $this->assertGreaterThan($before['score'], $after['score']);
    }

    public function test_reports_far_away_or_of_other_categories_do_not_count(): void
    {
        $impact = ['keselamatan' => 1, 'terdampak' => 1, 'memburuk' => 0, 'rentan' => 0];
        $report = $this->report('jalan-infrastruktur', $impact);

        $this->report('jalan-infrastruktur', $impact, ['latitude' => $this->region->latitude + 0.01]); // ±1,1 km
        $this->report('air-drainase', $impact);

        $this->assertSame(0, $this->scorer->score($report)['parts']['serupa']);
    }

    public function test_citizen_support_adds_points(): void
    {
        $report = $this->report('jalan-infrastruktur', ['keselamatan' => 1, 'terdampak' => 1, 'memburuk' => 0, 'rentan' => 0]);
        $report->supporters()->attach(User::factory(3)->create());

        $this->assertSame(6, $this->scorer->score($report)['parts']['serupa']);
    }

    public function test_nearby_facility_adds_points_by_type(): void
    {
        $report = $this->report('lainnya', ['keselamatan' => 1, 'terdampak' => 1, 'memburuk' => 0, 'rentan' => 0]);

        Facility::create([
            'region_id' => $this->region->id,
            'name' => 'SD Negeri 3',
            'type' => FacilityType::Sekolah,
            'latitude' => $this->region->latitude + 0.0004,
            'longitude' => $this->region->longitude,
            'source' => 'manual',
        ]);

        $result = $this->scorer->score($report);

        $this->assertSame(10, $result['parts']['fasilitas']);
        $this->assertSame('SD Negeri 3', $result['detail']['facility']['name']);
    }

    public function test_age_raises_the_score_up_to_the_sla_limit(): void
    {
        $impact = ['keselamatan' => 1, 'terdampak' => 1, 'memburuk' => 0, 'rentan' => 0];
        $fresh = $this->report('lainnya', $impact);
        $old = $this->report('lainnya', $impact, ['created_at' => now()->subDays(30)]);

        $this->assertSame(0, $this->scorer->score($fresh)['parts']['umur']);
        $this->assertSame(10, $this->scorer->score($old)['parts']['umur']);
    }

    public function test_admin_correction_locks_the_level(): void
    {
        $report = $this->report('lainnya', ['keselamatan' => 0, 'terdampak' => 0, 'memburuk' => 0, 'rentan' => 0], [
            'urgency' => Urgency::Tinggi,
            'urgency_locked' => true,
        ]);

        $this->scorer->apply($report);

        $report->refresh();
        $this->assertSame(Urgency::Tinggi, $report->urgency);
        $this->assertGreaterThanOrEqual(50, $report->priority_score);
    }

    public function test_apply_stores_score_breakdown_and_level(): void
    {
        $report = $this->report('air-drainase', ['keselamatan' => 2, 'terdampak' => 3, 'memburuk' => 2, 'rentan' => 1]);

        $this->scorer->apply($report);

        $report->refresh();
        $this->assertNotNull($report->priority_score);
        $this->assertSame(['dampak', 'serupa', 'umur', 'fasilitas'], array_keys($report->priority_breakdown['parts']));
        $this->assertSame($report->urgency->value, $report->priority_breakdown['level']);
    }

    public function test_classifier_stores_gemini_impact_and_derives_urgency(): void
    {
        config(['ai.gemini.key' => 'kunci-uji']);
        Http::fake([
            'generativelanguage.googleapis.com/*' => Http::response([
                'candidates' => [['content' => ['parts' => [['text' => json_encode([
                    'kategori' => 'Listrik & Penerangan',
                    'dampak' => ['keselamatan' => 3, 'terdampak' => 2, 'memburuk' => 2, 'rentan' => 1],
                    'alasan' => 'Kabel bertegangan menjuntai di jalan.',
                    'ringkasan' => 'Kabel listrik putus menjuntai.',
                ])]]]]],
            ]),
        ]);

        $report = Report::factory()->unanalyzed(AiStatus::Pending)->create();

        $this->assertTrue(app(AiClassifier::class)->classify($report));

        $report->refresh();
        $this->assertSame(Urgency::Tinggi, $report->urgency);
        $this->assertSame(3, $report->priority_breakdown['impact']['keselamatan']);
        $this->assertContains('Kabel bertegangan menjuntai di jalan.', $report->priority_breakdown['reasons']);
    }

    public function test_gemini_scores_outside_range_are_clamped(): void
    {
        config(['ai.gemini.key' => 'kunci-uji']);
        Http::fake([
            'generativelanguage.googleapis.com/*' => Http::response([
                'candidates' => [['content' => ['parts' => [['text' => json_encode([
                    'kategori' => 'Lainnya',
                    'dampak' => ['keselamatan' => 9, 'terdampak' => -4, 'memburuk' => 0, 'rentan' => 0],
                    'alasan' => 'x',
                    'ringkasan' => 'Sesuatu.',
                ])]]]]],
            ]),
        ]);

        $report = Report::factory()->unanalyzed(AiStatus::Pending)->create();
        app(AiClassifier::class)->classify($report);

        $impact = $report->refresh()->priority_breakdown['impact'];
        $this->assertSame(3, $impact['keselamatan']);
        $this->assertSame(0, $impact['terdampak']);
    }

    public function test_new_report_boosts_the_neighbours_it_resembles(): void
    {
        config(['ai.gemini.key' => 'kunci-uji']);
        Http::fake([
            'generativelanguage.googleapis.com/*' => Http::response([
                'candidates' => [['content' => ['parts' => [['text' => json_encode([
                    'kategori' => 'Jalan & Infrastruktur',
                    'dampak' => ['keselamatan' => 1, 'terdampak' => 1, 'memburuk' => 0, 'rentan' => 0],
                    'alasan' => 'Jalan berlubang.',
                    'ringkasan' => 'Jalan berlubang.',
                ])]]]]],
            ]),
        ]);

        $roadId = Category::where('slug', 'jalan-infrastruktur')->value('id');
        $older = Report::factory()->create([
            'category_id' => $roadId,
            'latitude' => $this->region->latitude,
            'longitude' => $this->region->longitude,
            'priority_breakdown' => ['impact' => ['keselamatan' => 1, 'terdampak' => 1, 'memburuk' => 0, 'rentan' => 0]],
            'priority_score' => 10,
        ]);

        $newer = Report::factory()->unanalyzed(AiStatus::Pending)->create([
            'latitude' => $this->region->latitude + 0.0003,
            'longitude' => $this->region->longitude,
            'status' => ReportStatus::Menunggu,
        ]);

        app(AiClassifier::class)->classify($newer);

        $this->assertSame(4, $older->refresh()->priority_breakdown['parts']['serupa']);
    }
}
