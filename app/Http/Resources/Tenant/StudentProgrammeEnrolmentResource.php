<?php

declare(strict_types=1);

namespace App\Http\Resources\Tenant;

use App\Models\StudentProgrammeEnrolment;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin StudentProgrammeEnrolment
 */
class StudentProgrammeEnrolmentResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $units = $this->relationLoaded('studentUnits')
            ? $this->studentUnits
                ->map(fn($u) => [
                    'id' => $u->id,
                    'unit_id' => $u->unit_id,
                    'unit_code' => $u->unit?->code,
                    'unit_name' => $u->unit?->name,
                    'academic_period_id' => $u->academic_period_id,
                    'academic_period_name' => $u->academicPeriod?->name,
                    'status' => $u->status,
                    'display_label' => $u->display_label,
                ])
                ->values()
                ->all()
            : [];

        return [
            'id' => $this->id,
            'programme_id' => $this->programme_id,
            'programme_code' => $this->programme?->code,
            'programme_name' => $this->programme?->name,
            'course_id' => $this->course_id,
            'course_code' => $this->course?->code,
            'course_name' => $this->course?->name,
            'academic_year_id' => $this->academic_year_id,
            'academic_year_code' => $this->academicYear?->code,
            'enrolment_date' => $this->enrolment_date,
            'status' => $this->status,
            'is_active' => (bool) $this->is_active,
            'display_label' => $this->display_label,
            'units' => $units,
        ];
    }
}