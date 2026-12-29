@extends('reports.pdf-layout')

@section('title', 'Staff List')

@section('content')
    @php
        $total = $users->count();
    @endphp

    <div class="section-header">
        <h2>Staff List</h2>
        <div class="section-meta">
            {{ $total }} staff member{{ $total === 1 ? '' : 's' }}
            @if (!empty($filterSummary))
                &nbsp;&bull;&nbsp; {{ $filterSummary }}
            @endif
        </div>
    </div>

    <table class="data">
        <thead>
            <tr>
                <th class="center nowrap" style="width:5%;">#</th>
                <th style="width:30%;">Name</th>
                <th style="width:22%;">Role</th>
                <th style="width:15%;">Status</th>
                <th style="width:28%;"></th>
            </tr>
        </thead>
        <tbody>
            @forelse ($users as $i => $user)
                <tr>
                    <td class="center nowrap">{{ $i + 1 }}</td>
                    <td class="name">
                        {{ trim(($user->first_name ?? '') . ' ' . ($user->last_name ?? '')) ?: ($user->name ?? '—') }}
                    </td>
                    <td>
                        {{ $user->roles->pluck('name')->map(fn($r) => \App\Models\User::roleLabel($r))->join(', ') ?: '—' }}
                    </td>
                    <td>
                        <span class="pill pill-{{ $user->status }}">
                            {{ \Illuminate\Support\Str::headline($user->status) }}
                        </span>
                    </td>
                    <td></td>
                </tr>
            @empty
                <tr class="empty-row">
                    <td colspan="5">No staff members found.</td>
                </tr>
            @endforelse
        </tbody>
    </table>
@endsection