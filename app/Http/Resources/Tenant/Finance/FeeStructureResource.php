<?php

declare(strict_types=1);

namespace App\Http\Resources\Tenant\Finance;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\FeeStructure */
class FeeStructureResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        // Prefer the aggregated withSum total if loaded, otherwise compute.
        $totalAmount = $this->total_amount !== null
            ? (float) $this->total_amount
            : (float) $this->items->sum('amount');

        return [
            'id' => $this->id,
            'academic_year_id' => $this->academic_year_id,
            'academic_period_id' => $this->academic_period_id,
            'programme_id' => $this->programme_id,
            'class_id' => $this->class_id,
            'class_stream_id' => $this->class_stream_id,
            'course_id' => $this->course_id,
            'name' => $this->name,
            'code' => $this->code,
            'currency' => $this->currency,
            'status' => $this->status,
            'description' => $this->description,
            'total_amount' => $totalAmount,
            'items_count' => $this->whenCounted('items', fn() => (int) $this->items_count),
            'academic_year' => $this->whenLoaded('academicYear', fn() => $this->academicYear ? [
                'id' => $this->academicYear->id,
                'name' => $this->academicYear->name,
                'code' => $this->academicYear->code,
            ] : null),
            'academic_period' => $this->whenLoaded('academicPeriod', fn() => $this->academicPeriod ? [
                'id' => $this->academicPeriod->id,
                'name' => $this->academicPeriod->name,
            ] : null),
            'class' => $this->whenLoaded('class', fn() => $this->class ? [
                'id' => $this->class->id,
                'name' => $this->class->name,
            ] : null),
            'programme' => $this->whenLoaded('programme', fn() => $this->programme ? [
                'id' => $this->programme->id,
                'name' => $this->programme->name,
            ] : null),
            'items' => FeeStructureItemResource::collection($this->whenLoaded('items')),
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}