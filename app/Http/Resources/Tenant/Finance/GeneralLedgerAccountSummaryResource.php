<?php

declare(strict_types=1);

namespace App\Http\Resources\Tenant\Finance;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin array<string, mixed> */
class GeneralLedgerAccountSummaryResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->resource['id'],
            'account_code' => $this->resource['account_code'],
            'name' => $this->resource['name'],
            'account_type' => $this->resource['account_type'],
            'debit' => (float) $this->resource['debit'],
            'credit' => (float) $this->resource['credit'],
            'balance' => (float) $this->resource['balance'],
        ];
    }
}