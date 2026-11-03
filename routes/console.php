<?php

use App\Enums\UserRole;
use App\Mail\TestMail;
use App\Models\Facility;
use App\Models\Region;
use App\Models\Report;
use App\Models\User;
use App\Services\FacilitySync;
use App\Services\ReportMaintenance;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Schedule;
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

// Hitung ulang skor prioritas laporan terbuka dan pantau SLA (umur laporan berubah seiring waktu).
Artisan::command('app:maintain-reports', function (ReportMaintenance $maintenance) {
    $result = $maintenance->run();

    $this->info("Skor dihitung ulang: {$result['rescored']}, peringatan SLA: {$result['warned']}, eskalasi: {$result['escalated']}.");
})->purpose('Menghitung ulang skor prioritas dan memantau SLA');

// Ambil sekolah, puskesmas, pasar, dan tempat ibadah di sekitar pusat wilayah dari OpenStreetMap.
Artisan::command('app:sync-facilities', function (FacilitySync $sync) {
    $region = Region::current();

    try {
        $result = $sync->sync($region);
    } catch (Throwable $e) {
        $this->error($e->getMessage());

        return 1;
    }

    $this->info("{$region->name}: {$result['created']} baru, {$result['updated']} diperbarui, {$result['removed']} dihapus.");
})->purpose('Sinkronisasi fasilitas penting dari OpenStreetMap');

Schedule::command('app:maintain-reports')->everyThirtyMinutes()->withoutOverlapping();

// Mengisi data contoh (akun, laporan bertitik, petugas, fasilitas) di sekitar wilayah yang diatur di .env.
Artisan::command('app:demo-data {--fresh : Kosongkan database lebih dulu (migrate:fresh)} {--reports= : Jumlah laporan contoh} {--force : Izinkan di production}', function () {
    if (app()->isProduction() && ! $this->option('force')) {
        $this->error('Perintah ini membuat akun dengan password "password". Di production tambahkan --force bila Anda yakin.');

        return 1;
    }

    // Wilayah yang sudah diatur dari dashboard dipertahankan saat database dikosongkan, supaya data contoh dibuat di sekitar wilayah itu
    $keptRegion = null;

    if ($this->option('fresh')) {
        try {
            $keptRegion = Region::query()->first()?->only(['name', 'type', 'district', 'city', 'province', 'latitude', 'longitude', 'zoom', 'sla_tinggi_hours', 'sla_sedang_hours', 'sla_rendah_hours']);
        } catch (Throwable) {
            // tabel belum ada: pakai bawaan .env
        }

        $this->components->task('Mengosongkan database', fn () => Artisan::call('migrate:fresh', ['--force' => true]) === 0);
    } elseif (User::where('email', 'admin@demo.test')->exists()) {
        $this->error('Data demo sudah ada. Jalankan dengan --fresh untuk membuatnya ulang (semua data lama akan dihapus).');

        return 1;
    }

    if ($this->option('reports')) {
        config(['region.demo_reports' => (int) $this->option('reports')]);
    }

    // Wilayah: yang sudah diatur di dashboard, atau REGION_* di .env bila belum ada
    $region = Region::resolve();
    $region->update($keptRegion ?? Region::defaults());

    $this->components->task('Mengisi data contoh', fn () => Artisan::call('db:seed', ['--class' => DatabaseSeeder::class, '--force' => true]) === 0);

    $this->newLine();
    $this->info("Wilayah: {$region->name} (titik {$region->latitude}, {$region->longitude})");
    $this->table(['Peran', 'Email', 'Password'], [
        ['Admin', 'admin@demo.test', 'password'],
        ['Lurah', 'lurah@demo.test', 'password'],
        ['Petugas lapangan', 'petugas@demo.test', 'password'],
        ['Warga', 'warga@demo.test', 'password'],
    ]);
    $this->line('Laporan: '.Report::count().' | Fasilitas: '.Facility::count().' | Pengguna: '.User::count());
})->purpose('Membuat data contoh di sekitar wilayah yang diatur di dashboard (atau .env)');
