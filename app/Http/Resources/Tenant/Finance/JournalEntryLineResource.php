<?php

declare(strict_types=1);

namespace App\Http\Resources\Tenant\Finance;

use App\Models\JournalEntryLine;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin JournalEntryLine */
class JournalEntryLineResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'journal_entry_id' => $this->journal_entry_id,
            'chart_account_id' => $this->chart_account_id,
            'description' => $this->description,
            'debit' => (float) $this->debit,
            'credit' => (float) $this->credit,
            'line_order' => $this->line_order,

            'chart_account' => $this->whenLoaded('chartAccount', fn() => [
                'id' => $this->chartAccount->id,
                'account_code' => $this->chartAccount->account_code,
                'name' => $this->chartAccount->name,
                'account_type' => $this->chartAccount->account_type,
            ]),
        ];
    }
}