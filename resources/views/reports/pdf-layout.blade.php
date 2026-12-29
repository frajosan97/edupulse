@php
    $resolvedLogo = $logoDataUri ?? null;
    if (!$resolvedLogo && !empty($logoPath) && is_file($logoPath) && is_readable($logoPath)) {
        $mime = mime_content_type($logoPath) ?: 'image/png';
        $resolvedLogo = 'data:' . $mime . ';base64,' . base64_encode(file_get_contents($logoPath));
    } elseif (!$resolvedLogo && !empty($logoUrl)) {
        $resolvedLogo = $logoUrl;
    }

    $generatedAt = $generatedAt ?? now();
@endphp
<!DOCTYPE html>
<html lang="en">

<head>
    <meta charset="UTF-8">
    <title>@yield('title') | {{ $brand['short_name'] ?? $brand['name'] ?? 'Report' }}</title>
    <style>
        /* ============================================================
         * PAGE SETUP
         * Paper size and orientation are controlled by the Spatie builder
         * (->format('a4')->landscape() / ->portrait()).
         * ============================================================ */
        @page {
            margin: 12mm 12mm 20mm 12mm;

            @bottom-left {
                content: "{{ $brand['generated_by'] ?? '' }}{{ !empty($contacts['phone']) ? '  •  Tel: ' . $contacts['phone'] : '' }}{{ !empty($contacts['email']) ? '  •  ' . $contacts['email'] : '' }}{{ !empty($contacts['address']) ? '  •  ' . $contacts['address'] : '' }}";
                font-family: 'DejaVu Sans', sans-serif;
                font-size: 7.5pt;
                color:
                    {{ $colors['slate_500'] ?? '#64748b' }}
                ;
                border-top: 4px solid
                    {{ $colors['primary'] ?? '#0071BC' }}
                ;
                padding-top: 1mm;
            }

            @bottom-right {
                content: "Page " counter(page) " of " counter(pages);
                font-family: 'DejaVu Sans', sans-serif;
                font-size: 8pt;
                font-weight: 600;
                color:
                    {{ $colors['slate_500'] ?? '#64748b' }}
                ;
                border-top: 4px solid
                    {{ $colors['primary'] ?? '#0071BC' }}
                ;
                padding-top: 1mm;
            }
        }

        /* ============================================================
         * BASE
         * ============================================================ */
        * {
            box-sizing: border-box;
        }

        html,
        body {
            margin: 0;
            padding: 0;
        }

        body {
            font-family: 'DejaVu Sans', sans-serif;
            font-size: 10pt;
            color:
                {{ $colors['slate_900'] ?? '#111827' }}
            ;
            line-height: 1.45;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
        }

        /* ============================================================
         * HEADER — thick primary line, 2px gap, thin primary line
         * ============================================================ */
        .doc-header {
            width: 100%;
            padding-bottom: 8px;
            border-bottom: 4px solid
                {{ $colors['primary'] ?? '#0071BC' }}
            ;
        }

        .doc-header-rule {
            height: 2px;
            background:
                {{ $colors['primary'] ?? '#0071BC' }}
            ;
            margin-top: 2px;
            margin-bottom: 16px;
        }

        .doc-header table {
            width: 100%;
            border-collapse: collapse;
        }

        .doc-header td {
            vertical-align: middle;
            padding: 0;
        }

        .doc-header .logo {
            width: 72px;
            padding-right: 12px;
        }

        .doc-header .logo img {
            display: block;
            height: 48px;
            width: auto;
            max-width: 72px;
            object-fit: contain;
        }

        .doc-header .title {
            text-align: right;
        }

        .doc-header h1 {
            font-size: 15pt;
            font-weight: 700;
            margin: 0 0 2px 0;
            color:
                {{ $colors['primary'] ?? '#0071BC' }}
            ;
            line-height: 1.2;
        }

        .doc-header .subtitle {
            font-size: 9pt;
            color:
                {{ $colors['slate_700'] ?? '#334155' }}
            ;
            font-weight: 600;
        }

        .doc-header .meta {
            font-size: 8pt;
            color:
                {{ $colors['slate_500'] ?? '#64748b' }}
            ;
            margin-top: 2px;
        }

        /* ============================================================
         * SECTION HEADING
         * ============================================================ */
        .section-header {
            margin-bottom: 10px;
            padding-bottom: 6px;
            border-bottom: 1px solid
                {{ $colors['slate_200'] ?? '#e2e8f0' }}
            ;
            page-break-after: avoid;
            break-after: avoid;
        }

        .section-header h2 {
            font-size: 11pt;
            font-weight: 700;
            margin: 0;
            color:
                {{ $colors['slate_900'] ?? '#111827' }}
            ;
            text-transform: uppercase;
            letter-spacing: 0.5px;
        }

        .section-header .section-meta {
            font-size: 8.5pt;
            color:
                {{ $colors['slate_500'] ?? '#64748b' }}
            ;
            margin-top: 2px;
        }

        /* ============================================================
         * DATA TABLE — paginates across pages, thead repeats
         * ============================================================ */
        table.data {
            width: 100%;
            border-collapse: collapse;
            font-size: 9.5pt;
            table-layout: fixed;
            page-break-inside: auto;
        }

        table.data thead {
            display: table-header-group;
        }

        table.data tr {
            page-break-inside: avoid;
            break-inside: avoid;
        }

        table.data thead th {
            background:
                {{ $colors['primary'] ?? '#0071BC' }}
            ;
            color: #fff;
            text-align: left;
            padding: 7px 8px;
            font-size: 8pt;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 0.4px;
            border: 1px solid
                {{ $colors['primary'] ?? '#0071BC' }}
            ;
            vertical-align: middle;
        }

        table.data tbody td {
            padding: 6px 8px;
            border: 1px solid
                {{ $colors['slate_200'] ?? '#e2e8f0' }}
            ;
            vertical-align: top;
            word-wrap: break-word;
            overflow-wrap: anywhere;
        }

        table.data tbody tr:nth-child(even) td {
            background:
                {{ $colors['slate_50'] ?? '#f8fafc' }}
            ;
        }

        table.data tfoot td {
            padding: 7px 8px;
            background:
                {{ $colors['slate_50'] ?? '#f8fafc' }}
            ;
            border: 1px solid
                {{ $colors['slate_200'] ?? '#e2e8f0' }}
            ;
            border-top: 2px solid
                {{ $colors['primary'] ?? '#0071BC' }}
            ;
            font-weight: 700;
        }

        table.data td.num,
        table.data th.num {
            text-align: right;
            font-variant-numeric: tabular-nums;
        }

        table.data td.center,
        table.data th.center {
            text-align: center;
        }

        table.data td.name {
            text-transform: capitalize;
        }

        table.data .nowrap,
        table.data th.nowrap,
        table.data td.nowrap {
            white-space: nowrap;
            word-break: keep-all;
        }

        table.data td.mono {
            font-family: 'DejaVu Mono', monospace;
            font-size: 8.5pt;
            color:
                {{ $colors['slate_500'] ?? '#64748b' }}
            ;
        }

        table.data .sub-value {
            font-size: 8pt;
            color:
                {{ $colors['slate_500'] ?? '#64748b' }}
            ;
            margin-top: 1px;
        }

        table.data .text-muted {
            color:
                {{ $colors['slate_500'] ?? '#64748b' }}
            ;
        }

        table.data .empty-row td {
            text-align: center;
            padding: 20px;
            color:
                {{ $colors['slate_500'] ?? '#64748b' }}
            ;
            font-style: italic;
            font-size: 9pt;
        }

        /* ============================================================
         * STATUS PILLS
         * ============================================================ */
        .pill {
            display: inline-block;
            padding: 2px 8px;
            border-radius: 9px;
            font-size: 7.5pt;
            font-weight: 700;
            text-transform: capitalize;
            background:
                {{ $colors['slate_200'] ?? '#e2e8f0' }}
            ;
            color:
                {{ $colors['slate_700'] ?? '#334155' }}
            ;
            white-space: nowrap;
        }

        .pill-active,
        .pill-approved,
        .pill-open,
        .pill-completed,
        .pill-accepted,
        .pill-consent {
            background:
                {{ $colors['primary_soft'] ?? '#0071BC1A' }}
            ;
            color:
                {{ $colors['primary'] ?? '#0071BC' }}
            ;
        }

        .pill-pending,
        .pill-in_progress,
        .pill-in-progress {
            background: #FEF3C7;
            color: #92400E;
        }

        .pill-rejected,
        .pill-closed,
        .pill-declined {
            background: #FFE4E6;
            color:
                {{ $colors['red_dark'] ?? '#991b1b' }}
            ;
        }

        .pill-suspended,
        .pill-inactive,
        .pill-unknown {
            background:
                {{ $colors['slate_200'] ?? '#e2e8f0' }}
            ;
            color:
                {{ $colors['slate_700'] ?? '#334155' }}
            ;
        }

        /* ============================================================
         * UTILITIES
         * ============================================================ */
        .page-break {
            page-break-before: always;
        }

        .small {
            font-size: 8pt;
            color:
                {{ $colors['slate_500'] ?? '#64748b' }}
            ;
        }
    </style>
</head>

<body>

    {{-- ============================================================
    HEADER
    ============================================================ --}}
    <div class="doc-header">
        <table>
            <tr>
                <td class="logo">
                    @if ($resolvedLogo)
                        <img src="{{ $resolvedLogo }}" alt="{{ $brand['short_name'] ?? 'Logo' }}">
                    @endif
                </td>
                <td class="title">
                    <h1>{{ $brand['county'] ?? $brand['name'] ?? 'School' }}</h1>
                    @if (!empty($brand['tagline']))
                        <div class="subtitle">{{ $brand['tagline'] }}</div>
                    @endif
                    <div class="meta">
                        @yield('title') &nbsp;&bull;&nbsp;
                        Generated {{ $generatedAt->format('F j, Y \a\t g:i A') }}
                    </div>
                </td>
            </tr>
        </table>
    </div>

    <div class="doc-header-rule"></div>

    {{-- ============================================================
    CONTENT
    ============================================================ --}}
    @yield('content')

</body>

</html>