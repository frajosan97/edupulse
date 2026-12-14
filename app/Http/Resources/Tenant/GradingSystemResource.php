<?php

declare(strict_types=1);

namespace App\Http\Resources\Tenant;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\GradingSystem */
class GradingSystemResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'code' => $this->code,
            'type' => $this->type,
            'description' => $this->description,
            'is_default' => (bool) $this->is_default,
            'is_active' => (bool) $this->is_active,
            'display_name' => $this->display_name,
            'scales_count' => $this->whenCounted('scales'),
            'classifications_count' => $this->whenCounted('classifications'),
            'scales' => GradingScaleResource::collection($this->whenLoaded('scales')),
            'classifications' => GradingClassificationResource::collection($this->whenLoaded('classifications')),
            'deleted_at' => $this->deleted_at,
            'created_at' => $this->created_at,
            'updated_at' => $this->updated_at,
        ];
    }
}