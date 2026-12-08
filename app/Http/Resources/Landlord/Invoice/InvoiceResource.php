<?php

namespace App\Http\Resources\Landlord\Invoice;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class InvoiceResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'tenant_id' => $this->tenant_id,
            'invoice_number' => $this->invoice_number,

            'invoice_date' => $this->invoice_date,
            'due_date' => $this->due_date,

            'currency' => $this->currency,

            'subtotal' => $this->subtotal,
            'discount' => $this->discount,
            'tax' => $this->tax,
            'total' => $this->total,

            // Aggregates — only serialized when the query loaded them.
            'amount_paid' => $this->when(
                array_key_exists('amount_paid', $this->getAttributes()),
                fn() => (float) ($this->amount_paid ?? 0),
            ),
            'amount_due' => $this->when(
                array_key_exists('amount_due', $this->getAttributes()),
                fn() => (float) ($this->amount_due ?? 0),
            ),

            'status' => $this->status,
            'notes' => $this->notes,

            'tenant' => $this->whenLoaded('tenant', fn() => [
                'id' => $this->tenant->id,
                'name' => $this->tenant->name,
                'email' => $this->tenant->email,
            ]),

            'items' => InvoiceItemResource::collection(
                $this->whenLoaded('items')
            ),

            'payments' => $this->whenLoaded(
                'payments',
                fn() =>
                    PaymentSummaryResource::collection($this->payments)
            ),

            'created_at' => $this->created_at,
            'updated_at' => $this->updated_at,
        ];
    }
}
