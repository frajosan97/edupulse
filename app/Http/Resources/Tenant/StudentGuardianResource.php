<?php

declare(strict_types=1);

namespace App\Http\Resources\Tenant;

use App\Models\Guardian;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Guardian
 */
class StudentGuardianResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $user = $this->relationLoaded('user') ? $this->user : null;
        $pivot = $this->pivot;

        $firstName = $user?->first_name ?? '';
        $middleName = $user?->middle_name;
        $lastName = $user?->last_name ?? '';

        return [
            'id' => $this->id,
            'user_id' => $this->user_id,

            'first_name' => $firstName,
            'middle_name' => $middleName,
            'last_name' => $lastName,
            'full_name' => trim(implode(' ', array_filter([
                $firstName,
                $middleName,
                $lastName,
            ]))),

            'email' => $user?->email,
            'phone' => $user?->phone,
            'alternative_phone' => $this->alternative_phone,
            'occupation' => $this->occupation,
            'residential_address' => $this->residential_address,

            // Pivot → frontend field names
            'relationship' => $pivot?->relationship,
            'is_primary_contact' => (bool) ($pivot?->is_primary ?? false),
            'is_emergency_contact' => (bool) ($pivot?->is_emergency_contact ?? false),
            'can_collect' => (bool) ($pivot?->can_pickup_student ?? false),
        ];
    }
}