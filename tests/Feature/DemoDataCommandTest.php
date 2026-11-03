<?php

namespace Tests\Feature;

use App\Models\Facility;
use App\Models\Region;
use App\Models\Report;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/** Data demo mengikuti wilayah yang diatur di .env (config/region.php). */
class DemoDataCommandTest extends TestCase
{
    use RefreshDatabase;

    public function test_demo_data_is_created_around_the_region_from_env(): void
    {
        config([
            'region.name' => 'Desa Sukamaju',
            'region.type' => 'desa',
            'region.city' => 'Kabupaten Cianjur',
            'region.latitude' => -6.7531,
            'region.longitude' => 107.0402,
            'region.demo_reports' => 14,
        ]);

        $this->artisan('app:demo-data')->assertSuccessful();

        $region = Region::current()->fresh();
        $this->assertSame('Desa Sukamaju', $region->name);
        $this->assertSame('desa', $region->type);
        $this->assertSame(1, Region::count());

        $this->assertSame(14, Report::count());
        $this->assertGreaterThan(0, Facility::where('region_id', $region->id)->count());
        $this->assertTrue(User::where('email', 'admin@demo.test')->exists());
        $this->assertTrue(User::where('email', 'petugas@demo.test')->exists());

        // Semua titik laporan berada di sekitar wilayah (± 2 km), bukan di Jakarta bawaan
        Report::whereNotNull('latitude')->each(function (Report $report) {
            $this->assertEqualsWithDelta(-6.7531, $report->latitude, 0.02);
            $this->assertEqualsWithDelta(107.0402, $report->longitude, 0.02);
        });
    }

    public function test_running_twice_without_fresh_is_refused(): void
    {
        config(['region.demo_reports' => 10]);

        $this->artisan('app:demo-data')->assertSuccessful();
        $this->artisan('app:demo-data')->assertFailed();

        $this->assertSame(10, Report::count());
    }

    public function test_it_refuses_to_run_in_production_without_force(): void
    {
        $this->app['env'] = 'production';

        $this->artisan('app:demo-data')->assertFailed();

        $this->assertSame(0, Report::count());
    }

    public function test_region_defaults_follow_the_config(): void
    {
        Region::query()->delete();
        config(['region.name' => 'Kelurahan Mekar', 'region.sla.tinggi' => 12]);

        $region = Region::resolve();

        $this->assertSame('Kelurahan Mekar', $region->name);
        $this->assertSame(12, $region->sla_tinggi_hours);
    }
}
