<?php

declare(strict_types=1);

namespace App\Http\Resources\Landlord\Invoice;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class PaymentSummaryResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'payment_method_id' => $this->payment_method_id,

            'amount' => (float) $this->amount,
            'payment_date' => $this->payment_date?->toDateString(),

            'status' => $this->status,
            'payment_details' => (object) ($this->payment_details ?? []),

            'created_at' => $this->created_at,
        ];
    }
}