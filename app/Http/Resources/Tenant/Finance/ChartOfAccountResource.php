<?php

declare(strict_types=1);

namespace App\Http\Resources\Tenant\Finance;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\ChartOfAccount */
class ChartOfAccountResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'parent_id' => $this->parent_id,
            'account_code' => $this->account_code,
            'name' => $this->name,
            'account_type' => $this->account_type,
            'description' => $this->description,
            'is_system_account' => (bool) $this->is_system_account,
            'is_active' => (bool) $this->is_active,
            'parent' => $this->whenLoaded('parent', fn() => $this->parent ? [
                'id' => $this->parent->id,
                'account_code' => $this->parent->account_code,
                'name' => $this->parent->name,
            ] : null),
            'children' => $this->whenLoaded('children', fn() => $this->children->map(fn($c) => [
                'id' => $c->id,
                'account_code' => $c->account_code,
                'name' => $c->name,
                'account_type' => $c->account_type,
                'is_active' => (bool) $c->is_active,
            ])->all()),
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}