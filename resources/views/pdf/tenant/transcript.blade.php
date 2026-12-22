<!DOCTYPE html>
<html lang="en">

<head>
    <meta charset="UTF-8">

    <meta name="viewport" content="width=device-width, initial-scale=1.0">

    <title>Academic Transcript</title>

    <style>
        /*
        |--------------------------------------------------------------------------
        | Page configuration
        |--------------------------------------------------------------------------
        */

        @page {
            size: A4 portrait;
            margin: 0;
        }

        *,
        *::before,
        *::after {
            box-sizing: border-box;
        }

        html,
        body {
            margin: 0;
            padding: 0;
            width: 100%;
            color: #111;
            background: #fff;
            font-family: "Times New Roman", "DejaVu Serif", Georgia, serif;
            font-size: 10.5pt;
            line-height: 1.4;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
        }

        body {
            -webkit-font-smoothing: antialiased;
        }

        /*
        |--------------------------------------------------------------------------
        | Main page
        |--------------------------------------------------------------------------
        */

        .transcript-page {
            width: 100%;
            padding: 16mm 16mm 20mm;
            margin: 0 auto;
        }

        /*
        |--------------------------------------------------------------------------
        | Transcript number
        |--------------------------------------------------------------------------
        */

        .transcript-number {
            text-align: right;
            font-size: 11pt;
            font-weight: 700;
            letter-spacing: 0.5pt;
            margin-bottom: 2mm;
        }

        /*
        |--------------------------------------------------------------------------
        | Institution header
        |--------------------------------------------------------------------------
        */

        .transcript-header {
            text-align: center;
            margin-top: 2mm;
        }

        .transcript-logo {
            display: flex;
            align-items: center;
            justify-content: center;
            width: 24mm;
            height: 24mm;
            margin: 0 auto 3mm;
            break-inside: avoid;
            page-break-inside: avoid;
        }

        .transcript-logo img {
            display: block;
            width: 100%;
            height: 100%;
            object-fit: contain;
            image-rendering: auto;
        }

        .transcript-logo-placeholder {
            width: 24mm;
            height: 24mm;
            border: 1.2pt solid #888;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 7pt;
            color: #888;
            letter-spacing: 1.2pt;
            font-weight: 600;
        }

        .transcript-institution {
            font-size: 20pt;
            font-weight: 400;
            margin: 0;
            letter-spacing: 0.3pt;
            color: #111;
            overflow-wrap: anywhere;
        }

        .transcript-title {
            margin: 2mm 0 0;
            font-size: 13pt;
            font-weight: 700;
            letter-spacing: 2pt;
            text-transform: uppercase;
            color: #ff0000;
        }

        /*
        |--------------------------------------------------------------------------
        | Student information
        |--------------------------------------------------------------------------
        */

        .transcript-meta {
            margin-top: 8mm;
            font-size: 10pt;
        }

        .transcript-meta-grid {
            display: grid;
            grid-template-columns: 7fr 5fr;
            column-gap: 8mm;
        }

        .meta-row {
            display: flex;
            align-items: baseline;
            margin-bottom: 1.2mm;
            min-width: 0;
        }

        .meta-label {
            width: 34mm;
            min-width: 34mm;
            flex-shrink: 0;
            color: #333;
        }

        .meta-value {
            min-width: 0;
            font-weight: 700;
            text-transform: uppercase;
            color: #111;
            letter-spacing: 0.2pt;
            overflow-wrap: anywhere;
        }

        .meta-value--plain {
            text-transform: none;
            letter-spacing: 0;
        }

        /*
        |--------------------------------------------------------------------------
        | Units table
        |--------------------------------------------------------------------------
        */

        .units-table {
            width: 100%;
            margin-top: 6mm;
            font-size: 9.5pt;
            border-collapse: collapse;
            table-layout: fixed;
            border: 0.75pt solid #333;
        }

        .units-table thead {
            display: table-header-group;
        }

        .units-table thead th {
            padding: 2mm 2.5mm;
            text-align: left;
            font-size: 9pt;
            font-weight: 700;
            letter-spacing: 0.3pt;
            white-space: nowrap;
            border: 0.75pt solid #333;
            background: transparent;
            color: #111;
        }

        .units-table tbody tr {
            break-inside: avoid;
            page-break-inside: avoid;
        }

        .units-table tbody td {
            padding: 1.3mm 2.5mm;
            vertical-align: top;
            border-top: 0;
            border-bottom: 0;
            border-left: 0.5pt solid #333;
            border-right: 0.5pt solid #333;
        }

        .units-table th.col-code,
        .units-table td.col-code {
            width: 26mm;
        }

        .units-table th.col-name,
        .units-table td.col-name {
            width: auto;
        }

        .units-table th.col-units,
        .units-table td.col-units {
            width: 14mm;
            text-align: center;
        }

        .units-table th.col-grade,
        .units-table td.col-grade {
            width: 16mm;
            text-align: center;
        }

        .units-table td.col-code {
            font-family: "Courier New", "DejaVu Sans Mono", monospace;
            font-size: 8.5pt;
            white-space: nowrap;
        }

        .units-table td.col-name {
            overflow-wrap: anywhere;
        }

        .units-table .empty-row td {
            text-align: center;
            color: #666;
            padding: 10mm 0;
            font-style: italic;
            border-top: 0;
            border-bottom: 0;
            border-left: 0.5pt solid #333;
            border-right: 0.5pt solid #333;
        }

        /*
        |--------------------------------------------------------------------------
        | Grading legend
        |--------------------------------------------------------------------------
        */

        .transcript-legend {
            margin-top: 5mm;
            font-size: 9.5pt;
        }

        .legend-title {
            font-weight: 700;
            text-decoration: underline;
            margin: 0 0 2mm;
        }

        .legend-grid {
            display: grid;
            grid-template-columns: repeat(3, minmax(0, 1fr));
            column-gap: 4mm;
            row-gap: 2mm;
        }

        .legend-item {
            margin-bottom: 1mm;
            overflow-wrap: anywhere;
        }

        .legend-grade {
            display: inline-block;
            font-weight: 700;
            width: 5mm;
        }

        .legend-note {
            margin-top: 3mm;
        }

        /*
        |--------------------------------------------------------------------------
        | Recommendation
        |--------------------------------------------------------------------------
        */

        .transcript-divider {
            margin-top: 6mm;
            border-top: 0.75pt dashed #555;
            padding-top: 3mm;
        }

        .transcript-recommendation {
            font-size: 10pt;
        }

        .transcript-recommendation .label {
            color: #333;
        }

        .transcript-recommendation .value {
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 0.3pt;
        }

        /*
        |--------------------------------------------------------------------------
        | Signatures
        |--------------------------------------------------------------------------
        */

        .transcript-signatures {
            margin-top: 6mm;
            font-size: 9.5pt;
            break-inside: avoid;
            page-break-inside: avoid;
        }

        .signature-grid {
            display: grid;
            grid-template-columns: repeat(2, minmax(0, 1fr));
            column-gap: 8mm;
        }

        .sig-block {
            display: flex;
            flex-direction: column;
            gap: 1mm;
        }

        .sig-line {
            display: flex;
            align-items: baseline;
            gap: 2mm;
        }

        .sig-line .sig-label {
            min-width: 12mm;
            color: #333;
        }

        .sig-line .sig-fill {
            flex: 1;
            min-width: 0;
            border-bottom: 0.5pt dotted #555;
            height: 5.5mm;
        }

        .sig-title {
            font-size: 9.5pt;
            color: #111;
        }

        .sig-name {
            font-size: 8.5pt;
            color: #555;
            font-style: italic;
        }

        /*
        |--------------------------------------------------------------------------
        | Footer note
        |--------------------------------------------------------------------------
        */

        .transcript-footer-note {
            margin-top: 8mm;
            text-align: center;
            font-size: 8.5pt;
            font-style: italic;
            color: #555;
        }

        /*
        |--------------------------------------------------------------------------
        | Print adjustments
        |--------------------------------------------------------------------------
        */

        @media print {

            html,
            body {
                width: 100%;
                margin: 0;
                padding: 0;
            }

            .transcript-page {
                width: 100%;
                margin: 0;
            }

            .transcript-logo,
            .transcript-signatures,
            .units-table tr {
                break-inside: avoid;
                page-break-inside: avoid;
            }

            .units-table thead {
                display: table-header-group;
            }
        }
    </style>
