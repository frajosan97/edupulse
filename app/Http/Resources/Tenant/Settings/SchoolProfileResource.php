<?php

declare(strict_types=1);

namespace App\Http\Resources\Tenant\Settings;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class SchoolProfileResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,

            // Institutional identity
            'school_name' => $this->school_name,
            'abbreviation' => $this->abbreviation,
            'motto' => $this->motto,
            'registration_number' => $this->registration_number,

            // Institution classification
            'institution_type' => $this->institution_type,
            'highest_division_level' => $this->highest_division_level?->value,
            'ownership_type' => $this->ownership_type,
            'education_level' => $this->education_level,

            // Institutional information
            'mission' => $this->mission,
            'vision' => $this->vision,
            'core_values' => $this->core_values ?? [],

            // Geographic relationships
            'county_id' => $this->county_id,
            'constituency_id' => $this->constituency_id,
            'ward_id' => $this->ward_id,
            'location_id' => $this->location_id,

            'county' => $this->whenLoaded('county', fn() => [
                'id' => $this->county->id,
                'code' => $this->county->code,
                'name' => $this->county->name,
            ]),

            'constituency' => $this->whenLoaded('constituency', fn() => [
                'id' => $this->constituency->id,
                'code' => $this->constituency->code,
                'name' => $this->constituency->name,
            ]),

            'ward' => $this->whenLoaded('ward', fn() => [
                'id' => $this->ward->id,
                'code' => $this->ward->code,
                'name' => $this->ward->name,
            ]),

            'location' => $this->whenLoaded('location', fn() => [
                'id' => $this->location->id,
                'code' => $this->location->code,
                'name' => $this->location->name,
            ]),

            // Address
            'physical_address' => $this->physical_address,
            'postal_address' => $this->postal_address,
            'postal_code' => $this->postal_code,

            // Contact information
            'website' => $this->website,
            'email' => $this->email,
            'phone' => $this->phone,

            // Additional information
            'extra' => $this->extra ?? [],

            // Contacts
            'contacts' => SchoolContactResource::collection(
                $this->whenLoaded('contacts')
            ),

            'primary_phone' => $this->primary_phone,
            'primary_email' => $this->primary_email,

            // Timestamps
            'created_at' => $this->created_at?->toISOString(),
            'updated_at' => $this->updated_at?->toISOString(),
        ];
    }
}