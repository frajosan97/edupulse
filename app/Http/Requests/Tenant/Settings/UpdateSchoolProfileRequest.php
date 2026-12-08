<?php

declare(strict_types=1);

namespace App\Http\Requests\Tenant\Settings;

use App\Enums\DivisionLevel;
use App\Models\SchoolProfile;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateSchoolProfileRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $profile = SchoolProfile::query()->first();

        return [
            // Institutional identity
            'school_name' => [
                'required',
                'string',
                'max:255',
            ],

            'abbreviation' => [
                'nullable',
                'string',
                'max:50',
            ],

            'motto' => [
                'nullable',
                'string',
                'max:255',
            ],

            'registration_number' => [
                'nullable',
                'string',
                'max:100',
                Rule::unique('school_profiles', 'registration_number')
                    ->ignore($profile?->id),
            ],

            // Institution classification
            'institution_type' => [
                'required',
                'string',
                Rule::in([
                    'primary',
                    'secondary',
                    'college',
                    'university',
                ]),
            ],

            'highest_division_level' => [
                'required',
                'string',
                Rule::in(DivisionLevel::values()),
            ],

            'ownership_type' => [
                'nullable',
                'string',
                'max:100',
            ],

            'education_level' => [
                'nullable',
                'string',
                'max:100',
            ],

            // Institutional information
            'mission' => [
                'nullable',
                'string',
                'max:5000',
            ],

            'vision' => [
                'nullable',
                'string',
                'max:5000',
            ],

            'core_values' => [
                'nullable',
                'array',
            ],

            'core_values.*' => [
                'required',
                'string',
                'max:255',
            ],

            // Geographic relationships
            'county_id' => [
                'nullable',
                'integer',
                Rule::exists('counties', 'id'),
            ],

            'constituency_id' => [
                'nullable',
                'integer',
                Rule::exists('constituencies', 'id')
                    ->where('county_id', $this->input('county_id')),
            ],

            'ward_id' => [
                'nullable',
                'integer',
                Rule::exists('wards', 'id')
                    ->where('constituency_id', $this->input('constituency_id')),
            ],

            'location_id' => [
                'nullable',
                'integer',
                Rule::exists('locations', 'id')
                    ->where('ward_id', $this->input('ward_id')),
            ],

            // Address
            'physical_address' => [
                'nullable',
                'string',
                'max:500',
            ],

            'postal_address' => [
                'nullable',
                'string',
                'max:255',
            ],

            'postal_code' => [
                'nullable',
                'string',
                'max:20',
            ],

            // Contact information
            'website' => [
                'nullable',
                'url',
                'max:255',
            ],

            'email' => [
                'nullable',
                'email',
                'max:255',
            ],

            'phone' => [
                'nullable',
                'string',
                'max:30',
            ],

            // Additional information
            'extra' => [
                'nullable',
                'array',
            ],
        ];
    }
}