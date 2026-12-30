@php
    $themes = data_get($page, 'props.context.data.themes', []);
    $logo = data_get($page, 'props.context.data.images.logo', null);

    $cssVariables = $themes['css_variables'] ?? '';

    $appearance = $appearance ?? 'system';
@endphp

<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">

<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">

    {{-- Initialize appearance before the page renders --}}
    <script>
        (function () {
            try {
                const appearance =
                    localStorage.getItem('appearance') || @json($appearance);

                const prefersDark = window.matchMedia(
                    '(prefers-color-scheme: dark)'
                ).matches;

                const isDark =
                    appearance === 'dark' ||
                    (appearance === 'system' && prefersDark);

                document.documentElement.classList.toggle('dark', isDark);

                document.documentElement.style.colorScheme =
                    isDark ? 'dark' : 'light';
            } catch (error) {
                document.documentElement.classList.remove('dark');
                document.documentElement.style.colorScheme = 'light';
            }
        })();
    </script>

    <link rel="icon" href={{ $logo ?? "/favicon.ico" }} sizes="any">
    <link rel="icon" href={{ $logo ?? "/favicon.ico" }} type="image/svg+xml">
    <link rel="apple-touch-icon" href={{ $logo ?? "/apple-touch-icon.png" }}>

    @fonts

    @viteReactRefresh

    {{-- Load the application stylesheet first --}}
    @vite([
        'resources/css/app.css',
        'resources/js/app.tsx',
        "resources/js/pages/{$page['component']}.tsx"
    ])

    {{-- Tenant branding overrides application defaults --}}
    @if (filled($cssVariables))
        <style id="tenant-theme-variables">
            {!! $cssVariables !!}
        </style>
    @endif

    <x-inertia::head>
        <title>{{ config('app.name', 'Laravel') }}</title>
    </x-inertia::head>
</head>

<body class="font-sans antialiased">
    <x-inertia::app />
</body>

</html>