<?php

declare(strict_types=1);

namespace App\Http\Controllers\Tenant\Settings;

use App\Enums\DivisionLevel;
use App\Http\Controllers\Controller;
use App\Http\Requests\Tenant\Settings\UpdateSchoolProfileRequest;
use App\Http\Resources\Tenant\Settings\SchoolProfileResource;
use App\Models\SchoolProfile;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

class SchoolProfileController extends Controller
{
    /*
    |--------------------------------------------------------------------------
    | Index
    |--------------------------------------------------------------------------
    */

    public function index(): Response
    {
        $profile = $this->getOrCreateProfile();

        return Inertia::render('system-settings/school-profile', [
            'profile' => SchoolProfileResource::make($profile)->resolve(),
            'divisionLevels' => array_map(
                fn(DivisionLevel $level) => [
                    'value' => $level->value,
                    'label' => $level->label(),
                ],
                DivisionLevel::hierarchy()
            ),
        ]);
    }

    /*
    |--------------------------------------------------------------------------
    | Update
    |--------------------------------------------------------------------------
    */

    public function update(
        UpdateSchoolProfileRequest $request
    ): RedirectResponse {
        $profile = $this->getOrCreateProfile();

        $profile->update($request->validated());

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => __('School profile updated successfully.'),
        ]);

        return back();
    }

    /*
    |--------------------------------------------------------------------------
    | Profile Resolution
    |--------------------------------------------------------------------------
    */

    private function getOrCreateProfile(): SchoolProfile
    {
        $tenant = tenant();

        abort_unless($tenant, 404, 'No active tenant found.');

        $tenant->loadMissing([
            'county',
            'constituency',
            'ward',
        ]);

        $profile = SchoolProfile::query()->firstOrCreate(
            [],
            [
                // Institutional identity
                'school_name' => $tenant->name,
                'institution_type' => $tenant->institution_type,

                // Geographic relationships
                'county_id' => $tenant->county?->id,
                'constituency_id' => $tenant->constituency?->id,
                'ward_id' => $tenant->ward?->id,

                // Contact information
                'email' => $tenant->email,
                'phone' => $tenant->phone,

                // Address
                'physical_address' => $tenant->address,

                // Defaults
                'core_values' => [],
                'extra' => [],
            ],
        );

        return $profile->load([
            'county',
            'constituency',
            'ward',
            'location',
        ]);
    }
}
