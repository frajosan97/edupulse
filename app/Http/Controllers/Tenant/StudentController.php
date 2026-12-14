<?php

declare(strict_types=1);

namespace App\Http\Controllers\Tenant;

use App\Data\Tenant\StudentData;
use App\Data\Tenant\StudentFilters;
use App\Http\Controllers\Controller;
use App\Http\Requests\Tenant\StoreStudentRequest;
use App\Http\Requests\Tenant\UpdateStudentRequest;
use App\Http\Resources\Tenant\StudentResource;
use App\Models\Student;
use App\Services\Tenant\StudentService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

class StudentController extends Controller
{
    public function __construct(
        private readonly StudentService $students,
    ) {
    }

    /*
    |--------------------------------------------------------------------------
    | Institution Level (lazy)
    |--------------------------------------------------------------------------
    */

    private function institutionLevel(): string
    {
        return $this->students->institutionLevel();
    }

    /*
    |--------------------------------------------------------------------------
    | Index
    |--------------------------------------------------------------------------
    */

    public function index(Request $request): Response
    {
        $this->authorize('viewAny', Student::class);

        $institutionLevel = $this->institutionLevel();

        $filters = StudentFilters::fromRequest($request);
        $students = $this->students->paginate($filters);

        return Inertia::render('common/students/index', [
            'students' => $students->through(
                fn(Student $student) => (new StudentResource($student))
                    ->withInstitutionLevel($institutionLevel)
                    ->resolve()
            ),

            'filters' => $filters->toArray(),

            'options' => [
                'statuses' => $this->students->statusOptions(),
            ],

            'can' => [
                'create' => $request->user()->can('create', Student::class),
                'update' => $request->user()->can('updateAny', Student::class),
                'delete' => $request->user()->can('deleteAny', Student::class),
                'restore' => $request->user()->can('restoreAny', Student::class),
                'forceDelete' => $request->user()->can('forceDeleteAny', Student::class),
            ],
        ]);
    }

    /*
    |--------------------------------------------------------------------------
    | Create
    |--------------------------------------------------------------------------
    */

    public function create(): Response
    {
        $this->authorize('create', Student::class);

        return Inertia::render('common/students/create', [
            'options' => $this->students->formOptions(),
        ]);
    }

    /*
    |--------------------------------------------------------------------------
    | Store
    |--------------------------------------------------------------------------
    */

    public function store(StoreStudentRequest $request): RedirectResponse
    {
        try {
            $result = $this->students->create(
                StudentData::fromRequest($request)
            );

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Student created successfully.'),
            ]);

            return redirect()->route('students.index');

        } catch (Throwable $exception) {
            report($exception);

            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Failed to create student.'),
            ]);

            return back()->withInput();
        }
    }

    /*
    |--------------------------------------------------------------------------
    | Show
    |--------------------------------------------------------------------------
    */

    public function show(Student $student): Response
    {
        $this->authorize('view', $student);

        $this->students->loadStudentRelationships($student);

        return Inertia::render('common/students/show', [
            'student' => (new StudentResource($student))
                ->withInstitutionLevel($this->institutionLevel())
                ->resolve(),
        ]);
    }

    /*
    |--------------------------------------------------------------------------
    | Edit
    |--------------------------------------------------------------------------
    */

    public function edit(Student $student): Response
    {
        $this->authorize('update', $student);

        $this->students->loadStudentRelationships($student);

        return Inertia::render('common/students/edit', [
            'student' => (new StudentResource($student))
                ->withInstitutionLevel($this->institutionLevel())
                ->resolve(),

            'options' => $this->students->formOptions(),
        ]);
    }

    /*
    |--------------------------------------------------------------------------
    | Update
    |--------------------------------------------------------------------------
    */

    public function update(
        UpdateStudentRequest $request,
        Student $student,
    ): RedirectResponse {
        $this->authorize('update', $student);

        try {
            $this->students->update(
                $student,
                $request->validated()
            );

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Student updated successfully.'),
            ]);

            return redirect()->route('students.index');

        } catch (Throwable $exception) {
            report($exception);

            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Failed to update student.'),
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
        Request $request,
        Student $student,
    ): RedirectResponse {
        $this->authorize('delete', $student);

        try {
            $this->students->delete(
                $student,
                $request->user()
            );

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Student deleted successfully.'),
            ]);

            return redirect()->route('students.index');

        } catch (Throwable $exception) {
            report($exception);

            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Failed to delete student.'),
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
        $student = Student::withTrashed()->findOrFail($id);

        $this->authorize('restore', $student);

        try {
            $this->students->restore($student);

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Student restored successfully.'),
            ]);

            return redirect()->route('students.index');

        } catch (Throwable $exception) {
            report($exception);

            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Failed to restore student.'),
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
        $student = Student::withTrashed()->findOrFail($id);

        $this->authorize('forceDelete', $student);

        try {
            $this->students->forceDelete($student);

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Student permanently deleted.'),
            ]);

            return redirect()->route('students.index');

        } catch (Throwable $exception) {
            report($exception);

            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Failed to permanently delete student.'),
            ]);

            return back();
        }
    }
}