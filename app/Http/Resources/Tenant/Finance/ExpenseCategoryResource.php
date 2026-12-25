<?php

declare(strict_types=1);

namespace App\Http\Resources\Tenant\Finance;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\ExpenseCategory */
class ExpenseCategoryResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'code' => $this->code,
            'chart_account_id' => $this->chart_account_id,
            'description' => $this->description,
            'is_active' => (bool) $this->is_active,
            'chart_account' => $this->whenLoaded('chartAccount', fn() => $this->chartAccount ? [
                'id' => $this->chartAccount->id,
                'account_code' => $this->chartAccount->account_code,
                'name' => $this->chartAccount->name,
            ] : null),
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}