<?php

declare(strict_types=1);

namespace App\Http\Resources\Landlord\Payment;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class PaymentResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'invoice_id' => $this->invoice_id,
            'payment_method_id' => $this->payment_method_id,

            'amount' => (float) $this->amount,
            'payment_date' => $this->payment_date?->toDateString(),
            'status' => $this->status,

            'payment_details' => (object) ($this->payment_details ?? []),
            'notes' => $this->notes,

            'invoice' => $this->whenLoaded('invoice', function () {
                $invoice = $this->invoice;
                $total = (float) $invoice->total;

                $amountPaid = array_key_exists('amount_paid', $invoice->getAttributes())
                    ? (float) ($invoice->amount_paid ?? 0)
                    : (float) ($invoice->payments?->where('status', 'completed')->sum('amount') ?? 0);

                return [
                    'id' => $invoice->id,
                    'invoice_number' => $invoice->invoice_number,
                    'total' => $total,
                    'amount_paid' => $amountPaid,
                    'amount_due' => max(0, $total - $amountPaid),
                    'status' => $invoice->status,
                    'currency' => $invoice->currency,
                    'tenant' => $invoice->relationLoaded('tenant') && $invoice->tenant
                        ? ['id' => $invoice->tenant->id, 'name' => $invoice->tenant->name]
                        : null,
                ];
            }),

            'payment_method' => $this->whenLoaded(
                'paymentMethod',
                fn() => PaymentMethodResource::make($this->paymentMethod),
            ),

            'created_at' => $this->created_at,
            'updated_at' => $this->updated_at,
        ];
    }
}