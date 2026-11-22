<?php

namespace App\Http\Controllers\Tenant;

use App\Http\Controllers\Controller;
use App\Http\Requests\Tenant\CreateResultRequest;
use App\Http\Requests\Tenant\IndexAnalysisRequest;
use App\Http\Requests\Tenant\PublishResultRequest;
use App\Http\Requests\Tenant\RequestStudentsRequest;
use App\Http\Requests\Tenant\StoreMarksRequest;
use App\Http\Requests\Tenant\UpdateResultRequest;
use App\Models\Classes;
use App\Models\Exam;
use App\Models\ExamClass;
use App\Models\Pathway;
use App\Models\Result;
use App\Services\Tenant\ResultReportingService;
use App\Services\Tenant\ResultService;
use Illuminate\Http\Request;
use Inertia\Inertia;

class ResultController extends Controller
{
    public function __construct(
        private ResultService $results,
        private ResultReportingService $reports,
    ) {
    }

    /*
    |--------------------------------------------------------------------------
    | Index
    |--------------------------------------------------------------------------
    */

    public function index(Request $request)
    {
        $examId = Exam::currentId();

        if (!$examId) {
            return Inertia::render('tenant/results/index', []);
        }

        return redirect()->route('exams.show', $examId);
    }

    /*
    |--------------------------------------------------------------------------
    | Analysis
    |--------------------------------------------------------------------------
    |
    | Aggregations are delegated to ResultReportingService.
    |
    */

    public function analysis(
        IndexAnalysisRequest $request,
        Exam $exam,
        int $class
    ) {
        $examClass = ExamClass::where('exam_id', $exam->id)
            ->where('class_id', $class)
            ->first();

        if (!$examClass) {
            abort(404, 'This class is not assigned to the requested exam.');
        }

        $examClass->loadMissing([
            'class',
            'exam',
            'classStream',
            'classStream.stream',
        ]);

        $classModel = Classes::findOrFail($class);

        $filters = $request->filters();

        $summary = array_merge(
            $this->reports->classSummary($examClass),
            [
                'is_exam_published' => (bool) $exam->is_published,
            ]
        );

        return Inertia::render('tenant/results/analysis', [
            'exam' => $exam->only([
                'id',
                'name',
                'code',
                'term_id',
                'status',
                'status_label',
                'status_color',
                'is_published',
            ]),

            'class' => [
                'id' => $classModel->id,
                'name' => $classModel->name,
                'is_cbc' => (bool) $classModel->is_cbc,
            ],

            // Class is always first, followed by streams or pathways.
            'reportGroups' => $this->reportGroupsForClass($classModel),

            'merit' => $this->reports->meritList($examClass, $request),

            'subjects' => $this->reports->subjectStats($examClass),

            'distribution' => $this->reports->gradeDistribution($examClass),

            'improvement' => $this->reports->classImprovement($examClass),

            'top' => $this->reports->topStudents($examClass, 10),

            'summary' => $summary,

            'filters' => $filters,
        ]);
    }

    /*
    |--------------------------------------------------------------------------
    | Report Groups
    |--------------------------------------------------------------------------
    |
    | Builds the options used by the Merit List and Report Forms dropdowns.
    |
    | 8-4-4:
    |   1. Class
    |   2. Actual class streams
    |
    | CBC:
    |   1. Class
    |   2. CBC pathways
    |
    | The class is deliberately placed first.
    |
    */

