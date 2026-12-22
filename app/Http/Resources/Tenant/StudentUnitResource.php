<?php

declare(strict_types=1);

namespace App\Http\Resources\Tenant;

use App\Models\StudentUnit;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin StudentUnit
 */
class StudentUnitResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $unit = $this->relationLoaded('unit') ? $this->unit : null;
        $period = $this->relationLoaded('academicPeriod') ? $this->academicPeriod : null;

        return [
            'id' => $this->id,
            'unit_id' => $this->unit_id,
            'unit_code' => $unit?->code,
            'unit_name' => $unit?->name,
            'credits' => $unit?->credits ?? null,
            'academic_period_id' => $this->academic_period_id,
            'academic_period_name' => $period?->name,
            'attempt_number' => (int) $this->attempt_number,
            'is_repeat' => $this->is_repeat,
            'status' => $this->status,
            'registered_at' => $this->registered_at,
            'dropped_at' => $this->dropped_at,
            'remarks' => $this->remarks,
            'is_active' => $this->is_active,
            'display_label' => $this->display_label,
        ];
    }
}