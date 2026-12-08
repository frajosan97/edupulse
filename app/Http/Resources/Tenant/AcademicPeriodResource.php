<?php

declare(strict_types=1);

namespace App\Http\Resources\Tenant;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class AcademicPeriodResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,

            'academic_year_id' => $this->academic_year_id,
            'academic_year' => $this->whenLoaded(
                'academicYear',
                fn() => [
                    'id' => $this->academicYear->id,
                    'name' => $this->academicYear->name,
                    'code' => $this->academicYear->code,
                ],
            ),

            'name' => $this->name,
            'code' => $this->code,

            'period_type' => $this->period_type,
            'sequence' => $this->sequence,

            'start_date' => $this->start_date?->toDateString(),
            'end_date' => $this->end_date?->toDateString(),

            'is_current' => $this->is_current,
            'is_ongoing' => $this->is_ongoing,

            'status' => $this->status,

            'duration_in_days' => $this->duration_in_days,
            'display_name' => $this->display_name,

            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
            'deleted_at' => $this->deleted_at?->toIso8601String(),
        ];
    }
}
