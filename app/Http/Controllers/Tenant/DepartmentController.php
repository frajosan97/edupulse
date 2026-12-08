<?php

declare(strict_types=1);

namespace App\Http\Controllers\Tenant;

use App\Data\Tenant\DepartmentFilters;
use App\Enums\DivisionLevel;
use App\Http\Controllers\Controller;
use App\Http\Requests\Tenant\StoreDepartmentRequest;
use App\Http\Requests\Tenant\UpdateDepartmentRequest;
use App\Http\Resources\Tenant\DepartmentResource;
use App\Models\Department;
use App\Models\Faculty;
use App\Models\School;
use App\Models\SchoolProfile;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

class DepartmentController extends Controller
{
    /*
    |--------------------------------------------------------------------------
    | Index
    |--------------------------------------------------------------------------
    */

    public function index(Request $request): Response
    {
        $filters = DepartmentFilters::fromRequest($request, Department::SORTS);

        $query = Department::query()
            ->with(['faculty', 'school'])
            ->withCount('programmes')
            ->filtered($filters->toArray())
            ->when($filters->trashed === 'only', fn($q) => $q->onlyTrashed())
            ->when($filters->trashed === 'with', fn($q) => $q->withTrashed());

        $departments = $query
            ->paginate($filters->perPage)
            ->withQueryString();

        $highest = SchoolProfile::highestLevel();
        $showFaculties = in_array(DivisionLevel::Faculty, DivisionLevel::atOrBelow($highest), true);
        $showSchools = in_array(DivisionLevel::School, DivisionLevel::atOrBelow($highest), true);

        return Inertia::render('college_university/department', [
            'departments' => $departments->through(
                fn($department) => (new DepartmentResource($department))->resolve()
            ),

            'faculties' => $showFaculties
                ? Faculty::query()->active()->ordered()->get(['id', 'name', 'code'])
                    ->map(fn($f) => ['id' => $f->id, 'name' => $f->name, 'code' => $f->code])
                : [],

            'schools' => $showSchools
                ? School::query()->active()->ordered()->get(['id', 'faculty_id', 'name', 'code'])
                    ->map(fn($s) => [
                        'id' => $s->id,
                        'faculty_id' => $s->faculty_id,
                        'name' => $s->name,
                        'code' => $s->code,
                    ])
                : [],

            'filters' => $filters->toArray(),

            'can' => [
                'create' => $request->user()->can('create', Department::class),
                'update' => $request->user()->can('update', new Department()),
                'delete' => $request->user()->can('delete', new Department()),
                'restore' => $request->user()->can('restoreAny', Department::class),
                'forceDelete' => $request->user()->can('forceDeleteAny', Department::class),
            ],
        ]);
    }

    /*
    |--------------------------------------------------------------------------
    | Store
    |--------------------------------------------------------------------------
    */

    public function store(StoreDepartmentRequest $request): RedirectResponse
    {
        $data = $request->validated();

        try {
            Department::query()->create($data);

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Department created successfully.'),
            ]);

            return redirect()->route('departments.index');
        } catch (Throwable $exception) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Failed to create department.'),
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
        UpdateDepartmentRequest $request,
        Department $department,
    ): RedirectResponse {
        $this->authorize('update', $department);

        $data = $request->validated();

        try {
            $department->update($data);

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Department updated successfully.'),
            ]);

            return redirect()->route('departments.index');
        } catch (Throwable $exception) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Failed to update department.'),
            ]);

            return back()->withInput();
        }
    }

    /*
    |--------------------------------------------------------------------------
    | Destroy
    |--------------------------------------------------------------------------
    */

    public function destroy(Department $department): RedirectResponse
    {
        $this->authorize('delete', $department);

        if (!$department->canBeDeleted()) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Cannot delete a department that still has programmes.'),
            ]);

            return back();
        }

        try {
            $department->delete();

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Department deleted successfully.'),
            ]);

            return redirect()->route('departments.index');
        } catch (Throwable $exception) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Failed to delete department.'),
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
        $department = Department::withTrashed()->findOrFail($id);

        $this->authorize('restore', $department);

        try {
            $department->restore();

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Department restored successfully.'),
            ]);

            return redirect()->route('departments.index');
        } catch (Throwable $exception) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Failed to restore department.'),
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
        $department = Department::withTrashed()->findOrFail($id);

        $this->authorize('forceDelete', $department);

        try {
            DB::transaction(fn() => $department->forceDelete());

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Department permanently deleted.'),
            ]);

            return redirect()->route('departments.index');
        } catch (Throwable $exception) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Failed to permanently delete department.'),
            ]);

            return back();
        }
    }
}