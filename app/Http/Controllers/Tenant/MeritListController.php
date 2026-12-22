<?php

declare(strict_types=1);

namespace App\Http\Controllers\Tenant;

use App\Http\Controllers\Controller;
use App\Models\AcademicYear;
use App\Models\ClassModel;
use App\Models\Exam;
use App\Models\Pathway;
use App\Models\SchoolProfile;
use App\Services\Tenant\MeritListService;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\BinaryFileResponse;
use Symfony\Component\HttpFoundation\StreamedResponse;

class MeritListController extends Controller
{
    public function __construct(
        private readonly MeritListService $meritLists,
    ) {
    }

    public function index(Request $request): Response
    {
        $this->authorize('viewAny', ClassModel::class);
        $this->ensureSchoolInstitution();

        $filters = $request->validate([
            'search' => ['nullable', 'string', 'max:255'],
            'academic_year_id' => ['nullable', 'integer', 'min:1'],
        ]);

        $classes = ClassModel::query()
            ->with([
                'classStreams.stream:id,name',
                'curriculum:id,name,code',
            ])
            ->withCount([
                'classStreams as streams_count' => fn($query) => $query
                    ->where('is_active', true),
            ])
            ->when(
                filled($filters['search'] ?? null),
                function ($query) use ($filters): void {
                    $search = trim((string) $filters['search']);
                    $term = '%' . addcslashes($search, '\\%_') . '%';

                    $query->where(function ($q) use ($term): void {
                        $q->where('name', 'like', $term)
                            ->orWhere('code', 'like', $term);
                    });
                }
            )
            ->orderBy('name')
            ->get();

        // Fetch exams applicable to at least one class.
        $classIds = $classes->modelKeys();

        $examQuery = Exam::query()
            ->where(function ($query) use ($classIds): void {
                $query->whereDoesntHave('scopes')
                    ->orWhereHas('scopes', function ($scopeQuery) use ($classIds): void {
                        $scopeQuery
                            ->where('scope_type', 'class')
                            ->whereIn('scope_id', $classIds);
                    });
            });

        if (!empty($filters['academic_year_id'])) {
            $examQuery->where(
                'academic_year_id',
                (int) $filters['academic_year_id']
            );
        }

        $exams = $examQuery
            ->with('scopes')
            ->orderByDesc('id')
            ->get();

        $classes = $classes
            ->filter(function ($class) use ($exams): bool {
                return $exams->contains(function ($exam) use ($class): bool {
                    return $exam->scopes->isEmpty()
                        || $exam->scopes->contains(
                            fn($scope) => $scope->scope_type === 'class'
                                && (int) $scope->scope_id === (int) $class->id
                        );
                });
            })
            ->values();

        return Inertia::render('primary_secondary/merit-lists/index', [
            'classes' => $classes->map(fn($class) => [
                'id' => $class->id,
                'name' => $class->name,
                'streams_count' => $class->streams_count,

                'curriculum' => $class->curriculum?->only([
                    'id',
                    'name',
                    'code',
                ]),

                'streams' => $class->classStreams
                    ->map(fn($classStream) => [
                        'id' => $classStream->id,
                        'stream_id' => $classStream->stream?->id,
                        'name' => $classStream->stream?->name,
                    ])
                    ->values(),
            ]),

            'options' => [
                'academicYears' => AcademicYear::query()
                    ->orderByDesc('id')
                    ->get(['id', 'name', 'code']),
            ],

            'filters' => [
                'search' => $filters['search'] ?? '',
                'academic_year_id' => $filters['academic_year_id'] ?? '',
            ],
        ]);
    }

    public function show(Request $request, ClassModel $class): Response
    {
        $this->authorize('view', $class);
        $this->ensureSchoolInstitution();

        $filters = [
            'exam_id' => $request->filled('exam_id')
                ? (int) $request->query('exam_id')
                : null,

            'stream_id' => $request->filled('stream_id')
                ? (int) $request->query('stream_id')
                : null,

            'pathway_id' => $request->filled('pathway_id')
                ? (int) $request->query('pathway_id')
                : null,

            'academic_year_id' => $request->filled('academic_year_id')
                ? (int) $request->query('academic_year_id')
                : null,
        ];

        $class->load([
            'classStreams.stream:id,name',
            'curriculum:id,name,code',
        ]);

        $exams = Exam::query()
            ->forClass((int) $class->id)
            ->when(
                $filters['academic_year_id'],
                fn($query, $yearId) => $query->where(
                    'academic_year_id',
                    $yearId
                )
            )
            ->with('academicYear:id,name,code')
            ->orderByDesc('id')
            ->get()
            ->map(fn($exam) => [
                'id' => $exam->id,
                'name' => $exam->name,
                'code' => $exam->code,
                'exam_type' => $exam->exam_type,
                'status' => $exam->status,
                'academic_year' => $exam->academicYear?->name,
            ]);

        $examId = $filters['exam_id'] ?? ($exams->first()['id'] ?? null);

        // Reject a manually supplied exam ID that is not in this class's list.
        if (
            $filters['exam_id'] !== null
            && !$exams->contains('id', $filters['exam_id'])
        ) {
            abort(422, 'The selected examination is not available for this class.');
        }

        $pathways = Pathway::query()
            ->where('curriculum_id', $class->curriculum?->id)
            ->orderBy('name')
            ->get(['id', 'name']);

        $analysis = $examId
            ? $this->meritLists->analyzeClass(
                $class,
                (int) $examId,
                $filters['stream_id'],
                $filters['pathway_id'],
            )
            : [
                'overview' => null,
                'merit_list' => [],
                'grade_distribution' => [
                    'overall' => [],
                    'by_subject' => [],
                    'by_stream' => [],
                ],
                'summary' => null,
            ];

        $streams = $class->classStreams
            ->where('is_active', true)
            ->map(fn($classStream) => [
                'id' => $classStream->id,
                'stream_id' => $classStream->stream?->id,
                'name' => $classStream->stream?->name,
                'capacity' => $classStream->capacity,
            ])
            ->values();

        return Inertia::render('primary_secondary/merit-lists/show', [
            'class' => [
                'id' => $class->id,
                'name' => $class->name,

                'curriculum' => $class->curriculum?->only([
                    'id',
                    'name',
                    'code',
                ]),

                'streams' => $streams,
            ],

            'filters' => [
                ...$filters,
                'exam_id' => $examId,
            ],

            'exams' => $exams,
            'pathways' => $pathways,
            'analysis' => $analysis,

            'export' => [
                'pdf_url' => route('merit-lists.pdf', array_filter([
                    'class' => $class->id,
                    'exam_id' => $examId,
                    'stream_id' => $filters['stream_id'],
                    'pathway_id' => $filters['pathway_id'],
                    'academic_year_id' => $filters['academic_year_id'],
                ])),

                'excel_url' => route('merit-lists.excel', array_filter([
                    'class' => $class->id,
                    'exam_id' => $examId,
                    'stream_id' => $filters['stream_id'],
                    'pathway_id' => $filters['pathway_id'],
                    'academic_year_id' => $filters['academic_year_id'],
                ])),
            ],
        ]);
    }

