<?php

namespace Tests\Feature;

use App\Models\Report;
use App\Models\User;
use App\Notifications\ReportEvent;
use Illuminate\Foundation\Testing\RefreshDatabase;
use NotificationChannels\WebPush\WebPushChannel;
use Tests\TestCase;

/** Push notification ke HP: langganan perangkat dan pemilihan kanal. */
class PushNotificationTest extends TestCase
{
    use RefreshDatabase;

    private function subscription(): array
    {
        return [
            'endpoint' => 'https://fcm.googleapis.com/fcm/send/abc123',
            'keys' => ['auth' => 'kunci-auth', 'p256dh' => 'kunci-p256dh'],
            'contentEncoding' => 'aes128gcm',
        ];
    }

    private function enableVapid(): void
    {
        config(['webpush.vapid.public_key' => 'publik', 'webpush.vapid.private_key' => 'privat']);
    }

    public function test_user_can_subscribe_and_unsubscribe_a_device(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)->postJson(route('push.store'), $this->subscription())->assertOk()->assertJson(['subscribed' => true]);
        $this->assertSame(1, $user->pushSubscriptions()->count());

        // Langganan yang sama tidak digandakan
        $this->actingAs($user)->postJson(route('push.store'), $this->subscription())->assertOk();
        $this->assertSame(1, $user->pushSubscriptions()->count());

        $this->actingAs($user)->deleteJson(route('push.destroy'), ['endpoint' => $this->subscription()['endpoint']])->assertOk();
        $this->assertSame(0, $user->pushSubscriptions()->count());
    }

    public function test_guests_cannot_subscribe(): void
    {
        $this->postJson(route('push.store'), $this->subscription())->assertUnauthorized();
    }

    public function test_endpoints_outside_known_push_services_are_rejected(): void
    {
        $user = User::factory()->create();

        foreach (['http://fcm.googleapis.com/x', 'https://127.0.0.1/hook', 'https://evil.example.test/push', 'https://fcm.googleapis.com.evil.test/x'] as $endpoint) {
            $this->actingAs($user)
                ->postJson(route('push.store'), [...$this->subscription(), 'endpoint' => $endpoint])
                ->assertStatus(422);
        }

        $this->assertSame(0, $user->pushSubscriptions()->count());
    }

    public function test_invalid_subscription_is_rejected(): void
    {
        $this->actingAs(User::factory()->create())
            ->postJson(route('push.store'), ['endpoint' => 'bukan-url'])
            ->assertUnprocessable();
    }

    public function test_push_channel_is_used_only_when_configured_and_subscribed(): void
    {
        $petugas = User::factory()->petugas()->create();
        $notification = ReportEvent::assigned(Report::factory()->create());

        // Tanpa kunci VAPID dan tanpa langganan
        $this->assertNotContains(WebPushChannel::class, $notification->via($petugas));

        // Kunci ada, tetapi belum berlangganan
        $this->enableVapid();
        $this->assertNotContains(WebPushChannel::class, $notification->via($petugas));

        // Berlangganan: kanal push ikut dipakai
        $petugas->updatePushSubscription('https://updates.push.services.mozilla.com/wpush/v2/xyz', 'p256', 'auth');
        $this->assertContains(WebPushChannel::class, $notification->via($petugas));
    }

    public function test_push_message_carries_the_target_url(): void
    {
        $report = Report::factory()->create();
        $petugas = User::factory()->petugas()->create();

        $message = ReportEvent::assigned($report)->toWebPush($petugas)->toArray();

        $this->assertSame('Tugas baru untuk Anda', $message['title']);
        $this->assertSame(route('tasks.show', $report, absolute: false), $message['data']['url']);
    }

    public function test_public_key_is_shared_with_pages_only_when_push_is_configured(): void
    {
        $user = User::factory()->create();

        // Kunci VAPID di .env pengembang tidak boleh memengaruhi hasil tes
        config(['webpush.vapid.public_key' => null, 'webpush.vapid.private_key' => null]);

        $this->actingAs($user)->get(route('reports.index'))->assertInertia(fn ($page) => $page->where('push.publicKey', null));

        $this->enableVapid();

        $this->actingAs($user)->get(route('reports.index'))->assertInertia(fn ($page) => $page->where('push.publicKey', 'publik'));
    }
}
