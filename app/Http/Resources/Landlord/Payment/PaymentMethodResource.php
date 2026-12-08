<?php

declare(strict_types=1);

namespace App\Http\Resources\Landlord\Payment;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class PaymentMethodResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'code' => $this->code,
            'name' => $this->name,
            'icon' => $this->icon,
            'config' => (object) ($this->config ?? []),
            'is_active' => $this->is_active,
        ];
    }
}