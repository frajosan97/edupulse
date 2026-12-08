<?php

declare(strict_types=1);

namespace App\Http\Resources\Tenant;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class UnitResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'programme_id' => $this->programme_id,
            'course_id' => $this->course_id,
            'grading_system_id' => $this->grading_system_id,
            'name' => $this->name,
            'code' => $this->code,
            'credit_hours' => $this->credit_hours,
            'contact_hours' => $this->contact_hours,
            'description' => $this->description,
            'is_active' => (bool) $this->is_active,
            'display_name' => $this->display_name,
            'full_label' => $this->full_label,
            'is_programme_level' => $this->isProgrammeLevel(),
            'is_course_level' => $this->isCourseLevel(),
            'programme' => $this->whenLoaded('programme', fn() => [
                'id' => $this->programme->id,
                'name' => $this->programme->name,
                'code' => $this->programme->code,
            ]),
            'course' => $this->whenLoaded('course', fn() => $this->course ? [
                'id' => $this->course->id,
                'name' => $this->course->name,
                'code' => $this->course->code,
            ] : null),
            'active_registrations_count' => $this->whenCounted('studentUnits'),
            'created_at' => $this->created_at?->toISOString(),
            'updated_at' => $this->updated_at?->toISOString(),
            'deleted_at' => $this->deleted_at?->toISOString(),
        ];
    }
}