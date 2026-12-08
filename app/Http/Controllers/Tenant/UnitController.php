<?php

declare(strict_types=1);

namespace App\Http\Controllers\Tenant;

use App\Data\Tenant\UnitFilters;
use App\Http\Controllers\Controller;
use App\Http\Requests\Tenant\StoreUnitRequest;
use App\Http\Requests\Tenant\UpdateUnitRequest;
use App\Http\Resources\Tenant\UnitResource;
use App\Models\Course;
use App\Models\Programme;
use App\Models\Unit;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

class UnitController extends Controller
{
    /*
    |--------------------------------------------------------------------------
    | Index
    |--------------------------------------------------------------------------
    */

    public function index(Request $request): Response
    {
        $filters = UnitFilters::fromRequest($request, Unit::SORTS);

        $query = Unit::query()
            ->with(['programme', 'course'])
            ->withCount('studentUnits')
            ->filtered($filters->toArray())
            ->when($filters->trashed === 'only', fn($q) => $q->onlyTrashed())
            ->when($filters->trashed === 'with', fn($q) => $q->withTrashed());

        $units = $query
            ->paginate($filters->perPage)
            ->withQueryString();

        $programmes = Programme::query()
            ->active()
            ->ordered()
            ->get(['id', 'name', 'code']);

        $courses = Course::query()
            ->active()
            ->ordered()
            ->get(['id', 'programme_id', 'name', 'code']);

        $unitRows = $units->through(
            fn($unit) => (new UnitResource($unit))->resolve()
        );

        $programmeOptions = $programmes->map(fn($p) => [
            'id' => $p->id,
            'name' => $p->name,
            'code' => $p->code,
        ]);

        $courseOptions = $courses->map(fn($c) => [
            'id' => $c->id,
            'programme_id' => $c->programme_id,
            'name' => $c->name,
            'code' => $c->code,
        ]);

        return Inertia::render('college_university/unit', [
            'units' => $unitRows,
            'programmes' => $programmeOptions,
            'courses' => $courseOptions,
            'filters' => $filters->toArray(),
            'can' => [
                'create' => $request->user()->can('create', Unit::class),
                'update' => $request->user()->can('update', new Unit()),
                'delete' => $request->user()->can('delete', new Unit()),
                'restore' => $request->user()->can('restoreAny', Unit::class),
                'forceDelete' => $request->user()->can('forceDeleteAny', Unit::class),
            ],
        ]);
    }

    /*
    |--------------------------------------------------------------------------
    | Store
    |--------------------------------------------------------------------------
    */

    public function store(StoreUnitRequest $request): RedirectResponse
    {
        $data = $request->validated();

        try {
            Unit::query()->create($data);

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Unit created successfully.'),
            ]);

            return back();
        } catch (Throwable $exception) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Failed to create unit.'),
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
        UpdateUnitRequest $request,
        Unit $unit,
    ): RedirectResponse {
        $this->authorize('update', $unit);

        $data = $request->validated();

        try {
            $unit->update($data);

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Unit updated successfully.'),
            ]);

            return back();
        } catch (Throwable $exception) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Failed to update unit.'),
            ]);

            return back()->withInput();
        }
    }

    /*
    |--------------------------------------------------------------------------
    | Destroy
    |--------------------------------------------------------------------------
    */

    public function destroy(Unit $unit): RedirectResponse
    {
        $this->authorize('delete', $unit);

        if (!$unit->canBeDeleted()) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Cannot delete a unit with active registrations or lecturer assignments.'),
            ]);

            return back();
        }

        try {
            $unit->delete();

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Unit deleted successfully.'),
            ]);

            return redirect()->route('units.index');
        } catch (Throwable $exception) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Failed to delete unit.'),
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
        $unit = Unit::withTrashed()->findOrFail($id);

        $this->authorize('restore', $unit);

        try {
            $unit->restore();

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Unit restored successfully.'),
            ]);

            return redirect()->route('units.index');
        } catch (Throwable $exception) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Failed to restore unit.'),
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
        $unit = Unit::withTrashed()->findOrFail($id);

        $this->authorize('forceDelete', $unit);

        try {
            DB::transaction(fn() => $unit->forceDelete());

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Unit permanently deleted.'),
            ]);

            return redirect()->route('units.index');
        } catch (Throwable $exception) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Failed to permanently delete unit.'),
            ]);

            return back();
        }
    }
}