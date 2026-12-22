<!DOCTYPE html>
<html lang="en">

<head>
    <meta charset="utf-8">
    <title>Certificate · {{ $student['name'] ?? 'Student' }}</title>
    <style>
        @page {
            margin: 0;
        }

        * {
            box-sizing: border-box;
        }

        body {
            margin: 0;
            padding: 0;
            font-family: 'DejaVu Sans', Arial, sans-serif;
            color: #1a1a1a;
        }

        .certificate {
            width: 210mm;
            height: 297mm;
            padding: 18mm;
            position: relative;
        }

        .border {
            position: absolute;
            inset: 8mm;
            border: 2px solid #1e3a8a;
            border-radius: 6px;
        }

        .border-inner {
            position: absolute;
            inset: 10mm;
            border: 1px solid #1e3a8a;
        }

        .header {
            text-align: center;
            margin-top: 20mm;
        }

        .logo {
            max-height: 24mm;
            margin-bottom: 4mm;
        }

        .institution {
            font-size: 20pt;
            font-weight: bold;
            letter-spacing: 1px;
            color: #1e3a8a;
        }

        .title {
            font-size: 34pt;
            font-weight: bold;
            margin-top: 14mm;
            color: #1e3a8a;
        }

        .subtitle {
            font-size: 14pt;
            margin-top: 4mm;
            letter-spacing: 3px;
            text-transform: uppercase;
            color: #444;
        }

        .presented-to {
            font-size: 11pt;
            margin-top: 18mm;
            text-align: center;
            color: #555;
        }

        .student-name {
            font-size: 26pt;
            font-weight: bold;
            text-align: center;
            margin: 6mm 0;
            color: #111;
        }

        .details {
            font-size: 11pt;
            text-align: center;
            margin-top: 4mm;
            color: #555;
        }

        .details strong {
            color: #111;
        }

        .footer {
            position: absolute;
            bottom: 26mm;
            left: 20mm;
            right: 20mm;
            display: flex;
            justify-content: space-between;
        }

        .signature {
            width: 70mm;
            text-align: center;
            border-top: 1px solid #333;
            padding-top: 2mm;
            font-size: 10pt;
        }

        .cert-number {
            position: absolute;
            bottom: 10mm;
            left: 0;
            right: 0;
            text-align: center;
            font-size: 8pt;
            color: #888;
        }
    </style>
</head>

<body>
    <div class="certificate">
        <div class="border"></div>
        <div class="border-inner"></div>

        <div class="header">
            @if (!empty($logo_url))
                <img src="{{ $logo_url }}" alt="Logo" class="logo">
            @endif
            <div class="institution">{{ $institution_name }}</div>
        </div>

        <div class="title">Certificate of Completion</div>
        <div class="subtitle">This is to certify that</div>

        <div class="presented-to">Has successfully completed the requirements for</div>
        <div class="student-name">{{ $student['name'] ?? '—' }}</div>

        <div class="details">
            Registration No. <strong>{{ $student['registration_number'] ?? '—' }}</strong><br>
            @if (!empty($program['course']))
                Programme: <strong>{{ $program['course'] }}</strong><br>
            @endif
            @if (!empty($program['department']))
                Department: <strong>{{ $program['department'] }}</strong><br>
            @endif
            @if (!empty($program['academic_year']))
                Academic Year: <strong>{{ $program['academic_year'] }}</strong>
            @endif
        </div>

        <div class="footer">
            <div class="signature">
                {{ $signatures['dean']['title'] ?? 'Dean' }}<br>
                <small>{{ $signatures['dean']['name'] ?? '________________' }}</small>
            </div>
            <div class="signature">
                {{ $signatures['registrar']['title'] ?? 'Registrar' }}<br>
                <small>{{ $signatures['registrar']['name'] ?? '________________' }}</small>
            </div>
        </div>

        <div class="cert-number">
            Certificate No: {{ $certificate_number }} · Issued
            {{ \Carbon\Carbon::parse($generated_at)->format('d M Y') }}
        </div>
    </div>
</body>

</html>