<?php

declare(strict_types=1);

namespace App\Http\Resources\Tenant;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\ExamMark */
class ExamMarkResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'exam_id' => $this->exam_id,
            'student_id' => $this->student_id,
            'total_score' => $this->total_score,
            'maximum_score' => $this->maximum_score,
            'percentage' => $this->percentage,
            'grade' => $this->grade,
            'grade_label' => $this->grade_label,
            'grade_points' => $this->grade_points,
            'classification' => $this->classification,
            'position' => $this->position,
            'class_size' => $this->class_size,
            'status' => $this->status,
            'remarks' => $this->remarks,
            'student' => $this->whenLoaded('student', fn() => [
                'id' => $this->student->id,
                'name' => $this->student->user?->full_name ?? null,
                'admission_number' => $this->student->admission_number ?? null,
            ]),
            'items' => ExamMarkItemResource::collection($this->whenLoaded('items')),
            'created_at' => $this->created_at,
            'updated_at' => $this->updated_at,
        ];
    }
}