<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class WilayahDirectoryTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        Cache::flush();
    }

    public function test_admin_gets_cascading_region_lists_in_title_case(): void
    {
        Http::fake(['*/regencies/33.json' => Http::response([['id' => '3327', 'province_id' => '33', 'name' => 'KABUPATEN PEMALANG']])]);

        $this->actingAs(User::factory()->admin()->create())
            ->getJson(route('admin.region.options', ['level' => 'regencies', 'parent' => '33']))
            ->assertOk()
            ->assertJson(['data' => [['id' => '3327', 'name' => 'Kabupaten Pemalang']]]);
    }

    public function test_locate_finds_the_village_center_inside_the_chosen_province(): void
    {
        Http::fake(['*/search*' => Http::response([
            ['lat' => '-1.0', 'lon' => '100.0', 'display_name' => 'Cibiyuk, Sumatera Barat, Indonesia'],
            ['lat' => '-6.9086409', 'lon' => '109.4975662', 'display_name' => 'Cibiyuk, Pemalang, Jawa Tengah, Indonesia'],
        ])]);

        $this->actingAs(User::factory()->admin()->create())
            ->getJson(route('admin.region.locate', ['village' => 'Cibiyuk', 'district' => 'Ampelgading', 'regency' => 'Kabupaten Pemalang', 'province' => 'Jawa Tengah']))
            ->assertOk()
            ->assertJson(['latitude' => -6.9086409, 'longitude' => 109.4975662, 'level' => 'desa']);
    }

    public function test_non_admin_cannot_use_region_endpoints(): void
    {
        $this->actingAs(User::factory()->create())
            ->getJson(route('admin.region.options', ['level' => 'provinces']))
            ->assertForbidden();
    }
}
