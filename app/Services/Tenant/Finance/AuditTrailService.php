<?php

declare(strict_types=1);

namespace App\Services\Tenant\Finance;

use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Spatie\Activitylog\Models\Activity;

class AuditTrailService
{
    public function paginate(array $filters, int $perPage = 25): LengthAwarePaginator
    {
        return Activity::query()
            ->with(['causer', 'subject'])
            ->when(!empty($filters['search']), function ($q) use ($filters) {
                $term = '%' . addcslashes($filters['search'], '\\%_') . '%';
                $q->where(function ($w) use ($term) {
                    $w->where('description', 'like', $term)
                        ->orWhere('event', 'like', $term)
                        ->orWhere('subject_type', 'like', $term)
                        ->orWhereHas('causer', function ($c) use ($term) {
                            $c->where('name', 'like', $term)
                                ->orWhere('email', 'like', $term);
                        });
                });
            })
            // Accept both the old filter keys (action / auditable_type / user_id)
            // and the new Spatie keys (event / subject_type / causer_id) so
            // the controller doesn't have to change immediately.
            ->when(
                !empty($filters['event']) || !empty($filters['action']),
                fn($q) => $q->where('event', $filters['event'] ?? $filters['action'])
            )
            ->when(
                !empty($filters['subject_type']) || !empty($filters['auditable_type']),
                fn($q) => $q->where('subject_type', $filters['subject_type'] ?? $filters['auditable_type'])
            )
            ->when(
                !empty($filters['causer_id']) || !empty($filters['user_id']),
                fn($q) => $q->where('causer_id', (int) ($filters['causer_id'] ?? $filters['user_id']))
            )
            ->when(!empty($filters['log_name']), fn($q) => $q->where('log_name', $filters['log_name']))
            ->when(!empty($filters['from']), fn($q) => $q->where('created_at', '>=', $filters['from'] . ' 00:00:00'))
            ->when(!empty($filters['to']), fn($q) => $q->where('created_at', '<=', $filters['to'] . ' 23:59:59'))
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->paginate($perPage)
            ->withQueryString();
    }

    /** @return array<int, string> */
    public function events(): array
    {
        return Activity::query()
            ->select('event')
            ->distinct()
            ->whereNotNull('event')
            ->orderBy('event')
            ->pluck('event')
            ->all();
    }

    /** @return array<int, string> */
    public function subjectTypes(): array
    {
        return Activity::query()
            ->select('subject_type')
            ->distinct()
            ->whereNotNull('subject_type')
            ->orderBy('subject_type')
            ->pluck('subject_type')
            ->all();
    }

    /** @return array<int, array{value: int, label: string}> */
    public function causers(): array
    {
        return Activity::query()
            ->select('causer_id')
            ->distinct()
            ->whereNotNull('causer_id')
            ->with('causer')
            ->get()
            ->map(fn($a): array => [
                'value' => (int) $a->causer_id,
                'label' => $a->causer?->name ?? "User #{$a->causer_id}",
            ])
            ->unique('value')
            ->values()
            ->all();
    }

    /**
     * Detail payload for a single activity — unpacks Spatie's `properties`
     * JSON into `old`, `attributes`, and `extra`.
     */
    public function detail(Activity $activity): array
    {
        $props = $activity->properties?->toArray() ?? [];

        return [
            'id' => $activity->id,
            'event' => $activity->event,
            'log_name' => $activity->log_name,
            'description' => $activity->description,
            'subject_type' => $activity->subject_type,
            'subject_id' => $activity->subject_id,
            'causer_type' => $activity->causer_type,
            'causer_id' => $activity->causer_id,
            'causer_name' => $activity->causer?->name,
            'created_at' => $activity->created_at?->toIso8601String(),
            'old' => $props['old'] ?? null,
            'attributes' => $props['attributes'] ?? null,
            'extra' => array_diff_key($props, ['old' => true, 'attributes' => true]),
        ];
    }
}