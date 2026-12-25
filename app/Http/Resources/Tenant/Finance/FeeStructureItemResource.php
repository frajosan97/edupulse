<?php

declare(strict_types=1);

namespace App\Http\Resources\Tenant\Finance;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\FeeStructureItem */
class FeeStructureItemResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'fee_category_id' => $this->fee_category_id,
            'category' => $this->whenLoaded('category', fn() => $this->category ? [
                'id' => $this->category->id,
                'name' => $this->category->name,
            ] : null),
            'description' => $this->description,
            'billing_basis' => $this->billing_basis,
            'amount' => (float) $this->amount,
            'is_mandatory' => (bool) $this->is_mandatory,
            'display_order' => $this->display_order,
        ];
    }
}