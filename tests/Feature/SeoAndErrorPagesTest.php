<?php

namespace Tests\Feature;

use App\Support\PhoneNumber;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

/** SEO (meta tag, robots, sitemap), halaman galat bergaya aplikasi, dan perapian nomor HP. */
class SeoAndErrorPagesTest extends TestCase
{
    use RefreshDatabase;

    public function test_landing_page_has_seo_meta_tags_and_structured_data(): void
    {
        $this->seedCategories();

        $this->get('/')
            ->assertOk()
            ->assertSee('<meta name="robots" content="index,follow,max-image-preview:large">', false)
            ->assertSee('<link rel="canonical" href="'.url('/').'">', false)
            ->assertSee('property="og:image" content="'.asset('images/og-image.jpg').'"', false)
            ->assertSee('name="twitter:card" content="summary_large_image"', false)
            ->assertSee('application/ld+json', false)
            ->assertSee('GovernmentService', false);
    }

    public function test_private_and_account_pages_are_marked_noindex(): void
    {
        $this->get('/login')->assertOk()->assertSee('content="noindex,nofollow"', false)->assertDontSee('rel="canonical"', false);
    }

    public function test_robots_txt_blocks_private_areas_and_points_to_the_sitemap(): void
    {
        $this->get('/robots.txt')
            ->assertOk()
            ->assertHeader('Content-Type', 'text/plain; charset=UTF-8')
            ->assertSee('Disallow: /admin', false)
            ->assertSee('Disallow: /laporan', false)
            ->assertSee('Sitemap: '.url('/sitemap.xml'), false);
    }

    public function test_sitemap_lists_only_public_pages(): void
    {
        $response = $this->get('/sitemap.xml')->assertOk();

        $this->assertStringContainsString('application/xml', $response->headers->get('Content-Type'));
        $response->assertSee('<loc>'.url('/').'</loc>', false)->assertSee('<loc>'.url('/peta').'</loc>', false);
        $response->assertDontSee('/admin', false);
    }

    public function test_missing_pages_render_the_custom_error_page_with_status_404(): void
    {
        $this->get('/halaman-yang-tidak-ada')
            ->assertNotFound()
            ->assertInertia(fn (Assert $page) => $page->component('error')->where('status', 404));
    }

    public function test_wrong_http_method_renders_the_custom_error_page(): void
    {
        $this->post('/peta')
            ->assertStatus(405)
            ->assertInertia(fn (Assert $page) => $page->component('error')->where('status', 405));
    }

    public function test_phone_numbers_are_cleaned_of_separators(): void
    {
        $this->assertSame('081234567890', PhoneNumber::normalize('0812-3456 7890'));
        $this->assertSame('+6281234567890', PhoneNumber::normalize('+62 812 3456 7890'));
        $this->assertSame('081234567890', PhoneNumber::normalize('(0812) 3456.7890'));
        $this->assertNull(PhoneNumber::normalize('   '));
        $this->assertNull(PhoneNumber::normalize(null));
    }

    public function test_registration_accepts_a_formatted_phone_number_and_stores_it_clean(): void
    {
        Notification::fake();

        $this->post('/register', [
            'name' => 'Dewi Lestari',
            'email' => 'dewi@contoh.test',
            'phone' => '0812-3456 7890',
            'password' => 'Rahasia123',
            'password_confirmation' => 'Rahasia123',
        ])->assertRedirect(route('verification.notice'));

        $this->assertDatabaseHas('users', ['email' => 'dewi@contoh.test', 'phone' => '081234567890']);
    }

    public function test_registration_accepts_a_long_but_valid_email(): void
    {
        Notification::fake();

        $email = str_repeat('a', 60).'.'.str_repeat('b', 60).'@'.str_repeat('c', 50).'.test';

        $this->post('/register', [
            'name' => 'Email Panjang',
            'email' => $email,
            'password' => 'Rahasia123',
            'password_confirmation' => 'Rahasia123',
        ])->assertSessionDoesntHaveErrors('email');
    }
}
