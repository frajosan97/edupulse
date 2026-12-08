<?php

declare(strict_types=1);

namespace App\Http\Controllers\Tenant;

use App\Data\Tenant\AcademicYearFilters;
use App\Http\Controllers\Controller;
use App\Http\Requests\Tenant\StoreAcademicYearRequest;
use App\Http\Requests\Tenant\UpdateAcademicYearRequest;
use App\Http\Resources\Tenant\AcademicYearResource;
use App\Models\AcademicYear;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

class AcademicYearController extends Controller
{
    /*
    |--------------------------------------------------------------------------
    | Index
    |--------------------------------------------------------------------------
    */

    public function index(Request $request): Response
    {
        $filters = AcademicYearFilters::fromRequest(
            $request,
            AcademicYear::SORTS
        );

        $query = AcademicYear::query()
            ->withCount('periods')
            ->filtered($filters->toArray())
            ->when(
                $filters->trashed === 'only',
                fn($query) => $query->onlyTrashed()
            )
            ->when(
                $filters->trashed === 'with',
                fn($query) => $query->withTrashed()
            );

        $academicYears = $query
            ->paginate($filters->perPage)
            ->withQueryString();

        return Inertia::render('common/academic-years', [
            'academicYears' => $academicYears->through(
                fn($academicYear) =>
                    (new AcademicYearResource($academicYear))->resolve()
            ),
            'filters' => $filters->toArray(),
            'can' => [
                'create' => $request->user()->can('create', AcademicYear::class),
                'update' => $request->user()->can('update', new AcademicYear()),
                'delete' => $request->user()->can('delete', new AcademicYear()),
                'restore' => $request->user()->can('restoreAny', AcademicYear::class),
                'forceDelete' => $request->user()->can('forceDeleteAny', AcademicYear::class),
            ],
        ]);
    }

    /*
    |--------------------------------------------------------------------------
    | Store
    |--------------------------------------------------------------------------
    */

    public function store(
        StoreAcademicYearRequest $request
    ): RedirectResponse {
        $data = $request->validated();

        try {
            $data['code'] = 'AY-' . $data['name'];

            $academicYear = AcademicYear::query()->create($data);

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Academic year created successfully.'),
            ]);

            return redirect()->route('academic-years.index');
        } catch (Throwable $exception) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Failed to create academic year: ' . $exception->getMessage()),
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
        UpdateAcademicYearRequest $request,
        AcademicYear $academicYear,
    ): RedirectResponse {
        $this->authorize('update', $academicYear);

        $data = $request->validated();

        try {
            $academicYear->update($data);

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Academic year updated successfully.'),
            ]);

            return redirect()->route('academic-years.index');
        } catch (Throwable $exception) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Failed to update academic year.'),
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
        AcademicYear $academicYear
    ): RedirectResponse {
        $this->authorize('delete', $academicYear);

        try {
            $academicYear->delete();

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Academic year deleted successfully.'),
            ]);

            return redirect()->route('academic-years.index');
        } catch (Throwable $exception) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Failed to delete academic year.'),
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
        $academicYear = AcademicYear::withTrashed()->findOrFail($id);

        $this->authorize('restore', $academicYear);

        try {
            $academicYear->restore();

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Academic year restored successfully.'),
            ]);

            return redirect()->route('academic-years.index');
        } catch (Throwable $exception) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Failed to restore academic year.'),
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
        $academicYear = AcademicYear::withTrashed()->findOrFail($id);

        $this->authorize('forceDelete', $academicYear);

        try {
            DB::transaction(
                fn() => $academicYear->forceDelete()
            );

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Academic year permanently deleted.'),
            ]);

            return redirect()->route('academic-years.index');
        } catch (Throwable $exception) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Failed to permanently delete academic year.'),
            ]);

            return back();
        }
    }
}