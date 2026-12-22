<!DOCTYPE html>
<html lang="en">

<head>
    <meta charset="utf-8">
    <title>Merit List · {{ $exam['name'] }}</title>
    <style>
        @page {
            margin: 0;
        }

        * {
            box-sizing: border-box;
        }

        body {
            margin: 0;
            padding: 12mm;
            font-family: 'DejaVu Sans', Arial, sans-serif;
            font-size: 10pt;
            color: #111;
        }

        .header {
            display: flex;
            align-items: center;
            gap: 4mm;
            border-bottom: 2px solid #1e3a8a;
            padding-bottom: 4mm;
            margin-bottom: 6mm;
        }

        .logo {
            max-height: 18mm;
        }

        .title {
            font-size: 16pt;
            font-weight: bold;
            color: #1e3a8a;
        }

        .subtitle {
            font-size: 10pt;
            color: #444;
        }

        table {
            width: 100%;
            border-collapse: collapse;
        }

        th,
        td {
            border: 1px solid #d1d5db;
            padding: 1.5mm 2mm;
            text-align: left;
        }

        th {
            background: #1e3a8a;
            color: #fff;
            font-size: 9pt;
            text-transform: uppercase;
        }

        tr:nth-child(even) td {
            background: #f3f4f6;
        }

        .num {
            text-align: right;
            font-variant-numeric: tabular-nums;
        }

        .center {
            text-align: center;
        }

        .summary {
            margin-top: 6mm;
            display: flex;
            gap: 8mm;
            font-size: 9pt;
            color: #444;
        }

        .summary span strong {
            color: #111;
        }
    </style>
</head>

<body>
    <div class="header">
        @if(!empty($logo_url))<img src="{{ $logo_url }}" class="logo" alt="Logo">@endif
        <div>
            <div class="title">{{ $institution_name }}</div>
            <div class="subtitle">
                Merit List · {{ $exam['name'] ?? '' }}
                @if(!empty($exam['code'])) ({{ $exam['code'] }})@endif
                @if(!empty($exam['academic_year'])) · {{ $exam['academic_year'] }}@endif
                @if(!empty($exam['class'])) · {{ $exam['class'] }}@endif
                @if(!empty($exam['stream'])) · {{ $exam['stream'] }}@endif
            </div>
        </div>
    </div>

    <table>
        <thead>
            <tr>
                <th class="center" style="width:8%">Pos</th>
                <th style="width:16%">Adm. No.</th>
                <th>Student</th>
                <th class="num" style="width:12%">Score</th>
                <th class="num" style="width:10%">%</th>
                <th class="center" style="width:8%">Grade</th>
                <th style="width:16%">Remarks</th>
            </tr>
        </thead>
        <tbody>
            @foreach($ranking as $row)
                <tr>
                    <td class="center">{{ $row['position'] }}</td>
                    <td>{{ $row['admission_number'] ?? '—' }}</td>
                    <td>{{ $row['name'] ?? '—' }}</td>
                    <td class="num">{{ $row['total_score'] !== null ? number_format($row['total_score'], 1) : '—' }} /
                        {{ $row['maximum_score'] !== null ? number_format($row['maximum_score'], 0) : '—' }}</td>
                    <td class="num">{{ $row['percentage'] !== null ? number_format($row['percentage'], 1) . '%' : '—' }}
                    </td>
                    <td class="center">{{ $row['grade'] ?? '—' }}</td>
                    <td>{{ $row['remarks'] ?? '—' }}</td>
                </tr>
            @endforeach
        </tbody>
    </table>

    <div class="summary">
        <span><strong>Students:</strong> {{ $summary['count'] }}</span>
        <span><strong>Mean:</strong>
            {{ $summary['mean'] !== null ? number_format($summary['mean'], 2) . '%' : '—' }}</span>
        <span><strong>Highest:</strong>
            {{ $summary['highest'] !== null ? number_format($summary['highest'], 2) . '%' : '—' }}</span>
        <span><strong>Lowest:</strong>
            {{ $summary['lowest'] !== null ? number_format($summary['lowest'], 2) . '%' : '—' }}</span>
    </div>
</body>

</html>