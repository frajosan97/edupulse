<?php

declare(strict_types=1);

namespace App\Http\Resources\Tenant;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\ExamMarkItem */
class ExamMarkItemResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'exam_mark_id' => $this->exam_mark_id,
            'markable_type' => $this->markable_type,
            'markable_id' => $this->markable_id,
            'score' => $this->score,
            'maximum_score' => $this->maximum_score,
            'percentage' => $this->percentage,
            'grade' => $this->grade,
            'grade_label' => $this->grade_label,
            'grade_points' => $this->grade_points,
            'status' => $this->status,
            'remarks' => $this->remarks,
            'markable' => $this->whenLoaded('markable', fn() => [
                'id' => $this->markable->id,
                'name' => $this->markable->name ?? null,
                'code' => $this->markable->code ?? null,
            ]),
        ];
    }
}