<?php

declare(strict_types=1);

namespace App\Http\Resources\Tenant;

use App\Models\StudentClassEnrolment;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin StudentClassEnrolment
 */
class StudentClassEnrolmentHistoryResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'academic_year_id' => $this->academic_year_id,
            'academic_year_code' => $this->academicYear?->code,
            'class_id' => $this->class_id,
            'class_name' => $this->class?->name,
            'class_stream_id' => $this->class_stream_id,
            'stream_name' => $this->classStream?->stream?->name,
            'pathway_id' => $this->pathway_id,
            'pathway_name' => $this->pathway?->name,
            'status' => $this->status,
            'enrolment_date' => $this->enrolment_date,
            'completion_date' => $this->completion_date,
            'remarks' => $this->remarks,
            'display_label' => $this->display_label,
        ];
    }
}