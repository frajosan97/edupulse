<?php

declare(strict_types=1);

namespace App\Http\Resources\Landlord\Invoice;

use App\Http\Resources\Landlord\Module\ModuleResource;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class InvoiceItemResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'invoice_id' => $this->invoice_id,
            'module_id' => $this->module_id,

            'description' => $this->description,
            'quantity' => $this->quantity,
            'unit_price' => (float) $this->unit_price,
            'total' => (float) $this->total,

            'module' => new ModuleResource(
                $this->whenLoaded('module')
            ),

            'created_at' => $this->created_at,
        ];
    }
}
