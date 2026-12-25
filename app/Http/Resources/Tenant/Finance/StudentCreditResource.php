<?php

declare(strict_types=1);

namespace App\Http\Resources\Tenant\Finance;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\StudentCredit */
class StudentCreditResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'credit_number' => $this->credit_number,
            'amount' => (float) $this->amount,
            'amount_used' => (float) $this->amount_used,
            'amount_refunded' => (float) $this->amount_refunded,
            'balance' => (float) $this->balance,
            'currency' => $this->currency,
            'source_type' => $this->source_type,
            'source_id' => $this->source_id,
            'status' => $this->status,
            'notes' => $this->notes,
            'created_by' => $this->created_by,

            'student' => $this->whenLoaded('student', fn() => $this->student ? [
                'id' => $this->student->id,
                'admission_number' => $this->student->admission_number,
                'full_name' => trim(
                    ($this->student->user?->first_name ?? '') . ' ' .
                    ($this->student->user?->last_name ?? '')
                ) ?: null,
            ] : null),

            'payment' => $this->whenLoaded('payment', fn() => $this->payment ? [
                'id' => $this->payment->id,
                'receipt_number' => $this->payment->receipt_number,
                'amount' => (float) $this->payment->amount,
                'paid_at' => $this->payment->paid_at?->toIso8601String(),
            ] : null),

            'applications' => $this->whenLoaded('applications', fn() => $this->applications->map(fn($a) => [
                'id' => $a->id,
                'fee_invoice_id' => $a->fee_invoice_id,
                'amount' => (float) $a->amount,
                'applied_at' => $a->applied_at?->toIso8601String(),
                'invoice' => $a->relationLoaded('invoice') && $a->invoice ? [
                    'id' => $a->invoice->id,
                    'invoice_number' => $a->invoice->invoice_number,
                    'total' => (float) $a->invoice->total,
                    'balance' => (float) $a->invoice->balance,
                    'status' => $a->invoice->status,
                ] : null,
            ])->all()),

            'refunds' => $this->whenLoaded('refunds', fn() => $this->refunds->map(fn($r) => [
                'id' => $r->id,
                'refund_number' => $r->refund_number,
                'amount' => (float) $r->amount,
                'status' => $r->status,
            ])->all()),

            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}