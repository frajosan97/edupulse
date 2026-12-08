<?php

namespace App\Http\Resources\Tenant;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin \App\Models\Programme
 */
class ProgrammeResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'department_id' => $this->department_id,
            'grading_system_id' => $this->grading_system_id,
            'name' => $this->name,
            'code' => $this->code,
            'award_type' => $this->award_type,
            'duration_value' => $this->duration_value,
            'duration_unit' => $this->duration_unit,
            'duration_label' => $this->duration_label,
            'total_credit_hours' => $this->total_credit_hours,
            'description' => $this->description,
            'is_active' => (bool) $this->is_active,
            'display_name' => $this->display_name,

            'image_url' => $this->image_url,

            'department' => $this->whenLoaded('department', fn() => [
                'id' => $this->department->id,
                'name' => $this->department->name,
                'code' => $this->department->code,
            ]),

            'courses_count' => $this->whenCounted('courses'),
            'units_count' => $this->whenCounted('units'),
            'enrolments_count' => $this->whenCounted('enrolments'),

            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
            'deleted_at' => $this->deleted_at?->toIso8601String(),
        ];
    }
}