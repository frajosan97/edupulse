<?php

declare(strict_types=1);

namespace App\Http\Resources\Tenant;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class CourseResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'programme_id' => $this->programme_id,
            'name' => $this->name,
            'code' => $this->code,
            'description' => $this->description,
            'is_active' => (bool) $this->is_active,
            'display_name' => $this->display_name,
            'full_label' => $this->full_label,
            'programme' => $this->whenLoaded('programme', fn() => [
                'id' => $this->programme->id,
                'name' => $this->programme->name,
                'code' => $this->programme->code,
            ]),
            'units_count' => $this->whenCounted('units'),
            'enrolments_count' => $this->whenCounted('enrolments'),
            'created_at' => $this->created_at?->toISOString(),
            'updated_at' => $this->updated_at?->toISOString(),
            'deleted_at' => $this->deleted_at?->toISOString(),
        ];
    }
}