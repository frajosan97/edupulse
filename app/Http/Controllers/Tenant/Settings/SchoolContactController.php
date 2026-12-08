<?php

declare(strict_types=1);

namespace App\Http\Controllers\Tenant\Settings;

use App\Data\Tenant\Settings\SchoolContactFilters;
use App\Http\Controllers\Controller;
use App\Http\Requests\Tenant\Settings\StoreSchoolContactRequest;
use App\Http\Requests\Tenant\Settings\UpdateSchoolContactRequest;
use App\Http\Resources\Tenant\Settings\SchoolContactResource;
use App\Models\SchoolContact;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class SchoolContactController extends Controller
{
    /*
    |--------------------------------------------------------------------------
    | Index
    |--------------------------------------------------------------------------
    */

    public function index(Request $request): Response
    {
        $filters = SchoolContactFilters::fromRequest(
            $request,
            SchoolContact::SORTS
        );

        $contacts = SchoolContact::query()
            ->filtered($filters->toArray())
            ->paginate($filters->perPage)
            ->withQueryString();

        return Inertia::render('system-settings/school-contact', [
            'contacts' => $contacts->through(
                fn($contact) =>
                    (new SchoolContactResource($contact))->resolve()
            ),
            'filters' => $filters->toArray(),
            'nextOrder' => (SchoolContact::max('display_order') ?? 0) + 1,
        ]);
    }

    /*
    |--------------------------------------------------------------------------
    | Store
    |--------------------------------------------------------------------------
    */

    public function store(
        StoreSchoolContactRequest $request
    ): RedirectResponse {
        $data = $request->validated();

        DB::transaction(function () use ($data): void {
            if ($data['is_primary'] ?? false) {
                SchoolContact::query()
                    ->where('contact_type', $data['contact_type'])
                    ->update(['is_primary' => false]);
            }

            SchoolContact::query()->create($data);
        });

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => __('Contact created successfully.'),
        ]);

        return back();
    }

    /*
    |--------------------------------------------------------------------------
    | Update
    |--------------------------------------------------------------------------
    */

    public function update(
        UpdateSchoolContactRequest $request,
        SchoolContact $schoolContact,
    ): RedirectResponse {
        $data = $request->validated();

        DB::transaction(function () use ($data, $schoolContact): void {
            if ($data['is_primary'] ?? false) {
                SchoolContact::query()
                    ->where(
                        'contact_type',
                        $data['contact_type'] ?? $schoolContact->contact_type
                    )
                    ->where('id', '!=', $schoolContact->id)
                    ->update(['is_primary' => false]);
            }

            $schoolContact->update($data);
        });

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => __('Contact updated successfully.'),
        ]);

        return back();
    }

    /*
    |--------------------------------------------------------------------------
    | Destroy
    |--------------------------------------------------------------------------
    */

    public function destroy(
        SchoolContact $schoolContact
    ): RedirectResponse {
        $schoolContact->delete();

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => __('Contact deleted successfully.'),
        ]);

        return back();
    }
}
