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
use App\Models\ExamMarkItem;
use App\Models\Programme;
use App\Models\SchoolProfile;
use App\Models\Student;
use App\Models\Subject;
use App\Models\Unit;
use App\Services\Tenant\ExamMarkService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Schema;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;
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
            abort_unless($request->user()?->isStaff() ?? false, 403);
        }

        $institutionType = SchoolProfile::institutionType();

        $options = [
            'academicYears' => AcademicYear::query()
                ->active()
                ->orderByDesc('id')
                ->get(['id', 'name', 'code']),

            'academicPeriods' => AcademicPeriod::query()
                ->active()
                ->orderBy('name')
                ->get(['id', 'name']),

            'exams' => Exam::query()
                ->active()
                ->orderByDesc('id')
                ->get(['id', 'name', 'code', 'academic_year_id', 'academic_period_id']),
        ];

        if ($institutionType->usesClasses()) {
            $classTable = (new ClassModel)->getTable();
            $options['classes'] = Schema::hasTable($classTable)
                ? ClassModel::query()
                    ->orderBy('name')
                    ->get(['id', 'name', 'code', 'curriculum_id'])
                : collect();

            $streamTable = (new ClassStream)->getTable();
            $options['classStreams'] = Schema::hasTable($streamTable)
                ? ClassStream::query()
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
                    ->values()
                : collect();

            $options['subjects'] = Schema::hasTable((new Subject)->getTable())
                ? Subject::query()
                    ->where('is_active', true)
                    ->orderBy('name')
                    ->get(['id', 'name', 'code', 'curriculum_id'])
                : collect();
        } else {
            $options['programmes'] = Schema::hasTable((new Programme)->getTable())
                ? Programme::query()->orderBy('name')->get(['id', 'name', 'code'])
                : collect();

            $options['courses'] = Schema::hasTable((new Course)->getTable())
                ? Course::query()->orderBy('name')->get(['id', 'name', 'code'])
                : collect();

            $options['units'] = Schema::hasTable((new Unit)->getTable())
                ? Unit::query()
                    ->active()
                    ->orderBy('name')
                    ->get(['id', 'name', 'code', 'programme_id', 'course_id'])
                : collect();
        }

        // Authorization flag mirrors the gate above exactly.
        $canEnter = $exam !== null
            ? ($request->user()?->can('update', $exam) ?? false)
            : ($request->user()?->isStaff() ?? false);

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
        $markableType = $institutionType->markableType();

        $markable = $this->marks->resolveMarkable($data);

        if (!$markable) {
            throw new NotFoundHttpException(
                $institutionType->usesClasses()
                ? __('No active subject could be resolved for this class.')
                : __('No active unit could be resolved for this programme/course.')
            );
        }

        $students = $this->gridStudents($institutionType, $data);

        $existing = ExamMark::query()
            ->where('exam_id', $exam->id)
            ->whereIn('student_id', $students->pluck('id'))
            ->with(['items.components'])
            ->get()
            ->keyBy('student_id');

        $context = $this->marks->resolveContext($data);
        $gradingSystem = $this->marks->resolveGradingSystem($exam, $markable, $context);

        $markableId = $markable->id;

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
                'grade' => $m->grade,
                'grade_label' => $m->grade_label,
                'percentage' => $m->percentage,
                'total_score' => $m->total_score,
                'maximum_score' => $m->maximum_score,
                'items' => $m->items
                    ->filter(
                        fn($i) =>
                            $i->markable_id === $markableId
                            && $i->markable_type === $markableType
                    )
                    ->map(fn($i) => [
                        'id' => $i->id,
                        'markable_type' => $i->markable_type,
                        'markable_id' => $i->markable_id,
                        'score' => $i->score,
                        'maximum_score' => $i->maximum_score,
                        'percentage' => $i->percentage,
                        'grade' => $i->grade,
                        'grade_label' => $i->grade_label,
                        'remarks' => $i->remarks,
                        'components' => $i->components
                            ->map(fn($c) => [
                                'id' => $c->id,
                                'component' => $c->component,
                                'name' => $c->name,
                                'score' => $c->score,
                                'maximum_score' => $c->maximum_score,
                                'percentage' => $c->percentage,
                                'grade' => $c->grade,
                                'grade_label' => $c->grade_label,
                                'remarks' => $c->remarks,
                                'status' => $c->status,
                                'display_order' => $c->display_order,
                                'is_active' => $c->is_active,
                            ])
                            ->values()
                            ->all(),
                    ])
                    ->values()
                    ->all(),
            ])->values(),
            'markables' => [
                [
                    'id' => $markable->id,
                    'name' => $markable->name,
                    'code' => $markable->code ?? null,
                ]
            ],
            'components' => $this->resolveComponents($exam, $markableType, $markableId),
            'markableType' => $markableType,
            'can' => [
                'enter' => $request->user()?->can('update', $exam) ?? false,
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

    private function resolveComponents(Exam $exam, string $markableType, ?int $markableId): array
    {
        if (!Schema::hasTable((new ExamMarkItem)->getTable())) {
            return [
                [
                    'component' => 'score',
                    'name' => 'Score',
                    'maximum_score' => 100.0,
                    'display_order' => 0,
                ]
            ];
        }

        $item = ExamMarkItem::query()
            ->whereHas('examMark', fn($q) => $q->where('exam_id', $exam->id))
            ->when($markableType && $markableId, function ($q) use ($markableType, $markableId) {
                $q->where('markable_type', $markableType)
                    ->where('markable_id', $markableId);
            })
            ->with(['components' => fn($q) => $q->active()->ordered()])
            ->first();

        $components = ($item?->components ?? collect())
            ->map(fn($c) => [
                'component' => $c->component,
                'name' => $c->name ?: $c->component,
                'maximum_score' => (float) $c->maximum_score,
                'display_order' => (int) $c->display_order,
            ])
            ->values()
            ->all();

        if ($components !== []) {
            return $components;
        }

        return [
            [
                'component' => 'score',
                'name' => 'Score',
                'maximum_score' => 100.0,
                'display_order' => 0,
            ]
        ];
    }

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

            if (!empty($data['subject_id'])) {
                $query->whereHas('studentSubjects', function ($sq) use ($data) {
                    $sq->where('student_subjects.subject_id', $data['subject_id'])
                        ->where('student_subjects.status', 'active');
                });
            }
        } else {
            $query->whereHas('programmeEnrolments', function ($pq) use ($data) {
                $pq->where('programme_id', $data['programme_id'])
                    ->whereIn('status', ['enrolled', 'deferred']);
            });

            if (!empty($data['unit_id'])) {
                $query->whereHas('studentUnits', function ($uq) use ($data) {
                    $uq->where('student_units.unit_id', $data['unit_id'])
                        ->whereIn('student_units.status', ['registered', 'deferred']);
                });
            }
        }

        return $query->orderBy('admission_number')->get();
    }
}