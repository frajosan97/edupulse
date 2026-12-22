<?php

declare(strict_types=1);

namespace App\Http\Controllers\Tenant;

use App\Http\Controllers\Controller;
use App\Models\AcademicYear;
use App\Models\ClassModel;
use App\Models\Exam;
use App\Models\Pathway;
use App\Models\SchoolProfile;
use App\Models\Student;
use App\Models\StudentClassEnrolment;
use App\Services\Tenant\ReportCardService;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\BinaryFileResponse;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ReportCardController extends Controller
{
    public function __construct(
        private readonly ReportCardService $reportCards,
    ) {
    }

    public function index(Request $request): Response
    {
        $this->authorize('viewAny', ClassModel::class);
        $this->ensureSchoolInstitution();

        $validated = $request->validate([
            'search' => ['nullable', 'string', 'max:255'],
            'academic_year_id' => ['nullable', 'integer', 'min:1'],
            'sort' => [
                'nullable',
                'string',
                'in:name,students_count,streams_count,latest_exam',
            ],
            'dir' => ['nullable', 'string', 'in:asc,desc'],
            'per_page' => ['nullable', 'integer', 'min:5', 'max:100'],
            'page' => ['nullable', 'integer', 'min:1'],
        ]);

        $filters = [
            'search' => trim((string) ($validated['search'] ?? '')),
            'academic_year_id' => isset($validated['academic_year_id'])
                ? (int) $validated['academic_year_id']
                : null,
            'sort' => $validated['sort'] ?? 'name',
            'dir' => $validated['dir'] ?? 'asc',
            'per_page' => (int) ($validated['per_page'] ?? 15),
        ];

        return Inertia::render('primary_secondary/report-cards/index', [
            'classes' => $this->reportCards->classSummaries($filters),

            'options' => [
                'academicYears' => AcademicYear::query()
                    ->orderByDesc('id')
                    ->get(['id', 'name', 'code']),
            ],

            'filters' => $filters,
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

            'student_id' => $request->filled('student_id')
                ? (int) $request->query('student_id')
                : null,
        ];

        $class->load([
            'classStreams.stream:id,name',
            'curriculum:id,name,code',
        ]);

        $exams = Exam::query()
            ->forClass((int) $class->id)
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

        $students = StudentClassEnrolment::query()
            ->where('class_id', $class->id)
            ->when(
                $filters['stream_id'],
                fn($query, $streamId) => $query->where(
                    'class_stream_id',
                    $streamId
                )
            )
            ->when(
                $filters['pathway_id'],
                fn($query, $pathwayId) => $query->where(
                    'pathway_id',
                    $pathwayId
                )
            )
            ->with([
                'student:id,user_id,admission_number',
                'student.user:id,first_name,middle_name,last_name,name',
            ])
            ->get()
            ->map(fn($enrolment) => [
                'id' => $enrolment->student?->id,
                'name' => $enrolment->student?->user?->name,
                'admission_number' => $enrolment->student?->admission_number,
            ])
            ->filter(fn($student) => $student['id'] !== null)
            ->unique('id')
            ->values();

        $preview = null;

        if ($examId && $filters['student_id']) {
            $student = Student::find($filters['student_id']);

            if ($student) {
                try {
                    $preview = $this->reportCards->studentReportData(
                        $student,
                        (int) $examId
                    );
                } catch (\Throwable) {
                    $preview = null;
                }
            }
        }

        $streams = $class->classStreams
            ->where('is_active', true)
            ->map(fn($classStream) => [
                'id' => $classStream->id,
                'stream_id' => $classStream->stream?->id,
                'name' => $classStream->stream?->name,
                'capacity' => $classStream->capacity,
            ])
            ->values();

        return Inertia::render('primary_secondary/report-cards/show', [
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
            'students' => $students,
            'preview' => $preview,

            'urls' => [
                'single_pdf' => $filters['student_id'] && $examId
                    ? route('report-cards.pdf', [
                        'student' => $filters['student_id'],
                        'exam_id' => $examId,
                    ])
                    : null,

                'bulk_url' => $examId
                    ? route('report-cards.bulk', array_filter([
                        'class' => $class->id,
                        'exam_id' => $examId,
                        'stream_id' => $filters['stream_id'],
                        'pathway_id' => $filters['pathway_id'],
                    ]))
                    : null,
            ],
        ]);
    }

    public function pdf(
        Request $request,
        Student $student
    ): BinaryFileResponse {
        $this->ensureSchoolInstitution();

        $examId = (int) $request->query('exam_id');

        abort_unless($examId > 0, 422, 'exam_id is required.');

        $pdfPath = $this->reportCards->generateStudentPdf(
            $student,
            $examId
        );

        abort_unless(is_file($pdfPath), 404, 'Document not found.');

        $filename = sprintf(
            'report-card-%s-%s.pdf',
            Str::slug($student->admission_number ?? 'student'),
            $examId,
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

    public function bulk(
        Request $request,
        ClassModel $class
    ): StreamedResponse {
        $this->authorize('view', $class);
        $this->ensureSchoolInstitution();

        $validated = $request->validate([
            'exam_id' => ['required', 'integer', 'min:1'],
            'stream_id' => ['nullable', 'integer', 'min:1'],
            'pathway_id' => ['nullable', 'integer', 'min:1'],
        ]);

        $result = $this->reportCards->generateBulkZip(
            $class,
            (int) $validated['exam_id'],
            isset($validated['stream_id'])
            ? (int) $validated['stream_id']
            : null,
            isset($validated['pathway_id'])
            ? (int) $validated['pathway_id']
            : null,
        );

        return response()->streamDownload(
            function () use ($result): void {
                readfile($result['path']);
                @unlink($result['path']);
            },
            $result['filename'],
            [
                'Content-Type' => 'application/zip',
                'X-Content-Type-Options' => 'nosniff',
            ],
        );
    }

    private function ensureSchoolInstitution(): void
    {
        if (!SchoolProfile::institutionType()->usesClasses()) {
            abort(
                403,
                __('Report cards are only available for primary/secondary institutions.')
            );
        }
    }
}