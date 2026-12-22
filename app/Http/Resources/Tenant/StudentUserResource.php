<?php

declare(strict_types=1);

namespace App\Http\Resources\Tenant;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin User
 */
class StudentUserResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $fullName = trim(implode(' ', array_filter([
            $this->first_name,
            $this->middle_name,
            $this->last_name,
        ])));

        return [
            'id' => $this->id,
            'first_name' => $this->first_name,
            'middle_name' => $this->middle_name,
            'last_name' => $this->last_name,
            'name' => $fullName,
            'email' => $this->email,
            'phone' => $this->phone,
            'gender' => $this->gender,
            'avatar_url' => $this->avatar_url,
            'status' => $this->status,

            'county_id' => $this->county_id,
            'county_name' => $this->county?->name,
            'constituency_id' => $this->constituency_id,
            'constituency_name' => $this->constituency?->name,
            'ward_id' => $this->ward_id,
            'ward_name' => $this->ward?->name,
            'location_id' => $this->location_id,
            'location_name' => $this->location?->name,
        ];
    }
}