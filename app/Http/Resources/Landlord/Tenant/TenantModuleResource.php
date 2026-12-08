<?php

declare(strict_types=1);

namespace App\Http\Resources\Landlord\Tenant;

use App\Http\Resources\Landlord\Module\ModuleResource;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class TenantModuleResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'tenant_id' => $this->tenant_id,
            'module_id' => $this->module_id,

            'status' => $this->status,
            'student_count' => $this->student_count,
            'billing_cycle' => $this->billing_cycle,

            'custom_amount' => $this->custom_amount,
            'custom_per_student_price' => $this->custom_per_student_price,

            'activated_at' => $this->activated_at,
            'expires_at' => $this->expires_at,
            'billing_start_date' => $this->billing_start_date,
            'billing_end_date' => $this->billing_end_date,

            'module' => ModuleResource::make(
                $this->whenLoaded('module')
            ),

            'created_at' => $this->created_at,
            'updated_at' => $this->updated_at,
        ];
    }
}
