<?php

namespace App\Mail;

use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;

/** Email uji untuk memastikan pengaturan SMTP benar (php artisan app:test-mail). */
class TestMail extends Mailable
{
    public function envelope(): Envelope
    {
        return new Envelope(subject: 'Uji email '.config('app.name'));
    }

    public function content(): Content
    {
        $mailer = config('mail.default');

        return new Content(markdown: 'mail.test', with: [
            'host' => config("mail.mailers.{$mailer}.host") ?: $mailer,
            'from' => config('mail.from.address'),
            'sentAt' => now('Asia/Jakarta')->translatedFormat('j F Y, H.i').' WIB',
        ]);
    }
}
