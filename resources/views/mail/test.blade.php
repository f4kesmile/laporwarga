<x-mail::message>
# Pengaturan email berfungsi

Jika Anda membaca email ini, aplikasi **{{ config('app.name') }}** berhasil mengirim email lewat server yang Anda atur. Verifikasi akun dan pemberitahuan status laporan akan sampai ke warga.

<x-mail::panel>
Server: **{{ $host }}**

Pengirim: **{{ $from }}**

Dikirim: **{{ $sentAt }}**
</x-mail::panel>

Salam,<br>
Tim {{ config('app.name') }}
</x-mail::message>
