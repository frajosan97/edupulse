<?php

declare(strict_types=1);

namespace App\Http\Resources\Tenant\Finance;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\FinancialAccount */
class FinancialAccountResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'chart_account_id' => $this->chart_account_id,
            'name' => $this->name,
            'account_type' => $this->account_type,
            'provider' => $this->provider,
            'account_number' => $this->account_number,
            'branch' => $this->branch,
            'currency' => $this->currency,
            'is_default' => (bool) $this->is_default,
            'is_active' => (bool) $this->is_active,
            'description' => $this->description,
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