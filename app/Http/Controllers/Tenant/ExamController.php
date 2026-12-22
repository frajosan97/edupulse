<?php

declare(strict_types=1);

namespace App\Http\Controllers\Tenant;

use App\Data\Tenant\ExamFilters;
use App\Data\Tenant\ExamMarkFilters;
use App\Enums\InstitutionType;
use App\Http\Controllers\Controller;
use App\Http\Requests\Tenant\StoreExamRequest;
use App\Http\Requests\Tenant\UpdateExamRequest;
use App\Http\Resources\Tenant\ExamMarkResource;
use App\Http\Resources\Tenant\ExamResource;
use App\Models\AcademicPeriod;
use App\Models\AcademicYear;
use App\Models\ClassModel;
use App\Models\Course;
use App\Models\Department;
use App\Models\Exam;
use App\Models\ExamMark;
use App\Models\Programme;
use App\Models\SchoolProfile;
use App\Models\Subject;
use App\Models\Unit;
use App\Services\Tenant\ExamMarkService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

class ExamController extends Controller
{
    public function __construct(
        private readonly ExamMarkService $marks,
    ) {
    }

    /**
     * Display the exam listing.
     */
    public function index(Request $request): Response
    {
        $filters = ExamFilters::fromRequest($request, Exam::SORTS);

        $exams = Exam::query()
            ->with([
                'academicYear:id,name,code',
                'academicPeriod:id,name',
            ])
            ->withCount('marks')
            ->filtered($filters->toArray())
            ->when(
                $filters->trashed === 'only',
                fn($query) => $query->onlyTrashed(),
            )
            ->when(
                $filters->trashed === 'with',
                fn($query) => $query->withTrashed(),
            )
            ->paginate($filters->perPage)
            ->withQueryString();

        $academicYears = AcademicYear::query()
            ->orderByDesc('id')
            ->get(['id', 'name', 'code']);

        $academicPeriods = AcademicPeriod::query()
            ->orderBy('name')
            ->get(['id', 'name']);

        return Inertia::render('common/exams/index', [
            'exams' => $exams->through(
                fn($exam) => (new ExamResource($exam))->resolve(),
            ),

            'academicYears' => $academicYears,
            'academicPeriods' => $academicPeriods,
            'filters' => $filters->toArray(),

            'can' => [
                'create' => $request->user()->can('create', Exam::class),
                'update' => $request->user()->can('update', new Exam()),
                'delete' => $request->user()->can('delete', new Exam()),
            ],
        ]);
    }

    /**
     * Display an exam and its marks.
     */
    public function show(Request $request, Exam $exam): Response
    {
        $this->authorize('view', $exam);

        $exam->load([
            'academicYear:id,name,code',
            'academicPeriod:id,name',
            'gradingSystem:id,name,code,type',
            'scopes.scope',
        ]);

        $markFilters = ExamMarkFilters::fromRequest(
            $request,
            ExamMark::SORTS,
        );

        $marks = $exam->marks()
            ->with([
                'student.user:id,first_name,middle_name,last_name',
                'items',
            ])
            ->filtered($markFilters->toArray())
            ->paginate($markFilters->perPage)
            ->withQueryString();

        $institutionType = SchoolProfile::institutionType();

        $scopeOptions = match ($institutionType) {
            InstitutionType::Primary,
            InstitutionType::Secondary => [
                    'subject' => Subject::query()
                        ->orderBy('name')
                        ->get(['id', 'name', 'code']),

                    'class' => ClassModel::query()
                        ->orderBy('name')
                        ->get(['id', 'name', 'code']),
                ],

            InstitutionType::College,
            InstitutionType::University => [
                    'unit' => Unit::query()
                        ->orderBy('name')
                        ->get(['id', 'name', 'code']),

                    'programme' => Programme::query()
                        ->orderBy('name')
                        ->get(['id', 'name', 'code']),

                    'course' => Course::query()
                        ->orderBy('name')
                        ->get(['id', 'name', 'code']),

                    'department' => Department::query()
                        ->orderBy('name')
                        ->get(['id', 'name', 'code']),
                ],
        };

        return Inertia::render('common/exams/show', [
            'exam' => (new ExamResource($exam))->resolve(),

            'marks' => $marks->through(
                fn(ExamMark $mark) => (new ExamMarkResource($mark))->resolve(),
            ),

            'markFilters' => $markFilters->toArray(),
            'scopeOptions' => $scopeOptions,
            'allowedScopeTypes' => $institutionType->allowedScopeTypes(),
            'markableType' => $institutionType->markableType(),

            'can' => [
                'update' => $request->user()->can('update', $exam),
                'delete' => $request->user()->can('delete', $exam),
                'publish' => $request->user()->can('update', $exam),
                'enterMarks' => $request->user()->can('update', $exam),
            ],
        ]);
    }

