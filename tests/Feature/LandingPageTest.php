<?php

namespace Tests\Feature;

use App\Enums\ReportStatus;
use App\Models\Report;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

/** Halaman depan publik. */
class LandingPageTest extends TestCase
{
    use RefreshDatabase;

    public function test_landing_page_shows_aggregate_statistics(): void
    {
        $this->seedCategories();
        Report::factory(3)->create();
        Report::factory()->create(['status' => ReportStatus::Selesai]);

        $this->get('/')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('welcome')
                ->where('stats.total', 4)
                ->where('stats.resolved', 1)
                ->where('stats.resolved_rate', 25)
                ->has('stats.categories', 6));
    }

    public function test_cached_statistics_stay_a_list_on_repeat_visits(): void
    {
        config(['cache.default' => 'database']);
        $this->seedCategories();

        $this->get('/')->assertOk(); // mengisi cache
        $this->get('/')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->has('stats.categories', 6)->where('stats.categories.0.name', 'Jalan & Infrastruktur'));
    }
}
