<?php

declare(strict_types=1);

namespace App\Http\Resources\Tenant\Finance;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\Payment */
class PaymentResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $allocated = $this->relationLoaded('allocations')
            ? (float) $this->allocations->sum('amount')
            : (float) ($this->allocated_amount ?? 0);

        return [
            'id' => $this->id,
            'receipt_number' => $this->receipt_number,
            'payment_method_id' => $this->payment_method_id,
            'payment_method' => $this->whenLoaded('paymentMethod', fn() => $this->paymentMethod ? [
                'id' => $this->paymentMethod->id,
                'type' => $this->paymentMethod->type,
                'name' => $this->paymentMethod->name,
            ] : null),
            'reference_number' => $this->reference_number,
            'amount' => (float) $this->amount,
            'allocated_amount' => $allocated,
            'unallocated_amount' => max(0.0, (float) $this->amount - $allocated),
            'currency' => $this->currency,
            'status' => $this->status,
            'paid_at' => $this->paid_at?->toIso8601String(),
            'notes' => $this->notes,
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
            'receiver' => $this->whenLoaded('receiver', fn() => $this->receiver ? [
                'id' => $this->receiver->id,
                'name' => $this->receiver->name,
            ] : null),
            'allocations' => $this->whenLoaded('allocations', fn() => $this->allocations->map(fn($a) => [
                'id' => $a->id,
                'fee_invoice_id' => $a->fee_invoice_id,
                'amount' => (float) $a->amount,
                'allocated_at' => $a->allocated_at?->toIso8601String(),
                'invoice' => $a->relationLoaded('invoice') && $a->invoice ? [
                    'id' => $a->invoice->id,
                    'invoice_number' => $a->invoice->invoice_number,
                    'total' => (float) $a->invoice->total,
                    'balance' => (float) $a->invoice->balance,
                    'status' => $a->invoice->status,
                    'due_date' => $a->invoice->due_date?->toDateString(),
                ] : null,
            ])->all()),
            'credits' => $this->whenLoaded('credits', fn() => $this->credits->map(fn($c) => [
                'id' => $c->id,
                'credit_number' => $c->credit_number,
                'amount' => (float) $c->amount,
                'balance' => (float) $c->balance,
                'currency' => $c->currency,
            ])->all()),
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}