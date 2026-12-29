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
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;
use Spatie\LaravelPdf\PdfBuilder;
use Throwable;

class StudentController extends Controller
{
    public function __construct(
        private readonly StudentService $students,
    ) {
    }

    // ---------------------------------------------------------------------
    // Listing
    // ---------------------------------------------------------------------

    public function index(Request $request): Response
    {
        $this->authorize('viewAny', Student::class);

        $institutionLevel = $this->students->institutionLevel();

        $isSchoolLevel = in_array(
            $institutionLevel,
            ['primary', 'secondary'],
            true
        );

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
                'genders' => $this->students->genderOptions(),
                'curricula' => $isSchoolLevel ? $this->students->curriculaOptions() : [],
                'pathways' => $isSchoolLevel ? $this->students->pathwayOptions() : [],
                'classes' => $isSchoolLevel ? $this->students->classOptions() : [],
                'streams' => $isSchoolLevel ? $this->students->streamOptions() : [],
                'academicYears' => $isSchoolLevel ? $this->students->academicYearOptions() : [],
            ],
            'bulkAssignOptions' => $this->students->bulkAssignOptions(),
            'institutionLevel' => $institutionLevel,
            'can' => [
                'create' => $request->user()->can('create', Student::class),
                'update' => $request->user()->can('updateAny', Student::class),
                'delete' => $request->user()->can('deleteAny', Student::class),
                'restore' => $request->user()->can('restoreAny', Student::class),
                'forceDelete' => $request->user()->can('forceDeleteAny', Student::class),
                'bulkAssignClass' => $isSchoolLevel && $request->user()->can('updateAny', Student::class),
                'export' => $request->user()->can('viewAny', Student::class),
            ],
        ]);
    }

    // ---------------------------------------------------------------------
    // Export PDF
    // ---------------------------------------------------------------------

    public function exportPdf(Request $request): PdfBuilder
    {
        $this->authorize('viewAny', Student::class);

        $filters = StudentFilters::fromRequest($request);

        return $this->students->renderListPdf($filters);
    }

    // ---------------------------------------------------------------------
    // Bulk class assignment
    // ---------------------------------------------------------------------

    public function bulkAssignClass(Request $request): RedirectResponse
    {
        abort_unless(
            $this->students->supportsClassEnrolment(),
            403,
            'Class assignment is only available for primary and secondary institutions.'
        );

        $this->authorize('updateAny', Student::class);

        $validated = $request->validate([
            'student_ids' => ['required', 'array', 'min:1'],
            'student_ids.*' => ['required', 'integer', 'distinct', 'exists:students,id'],
            'academic_year_id' => ['required', 'integer', 'exists:academic_years,id'],
            'class_id' => ['required', 'integer', 'exists:classes,id'],
            'class_stream_id' => ['nullable', 'integer', 'exists:class_streams,id'],
        ]);

        try {
            $result = $this->students->bulkAssignClass(
                $validated['student_ids'],
                (int) $validated['academic_year_id'],
                (int) $validated['class_id'],
                isset($validated['class_stream_id'])
                ? (int) $validated['class_stream_id']
                : null,
            );

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __(
                    ':assigned student(s) assigned successfully. :skipped already assigned.',
                    [
                        'assigned' => $result['assigned'],
                        'skipped' => $result['skipped'],
                    ]
                ),
            ]);

            return back();

        } catch (ValidationException $exception) {
            throw $exception;

        } catch (Throwable $exception) {
            report($exception);

            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __(
                    'Failed to assign students to the selected class.'
                ),
            ]);

            return back();
        }
    }

    // ---------------------------------------------------------------------
    // Create
    // ---------------------------------------------------------------------

    public function create(): Response
    {
        $this->authorize('create', Student::class);

        return Inertia::render('common/students/create', [
            'options' => $this->students->formOptions(),
        ]);
    }

    public function store(StoreStudentRequest $request): RedirectResponse
    {
        $this->authorize('create', Student::class);

        try {
            $this->students->create(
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

    // ---------------------------------------------------------------------
    // View
    // ---------------------------------------------------------------------

    public function show(
        Request $request,
        Student $student
    ): Response {
        $this->authorize('view', $student);

        $this->students->loadStudentRelationships($student);

        return Inertia::render('common/students/show', [
            'student' => (new StudentResource($student))
                ->withInstitutionLevel($this->students->institutionLevel())
                ->resolve(),

            'can' => [
                'update' => $request->user()->can('update', $student),
                'delete' => $request->user()->can('delete', $student),
            ],
        ]);
    }

    // ---------------------------------------------------------------------
    // Edit
    // ---------------------------------------------------------------------

    public function edit(Student $student): Response
    {
        $this->authorize('update', $student);

        $this->students->loadStudentRelationships($student);

        return Inertia::render('common/students/edit', [
            'student' => (new StudentResource($student))
                ->withInstitutionLevel($this->students->institutionLevel())
                ->resolve(),

            'options' => $this->students->formOptions(),
        ]);
    }

    // ---------------------------------------------------------------------
    // Update
    // ---------------------------------------------------------------------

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

    // ---------------------------------------------------------------------
    // Delete
    // ---------------------------------------------------------------------

    public function destroy(
        Request $request,
        Student $student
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

    // ---------------------------------------------------------------------
    // Restore
    // ---------------------------------------------------------------------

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

    // ---------------------------------------------------------------------
    // Permanently delete
    // ---------------------------------------------------------------------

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