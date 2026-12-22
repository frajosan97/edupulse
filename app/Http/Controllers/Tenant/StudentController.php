<?php

declare(strict_types=1);

namespace App\Http\Controllers\Tenant;

use App\Data\Tenant\StudentData;
use App\Data\Tenant\StudentFilters;
use App\Http\Controllers\Controller;
use App\Http\Requests\Tenant\StoreStudentRequest;
use App\Http\Requests\Tenant\UpdateStudentRequest;
use App\Http\Resources\Tenant\StudentResource;
use App\Models\AcademicYear;
use App\Models\ClassModel;
use App\Models\ClassStream;
use App\Models\Student;
use App\Models\StudentClassEnrolment;
use App\Services\Tenant\StudentService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

class StudentController extends Controller
{
    public function __construct(
        private readonly StudentService $students,
    ) {
    }

    // ---------------------------------------------------------------------
    // Institution Context
    // ---------------------------------------------------------------------

    private function institutionLevel(): string
    {
        return $this->students->institutionLevel();
    }

    private function supportsClassEnrolment(): bool
    {
        return in_array(
            $this->institutionLevel(),
            ['primary', 'secondary'],
            true
        );
    }

    // ---------------------------------------------------------------------
    // Student Listing
    // ---------------------------------------------------------------------

