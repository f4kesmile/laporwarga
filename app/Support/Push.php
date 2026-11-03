<?php

namespace App\Support;

use NotificationChannels\WebPush\WebPushChannel;
use NotificationChannels\WebPush\WebPushMessage;

/**
 * Push notification ke HP/browser (Web Push + VAPID). Aktif hanya bila kunci VAPID sudah diisi
 * dan penerima pernah mengizinkan notifikasi di perangkatnya.
 */
class Push
{
    public static function enabled(): bool
    {
        return filled(config('webpush.vapid.public_key')) && filled(config('webpush.vapid.private_key'));
    }

    /**
     * Kanal push untuk penerima ini (kosong bila belum berlangganan).
     *
     * @return array<int, class-string>
     */
    public static function channels(object $notifiable): array
    {
        if (! self::enabled() || ! method_exists($notifiable, 'pushSubscriptions')) {
            return [];
        }

        return $notifiable->pushSubscriptions()->exists() ? [WebPushChannel::class] : [];
    }

    public static function message(string $title, string $body, string $url, ?string $tag = null): WebPushMessage
    {
        return (new WebPushMessage)
            ->title($title)
            ->body($body)
            ->icon('/icons/icon-192.png')
            ->badge('/icons/icon-192.png')
            ->tag($tag ?? 'laporwarga')
            ->data(['url' => $url]);
    }
}
