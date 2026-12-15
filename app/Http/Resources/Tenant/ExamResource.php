<?php

declare(strict_types=1);

namespace App\Http\Resources\Tenant;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\Exam */
class ExamResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'academic_year_id' => $this->academic_year_id,
            'academic_period_id' => $this->academic_period_id,
            'grading_system_id' => $this->grading_system_id,
            'name' => $this->name,
            'code' => $this->code,
            'exam_type' => $this->exam_type,
            'weight_percentage' => $this->weight_percentage,
            'paper_number' => $this->paper_number,
            'start_date' => $this->start_date?->toDateString(),
            'end_date' => $this->end_date?->toDateString(),
            'duration_minutes' => $this->duration_minutes,
            'status' => $this->status,
            'instructions' => $this->instructions,
            'academic_year' => $this->whenLoaded('academicYear', fn() => [
                'id' => $this->academicYear->id,
                'name' => $this->academicYear->name,
                'code' => $this->academicYear->code ?? null,
            ]),
            'academic_period' => $this->whenLoaded('academicPeriod', fn() => $this->academicPeriod ? [
                'id' => $this->academicPeriod->id,
                'name' => $this->academicPeriod->name,
            ] : null),
            'grading_system' => $this->whenLoaded('gradingSystem', fn() => $this->gradingSystem ? [
                'id' => $this->gradingSystem->id,
                'name' => $this->gradingSystem->name,
                'code' => $this->gradingSystem->code,
                'type' => $this->gradingSystem->type,
            ] : null),
            'scopes' => ExamScopeResource::collection($this->whenLoaded('scopes')),
            'marks_count' => $this->whenCounted('marks'),
            'is_general' => !$this->relationLoaded('scopes') ? null : $this->scopes->isEmpty(),
            'published_at' => $this->published_at?->toIso8601String(),
            'deleted_at' => $this->deleted_at,
            'created_at' => $this->created_at,
            'updated_at' => $this->updated_at,
        ];
    }
}