    public function index(Request $request): Response
    {
        $this->authorize('viewAny', Student::class);

        $institutionLevel = $this->institutionLevel();

        $isSchoolLevel = in_array(
            $institutionLevel,
            ['primary', 'secondary'],
            true
        );

        $filters = StudentFilters::fromRequest($request);

        $students = $this->students->paginate($filters);

        $bulkAssignOptions = null;

        if ($isSchoolLevel) {
            $academicYears = AcademicYear::query()
                ->orderByDesc('id')
                ->get(['id', 'name'])
                ->map(fn($year) => [
                    'id' => $year->id,
                    'name' => $year->name,
                ])
                ->values();

            $classes = ClassModel::query()
                ->with([
                    'classStreams' => fn($query) => $query
                        ->where('is_active', true)
                        ->with('stream:id,name')
                        ->orderBy('id'),
                ])
                ->orderBy('name')
                ->get(['id', 'name'])
                ->map(fn($class) => [
                    'id' => $class->id,
                    'name' => $class->name,

                    'class_streams' => $class->classStreams
                        ->map(fn(ClassStream $classStream) => [
                            'id' => $classStream->id,
                            'name' => $classStream->stream?->name
                                ?? 'Unnamed stream',
                            'capacity' => $classStream->capacity,
                            'available_slots' => $classStream->available_slots,
                            'is_full' => $classStream->is_full,
                        ])
                        ->values(),
                ])
                ->values();

            $bulkAssignOptions = [
                'academicYears' => $academicYears,
                'classes' => $classes,
            ];
        }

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

            'bulkAssignOptions' => $bulkAssignOptions,

            'institutionLevel' => $institutionLevel,

            'can' => [
                'create' => $request->user()->can(
                    'create',
                    Student::class
                ),

                'update' => $request->user()->can(
                    'updateAny',
                    Student::class
                ),

                'delete' => $request->user()->can(
                    'deleteAny',
                    Student::class
                ),

                'restore' => $request->user()->can(
                    'restoreAny',
                    Student::class
                ),

                'forceDelete' => $request->user()->can(
                    'forceDeleteAny',
                    Student::class
                ),

                'bulkAssignClass' => $isSchoolLevel
                    && $request->user()->can(
                        'updateAny',
                        Student::class
                    ),
            ],
        ]);
    }

    // ---------------------------------------------------------------------
    // Bulk Class Assignment
    // ---------------------------------------------------------------------

    public function bulkAssignClass(Request $request): RedirectResponse
    {
        abort_unless(
            $this->supportsClassEnrolment(),
            403,
            'Class assignment is only available for primary and secondary institutions.'
        );

        $this->authorize('updateAny', Student::class);

        $validated = $request->validate([
            'student_ids' => [
                'required',
                'array',
                'min:1',
            ],

            'student_ids.*' => [
                'required',
                'integer',
                'distinct',
                'exists:students,id',
            ],

            'academic_year_id' => [
                'required',
                'integer',
                'exists:academic_years,id',
            ],

            'class_id' => [
                'required',
                'integer',
                'exists:classes,id',
            ],

            'class_stream_id' => [
                'nullable',
                'integer',
                'exists:class_streams,id',
            ],
        ]);

        try {
            $assigned = 0;
            $skipped = 0;

            DB::transaction(function () use ($validated, &$assigned, &$skipped): void {
                $studentIds = $validated['student_ids'];
                $academicYearId = (int) $validated['academic_year_id'];
                $classId = (int) $validated['class_id'];

                $classStreamId = isset($validated['class_stream_id'])
                    ? (int) $validated['class_stream_id']
                    : null;

                // -----------------------------------------------------
                // Validate academic year
                // -----------------------------------------------------

                $academicYear = AcademicYear::query()
                    ->lockForUpdate()
                    ->find($academicYearId);

                if (!$academicYear) {
                    throw ValidationException::withMessages([
                        'academic_year_id' => __(
                            'The selected academic year is unavailable.'
                        ),
                    ]);
                }

                // -----------------------------------------------------
                // Validate class
                // -----------------------------------------------------

                $class = ClassModel::query()
                    ->lockForUpdate()
                    ->find($classId);

                if (!$class) {
                    throw ValidationException::withMessages([
                        'class_id' => __(
                            'The selected class is unavailable.'
                        ),
                    ]);
                }

                // -----------------------------------------------------
                // Validate optional class stream
                // -----------------------------------------------------

                $classStream = null;

                if ($classStreamId !== null) {
                    $classStream = ClassStream::query()
                        ->where('class_id', $classId)
                        ->where('is_active', true)
                        ->lockForUpdate()
                        ->find($classStreamId);

                    if (!$classStream) {
                        throw ValidationException::withMessages([
                            'class_stream_id' => __(
                                'The selected stream is inactive or does not belong to the selected class.'
                            ),
                        ]);
                    }
                }

                // -----------------------------------------------------
                // Load and validate selected students
                // -----------------------------------------------------

                $students = Student::query()
                    ->with('user:id,name')
                    ->whereIn('id', $studentIds)
                    ->where('student_status', 'active')
                    ->orderBy('id')
                    ->lockForUpdate()
                    ->get();

                if ($students->count() !== count($studentIds)) {
                    throw ValidationException::withMessages([
                        'student_ids' => __(
                            'Some selected students are inactive or unavailable.'
                        ),
                    ]);
                }

                // -----------------------------------------------------
                // Check existing active enrolments and assign
                // -----------------------------------------------------

                foreach ($students as $student) {
                    $existingEnrolment = StudentClassEnrolment::query()
                        ->where('student_id', $student->id)
                        ->where('academic_year_id', $academicYearId)
                        ->whereIn('status', [
                            'enrolled',
                            'repeated',
                        ])
                        ->lockForUpdate()
                        ->first();

                    if ($existingEnrolment) {
                        $sameClass = (int) $existingEnrolment->class_id
                            === $classId;

                        $sameStream = $existingEnrolment->class_stream_id
                            === $classStreamId;

                        if ($sameClass && $sameStream) {
                            $skipped++;

                            continue;
                        }

                        throw ValidationException::withMessages([
                            'student_ids' => __(
                                ':student already has an active class enrolment for the selected academic year.',
                                [
                                    'student' => $student->user?->name
                                        ?? $student->admission_number,
                                ]
                            ),
                        ]);
                    }

                    // -------------------------------------------------
                    // Check stream capacity
                    // -------------------------------------------------

                    if ($classStream !== null && $classStream->capacity !== null) {
                        $enrolledCount = StudentClassEnrolment::query()
                            ->where('class_stream_id', $classStream->id)
                            ->whereIn('status', [
                                'enrolled',
                                'repeated',
                            ])
                            ->count();

                        if ($enrolledCount >= $classStream->capacity) {
                            throw ValidationException::withMessages([
                                'class_stream_id' => __(
                                    'The selected stream has reached its capacity.'
                                ),
                            ]);
                        }
                    }

                    // -------------------------------------------------
                    // Create enrolment
                    // -------------------------------------------------

                    StudentClassEnrolment::create([
                        'student_id' => $student->id,
                        'academic_year_id' => $academicYearId,
                        'class_id' => $classId,
                        'class_stream_id' => $classStreamId,
                        'enrolment_date' => now()->toDateString(),
                        'status' => 'enrolled',
                    ]);

                    $assigned++;
                }
            });

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __(
                    ':assigned student(s) assigned successfully. :skipped already assigned.',
                    [
                        'assigned' => $assigned,
                        'skipped' => $skipped,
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
    // Create Student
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
    // View Student
    // ---------------------------------------------------------------------

    public function show(
        Request $request,
        Student $student
    ): Response {
        $this->authorize('view', $student);

        $this->students->loadStudentRelationships($student);

        return Inertia::render('common/students/show', [
            'student' => (new StudentResource($student))
                ->withInstitutionLevel($this->institutionLevel())
                ->resolve(),

            'can' => [
                'update' => $request->user()->can(
                    'update',
                    $student
                ),

                'delete' => $request->user()->can(
                    'delete',
                    $student
                ),
            ],
        ]);
    }

    // ---------------------------------------------------------------------
    // Edit Student
    // ---------------------------------------------------------------------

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

    // ---------------------------------------------------------------------
    // Update Student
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
    // Delete Student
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
    // Restore Student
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
    // Permanently Delete Student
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
