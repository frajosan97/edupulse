@extends('reports.pdf-layout')

@section('title', 'Subject List')

@section('content')
    @php
        $total = $subjects->count();
    @endphp

    <div class="section-header">
        <h2>Subject List</h2>
        <div class="section-meta">
            {{ $total }} subject{{ $total === 1 ? '' : 's' }}
            @if (!empty($filterSummary))
                &nbsp;&bull;&nbsp; {{ $filterSummary }}
            @endif
        </div>
    </div>

    <table class="data">
        <thead>
            <tr>
                <th class="center nowrap" style="width:5%;">#</th>
                <th style="width:34%;">Subject</th>
                <th style="width:22%;">Department</th>
                <th style="width:14%;">Curriculum</th>
                <th style="width:14%;">Pathway</th>
                <th style="width:11%;"></th>
            </tr>
        </thead>
        <tbody>
            @forelse ($subjects as $i => $subject)
                <tr>
                    <td class="center nowrap">{{ $i + 1 }}</td>
                    <td class="name">
                        {{ $subject->name ?? '—' }}
                        <div class="sub-value">
                            {{ $subject->short_name ?? '—' }} &middot; {{ $subject->code ?? '—' }}
                        </div>
                    </td>
                    <td>{{ $subject->department?->name ?? '—' }}</td>
                    <td>{{ $subject->curriculum?->code ?? $subject->curriculum?->name ?? '—' }}</td>
                    <td>{{ $subject->pathway?->code ?? $subject->pathway?->name ?? '—' }}</td>
                    <td></td>
                </tr>
            @empty
                <tr class="empty-row">
                    <td colspan="6">No subjects found.</td>
                </tr>
            @endforelse
        </tbody>
    </table>
@endsection