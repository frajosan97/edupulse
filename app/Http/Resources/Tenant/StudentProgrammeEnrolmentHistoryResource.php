<?php

declare(strict_types=1);

namespace App\Http\Resources\Tenant;

use App\Models\StudentProgrammeEnrolment;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin StudentProgrammeEnrolment
 */
class StudentProgrammeEnrolmentHistoryResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'academic_year_id' => $this->academic_year_id,
            'academic_year_code' => $this->academicYear?->code,
            'programme_id' => $this->programme_id,
            'programme_name' => $this->programme?->name,
            'course_id' => $this->course_id,
            'course_name' => $this->course?->name,
            'status' => $this->status,
            'enrolment_date' => $this->enrolment_date,
            'completion_date' => $this->completion_date,
            'remarks' => $this->remarks,
            'display_label' => $this->display_label,
        ];
    }
}