    /**
     * Create a new exam.
     *
     * The exam code is generated automatically by the Exam model.
     */
    public function store(StoreExamRequest $request): RedirectResponse
    {
        $data = $request->validated();

        $scopes = $data['scopes'] ?? [];

        unset($data['scopes']);

        $data['created_by'] = $request->user()?->id;

        try {
            DB::transaction(function () use ($data, $scopes): void {
                $exam = Exam::query()->create($data);

                foreach ($scopes as $scope) {
                    $exam->scopes()->create([
                        'scope_type' => $scope['scope_type'],
                        'scope_id' => $scope['scope_id'],
                    ]);
                }
            });

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Exam created successfully.'),
            ]);

            return redirect()->route('exams.index');
        } catch (Throwable $exception) {
            Log::error('Failed to create exam.', [
                'exception' => $exception,
                'user_id' => $request->user()?->id,
            ]);

            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Failed to create exam. Please try again.'),
            ]);

            return back()->withInput();
        }
    }

    /**
     * Update an existing exam.
     *
     * The generated exam code is not accepted from the request.
     */
    public function update(
        UpdateExamRequest $request,
        Exam $exam,
    ): RedirectResponse {
        $data = $request->validated();

        $scopes = $data['scopes'] ?? null;

        unset($data['scopes']);

        try {
            DB::transaction(function () use ($exam, $data, $scopes): void {
                $exam->update($data);

                if ($scopes !== null) {
                    // Replace the existing scopes with the submitted list.
                    $exam->scopes()->delete();

                    foreach ($scopes as $scope) {
                        $exam->scopes()->create([
                            'scope_type' => $scope['scope_type'],
                            'scope_id' => $scope['scope_id'],
                        ]);
                    }
                }
            });

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Exam updated successfully.'),
            ]);

            return redirect()->route('exams.index');
        } catch (Throwable $exception) {
            Log::error('Failed to update exam.', [
                'exception' => $exception,
                'exam_id' => $exam->getKey(),
                'user_id' => $request->user()?->id,
            ]);

            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Failed to update exam. Please try again.'),
            ]);

            return back()->withInput();
        }
    }

    /**
     * Delete an exam.
     */
    public function destroy(Exam $exam): RedirectResponse
    {
        $this->authorize('delete', $exam);

        try {
            $exam->delete();

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Exam deleted successfully.'),
            ]);

            return redirect()->route('exams.index');
        } catch (Throwable $exception) {
            Log::error('Failed to delete exam.', [
                'exception' => $exception,
                'exam_id' => $exam->getKey(),
            ]);

            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Failed to delete exam. Please try again.'),
            ]);

            return back();
        }
    }

    /**
     * Publish exam results.
     */
    public function publish(
        Request $request,
        Exam $exam,
    ): RedirectResponse {
        $this->authorize('update', $exam);

        try {
            $this->marks->publish(
                $exam,
                $request->user()?->id,
            );

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Exam published successfully.'),
            ]);

            return back();
        } catch (Throwable $exception) {
            Log::error('Failed to publish exam.', [
                'exception' => $exception,
                'exam_id' => $exam->getKey(),
                'user_id' => $request->user()?->id,
            ]);

            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Failed to publish exam. Please try again.'),
            ]);

            return back();
        }
    }

    /**
     * Recompute exam marks and totals.
     */
    public function recompute(
        Request $request,
        Exam $exam,
    ): RedirectResponse {
        $this->authorize('update', $exam);

        try {
            $this->marks->recomputeExam($exam);

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Marks recomputed successfully.'),
            ]);

            return back();
        } catch (Throwable $exception) {
            Log::error('Failed to recompute exam marks.', [
                'exception' => $exception,
                'exam_id' => $exam->getKey(),
                'user_id' => $request->user()?->id,
            ]);

            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Failed to recompute marks. Please try again.'),
            ]);

            return back();
        }
    }
}
