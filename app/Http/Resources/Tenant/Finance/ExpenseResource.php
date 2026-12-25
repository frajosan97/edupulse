<?php

declare(strict_types=1);

namespace App\Http\Resources\Tenant\Finance;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\Expense */
class ExpenseResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'expense_number' => $this->expense_number,
            'description' => $this->description,
            'reference_number' => $this->reference_number,
            'expense_date' => $this->expense_date
                ? \Illuminate\Support\Carbon::parse($this->expense_date)->toDateString()
                : null,
            'subtotal' => (float) $this->subtotal,
            'tax' => (float) $this->tax,
            'total' => (float) $this->total,
            'amount_paid' => (float) $this->amount_paid,
            'balance' => (float) $this->balance,
            'currency' => $this->currency,
            'status' => $this->status,
            'notes' => $this->notes,
            'expense_category_id' => $this->expense_category_id,
            'vendor_id' => $this->finance_vendor_id,
            'category' => $this->whenLoaded('category', fn() => $this->category ? [
                'id' => $this->category->id,
                'name' => $this->category->name,
            ] : null),
            'vendor' => $this->whenLoaded('vendor', fn() => $this->vendor ? [
                'id' => $this->vendor->id,
                'name' => $this->vendor->name,
            ] : null),
            'payments' => $this->whenLoaded('payments', fn() => $this->payments->map(fn($p) => [
                'id' => $p->id,
                'payment_number' => $p->payment_number,
                'amount' => (float) $p->amount,
                'paid_at' => $p->paid_at?->toIso8601String(),
                'status' => $p->status,
            ])->all()),
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}