    private function reportGroupsForClass(Classes $class): array
    {
        // Always include the entire class as the first option.
        $groups = [
            [
                'id' => (int) $class->id,
                'label' => $class->name,
                'code' => null,
                'type' => 'class',
            ],
        ];

        /*
        |--------------------------------------------------------------------------
        | CBC pathways
        |--------------------------------------------------------------------------
        */

        if ($class->is_cbc) {
            $pathways = Pathway::CBC()
                ->get()
                ->sortBy(
                    fn($pathway) => $pathway->name
                        ?: $pathway->code
                        ?: ('Pathway ' . $pathway->id)
                )
                ->values();

            foreach ($pathways as $pathway) {
                $groups[] = [
                    'id' => (int) $pathway->id,

                    'label' => $pathway->name
                        ?: $pathway->code
                        ?: ('Pathway ' . $pathway->id),

                    'code' => $pathway->code,

                    'type' => 'pathway',
                ];
            }

            return $groups;
        }

        /*
        |--------------------------------------------------------------------------
        | 8-4-4 class streams
        |--------------------------------------------------------------------------
        */

        $classStreams = $class->classStreams()
            ->with('stream')
            ->get()
            ->sortBy(
                fn($classStream) => $classStream->stream?->name
                    ?: ('Stream ' . $classStream->id)
            )
            ->values();

        foreach ($classStreams as $classStream) {
            $groups[] = [
                'id' => (int) $classStream->id,

                'label' => $classStream->stream?->name
                    ?: ('Stream ' . $classStream->id),

                'code' => null,

                'type' => 'stream',
            ];
        }

        return $groups;
    }

    /*
    |--------------------------------------------------------------------------
    | Create
    |--------------------------------------------------------------------------
    */

    public function create(CreateResultRequest $request)
    {
        return Inertia::render('tenant/results/create', [
            'exams' => $this->results->examsForCreate(),
            'examClasses' => $this->results->examClassesForCreate($request),
            'subjects' => $this->results->subjectsForCreate(),
            'filters' => $request->only('exam_id'),
        ]);
    }

    /*
    |--------------------------------------------------------------------------
    | Request Students (Part 1 → Part 2)
    |--------------------------------------------------------------------------
    */

    public function requestStudents(RequestStudentsRequest $request)
    {
        return response()->json(
            $this->results->requestStudents(
                $request->integer('exam_class_id'),
                $request->integer('subject_id'),
            )
        );
    }

    /*
    |--------------------------------------------------------------------------
    | Store Marks (Part 2 submit)
    |--------------------------------------------------------------------------
    */

    public function store(StoreMarksRequest $request)
    {
        $this->results->storeMarks($request->validated());

        return back()->with('success', 'Marks saved successfully.');
    }

    /*
    |--------------------------------------------------------------------------
    | Show
    |--------------------------------------------------------------------------
    */

    public function show(Result $result)
    {
        $detail = $this->reports->studentResultDetail($result);

        /** @var Result $loaded */
        $loaded = $detail['result'];

        return Inertia::render('tenant/results/show', [
            'result' => $loaded,
            'student' => $detail['student'],
            'subjects' => $detail['subjects'],
            'improvement' => $detail['improvement'],

            'summary' => [
                'percentage' => $loaded->percentage,
                'is_published' => $loaded->isPublished(),
                'subjects_count' => $loaded->resultSubjects->count(),
                'locked_count' => $loaded->resultSubjects
                    ->where('is_locked', true)
                    ->count(),
            ],
        ]);
    }

    /*
    |--------------------------------------------------------------------------
    | Edit
    |--------------------------------------------------------------------------
    */

    public function edit(Result $result)
    {
        $result = $this->results->loadForEdit($result);

        return Inertia::render('tenant/results/edit', [
            'result' => $result,
            'subjects' => $this->results->allSubjects(),
        ]);
    }

    /*
    |--------------------------------------------------------------------------
    | Update
    |--------------------------------------------------------------------------
    */

    public function update(
        UpdateResultRequest $request,
        Result $result
    ) {
        $this->results->update($result, $request->validated());

        return back()->with('success', 'Result updated successfully.');
    }

    /*
    |--------------------------------------------------------------------------
    | Publish (single)
    |--------------------------------------------------------------------------
    */

    public function publish(
        PublishResultRequest $request,
        Result $result
    ) {
        $isPublished = $request->boolean('is_published');

        $this->results->publish($result, $isPublished);

        return back()->with(
            'success',
            $isPublished ? 'Result published.' : 'Result unpublished.'
        );
    }

    /*
    |--------------------------------------------------------------------------
    | Destroy
    |--------------------------------------------------------------------------
    */

    public function destroy(Result $result)
    {
        $result->delete();

        return back()->with('success', 'Result archived.');
    }
}
