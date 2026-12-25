<?php

declare(strict_types=1);

namespace App\Http\Resources\Tenant;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\Subject */
class SubjectResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'department_id' => $this->department_id,
            'name' => $this->name,
            'code' => $this->code,
            'short_name' => $this->short_name,
            'description' => $this->description,
            'curriculum_id' => $this->curriculum_id,
            'pathway_id' => $this->pathway_id,
            'grading_system_id' => $this->grading_system_id,
            'type' => $this->type,
            'has_theory' => (bool) $this->has_theory,
            'has_practical' => (bool) $this->has_practical,
            'theory_hours' => $this->theory_hours,
            'practical_hours' => $this->practical_hours,
            'total_hours' => $this->total_hours,
            'passing_score' => $this->passing_score,
            'max_score' => $this->max_score,
            'theory_weightage' => $this->theory_weightage,
            'practical_weightage' => $this->practical_weightage,
            'is_active' => (bool) $this->is_active,
            'display_name' => $this->display_name,
            'department' => $this->whenLoaded('department', fn() => $this->department ? [
                'id' => $this->department->id,
                'name' => $this->department->name,
                'code' => $this->department->code,
            ] : null),
            'curriculum' => $this->whenLoaded('curriculum', fn() => [
                'id' => $this->curriculum->id,
                'name' => $this->curriculum->name,
                'code' => $this->curriculum->code,
            ]),
            'pathway' => $this->whenLoaded('pathway', fn() => $this->pathway ? [
                'id' => $this->pathway->id,
                'name' => $this->pathway->name,
                'code' => $this->pathway->code,
            ] : null),
            'grading_system' => $this->whenLoaded('gradingSystem', fn() => $this->gradingSystem ? [
                'id' => $this->gradingSystem->id,
                'name' => $this->gradingSystem->name,
                'code' => $this->gradingSystem->code,
                'type' => $this->gradingSystem->type,
            ] : null),
            'deleted_at' => $this->deleted_at,
            'created_at' => $this->created_at,
            'updated_at' => $this->updated_at,
        ];
    }
}