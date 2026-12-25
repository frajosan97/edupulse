<?php

declare(strict_types=1);

namespace App\Http\Resources\Tenant\Finance;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\Refund */
class RefundResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'refund_number' => $this->refund_number,
            'refund_method' => $this->refund_method,
            'reference_number' => $this->reference_number,
            'amount' => (float) $this->amount,
            'currency' => $this->currency,
            'reason' => $this->reason,
            'status' => $this->status,
            'notes' => $this->notes,
            'approved_at' => $this->approved_at?->toIso8601String(),
            'processed_at' => $this->processed_at?->toIso8601String(),

            'student' => $this->whenLoaded('student', fn() => $this->student ? [
                'id' => $this->student->id,
                'admission_number' => $this->student->admission_number,
                'full_name' => trim(
                    ($this->student->user?->first_name ?? '') . ' ' .
                    ($this->student->user?->last_name ?? '')
                ) ?: null,
            ] : null),

            'financial_account' => $this->whenLoaded('financialAccount', fn() => $this->financialAccount ? [
                'id' => $this->financialAccount->id,
                'name' => $this->financialAccount->name,
                'account_type' => $this->financialAccount->account_type,
            ] : null),

            'credit' => $this->whenLoaded('credit', fn() => $this->credit ? [
                'id' => $this->credit->id,
                'credit_number' => $this->credit->credit_number,
                'balance' => (float) $this->credit->balance,
                'amount' => (float) $this->credit->amount,
                'currency' => $this->credit->currency,
                'status' => $this->credit->status,
            ] : null),

            'journal_entry' => $this->whenLoaded('journalEntry', fn() => $this->journalEntry ? [
                'id' => $this->journalEntry->id,
                'entry_number' => $this->journalEntry->entry_number,
                'status' => $this->journalEntry->status,
            ] : null),

            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}