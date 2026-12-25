<?php

declare(strict_types=1);

namespace App\Http\Resources\Tenant\Finance;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\FeeInvoice */
class FeeInvoiceResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'student_id' => $this->student_id,
            'student_fee_assignment_id' => $this->student_fee_assignment_id,
            'academic_year_id' => $this->academic_year_id,
            'academic_period_id' => $this->academic_period_id,
            'journal_entry_id' => $this->journal_entry_id,
            'invoice_number' => $this->invoice_number,
            'invoice_date' => $this->invoice_date?->toDateString(),
            'due_date' => $this->due_date?->toDateString(),
            'currency' => $this->currency,
            'subtotal' => (float) $this->subtotal,
            'discount' => (float) $this->discount,
            'tax' => (float) $this->tax,
            'total' => (float) $this->total,
            'amount_paid' => (float) $this->amount_paid,
            'balance' => (float) $this->balance,
            'status' => $this->status,
            'is_overdue' => (bool) $this->is_overdue,
            'notes' => $this->notes,
            'created_by' => $this->created_by,
            'issued_at' => $this->issued_at?->toIso8601String(),

            'student' => $this->whenLoaded('student', fn() => $this->student ? [
                'id' => $this->student->id,
                'admission_number' => $this->student->admission_number,
                'full_name' => trim(
                    ($this->student->user?->first_name ?? '') . ' ' .
                    ($this->student->user?->last_name ?? '')
                ) ?: null,
            ] : null),
            'academic_year' => $this->whenLoaded('academicYear', fn() => $this->academicYear ? [
                'id' => $this->academicYear->id,
                'name' => $this->academicYear->name,
                'code' => $this->academicYear->code,
            ] : null),
            'academic_period' => $this->whenLoaded('academicPeriod', fn() => $this->academicPeriod ? [
                'id' => $this->academicPeriod->id,
                'name' => $this->academicPeriod->name,
            ] : null),
            'items' => FeeInvoiceItemResource::collection($this->whenLoaded('items')),
            'adjustments' => FeeInvoiceAdjustmentResource::collection($this->whenLoaded('adjustments')),

            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}