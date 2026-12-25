<?php

declare(strict_types=1);

namespace App\Http\Resources\Tenant\Finance;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\FeeInvoiceAdjustment */
class FeeInvoiceAdjustmentResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'fee_invoice_id' => $this->fee_invoice_id,
            'student_financial_aid_id' => $this->student_financial_aid_id,
            'adjustment_type' => $this->adjustment_type,
            'description' => $this->description,
            'amount' => (float) $this->amount,
            'approved_by' => $this->approved_by,
            'approver' => $this->whenLoaded('approver', fn() => $this->approver ? [
                'id' => $this->approver->id,
                'name' => $this->approver->name,
            ] : null),
            'approved_at' => $this->approved_at?->toIso8601String(),
        ];
    }
}