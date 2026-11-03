<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Report;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

/** Kelola kategori & pengguna dari panel admin (data master). */
class AdminDataTest extends TestCase
{
    use RefreshDatabase;

    private function admin(): User
    {
        return User::factory()->admin()->create();
    }

    public function test_admin_sees_categories_with_fallback_last(): void
    {
        $this->seedCategories();

        $this->actingAs($this->admin())
            ->get(route('admin.categories.index'))
            ->assertInertia(fn (Assert $page) => $page
                ->component('admin/categories/index')
                ->where('categories.'.(Category::count() - 1).'.is_fallback', true));
    }

    public function test_admin_can_add_and_rename_a_category(): void
    {
        $admin = $this->admin();

        $this->actingAs($admin)
            ->post(route('admin.categories.store'), ['name' => 'Pohon Tumbang', 'description' => 'pohon roboh, dahan patah'])
            ->assertSessionHasNoErrors();

        $category = Category::where('slug', 'pohon-tumbang')->firstOrFail();

        $this->actingAs($admin)
            ->put(route('admin.categories.update', $category), ['name' => 'Pohon & Taman', 'description' => ''])
            ->assertSessionHasNoErrors();

        $this->assertSame('Pohon & Taman', $category->refresh()->name);
        $this->assertSame('pohon-tumbang', $category->slug); // kode unik tidak berubah saat diganti nama
    }

    public function test_category_names_must_be_unique(): void
    {
        $this->seedCategories();

        $this->actingAs($this->admin())
            ->post(route('admin.categories.store'), ['name' => 'Lainnya'])
            ->assertSessionHasErrors('name');
    }

    public function test_deleting_a_category_moves_its_reports_to_lainnya(): void
    {
        $this->seedCategories();
        $category = Category::where('slug', '!=', 'lainnya')->firstOrFail();
        $report = Report::factory()->create(['category_id' => $category->id]);

        $this->actingAs($this->admin())->delete(route('admin.categories.destroy', $category));

        $this->assertModelMissing($category);
        $this->assertSame('lainnya', $report->refresh()->category->slug);
    }

    public function test_fallback_category_cannot_be_deleted(): void
    {
        $this->seedCategories();
        $fallback = Category::where('slug', 'lainnya')->firstOrFail();

        $this->actingAs($this->admin())->delete(route('admin.categories.destroy', $fallback));

        $this->assertModelExists($fallback);
    }

    public function test_admin_can_search_and_filter_users(): void
    {
        $admin = User::factory()->admin()->create(['name' => 'Admin Uji', 'email' => 'admin.uji@contoh.test']);
        User::factory()->create(['name' => 'Budi Zxqv', 'email' => 'budi.zxqv@contoh.test']);
        User::factory()->create(['name' => 'Rina Wati', 'email' => 'rina.wati@contoh.test']);

        $this->actingAs($admin)
            ->get(route('admin.users.index', ['search' => 'zxqv']))
            ->assertInertia(fn (Assert $page) => $page
                ->component('admin/users/index')
                ->loadDeferredProps(fn (Assert $reload) => $reload
                    ->has('users.data', 1)
                    ->where('users.data.0.name', 'Budi Zxqv')));

        $this->actingAs($admin)
            ->get(route('admin.users.index', ['role' => 'admin']))
            ->assertInertia(fn (Assert $page) => $page->where('counts.warga', 2)->loadDeferredProps(fn (Assert $reload) => $reload->has('users.data', 1)));
    }

    public function test_users_can_be_sorted_and_page_size_is_whitelisted(): void
    {
        $admin = User::factory()->admin()->create(['name' => 'Zed Admin']);
        User::factory()->create(['name' => 'Aaron Warga']);
        User::factory(12)->create();

        $this->actingAs($admin)
            ->get(route('admin.users.index', ['sort' => 'nama', 'dir' => 'asc', 'per_page' => 25]))
            ->assertInertia(fn (Assert $page) => $page->loadDeferredProps(fn (Assert $reload) => $reload
                ->has('users.data', 14)
                ->where('users.per_page', 25)
                ->where('users.data.0.name', 'Aaron Warga')));

        $this->actingAs($admin)->get(route('admin.users.index', ['per_page' => 9999]))->assertSessionHasErrors('per_page');
        $this->actingAs($admin)->get(route('admin.users.index', ['sort' => 'password']))->assertSessionHasErrors('sort');
    }

    public function test_listing_indexes_exist(): void
    {
        $this->assertTrue(\Illuminate\Support\Facades\Schema::hasIndex('reports', 'reports_status_created_idx'));
        $this->assertTrue(\Illuminate\Support\Facades\Schema::hasIndex('users', 'users_role_created_idx'));
    }

    public function test_admin_can_create_a_verified_account(): void
    {
        $this->actingAs($this->admin())
            ->post(route('admin.users.store'), [
                'name' => 'Petugas Baru',
                'email' => 'petugas@contoh.test',
                'role' => 'admin',
                'password' => 'Rahasia123',
                'email_verified' => true,
            ])
            ->assertSessionHasNoErrors();

        $user = User::where('email', 'petugas@contoh.test')->firstOrFail();
        $this->assertTrue($user->isAdmin());
        $this->assertTrue($user->hasVerifiedEmail());
    }

    public function test_editing_without_password_keeps_the_old_one(): void
    {
        $user = User::factory()->create();
        $hash = $user->password;

        $this->actingAs($this->admin())
            ->put(route('admin.users.update', $user), [
                'name' => 'Nama Baru',
                'email' => $user->email,
                'role' => 'warga',
                'password' => '',
                'email_verified' => true,
            ])
            ->assertSessionHasNoErrors();

        $this->assertSame('Nama Baru', $user->refresh()->name);
        $this->assertSame($hash, $user->password);
    }

    public function test_admin_cannot_demote_or_delete_themselves(): void
    {
        $admin = $this->admin();

        $this->actingAs($admin)->put(route('admin.users.update', $admin), [
            'name' => $admin->name,
            'email' => $admin->email,
            'role' => 'warga',
            'email_verified' => true,
        ]);
        $this->actingAs($admin)->delete(route('admin.users.destroy', $admin));

        $this->assertTrue($admin->refresh()->isAdmin());
        $this->assertModelExists($admin);
    }
}
