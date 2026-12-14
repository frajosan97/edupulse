<?php

declare(strict_types=1);

namespace App\Http\Resources\Tenant;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\ClassModel */
class ClassModelResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'curriculum_id' => $this->curriculum_id,
            'grading_system_id' => $this->grading_system_id,
            'name' => $this->name,
            'code' => $this->code,
            'level_order' => $this->level_order,
            'is_active' => (bool) $this->is_active,
            'display_name' => $this->display_name,
            'full_label' => $this->full_label,
            'curriculum' => $this->whenLoaded('curriculum', fn() => [
                'id' => $this->curriculum->id,
                'name' => $this->curriculum->name,
                'code' => $this->curriculum->code ?? null,
            ]),
            'grading_system' => $this->whenLoaded('gradingSystem', fn() => [
                'id' => $this->gradingSystem->id,
                'name' => $this->gradingSystem->name,
                'code' => $this->gradingSystem->code,
                'type' => $this->gradingSystem->type,
            ]),
            'streams_count' => $this->whenCounted('streams'),
            'class_streams_count' => $this->whenCounted('classStreams'),
            'enrolments_count' => $this->whenCounted('enrolments'),
            'created_at' => $this->created_at,
            'updated_at' => $this->updated_at,
        ];
    }
}