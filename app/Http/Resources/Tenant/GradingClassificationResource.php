<?php

declare(strict_types=1);

namespace App\Http\Resources\Tenant;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\GradingClassification */
class GradingClassificationResource extends JsonResource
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
            'minimum_value' => $this->minimum_value,
            'maximum_value' => $this->maximum_value,
            'description' => $this->description,
            'display_order' => $this->display_order,
            'value_range_label' => $this->value_range_label,
            'full_label' => $this->full_label,
            'is_open_ended' => $this->isOpenEnded(),
            'grading_system' => new GradingSystemResource($this->whenLoaded('gradingSystem')),
            'deleted_at' => $this->deleted_at,
            'created_at' => $this->created_at,
            'updated_at' => $this->updated_at,
        ];
    }
}