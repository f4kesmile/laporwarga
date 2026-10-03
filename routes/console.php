<?php

use App\Enums\UserRole;
use App\Mail\TestMail;
use App\Models\User;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rules\Password;

use function Laravel\Prompts\password;
use function Laravel\Prompts\text;

// Membuat akun admin pertama di production (seeder demo tidak dipakai di sana).
Artisan::command('app:create-admin', function () {
    $data = [
        'name' => text('Nama petugas', required: true),
        'email' => text('Email', required: true),
        'password' => password('Password (min. 8 karakter)', required: true),
    ];

    $validator = Validator::make($data, [
        'name' => ['required', 'string', 'max:100'],
        'email' => ['required', 'email', 'max:150', 'unique:users,email'],
        'password' => ['required', Password::defaults()],
    ]);

    if ($validator->fails()) {
        foreach ($validator->errors()->all() as $message) {
            $this->error($message);
        }

        return 1;
    }

    $user = User::forceCreate([...$data, 'role' => UserRole::Admin, 'email_verified_at' => now()]);

    $this->info("Akun admin {$user->email} berhasil dibuat.");
})->purpose('Membuat akun admin kelurahan');

// Menguji pengaturan email (SMTP) dan menampilkan penyebab bila gagal.
Artisan::command('app:test-mail {email : Alamat tujuan email uji}', function (string $email) {
    $mailer = config('mail.default');
    $host = config("mail.mailers.{$mailer}.host");
    $port = config("mail.mailers.{$mailer}.port");

    $this->line('Mailer: '.$mailer.($host ? " ({$host}:{$port})" : ''));

    if ($mailer === 'log') {
        $this->warn('Mailer "log" hanya menulis email ke storage/logs/laravel.log, tidak mengirim sungguhan.');
    }

    try {
        Mail::to($email)->send(new TestMail);
    } catch (Throwable $e) {
        $this->error('Gagal mengirim: '.$e->getMessage());
        $this->line('Periksa MAIL_HOST, MAIL_PORT, MAIL_USERNAME, dan MAIL_PASSWORD. Di Render gratis, port 25, 465, dan 587 diblokir: pakai port 2525 atau layanan berbasis API.');

        return 1;
    }

    $this->info("Email uji terkirim ke {$email}. Cek kotak masuk (dan folder spam).");
})->purpose('Menguji pengaturan email (SMTP)');
