@props(['url'])
<tr>
<td class="header">
<a href="{{ $url }}" style="display: inline-block; text-decoration: none;">
<table align="center" cellpadding="0" cellspacing="0" role="presentation">
<tr>
<td style="padding-right: 10px;">
<img src="{{ url('icons/icon-192.png') }}" width="40" height="40" alt="" style="display: block; width: 40px; height: 40px; border-radius: 10px;">
</td>
<td style="font-size: 21px; font-weight: 700; color: #1b1826; letter-spacing: -0.02em;">{!! $slot !!}</td>
</tr>
</table>
</a>
</td>
</tr>