</head>

<body>

    <main class="transcript-page">

        {{-- Transcript reference --}}
        <div class="transcript-number">
            No. {{ $transcript_number }}
        </div>

        {{-- Institution header --}}
        <header class="transcript-header">

            <div class="transcript-logo">

                @if (!empty($logo_url))
                    <img src="{{ $logo_url }}" alt="{{ $institution_name }}" loading="eager" decoding="sync">
                @else
                    <div class="transcript-logo-placeholder">
                        LOGO
                    </div>
                @endif

            </div>

            <h1 class="transcript-institution">
                {{ $institution_name }}
            </h1>

            <p class="transcript-title">
                Academic Transcript
            </p>

        </header>

        {{-- Student information --}}
        <section class="transcript-meta">

            <div class="transcript-meta-grid">

                <div>

                    <div class="meta-row">
                        <span class="meta-label">Name</span>

                        <span class="meta-value">
                            {{ $student['name'] ?: 'N/A' }}
                        </span>
                    </div>

                    <div class="meta-row">
                        <span class="meta-label">Course:</span>

                        <span class="meta-value meta-value--plain">
                            {{ $program['course'] ?: 'N/A' }}
                        </span>
                    </div>

                    @if (!empty($program['school']))
                        <div class="meta-row">
                            <span class="meta-label">School:</span>

                            <span class="meta-value meta-value--plain">
                                {{ $program['school'] }}
                            </span>
                        </div>
                    @endif

                    @if (!empty($program['department']))
                        <div class="meta-row">
                            <span class="meta-label">Department:</span>

                            <span class="meta-value meta-value--plain">
                                {{ $program['department'] }}
                            </span>
                        </div>
                    @endif

                    <div class="meta-row">
                        <span class="meta-label">Year of Study:</span>

                        <span class="meta-value">
                            {{ $program['year_of_study'] }}
                        </span>
                    </div>

                    <div class="meta-row">
                        <span class="meta-label">Academic Year:</span>

                        <span class="meta-value">
                            {{ $program['academic_year'] ?: 'N/A' }}
                        </span>
                    </div>

                </div>

                <div>

                    <div class="meta-row">
                        <span class="meta-label">Reg. No.</span>

                        <span class="meta-value">
                            {{ $student['registration_number'] ?: 'N/A' }}
                        </span>
                    </div>

                    <div class="meta-row">
                        <span class="meta-label">Date of Admission:</span>

                        <span class="meta-value">
                            {{ $student['date_of_admission'] ?: 'N/A' }}
                        </span>
                    </div>

                </div>

            </div>

        </section>

        {{-- Academic units --}}
        <table class="units-table">

            <thead>
                <tr>
                    <th class="col-code">Unit Code</th>
                    <th class="col-name">Unit Name</th>
                    <th class="col-units">Unit(s)</th>
                    <th class="col-grade">Grade</th>
                </tr>
            </thead>

            <tbody>

                @forelse ($units as $u)

                    <tr>
                        <td class="col-code">
                            {{ $u['code'] ?: 'N/A' }}
                        </td>

                        <td class="col-name">
                            {{ $u['name'] ?: 'N/A' }}
                        </td>

                        <td class="col-units">
                            {{ $u['credit_hours'] ?? 1 }}
                        </td>

                        <td class="col-grade">
                            {{ $u['grade'] ?: 'N/A' }}
                        </td>
                    </tr>

                @empty

                    <tr class="empty-row">
                        <td colspan="4">
                            No units recorded for this academic year.
                        </td>
                    </tr>

                @endforelse

            </tbody>

        </table>

        {{-- Grading legend --}}
        <section class="transcript-legend">

            <p class="legend-title">
                Legend:
            </p>

            <div class="legend-grid">

                @foreach ($legend as $l)

                    <div class="legend-item">

                        <span class="legend-grade">
                            {{ $l['grade'] }}
                        </span>

                        <span>
                            ({{ $l['range'] }}) - {{ $l['label'] }}
                        </span>

                    </div>

                @endforeach

            </div>

            <p class="legend-note">
                <strong>NOTE:</strong>
                Pass mark is {{ $pass_mark }}%
            </p>

        </section>

        {{-- Recommendation --}}
        <section class="transcript-divider">

            <div class="transcript-recommendation">

                <span class="label">
                    Recommendation:
                </span>

                <span class="value">
                    {{ $recommendation }}
                </span>

            </div>

        </section>

        {{-- Signatures --}}
        <section class="transcript-signatures">

            <div class="signature-grid">

                {{-- Dean --}}
                <div>

                    <div class="sig-block">

                        <div class="sig-line">
                            <span class="sig-label">Signed</span>
                            <span class="sig-fill"></span>
                        </div>

                        <div class="sig-title">
                            {{ $signatures['dean']['title'] }}
                        </div>

                        @if (!empty($signatures['dean']['name']))
                            <div class="sig-name">
                                {{ $signatures['dean']['name'] }}
                            </div>
                        @endif

                        <div class="sig-line">
                            <span class="sig-label">Date</span>

                            <span class="sig-fill">
                                {{ $signatures['dean']['date'] ?? '' }}
                            </span>
                        </div>

                    </div>

                </div>

                {{-- Registrar --}}
                <div>

                    <div class="sig-block">

                        <div class="sig-line">
                            <span class="sig-label">Signed</span>
                            <span class="sig-fill"></span>
                        </div>

                        <div class="sig-title">
                            {{ $signatures['registrar']['title'] }}
                        </div>

                        @if (!empty($signatures['registrar']['name']))
                            <div class="sig-name">
                                {{ $signatures['registrar']['name'] }}
                            </div>
                        @endif

                        <div class="sig-line">
                            <span class="sig-label">Date</span>

                            <span class="sig-fill">
                                {{ $signatures['registrar']['date'] ?? '' }}
                            </span>
                        </div>

                    </div>

                </div>

            </div>

        </section>
    </main>

</body>

</html>