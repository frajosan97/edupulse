<?php

declare(strict_types=1);

namespace App\Http\Resources\Tenant\Finance;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin array<string, mixed> */
class GeneralLedgerEntryResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->resource['id'],
            'journal_entry_id' => $this->resource['journal_entry_id'],
            'entry_number' => $this->resource['entry_number'],
            'entry_date' => $this->resource['entry_date'],
            'description' => $this->resource['description'],
            'debit' => (float) $this->resource['debit'],
            'credit' => (float) $this->resource['credit'],
            'balance' => (float) $this->resource['balance'],
            'posted_by' => $this->resource['posted_by'],
        ];
    }
}