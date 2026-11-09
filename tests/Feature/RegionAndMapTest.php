<?php

namespace Tests\Feature;

use App\Enums\FacilityType;
use App\Enums\ReportStatus;
use App\Models\Category;
use App\Models\Facility;
use App\Models\Region;
use App\Models\Report;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

/** Lokasi laporan, pengaturan wilayah dari dashboard, fasilitas OSM, dan peta publik. */
class RegionAndMapTest extends TestCase
{
    use RefreshDatabase;

    private Region $region;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seedCategories();
        $this->region = Region::current();
    }

    // ---------- Lokasi saat membuat laporan ----------

    private function payload(array $extra = []): array
    {
        return [
            'title' => 'Jalan berlubang depan sekolah',
            'content' => 'Lubang besar di depan sekolah sudah sebulan belum diperbaiki dan membahayakan.',
            'location' => 'Jl. Mawar RT 3/RW 2',
            ...$extra,
        ];
    }

    public function test_report_is_saved_with_coordinates_and_source(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)->post(route('reports.store'), $this->payload([
            'latitude' => $this->region->latitude + 0.002,
            'longitude' => $this->region->longitude - 0.001,
            'location_source' => 'gps',
        ]))->assertRedirect();

        $report = Report::firstOrFail();
        $this->assertEqualsWithDelta($this->region->latitude + 0.002, $report->latitude, 0.000001);
        $this->assertSame('gps', $report->location_source->value);
        $this->assertSame($this->region->id, $report->region_id);
    }

    public function test_report_without_a_pin_keeps_text_location(): void
    {
        $this->actingAs(User::factory()->create())->post(route('reports.store'), $this->payload())->assertRedirect();

        $report = Report::firstOrFail();
        $this->assertNull($report->latitude);
        $this->assertSame('teks', $report->location_source->value);
    }

    public function test_latitude_requires_longitude(): void
    {
        $this->actingAs(User::factory()->create())
            ->post(route('reports.store'), $this->payload(['latitude' => -6.2]))
            ->assertSessionHasErrors('longitude');
    }

    public function test_coordinates_far_outside_the_region_are_rejected(): void
    {
        $this->actingAs(User::factory()->create())
            ->post(route('reports.store'), $this->payload(['latitude' => -7.8, 'longitude' => 110.4, 'location_source' => 'pin']))
            ->assertSessionHasErrors('latitude');

        $this->assertDatabaseCount('reports', 0);
    }

    public function test_photo_gps_can_be_used_as_the_location(): void
    {
        Storage::fake(config('filesystems.media'));

        $this->actingAs(User::factory()->create())->post(route('reports.store'), $this->payload([
            'latitude' => $this->region->latitude,
            'longitude' => $this->region->longitude,
            'location_source' => 'exif',
            'photo' => UploadedFile::fake()->image('foto.jpg'),
        ]))->assertRedirect();

        $this->assertSame('exif', Report::firstOrFail()->location_source->value);
    }

    // ---------- Pengaturan wilayah ----------

    public function test_admin_can_update_the_region_from_the_dashboard(): void
    {
        $admin = User::factory()->admin()->create();
        Http::fake(['*' => Http::response(['elements' => [
            ['type' => 'node', 'id' => 7, 'lat' => -6.7535, 'lon' => 107.0405, 'tags' => ['amenity' => 'school', 'name' => 'SDN Sukamaju 1']],
        ]])]);

        $this->actingAs($admin)->put(route('admin.region.update'), [
            'name' => 'Desa Sukamaju',
            'type' => 'desa',
            'district' => 'Kecamatan Cipanas',
            'city' => 'Kabupaten Cianjur',
            'province' => 'Jawa Barat',
            'latitude' => -6.7531,
            'longitude' => 107.0402,
            'zoom' => 16,
            'sla_tinggi_hours' => 12,
            'sla_sedang_hours' => 48,
            'sla_rendah_hours' => 120,
        ])->assertSessionHas('success');

        $region = Region::current()->fresh();
        $this->assertSame('Desa Sukamaju', $region->name);
        $this->assertSame('desa', $region->type);
        $this->assertSame(12, $region->sla_tinggi_hours);
        $this->assertSame(1, Region::count());

        // Titik pusat baru: fasilitas sekitar langsung diambil dari OpenStreetMap
        $this->assertDatabaseHas('facilities', ['region_id' => $region->id, 'name' => 'SDN Sukamaju 1', 'source' => 'osm']);
    }

    public function test_region_validation_rejects_points_outside_indonesia(): void
    {
        $this->actingAs(User::factory()->admin()->create())->put(route('admin.region.update'), [
            'name' => 'Salah Titik',
            'type' => 'desa',
            'latitude' => 48.85,
            'longitude' => 2.35,
            'zoom' => 15,
            'sla_tinggi_hours' => 24,
            'sla_sedang_hours' => 72,
            'sla_rendah_hours' => 168,
        ])->assertSessionHasErrors(['latitude', 'longitude']);
    }

    public function test_region_sla_must_not_get_longer_for_a_higher_urgency(): void
    {
        $this->actingAs(User::factory()->admin()->create())->put(route('admin.region.update'), [
            'name' => 'Desa Terbalik',
            'type' => 'desa',
            'latitude' => -6.9,
            'longitude' => 109.5,
            'zoom' => 15,
            'sla_tinggi_hours' => 100,
            'sla_sedang_hours' => 48,
            'sla_rendah_hours' => 24,
        ])->assertSessionHasErrors(['sla_tinggi_hours', 'sla_sedang_hours']);
    }

    public function test_manual_facility_must_be_inside_indonesia(): void
    {
        $this->actingAs(User::factory()->admin()->create())->post(route('admin.region.facilities.store'), [
            'name' => 'Sekolah Luar Negeri',
            'type' => 'sekolah',
            'latitude' => 48.85,
            'longitude' => 2.35,
        ])->assertSessionHasErrors(['latitude', 'longitude']);

        $this->assertDatabaseMissing('facilities', ['name' => 'Sekolah Luar Negeri']);
    }

    public function test_region_page_is_admin_only(): void
    {
        $this->actingAs(User::factory()->create())->get(route('admin.region.edit'))->assertForbidden();
        $this->actingAs(User::factory()->petugas()->create())->get(route('admin.region.edit'))->assertForbidden();
    }

    public function test_region_name_is_shared_with_every_page(): void
    {
        $this->region->update(['name' => 'Kelurahan Mekarsari']);

        $this->get(route('home'))->assertInertia(fn (Assert $page) => $page
            ->where('region.name', 'Kelurahan Mekarsari')
            ->where('stats.region.name', 'Kelurahan Mekarsari'));
    }

    public function test_new_records_are_attached_to_the_current_region(): void
    {
        $user = User::factory()->create();
        $report = Report::factory()->for($user)->create();

        $this->assertSame($this->region->id, $user->region_id);
        $this->assertSame($this->region->id, $report->region_id);
    }

    // ---------- Fasilitas ----------

    public function test_admin_adds_and_removes_a_facility_manually(): void
    {
        $admin = User::factory()->admin()->create();

        $this->actingAs($admin)->post(route('admin.region.facilities.store'), [
            'name' => 'Posyandu Melati',
            'type' => 'kesehatan',
            'latitude' => $this->region->latitude,
            'longitude' => $this->region->longitude,
        ])->assertSessionHas('success');

        $facility = Facility::firstOrFail();
        $this->assertSame('manual', $facility->source);

        $this->actingAs($admin)->delete(route('admin.region.facilities.destroy', $facility))->assertSessionHas('success');
        $this->assertDatabaseCount('facilities', 0);
    }

    public function test_osm_sync_imports_facilities_and_keeps_manual_ones(): void
    {
        Facility::create([
            'region_id' => $this->region->id,
            'name' => 'Posyandu Melati',
            'type' => FacilityType::Kesehatan,
            'latitude' => $this->region->latitude,
            'longitude' => $this->region->longitude,
            'source' => 'manual',
        ]);

        Http::fake([
            '*' => Http::response(['elements' => [
                ['type' => 'node', 'id' => 11, 'lat' => $this->region->latitude + 0.001, 'lon' => $this->region->longitude, 'tags' => ['amenity' => 'school', 'name' => 'SDN Mekar 1']],
                ['type' => 'way', 'id' => 22, 'center' => ['lat' => $this->region->latitude, 'lon' => $this->region->longitude + 0.001], 'tags' => ['amenity' => 'marketplace']],
                ['type' => 'node', 'id' => 33, 'lat' => $this->region->latitude, 'lon' => $this->region->longitude, 'tags' => ['amenity' => 'bench']],
            ]]),
        ]);

        $this->actingAs(User::factory()->admin()->create())
            ->post(route('admin.region.facilities.sync'))
            ->assertSessionHas('success');

        $this->assertDatabaseCount('facilities', 3); // 1 manual + 2 dari OSM (bench diabaikan)
        $school = Facility::where('osm_id', 'node/11')->firstOrFail();
        $this->assertSame(FacilityType::Sekolah, $school->type);
        $this->assertSame('SDN Mekar 1', $school->name);
        $this->assertSame(FacilityType::Pasar, Facility::where('osm_id', 'way/22')->firstOrFail()->type);

        // Sinkron ulang tidak menggandakan data
        $this->actingAs(User::factory()->admin()->create())->post(route('admin.region.facilities.sync'));
        $this->assertDatabaseCount('facilities', 3);
    }

    public function test_osm_failure_is_reported_without_crashing(): void
    {
        Http::fake(['*' => Http::response('Too many requests', 429)]);

        $this->actingAs(User::factory()->admin()->create())
            ->post(route('admin.region.facilities.sync'))
            ->assertRedirect()
            ->assertSessionHas('warning');
    }

    // ---------- Peta publik ----------

    public function test_public_map_lists_facilities_of_the_region_without_personal_data(): void
    {
        Facility::query()->delete();
        Facility::create([
            'region_id' => $this->region->id,
            'name' => 'Puskesmas Ampelgading',
            'type' => FacilityType::Kesehatan,
            'latitude' => $this->region->latitude,
            'longitude' => $this->region->longitude,
        ]);

        $json = $this->getJson(route('map.data'))->assertOk()->json();

        $this->assertCount(1, $json['facilities']);
        $this->assertSame('Puskesmas Ampelgading', $json['facilities'][0]['name']);
        $this->assertSame('kesehatan', $json['facilities'][0]['type']);
        $this->assertSame(['id', 'name', 'type', 'lat', 'lng'], array_keys($json['facilities'][0]));
    }

    public function test_public_map_is_open_to_guests_and_hides_personal_data(): void
    {
        $road = Category::where('slug', 'jalan-infrastruktur')->value('id');

        Report::factory(3)->create([
            'category_id' => $road,
            'latitude' => $this->region->latitude + 0.00123,
            'longitude' => $this->region->longitude + 0.00071,
            'location' => 'Jl. Mawar RT 2/RW 1',
            'status' => ReportStatus::Menunggu,
        ]);

        $response = $this->get(route('map'))->assertOk();
        $response->assertInertia(fn (Assert $page) => $page->component('map')->has('stats.cells', 1)->where('stats.cells.0.total', 3));

        $json = $this->getJson(route('map.data'))->assertOk()->json();

        $this->assertSame(3, $json['cells'][0]['total']);
        $this->assertSame('Jl. Mawar', $json['cells'][0]['label']);
        // Titik dibulatkan ke kotak ±275 m: bukan koordinat persis laporan
        $this->assertNotEquals(round($this->region->latitude + 0.00123, 5), $json['cells'][0]['lat']);
        $this->assertArrayNotHasKey('title', $json['cells'][0]);
        $this->assertStringNotContainsString('@', json_encode($json));
    }

    public function test_single_report_cells_have_no_street_label(): void
    {
        Report::factory()->create([
            'latitude' => $this->region->latitude,
            'longitude' => $this->region->longitude,
            'location' => 'Jl. Rumah Pak Budi No. 5',
        ]);

        $this->assertNull($this->getJson(route('map.data'))->json('cells.0.label'));
    }

    public function test_hotspots_rank_the_busiest_cells_first(): void
    {
        Report::factory(4)->create(['latitude' => $this->region->latitude + 0.01, 'longitude' => $this->region->longitude]);
        Report::factory(2)->create(['latitude' => $this->region->latitude, 'longitude' => $this->region->longitude]);

        $hotspots = $this->getJson(route('map.data'))->json('hotspots');

        $this->assertSame(4, $hotspots[0]['total']);
        $this->assertSame(2, $hotspots[1]['total']);
    }

    public function test_admin_map_lists_individual_reports(): void
    {
        $admin = User::factory()->admin()->create();
        $report = Report::factory()->create(['latitude' => $this->region->latitude, 'longitude' => $this->region->longitude]);

        $this->actingAs($admin)->get(route('admin.map'))
            ->assertInertia(fn (Assert $page) => $page
                ->component('admin/map')
                ->has('reports', 1)
                ->where('reports.0.id', $report->id));

        $this->actingAs(User::factory()->create())->get(route('admin.map'))->assertForbidden();
    }
}
