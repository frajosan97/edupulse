<?php

declare(strict_types=1);

namespace App\Http\Controllers\Tenant;

use App\Data\Tenant\ProgrammeFilters;
use App\Http\Controllers\Controller;
use App\Http\Requests\Tenant\StoreProgrammeRequest;
use App\Http\Requests\Tenant\UpdateProgrammeRequest;
use App\Http\Resources\Tenant\ProgrammeResource;
use App\Models\Course;
use App\Models\Department;
use App\Models\GradingSystem;
use App\Models\Programme;
use App\Models\Unit;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

class ProgrammeController extends Controller
{
    /*
    |--------------------------------------------------------------------------
    | Index
    |--------------------------------------------------------------------------
    */

    public function index(Request $request): Response
    {
        $filters = ProgrammeFilters::fromRequest($request, Programme::SORTS);

        $query = Programme::query()
            ->with('department')
            ->withCount(['courses', 'units', 'enrolments'])
            ->filtered($filters->toArray())
            ->when($filters->trashed === 'only', fn($q) => $q->onlyTrashed())
            ->when($filters->trashed === 'with', fn($q) => $q->withTrashed());

        $programmes = $query
            ->paginate($filters->perPage)
            ->withQueryString();

        $departments = Department::query()
            ->active()
            ->ordered()
            ->get(['id', 'name', 'code']);

        $gradingSystems = GradingSystem::query()
            ->orderBy('name')
            ->get(['id', 'name']);

        return Inertia::render('college_university/programme', [
            'programmes' => $programmes->through(
                fn($programme) => (new ProgrammeResource($programme))->resolve()
            ),

            'departments' => $departments->map(fn($d) => [
                'id' => $d->id,
                'name' => $d->name,
                'code' => $d->code,
            ]),

            'gradingSystems' => $gradingSystems->map(fn($g) => [
                'id' => $g->id,
                'name' => $g->name,
            ]),

            'filters' => $filters->toArray(),

            'can' => [
                'create' => $request->user()->can('create', Programme::class),
                'update' => $request->user()->can('update', new Programme()),
                'delete' => $request->user()->can('delete', new Programme()),
                'restore' => $request->user()->can('restoreAny', Programme::class),
                'forceDelete' => $request->user()->can('forceDeleteAny', Programme::class),
            ],
        ]);
    }

    /*
    |--------------------------------------------------------------------------
    | Store
    |--------------------------------------------------------------------------
    */

    public function store(StoreProgrammeRequest $request): RedirectResponse
    {
        $data = $request->validated();

        // Pivots are NOT columns on `programmes` — pull them out first.
        $courseIds = $data['course_ids'] ?? [];
        $unitIds = $data['unit_ids'] ?? [];
        unset($data['course_ids'], $data['unit_ids']);

        try {
            DB::transaction(function () use ($data, $courseIds, $unitIds) {
                /** @var Programme $programme */
                $programme = Programme::query()->create($data);

                $this->associateCourses($programme, $courseIds);
                $this->associateUnits($programme, $unitIds);
            });

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Programme created successfully.'),
            ]);

