<?php

declare(strict_types=1);

namespace App\Http\Controllers\Tenant;

use App\Data\Tenant\DepartmentFilters;
use App\Http\Controllers\Controller;
use App\Http\Requests\Tenant\StoreDepartmentRequest;
use App\Http\Requests\Tenant\UpdateDepartmentRequest;
use App\Http\Resources\Tenant\DepartmentResource;
use App\Models\Department;
use App\Services\Tenant\DepartmentService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

class DepartmentController extends Controller
{
    public function __construct(
        private readonly DepartmentService $departments,
    ) {
    }

    /*
    |--------------------------------------------------------------------------
    | Index
    |--------------------------------------------------------------------------
    */

    public function index(Request $request): Response
    {
        $filters = DepartmentFilters::fromRequest($request, Department::SORTS);
        $paginator = $this->departments->paginate($filters);
        $options = $this->departments->formOptions();

        return Inertia::render('common/department', [
            'departments' => $paginator->through(
                fn(Department $department) => (new DepartmentResource($department))->resolve()
            ),

            'faculties' => $options['faculties'],
            'schools' => $options['schools'],
            'heads_of_department' => $options['heads_of_department'],

            'filters' => $filters->toArray(),

            'meta' => [
                'institution_level' => $options['institution_level'],
                'is_school_level' => $options['is_school_level'],
                'is_tertiary_level' => $options['is_tertiary_level'],
                'uses_faculties' => $options['uses_faculties'],
                'uses_schools' => $options['uses_schools'],
                'uses_subjects' => $options['uses_subjects'],
            ],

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
            $this->departments->assertValidInputs($data);

            $data = $this->departments->filterPersistableData($data);

            Department::query()->create($data);

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Department created successfully.'),
            ]);

            return redirect()->route('departments.index');
        } catch (Throwable $exception) {
            report($exception);

            Inertia::flash('toast', [
                'type' => 'error',
                'message' => $exception->getMessage() ?: __('Failed to create department.'),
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
            $this->departments->assertValidInputs($data);

            $data = $this->departments->filterPersistableData($data);

            $department->update($data);

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Department updated successfully.'),
            ]);

            return redirect()->route('departments.index');
        } catch (Throwable $exception) {
            report($exception);

            Inertia::flash('toast', [
                'type' => 'error',
                'message' => $exception->getMessage() ?: __('Failed to update department.'),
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

        if (!$this->departments->canBeDeleted($department)) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Cannot delete a department that still has programmes or subjects.'),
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
            report($exception);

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
            report($exception);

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
            report($exception);

            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Failed to permanently delete department.'),
            ]);

            return back();
        }
    }
}