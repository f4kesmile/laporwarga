<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class ReverseGeocodeTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        Cache::flush();
    }

    public function test_returns_the_street_name_from_openstreetmap_for_a_picked_point(): void
    {
        Http::fake(['*/reverse*' => Http::response([
            'name' => '',
            'address' => ['road' => 'Jalan Haji Agus Salim', 'suburb' => 'Menteng'],
        ])]);

        $this->actingAs(User::factory()->create())
            ->getJson(route('reports.address', ['latitude' => -6.1934, 'longitude' => 106.8255]))
            ->assertOk()
            ->assertJson(['address' => 'Jalan Haji Agus Salim']);
    }

    public function test_failure_returns_null_and_is_not_cached(): void
    {
        Http::fake(['*/reverse*' => Http::sequence()
            ->push('', 500)
            ->push(['address' => ['road' => 'Jalan Melati']])]);

        $user = User::factory()->create();
        $params = ['latitude' => -6.2, 'longitude' => 106.8];

        $this->actingAs($user)->getJson(route('reports.address', $params))->assertOk()->assertJson(['address' => null]);

        $this->actingAs($user)->getJson(route('reports.address', $params))->assertJson(['address' => 'Jalan Melati']);
    }

    public function test_requires_login_and_valid_coordinates(): void
    {
        $this->getJson(route('reports.address', ['latitude' => 1, 'longitude' => 1]))->assertUnauthorized();

        $this->actingAs(User::factory()->create())
            ->getJson(route('reports.address', ['latitude' => 'x']))
            ->assertUnprocessable();
    }
}