            return redirect()->route('programmes.index');
        } catch (Throwable $exception) {
            report($exception);

            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Failed to create programme.'),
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
        UpdateProgrammeRequest $request,
        Programme $programme,
    ): RedirectResponse {
        $this->authorize('update', $programme);

        $data = $request->validated();

        // Same split as store — pivots must not hit the `programmes` table.
        $courseIds = $data['course_ids'] ?? null;
        $unitIds = $data['unit_ids'] ?? null;
        $hasCourses = $request->has('course_ids');
        $hasUnits = $request->has('unit_ids');

        unset($data['course_ids'], $data['unit_ids']);

        try {
            DB::transaction(function () use ($programme, $data, $courseIds, $unitIds, $hasCourses, $hasUnits, ) {
                $programme->update($data);

                // Only touch pivots that were actually submitted. This lets a
                // units-only form update without wiping the other side.
                if ($hasCourses) {
                    $this->associateCourses($programme, $courseIds ?? []);
                }

                if ($hasUnits) {
                    $this->associateUnits($programme, $unitIds ?? []);
                }
            });

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Programme updated successfully.'),
            ]);

            return redirect()->route('programmes.index');
        } catch (Throwable $exception) {
            report($exception);

            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Failed to update programme.'),
            ]);

            return back()->withInput();
        }
    }

    /*
    |--------------------------------------------------------------------------
    | Destroy
    |--------------------------------------------------------------------------
    */

    public function destroy(Programme $programme): RedirectResponse
    {
        $this->authorize('delete', $programme);

        if (!$programme->canBeDeleted()) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Cannot delete a programme that still has courses, units, or enrolments.'),
            ]);

            return back();
        }

        try {
            $programme->delete();

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Programme deleted successfully.'),
            ]);

            return redirect()->route('programmes.index');
        } catch (Throwable $exception) {
            report($exception);

            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Failed to delete programme.'),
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
        $programme = Programme::withTrashed()->findOrFail($id);

        $this->authorize('restore', $programme);

        try {
            $programme->restore();

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Programme restored successfully.'),
            ]);

            return redirect()->route('programmes.index');
        } catch (Throwable $exception) {
            report($exception);

            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Failed to restore programme.'),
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
        $programme = Programme::withTrashed()->findOrFail($id);

        $this->authorize('forceDelete', $programme);

        try {
            DB::transaction(function () use ($programme) {
                // Break the one-to-many links before deleting the programme.
                $programme->courses()->update(['programme_id' => null]);
                $programme->units()->update(['programme_id' => null]);

                $programme->forceDelete();
            });

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Programme permanently deleted.'),
            ]);

            return redirect()->route('programmes.index');
        } catch (Throwable $exception) {
            report($exception);

            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Failed to permanently delete programme.'),
            ]);

            return back();
        }
    }

    /*
    |--------------------------------------------------------------------------
    | One-to-many association helpers
    |--------------------------------------------------------------------------
    */

    /**
     * Replace the set of courses attached to a programme.
     *
     * `courses.programme_id` is nullable, so removed courses are orphaned
     * rather than deleted. Courses that are already on a *different*
     * programme are not stolen — they are skipped silently.
     *
     * @param  array<int, int|string>  $courseIds
     */
    private function associateCourses(Programme $programme, array $courseIds): void
    {
        $courseIds = array_values(array_unique(array_map('intval', $courseIds)));

        // Detach anything no longer selected.
        Course::query()
            ->where('programme_id', $programme->id)
            ->when(
                $courseIds !== [],
                fn($q) => $q->whereNotIn('id', $courseIds)
            )
            ->update(['programme_id' => null]);

        if ($courseIds === []) {
            return;
        }

        // Attach selected courses that are free or already ours.
        Course::query()
            ->whereIn('id', $courseIds)
            ->where(function ($q) use ($programme) {
                $q->whereNull('programme_id')
                    ->orWhere('programme_id', $programme->id);
            })
            ->update(['programme_id' => $programme->id]);
    }

    /**
     * Replace the set of units attached to a programme.
     *
     * @param  array<int, int|string>  $unitIds
     */
    private function associateUnits(Programme $programme, array $unitIds): void
    {
        $unitIds = array_values(array_unique(array_map('intval', $unitIds)));

        Unit::query()
            ->where('programme_id', $programme->id)
            ->when(
                $unitIds !== [],
                fn($q) => $q->whereNotIn('id', $unitIds)
            )
            ->update(['programme_id' => null]);

        if ($unitIds === []) {
            return;
        }

        Unit::query()
            ->whereIn('id', $unitIds)
            ->where(function ($q) use ($programme) {
                $q->whereNull('programme_id')
                    ->orWhere('programme_id', $programme->id);
            })
            ->update(['programme_id' => $programme->id]);
    }
}