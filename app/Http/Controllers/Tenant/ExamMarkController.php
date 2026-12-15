<?php

declare(strict_types=1);

namespace App\Http\Controllers\Tenant;

use App\Enums\InstitutionType;
use App\Http\Controllers\Controller;
use App\Http\Requests\Tenant\BulkStoreExamMarksRequest;
use App\Http\Requests\Tenant\LoadMarksGridRequest;
use App\Models\AcademicPeriod;
use App\Models\AcademicYear;
use App\Models\ClassModel;
use App\Models\ClassStream;
use App\Models\Course;
use App\Models\Exam;
use App\Models\ExamMark;
use App\Models\Programme;
use App\Models\SchoolProfile;
use App\Models\Student;
use App\Models\Subject;
use App\Models\Unit;
use App\Services\Tenant\ExamMarkService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

class ExamMarkController extends Controller
{
    public function __construct(private readonly ExamMarkService $marks)
    {
    }

    public function entry(Request $request): Response
    {
        return $this->renderSetup($request, null);
    }

    public function setup(Request $request, Exam $exam): Response
    {
        return $this->renderSetup($request, $exam);
    }

    public function index(Request $request, Exam $exam): RedirectResponse
    {
        $this->authorize('update', $exam);

        return redirect()->route('exams.marks.setup', $exam);
    }

    private function renderSetup(Request $request, ?Exam $exam): Response
    {
        if ($exam !== null) {
            $this->authorize('update', $exam);
        } else {
            abort_unless(
                $request->user()?->can('examinations.update'),
                403,
            );
        }

        $institutionType = SchoolProfile::institutionType();

        $options = [
            'academicYears' => AcademicYear::query()
                ->orderByDesc('id')
                ->get(['id', 'name', 'code']),

            'academicPeriods' => AcademicPeriod::query()
                ->orderBy('name')
                ->get(['id', 'name']),

            'exams' => Exam::query()
                ->orderByDesc('id')
                ->get(['id', 'name', 'code', 'academic_year_id', 'academic_period_id']),
        ];

        if ($institutionType->usesClasses()) {
            $options['classes'] = ClassModel::query()
                ->orderBy('name')
                ->get(['id', 'name', 'code', 'curriculum_id']);

            $options['classStreams'] = ClassStream::query()
                ->with('stream:id,name,code')
                ->active()
                ->orderBy('class_id')
                ->get(['id', 'class_id', 'stream_id'])
                ->map(fn($cs) => [
                    'id' => $cs->id,
                    'class_id' => $cs->class_id,
                    'stream_id' => $cs->stream_id,
                    'name' => $cs->stream?->name ?? '—',
                    'code' => $cs->stream?->code,
                ])
                ->values();

            $options['subjects'] = Subject::query()
                ->orderBy('name')
                ->get(['id', 'name', 'code', 'curriculum_id']);
        } else {
            $options['programmes'] = Programme::query()
                ->orderBy('name')
                ->get(['id', 'name', 'code']);

            $options['courses'] = Course::query()
                ->orderBy('name')
                ->get(['id', 'name', 'code']);

            $options['units'] = Unit::query()
                ->orderBy('name')
                ->get(['id', 'name', 'code']);
        }

        $canEnter = $exam !== null
            ? $request->user()->can('update', $exam)
            : $request->user()->can('examinations.update');

        return Inertia::render('common/exams/marks-setup', [
            'exam' => $exam ? [
                'id' => $exam->id,
                'name' => $exam->name,
                'code' => $exam->code,
            ] : null,
            'institutionType' => $institutionType->value,
            'usesClasses' => $institutionType->usesClasses(),
            'markableType' => $institutionType->markableType(),
            'options' => $options,
            'can' => [
                'enter' => $canEnter,
            ],
        ]);
    }

    public function grid(LoadMarksGridRequest $request, Exam $exam): Response
    {
        $this->authorize('update', $exam);

        $data = $request->validated();
        $institutionType = SchoolProfile::institutionType();

        $students = $this->gridStudents($institutionType, $data);

        $existing = ExamMark::query()
            ->where('exam_id', $exam->id)
            ->whereIn('student_id', $students->pluck('id'))
            ->with('items')
            ->get()
            ->keyBy('student_id');

        // Resolution is delegated to the service.
        $markable = $this->marks->resolveMarkable($data);
        $context = $this->marks->resolveContext($data);
        $gradingSystem = $this->marks->resolveGradingSystem($exam, $markable, $context);

        $markableId = $markable?->id;

        return Inertia::render('common/exams/marks-entry', [
            'exam' => [
                'id' => $exam->id,
                'name' => $exam->name,
                'code' => $exam->code,
                'exam_type' => $exam->exam_type,
                'status' => $exam->status,
                'grading_system' => $gradingSystem ? [
                    'id' => $gradingSystem->id,
                    'name' => $gradingSystem->name,
                    'type' => $gradingSystem->type,
                ] : null,
            ],
            'students' => $students->map(fn($s) => [
                'id' => $s->id,
                'admission_number' => $s->admission_number,
                'name' => trim(($s->user->first_name ?? '') . ' ' . ($s->user->last_name ?? '')),
            ]),
            'existingMarks' => collect($existing)->map(fn($m) => [
                'id' => $m->id,
                'student_id' => $m->student_id,
                'status' => $m->status,
                'items' => $m->items
                    ->filter(fn($i) => $i->markable_id === $markableId)
                    ->map(fn($i) => [
                        'id' => $i->id,
                        'markable_type' => $i->markable_type,
                        'markable_id' => $i->markable_id,
                        'score' => $i->score,
                        'maximum_score' => $i->maximum_score,
                        'grade' => $i->grade ?? null,
                        'remarks' => $i->remarks ?? null,
                    ])
                    ->values()
                    ->all(),
            ])->values(),
            'markables' => $markable ? [$markable] : [],
            'markableType' => $institutionType->markableType(),
            'can' => [
                'enter' => $request->user()->can('update', $exam),
            ],
        ]);
    }

    public function bulkStore(BulkStoreExamMarksRequest $request, Exam $exam): RedirectResponse
    {
        $this->authorize('update', $exam);

        $marks = $request->validated()['marks'] ?? [];

        try {
            $this->marks->bulkUpsert($exam, $marks, $request->user()?->id);

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Marks saved successfully.'),
            ]);

            return back();
        } catch (Throwable $exception) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Failed to save marks: ' . $exception->getMessage()),
            ]);

            return back()->withInput();
        }
    }

    /**
     * Build the student query for the grid — scoped to the class/
     * stream or programme/course, with active users only.
     */
    private function gridStudents(InstitutionType $institutionType, array $data)
    {
        $query = Student::query()
            ->with('user:id,first_name,middle_name,last_name')
            ->whereHas('user', fn($q) => $q->whereNull('deleted_at'));

        if ($institutionType->usesClasses()) {
            $query->whereHas('classEnrolments', function ($cq) use ($data) {
                $cq->where('class_id', $data['class_id'])
                    ->whereIn('status', ['enrolled', 'repeated']);

                if (!empty($data['class_stream_id'])) {
                    $cq->where('class_stream_id', $data['class_stream_id']);
                }
            });
        } else {
            $query->whereHas('programmeEnrolments', function ($pq) use ($data) {
                $pq->where('programme_id', $data['programme_id'])
                    ->whereIn('status', ['enrolled', 'deferred']);
            });

            if (!empty($data['course_id'])) {
                $query->whereHas('courseEnrolments', function ($cq) use ($data) {
                    $cq->where('course_id', $data['course_id']);
                });
            }
        }

        return $query->orderBy('admission_number')->get();
    }
}