    public function pdf(
        Request $request,
        ClassModel $class
    ): BinaryFileResponse {
        $this->authorize('view', $class);
        $this->ensureSchoolInstitution();

        $examId = $request->filled('exam_id')
            ? (int) $request->query('exam_id')
            : null;

        $streamId = $request->filled('stream_id')
            ? (int) $request->query('stream_id')
            : null;

        $pathwayId = $request->filled('pathway_id')
            ? (int) $request->query('pathway_id')
            : null;

        $academicYearId = $request->filled('academic_year_id')
            ? (int) $request->query('academic_year_id')
            : null;

        $pdfPath = $this->meritLists->generateClassPdf(
            $class,
            $examId,
            $streamId,
            $pathwayId,
            $academicYearId,
        );

        abort_unless(is_file($pdfPath), 404, 'Document not found.');

        $filename = sprintf(
            'merit-list-%s%s.pdf',
            Str::slug($class->name),
            $streamId ? '-stream-' . $streamId : '',
        );

        $disposition = $request->boolean('download')
            ? 'attachment'
            : 'inline';

        return response()->file($pdfPath, [
            'Content-Type' => 'application/pdf',
            'Content-Disposition' => $disposition . '; filename="' . $filename . '"',
            'X-Content-Type-Options' => 'nosniff',
            'Cache-Control' => 'no-store, max-age=0',
        ]);
    }

    public function excel(
        Request $request,
        ClassModel $class
    ): StreamedResponse {
        $this->authorize('view', $class);
        $this->ensureSchoolInstitution();

        $examId = $request->filled('exam_id')
            ? (int) $request->query('exam_id')
            : null;

        $streamId = $request->filled('stream_id')
            ? (int) $request->query('stream_id')
            : null;

        $pathwayId = $request->filled('pathway_id')
            ? (int) $request->query('pathway_id')
            : null;

        $academicYearId = $request->filled('academic_year_id')
            ? (int) $request->query('academic_year_id')
            : null;

        $rows = $this->meritLists->meritListRows(
            $class,
            $examId,
            $streamId,
            $pathwayId,
            $academicYearId,
        );

        $filename = sprintf(
            'merit-list-%s%s.csv',
            Str::slug($class->name),
            $streamId ? '-stream-' . $streamId : '',
        );

        return response()->streamDownload(
            function () use ($rows): void {
                $out = fopen('php://output', 'w');

                fputcsv($out, [
                    'Position',
                    'Admission No',
                    'Student',
                    'Stream',
                    'Pathway',
                    'Total Score',
                    'Maximum Score',
                    'Percentage',
                    'Grade',
                    'Remarks',
                ]);

                foreach ($rows as $row) {
                    fputcsv($out, [
                        $row['position'],
                        $row['admission_number'] ?? '',
                        $row['name'] ?? '',
                        $row['stream'] ?? '',
                        $row['pathway'] ?? '',
                        $row['total_score'] !== null
                        ? number_format($row['total_score'], 1)
                        : '',
                        $row['maximum_score'] !== null
                        ? number_format($row['maximum_score'], 0)
                        : '',
                        $row['percentage'] !== null
                        ? number_format($row['percentage'], 2)
                        : '',
                        $row['grade'] ?? '',
                        $row['remarks'] ?? '',
                    ]);
                }

                fclose($out);
            },
            $filename,
            ['Content-Type' => 'text/csv; charset=UTF-8'],
        );
    }

    private function ensureSchoolInstitution(): void
    {
        if (!SchoolProfile::institutionType()->usesClasses()) {
            abort(
                403,
                __('Merit lists are only available for primary/secondary institutions.')
            );
        }
    }
}