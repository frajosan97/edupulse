<?php

declare(strict_types=1);

namespace App\Http\Resources\Tenant;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\Curriculum */
class CurriculumResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'grading_system_id' => $this->grading_system_id,
            'name' => $this->name,
            'code' => $this->code,
            'description' => $this->description,
            'is_default' => (bool) $this->is_default,
            'is_active' => (bool) $this->is_active,
            'grading_system' => $this->whenLoaded('gradingSystem', fn() => [
                'id' => $this->gradingSystem->id,
                'name' => $this->gradingSystem->name,
                'code' => $this->gradingSystem->code,
                'type' => $this->gradingSystem->type,
            ]),
            'classes_count' => $this->whenCounted('classes'),
            'pathways_count' => $this->whenCounted('pathways'),
            'subjects_count' => $this->whenCounted('subjects'),
            'created_at' => $this->created_at,
            'updated_at' => $this->updated_at,
        ];
    }
}