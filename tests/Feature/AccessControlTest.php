<?php

namespace Tests\Feature;

use App\Models\Report;
use App\Models\User;
use App\Notifications\ReportUpdated;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

/** Pembatasan akses berdasarkan peran (F-02) dan fitur akun. */
class AccessControlTest extends TestCase
{
    use RefreshDatabase;

    public function test_warga_cannot_open_admin_pages(): void
    {
        $this->seedCategories();
        $warga = User::factory()->create();
        $report = Report::factory()->create();

        $this->actingAs($warga)->get(route('admin.dashboard'))->assertForbidden();
        $this->actingAs($warga)->get(route('admin.reports.index'))->assertForbidden();
        $this->actingAs($warga)->put(route('admin.reports.update', $report), ['status' => 'selesai'])->assertForbidden();
        $this->actingAs($warga)->get(route('admin.categories.index'))->assertForbidden();
        $this->actingAs($warga)->get(route('admin.users.index'))->assertForbidden();
    }

    public function test_forbidden_pages_render_the_custom_error_page(): void
    {
        $this->actingAs(User::factory()->create())
            ->get(route('admin.dashboard'))
            ->assertInertia(fn (Assert $page) => $page->component('error')->where('status', 403));
    }

    public function test_admin_can_open_category_and_user_pages(): void
    {
        $this->seedCategories();
        $admin = User::factory()->admin()->create();

        $this->actingAs($admin)->get(route('admin.categories.index'))->assertOk();
        $this->actingAs($admin)->get(route('admin.users.index'))->assertOk();
    }

    public function test_security_settings_require_password_confirmation(): void
    {
        $this->actingAs(User::factory()->create())
            ->get(route('security.edit'))
            ->assertRedirect(route('password.confirm'));
    }

    public function test_opening_a_notification_marks_it_read_and_follows_its_link(): void
    {
        $this->seedCategories();
        $report = Report::factory()->create();
        $report->user->notify(new ReportUpdated($report, statusChanged: true));
        $notification = $report->user->notifications()->first();

        $this->actingAs($report->user)
            ->get(route('notifications.show', $notification->id))
            ->assertRedirect(route('reports.show', $report, absolute: false));

        $this->assertNotNull($notification->refresh()->read_at);
    }

    public function test_user_cannot_open_someone_elses_notification(): void
    {
        $this->seedCategories();
        $report = Report::factory()->create();
        $report->user->notify(new ReportUpdated($report, statusChanged: true));

        $this->actingAs(User::factory()->create())
            ->get(route('notifications.show', $report->user->notifications()->first()->id))
            ->assertNotFound();
    }

    public function test_user_can_delete_their_account_with_password(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)->delete(route('profile.destroy'), ['password' => 'password'])->assertRedirect(route('home'));

        $this->assertModelMissing($user);
        $this->assertGuest();
    }
}
