<?php

declare(strict_types=1);

namespace App\Http\Controllers\Tenant;

use App\Data\Tenant\SchoolFilters;
use App\Http\Controllers\Controller;
use App\Http\Requests\Tenant\StoreSchoolRequest;
use App\Http\Requests\Tenant\UpdateSchoolRequest;
use App\Http\Resources\Tenant\SchoolResource;
use App\Models\Faculty;
use App\Models\School;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

class SchoolController extends Controller
{
    /*
    |--------------------------------------------------------------------------
    | Index
    |--------------------------------------------------------------------------
    */

    public function index(Request $request): Response
    {
        $filters = SchoolFilters::fromRequest(
            $request,
            School::SORTS
        );

        $query = School::query()
            ->with('faculty')
            ->withCount('departments')
            ->filtered($filters->toArray())
            ->when(
                $filters->trashed === 'only',
                fn($query) => $query->onlyTrashed()
            )
            ->when(
                $filters->trashed === 'with',
                fn($query) => $query->withTrashed()
            );

        $schools = $query
            ->paginate($filters->perPage)
            ->withQueryString();

        $faculties = Faculty::query()
            ->active()
            ->ordered()
            ->get(['id', 'name', 'code']);

        return Inertia::render('college_university/school', [
            'schools' => $schools->through(
                fn($school) =>
                    (new SchoolResource($school))->resolve()
            ),

            'faculties' => $faculties->map(fn($faculty) => [
                'id' => $faculty->id,
                'name' => $faculty->name,
                'code' => $faculty->code,
            ]),

            'filters' => $filters->toArray(),

            'can' => [
                'create' => $request->user()->can('create', School::class),
                'update' => $request->user()->can('update', new School()),
                'delete' => $request->user()->can('delete', new School()),
                'restore' => $request->user()->can('restoreAny', School::class),
                'forceDelete' => $request->user()->can('forceDeleteAny', School::class),
            ],
        ]);
    }

    /*
    |--------------------------------------------------------------------------
    | Store
    |--------------------------------------------------------------------------
    */

    public function store(
        StoreSchoolRequest $request
    ): RedirectResponse {
        $data = $request->validated();

        try {
            School::query()->create($data);

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('School created successfully.'),
            ]);

            return redirect()->route('schools.index');
        } catch (Throwable $exception) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Failed to create school.'),
            ]);

            return back()->withInput();
        }
    }

    /*
    |--------------------------------------------------------------------------
    | Update
    |--------------------------------------------------------------------------
    */

    public function update(
        UpdateSchoolRequest $request,
        School $school,
    ): RedirectResponse {
        $this->authorize('update', $school);

        $data = $request->validated();

        try {
            $school->update($data);

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('School updated successfully.'),
            ]);

            return redirect()->route('schools.index');
        } catch (Throwable $exception) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Failed to update school.'),
            ]);

            return back()->withInput();
        }
    }

    /*
    |--------------------------------------------------------------------------
    | Destroy
    |--------------------------------------------------------------------------
    */

    public function destroy(
        School $school
    ): RedirectResponse {
        $this->authorize('delete', $school);

        if (!$school->canBeDeleted()) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Cannot delete a school that still has departments.'),
            ]);

            return back();
        }

        try {
            $school->delete();

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('School deleted successfully.'),
            ]);

            return redirect()->route('schools.index');
        } catch (Throwable $exception) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Failed to delete school.'),
            ]);

            return back();
        }
    }

    /*
    |--------------------------------------------------------------------------
    | Restore
    |--------------------------------------------------------------------------
    */

    public function restore(int $id): RedirectResponse
    {
        $school = School::withTrashed()->findOrFail($id);

        $this->authorize('restore', $school);

        try {
            $school->restore();

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('School restored successfully.'),
            ]);

            return redirect()->route('schools.index');
        } catch (Throwable $exception) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Failed to restore school.'),
            ]);

            return back();
        }
    }

    /*
    |--------------------------------------------------------------------------
    | Force Delete
    |--------------------------------------------------------------------------
    */

    public function forceDestroy(int $id): RedirectResponse
    {
        $school = School::withTrashed()->findOrFail($id);

        $this->authorize('forceDelete', $school);

        try {
            DB::transaction(
                fn() => $school->forceDelete()
            );

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('School permanently deleted.'),
            ]);

            return redirect()->route('schools.index');
        } catch (Throwable $exception) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Failed to permanently delete school.'),
            ]);

            return back();
        }
    }
}