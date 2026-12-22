<div style="text-align:center; font-size:8pt; color:#888;">
    {{ $institution_name ?? '' }} — Merit List · Generated
    {{ \Carbon\Carbon::parse($generated_at)->format('d M Y H:i') }}
</div>