<x-mail::message>
{{-- Sapaan --}}
@if (! empty($greeting))
# {{ $greeting }}
@else
@if ($level === 'error')
# Ada masalah
@else
# Halo!
@endif
@endif

{{-- Pembuka --}}
@foreach ($introLines as $line)
{{ $line }}

@endforeach

{{-- Tombol aksi --}}
@isset($actionText)
<?php
    $color = match ($level) {
        'success', 'error' => $level,
        default => 'primary',
    };
?>
<x-mail::button :url="$actionUrl" :color="$color">
{{ $actionText }}
</x-mail::button>
@endisset

{{-- Penutup --}}
@foreach ($outroLines as $line)
{{ $line }}

@endforeach

{{-- Salam --}}
@if (! empty($salutation))
{{ $salutation }}
@else
Salam,<br>
Tim {{ config('app.name') }}
@endif

{{-- Tautan cadangan bila tombol tidak bisa diklik --}}
@isset($actionText)
<x-slot:subcopy>
Jika tombol "{{ $actionText }}" tidak bisa diklik, salin dan tempel tautan berikut ke browser Anda:
<span class="break-all">[{{ $displayableActionUrl }}]({{ $actionUrl }})</span>
</x-slot:subcopy>
@endisset
</x-mail::message>
