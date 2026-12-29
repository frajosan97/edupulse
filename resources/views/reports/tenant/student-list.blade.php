@extends('reports.pdf-layout')

@section('title', 'Student List')

@section('content')
    @php
        $total = $students->count();
    @endphp

    <div class="section-header">
        <h2>Student List</h2>
        <div class="section-meta">
            {{ $total }} student{{ $total === 1 ? '' : 's' }}
            @if (!empty($filterSummary))
                &nbsp;&bull;&nbsp; {{ $filterSummary }}
            @endif
        </div>
    </div>

    <table class="data">
        <thead>
            <tr>
                <th class="center nowrap" style="width:5%;">#</th>
                <th style="width:35%;">Student</th>
                <th style="width:20%;">Admission</th>
                <th style="width:25%;">Enrolment</th>
                <th style="width:15%;"></th>
            </tr>
        </thead>
        <tbody>
            @forelse ($students as $i => $student)
                @php
                    $user = $student->user;

                    $studentName = trim(
                        ($user?->first_name ?? $student->first_name ?? '') . ' ' .
                        ($user?->last_name ?? $student->last_name ?? '')
                    ) ?: ($user?->name ?? $student->name ?? '—');

                    $enrolmentLabel = $isSchoolLevel
                        ? ($student->classEnrolments->first()?->class?->name ?? '—')
                        : ($student->programmeEnrolments->first()?->programme?->name ?? '—');
                @endphp
                <tr>
                    <td class="center nowrap">{{ $i + 1 }}</td>
                    <td class="name">{{ $studentName }}</td>
                    <td class="mono">{{ $student->admission_number ?? '—' }}</td>
                    <td>{{ $enrolmentLabel }}</td>
                    <td></td>
                </tr>
            @empty
                <tr class="empty-row">
                    <td colspan="5">No students found.</td>
                </tr>
            @endforelse
        </tbody>
    </table>
@endsection