<x-mail::message>
# Halo, {{ $name }}

{{ $intro }}

<x-mail::panel>
**{{ $ticket }}**

{{ $title }}

Status: **{{ $status }}**
</x-mail::panel>

@if ($response)
Tanggapan dari petugas:

> {{ $response }}

@endif
<x-mail::button :url="$url">
Lihat laporan
</x-mail::button>

Salam,<br>
Tim {{ config('app.name') }}

<x-slot:subcopy>
Jika tombol "Lihat laporan" tidak bisa diklik, salin dan tempel tautan berikut ke browser Anda:
<span class="break-all">[{{ $url }}]({{ $url }})</span>
</x-slot:subcopy>
</x-mail::message>
