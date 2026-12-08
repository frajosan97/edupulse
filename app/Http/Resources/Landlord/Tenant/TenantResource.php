<?php

declare(strict_types=1);

namespace App\Http\Resources\Landlord\Tenant;

use App\Http\Resources\Landlord\Invoice\InvoiceResource;
use App\Http\Resources\Landlord\Payment\PaymentResource;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class TenantResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'institution_type' => $this->institution_type,

            'tenancy_db_connection' => $this->tenancy_db_connection,
            'tenancy_db_name' => $this->tenancy_db_name,
            'tenancy_db_host' => $this->tenancy_db_host,
            'tenancy_db_port' => $this->tenancy_db_port,

            'email' => $this->email,
            'billing_email' => $this->billing_email,
            'phone' => $this->phone,
            'contact_name' => $this->contact_name,
            'address' => $this->address,

            'timezone' => $this->timezone,
            'currency' => $this->currency,

            'county_id' => $this->county_id,
            'constituency_id' => $this->constituency_id,
            'ward_id' => $this->ward_id,

            'status' => $this->status,
            'student_count' => $this->student_count,

            'activated_at' => $this->activated_at,
            'suspended_at' => $this->suspended_at,
            'cancelled_at' => $this->cancelled_at,
            'trial_starts_at' => $this->trial_starts_at,
            'trial_ends_at' => $this->trial_ends_at,

            'is_active' => $this->is_active,

            'domains' => DomainResource::collection(
                $this->whenLoaded('domains')
            ),

            'modules' => TenantModuleResource::collection(
                $this->whenLoaded('moduleAssignments')
            ),

            'invoices' => InvoiceResource::collection(
                $this->whenLoaded('invoices')
            ),

            'payments' => PaymentResource::collection(
                $this->whenLoaded('payments')
            ),

            'county' => new LocationResource($this->whenLoaded('county')),
            'constituency' => new LocationResource($this->whenLoaded('constituency')),
            'ward' => new LocationResource($this->whenLoaded('ward')),

            'created_at' => $this->created_at,
            'updated_at' => $this->updated_at,
        ];
    }
}