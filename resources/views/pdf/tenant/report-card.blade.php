{{-- resources/views/pdf/tenant/report-card.blade.php --}}
<!DOCTYPE html>
<html>

<head>
    <meta charset="utf-8">
    <style>
        * {
            box-sizing: border-box;
        }

        body {
            font-family: 'DejaVu Sans', sans-serif;
            font-size: 11px;
            color: #1f2937;
            margin: 0;
            padding: 28px 32px;
        }

        .header {
            display: flex;
            align-items: center;
            gap: 14px;
            border-bottom: 2px solid #0f172a;
            padding-bottom: 10px;
        }

        .header img {
            height: 48px;
        }

        .header .title {
            flex: 1;
        }

        .header .title h1 {
            font-size: 17px;
            margin: 0;
            color: #0f172a;
        }

        .header .title p {
            margin: 2px 0 0;
            font-size: 11px;
            color: #64748b;
        }

        .meta {
            display: flex;
            justify-content: space-between;
            margin-top: 14px;
            font-size: 11px;
        }

        .meta .block {
            background: #f8fafc;
            padding: 8px 12px;
            border-radius: 6px;
            min-width: 30%;
        }

        .meta .block .label {
            font-size: 9px;
            text-transform: uppercase;
            letter-spacing: .05em;
            color: #64748b;
        }

        .meta .block .value {
            font-size: 12px;
            font-weight: 600;
            color: #0f172a;
            margin-top: 2px;
        }

        table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 16px;
        }

        th {
            background: #0f172a;
            color: #fff;
            font-size: 10px;
            text-transform: uppercase;
            letter-spacing: .04em;
            padding: 7px 8px;
            text-align: left;
        }

        td {
            padding: 6px 8px;
            border-bottom: 1px solid #e2e8f0;
            font-size: 11px;
        }

        td.num,
        th.num {
            text-align: right;
        }

        tr:nth-child(even) td {
            background: #f8fafc;
        }

        .totals {
            margin-top: 14px;
            display: flex;
            gap: 10px;
        }

        .totals .box {
            flex: 1;
            background: #f1f5f9;
            border-radius: 6px;
            padding: 8px 12px;
            text-align: center;
        }

        .totals .box .label {
            font-size: 9px;
            text-transform: uppercase;
            color: #64748b;
        }

        .totals .box .value {
            font-size: 15px;
            font-weight: 700;
            color: #0f172a;
            margin-top: 2px;
        }

        .remarks {
            margin-top: 16px;
            border: 1px solid #e2e8f0;
            border-radius: 6px;
            padding: 10px 12px;
        }

        .remarks .label {
            font-size: 9px;
            text-transform: uppercase;
            color: #64748b;
            margin-bottom: 4px;
        }

        .remarks .text {
            font-size: 11px;
            color: #1f2937;
        }

        .signatures {
            display: flex;
            justify-content: space-between;
            margin-top: 44px;
        }

        .signatures .sig {
            width: 30%;
            border-top: 1px solid #94a3b8;
            padding-top: 6px;
            font-size: 10px;
            color: #475569;
            text-align: center;
        }
    </style>
</head>

<body>
    <div class="header">
        @if($logo_url)
            <img src="{{ $logo_url }}" alt="logo">
        @endif
        <div class="title">
            <h1>{{ $institution_name }}</h1>
            <p>Student Report Card</p>
        </div>
    </div>

    <div class="meta">
        <div class="block">
            <div class="label">Student</div>
            <div class="value">{{ $student['name'] }}</div>
            <div style="font-size:10px;color:#64748b;">{{ $student['admission_number'] }}</div>
        </div>
        <div class="block">
            <div class="label">Class</div>
            <div class="value">{{ $class['name'] ?? '—' }}</div>
            <div style="font-size:10px;color:#64748b;">{{ $exam['academic_year'] ?? '' }}</div>
        </div>
        <div class="block">
            <div class="label">Exam</div>
            <div class="value">{{ $exam['name'] }}</div>
            <div style="font-size:10px;color:#64748b;">{{ $exam['code'] }}</div>
        </div>
    </div>

    <table>
        <thead>
            <tr>
                <th>Subject</th>
                <th class="num">Score</th>
                <th class="num">Max</th>
                <th class="num">%</th>
                <th>Grade</th>
                <th>Remarks</th>
            </tr>
        </thead>
        <tbody>
            @forelse($subjects as $s)
                <tr>
                    <td>{{ $s['subject_name'] }}</td>
                    <td class="num">{{ $s['score'] !== null ? number_format($s['score'], 1) : '—' }}</td>
                    <td class="num">{{ $s['maximum_score'] !== null ? number_format($s['maximum_score'], 0) : '—' }}</td>
                    <td class="num">{{ $s['percentage'] !== null ? number_format($s['percentage'], 2) : '—' }}</td>
                    <td>{{ $s['grade'] ?? '—' }}</td>
                    <td>{{ $s['remarks'] ?? '' }}</td>
                </tr>
            @empty
                <tr>
                    <td colspan="6" style="text-align:center;color:#94a3b8;padding:16px;">No subject marks recorded.</td>
                </tr>
            @endforelse
        </tbody>
    </table>

    <div class="totals">
        <div class="box">
            <div class="label">Total Score</div>
            <div class="value">{{ $totals['total_score'] !== null ? number_format($totals['total_score'], 1) : '—' }}
            </div>
        </div>
        <div class="box">
            <div class="label">Percentage</div>
            <div class="value">
                {{ $totals['percentage'] !== null ? number_format($totals['percentage'], 2) . '%' : '—' }}</div>
        </div>
        <div class="box">
            <div class="label">Grade</div>
            <div class="value">{{ $totals['grade'] ?? '—' }}</div>
        </div>
        <div class="box">
            <div class="label">Class Rank</div>
            <div class="value">{{ $class_rank ? $class_rank . ' / ' . $class_size : '—' }}</div>
        </div>
    </div>

    <div class="remarks">
        <div class="label">Remarks</div>
        <div class="text">{{ $totals['remarks'] ?? '—' }}</div>
    </div>

    <div class="signatures">
        <div class="sig">Class Teacher</div>
        <div class="sig">Principal</div>
        <div class="sig">Parent / Guardian</div>
    </div>
</body>

</html>