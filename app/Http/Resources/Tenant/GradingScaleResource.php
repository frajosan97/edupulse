<?php

declare(strict_types=1);

namespace App\Http\Resources\Tenant;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\GradingScale */
class GradingScaleResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'grading_system_id' => $this->grading_system_id,
            'grade' => $this->grade,
            'grade_label' => $this->grade_label,
            'minimum_score' => $this->minimum_score,
            'maximum_score' => $this->maximum_score,
            'points' => $this->points,
            'description' => $this->description,
            'remark' => $this->remark,
            'swahili_remark' => $this->swahili_remark,
            'display_order' => $this->display_order,
            'score_range_label' => $this->score_range_label,
            'full_label' => $this->full_label,
            'grading_system' => new GradingSystemResource($this->whenLoaded('gradingSystem')),
            'deleted_at' => $this->deleted_at,
            'created_at' => $this->created_at,
            'updated_at' => $this->updated_at,
        ];
    }
}