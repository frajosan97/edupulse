<?php

declare(strict_types=1);

namespace App\Http\Resources\Tenant;

use App\Models\StudentClassEnrolment;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin StudentClassEnrolment
 */
class StudentClassEnrolmentResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $subjects = $this->relationLoaded('studentSubjects')
            ? $this->studentSubjects
                ->map(fn($s) => (new StudentSubjectResource($s))->resolve())
                ->values()
                ->all()
            : [];

        return [
            'id' => $this->id,
            'academic_year_id' => $this->academic_year_id,
            'academic_year_code' => $this->academicYear?->code,
            'class_id' => $this->class_id,
            'class_name' => $this->class?->name,
            'curriculum_id' => $this->class?->curriculum_id,
            'curriculum_code' => $this->class?->curriculum?->code,
            'class_stream_id' => $this->class_stream_id,
            'stream_name' => $this->classStream?->stream?->name,
            'pathway_id' => $this->pathway_id,
            'pathway_name' => $this->pathway?->name,
            'enrolment_date' => $this->enrolment_date,
            'status' => $this->status,
            'is_active' => (bool) $this->is_active,
            'display_label' => $this->display_label,
            'subjects' => $subjects,
        ];
    }
}