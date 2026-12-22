<?php

declare(strict_types=1);

namespace App\Services\Tenant;

use App\Models\ClassModel;
use App\Models\Exam;
use App\Models\ExamMark;
use App\Models\Student;
use App\Models\StudentClassEnrolment;
use App\Services\ActiveContextService;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use RuntimeException;
use Spatie\LaravelPdf\Facades\Pdf;

class ReportCardService
{
    public function __construct(
        private readonly ActiveContextService $context,
    ) {
    }

    /*
    |--------------------------------------------------------------------------
    | Exam validation
    |--------------------------------------------------------------------------
    */

    private function examAppliesToClass(
        Exam $exam,
        ClassModel $class
    ): bool {
        $exam->loadMissing('scopes');

        return $exam->scopes->isEmpty()
            || $exam->scopes->contains(
                fn($scope) => $scope->scope_type === 'class'
                    && (int) $scope->scope_id === (int) $class->id
            );
    }

    private function validateExamForClass(
        Exam $exam,
        ClassModel $class
    ): void {
        if (!$this->examAppliesToClass($exam, $class)) {
            throw new RuntimeException(
                'The selected examination does not apply to this class.'
            );
        }
    }

    private function validateStream(
        ClassModel $class,
        ?int $streamId
    ): void {
        if ($streamId === null) {
            return;
        }

        $validStream = $class->classStreams()
            ->whereKey($streamId)
            ->where('is_active', true)
            ->exists();

        if (!$validStream) {
            throw new RuntimeException(
                'The selected stream does not belong to this class or is inactive.'
            );
        }
    }

    /*
    |--------------------------------------------------------------------------
    | Class summaries
    |--------------------------------------------------------------------------
    */

    /**
     * @param array<string, mixed> $filters
     * @return array<int, array<string, mixed>>
     */
    public function classSummaries(array $filters = []): array
    {
        $academicYearId = !empty($filters['academic_year_id'])
            ? (int) $filters['academic_year_id']
            : null;

        $classes = ClassModel::query()
            ->with([
                'classStreams.stream:id,name',
                'curriculum:id,name,code',
            ])
            ->withCount([
                'classStreams as streams_count' => fn($query) => $query
                    ->where('is_active', true),

                'enrolments as students_count',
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

        $classIds = $classes->modelKeys();

        // Exams are associated with classes through exam_scopes.
        // General exams have no scope records and apply to all classes.
        $examQuery = Exam::query()
            ->where(function ($query) use ($classIds): void {
                $query->whereDoesntHave('scopes')
                    ->orWhereHas('scopes', function ($scopeQuery) use ($classIds): void {
                        $scopeQuery
                            ->where('scope_type', 'class')
                            ->whereIn('scope_id', $classIds);
                    });
            });

        if ($academicYearId !== null) {
            $examQuery->where(
                'academic_year_id',
                $academicYearId
            );
        }

        $exams = $examQuery
            ->with('scopes')
            ->orderByDesc('id')
            ->get([
                'id',
                'academic_year_id',
                'name',
                'status',
            ]);

        $latestExams = [];

        foreach ($classes as $class) {
            $latestExam = $exams->first(
                fn($exam) => $exam->scopes->isEmpty()
                    || $exam->scopes->contains(
                        fn($scope) => $scope->scope_type === 'class'
                            && (int) $scope->scope_id === (int) $class->id
                    )
            );

            $latestExams[$class->id] = $latestExam;
        }

        $summaries = $classes
            ->filter(function ($class) use ($latestExams, $academicYearId): bool {
                return $academicYearId === null
                    || $latestExams[$class->id] !== null;
            })
            ->map(function ($class) use ($latestExams): array {
                return [
                    'id' => $class->id,
                    'name' => $class->name,

                    'curriculum' => $class->curriculum?->only([
                        'id',
                        'name',
                        'code',
                    ]),

                    'streams_count' => $class->streams_count,

                    // The enrolment foreign key is class_stream_id.
                    // Therefore the option ID must be class_streams.id.
                    'streams' => $class->classStreams
                        ->map(fn($classStream) => [
                            'id' => $classStream->id,
                            'stream_id' => $classStream->stream?->id,
                            'name' => $classStream->stream?->name,
                            'capacity' => $classStream->capacity,
                            'is_active' => $classStream->is_active,
                        ])
                        ->values(),

                    'students_count' => $class->students_count,

                    'latest_exam' => isset($latestExams[$class->id])
                        ? [
                            'id' => $latestExams[$class->id]->id,
                            'name' => $latestExams[$class->id]->name,
                            'status' => $latestExams[$class->id]->status,
                        ]
                        : null,
                ];
            });

        $sort = (string) ($filters['sort'] ?? 'name');
        $direction = strtolower((string) ($filters['dir'] ?? 'asc'));

        $allowedSorts = [
            'name',
            'students_count',
            'streams_count',
            'latest_exam',
        ];

        if (!in_array($sort, $allowedSorts, true)) {
            $sort = 'name';
        }

        if (!in_array($direction, ['asc', 'desc'], true)) {
            $direction = 'asc';
        }

        $summaries = $summaries->sort(
            function ($a, $b) use ($sort, $direction): int {
                $first = match ($sort) {
                    'students_count' => $a['students_count'],
                    'streams_count' => $a['streams_count'],
                    'latest_exam' => $a['latest_exam']['id'] ?? 0,
                    default => $a['name'],
                };

                $second = match ($sort) {
                    'students_count' => $b['students_count'],
                    'streams_count' => $b['streams_count'],
                    'latest_exam' => $b['latest_exam']['id'] ?? 0,
                    default => $b['name'],
                };

                $result = is_string($first)
                    ? strcasecmp($first, (string) $second)
                    : ($first <=> $second);

                return $direction === 'desc' ? -$result : $result;
            }
        );

        return $summaries->values()->all();
    }

    /*
    |--------------------------------------------------------------------------
    | Individual student report card data
    |--------------------------------------------------------------------------
    */

    /**
     * @return array<string, mixed>
     */
    public function studentReportData(
        Student $student,
        int $examId
    ): array {
        $exam = Exam::query()
            ->with([
                'academicYear:id,name,code',
                'scopes',
            ])
            ->findOrFail($examId);

        // Resolve the student's class enrolment. Exams no longer have class_id.
        $enrolments = StudentClassEnrolment::query()
            ->where('student_id', $student->id)
            ->orderByDesc('id')
            ->get([
                'id',
                'student_id',
                'class_id',
            ]);

        if ($enrolments->isEmpty()) {
            throw new RuntimeException(
                'The student does not have a class enrolment.'
            );
        }

        if (!$exam->appliesTo($student)) {
            throw new RuntimeException(
                'The selected examination does not apply to this student.'
            );
        }

        // If the exam has class scopes, select the matching enrolment.
        $classScopeIds = $exam->scopes
            ->where('scope_type', 'class')
            ->pluck('scope_id')
            ->map(fn($id) => (int) $id)
            ->all();

        $enrolment = $classScopeIds !== []
            ? $enrolments->first(
                fn($item) => in_array(
                    (int) $item->class_id,
                    $classScopeIds,
                    true
                )
            )
            : $enrolments->first();

        if (!$enrolment) {
            throw new RuntimeException(
                'The student is not enrolled in a class covered by this examination.'
            );
        }

        $class = ClassModel::query()
            ->with('curriculum:id,name,code')
            ->findOrFail($enrolment->class_id);

        $student->loadMissing('user');

        $mark = ExamMark::query()
            ->where('exam_id', $exam->id)
            ->where('student_id', $student->id)
            ->with([
                'student:id,user_id,admission_number',
                'student.user:id,first_name,middle_name,last_name,name',
                'items.markable',
            ])
            ->first();

        if (!$mark) {
            throw new RuntimeException(
                'No marks found for this student in the selected exam.'
            );
        }

        $subjectRows = $this->subjectRows($mark);

        $classRank = $this->rankForStudent(
            (int) $student->id,
            (int) $exam->id,
            (int) $class->id
        );

        return [
            'student' => [
                'id' => $student->id,
                'name' => $student->user?->name,
                'admission_number' => $student->admission_number,
            ],

            'exam' => [
                'id' => $exam->id,
                'name' => $exam->name,
                'code' => $exam->code,
                'academic_year' => $exam->academicYear?->name,
            ],

            'class' => [
                'id' => $class->id,
                'name' => $class->name,
            ],

            'subjects' => $subjectRows,

            'totals' => [
                'total_score' => $mark->total_score !== null
                    ? (float) $mark->total_score
                    : null,

                'maximum_score' => $mark->maximum_score !== null
                    ? (float) $mark->maximum_score
                    : null,

                'percentage' => $mark->percentage !== null
                    ? (float) $mark->percentage
                    : null,

                'grade' => $mark->grade,
                'grade_label' => $mark->grade_label,
                'classification' => $mark->classification,
                'remarks' => $mark->remarks,
            ],

            'class_rank' => $classRank['position'],
            'class_size' => $classRank['total'],
        ];
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    private function subjectRows(ExamMark $mark): array
    {
        return $mark->items
            ->filter(fn($item) => $item->markable_type === 'subject')
            ->map(fn($item) => [
                'subject_id' => $item->markable_id,

                'subject_name' => $item->markable?->name
                    ?? 'Subject ' . $item->markable_id,

                'subject_code' => $item->markable?->code,

                'score' => $item->score !== null
                    ? (float) $item->score
                    : null,

                'maximum_score' => $item->maximum_score !== null
                    ? (float) $item->maximum_score
                    : null,

                'percentage' => $item->percentage !== null
                    ? (float) $item->percentage
                    : null,

                'grade' => $item->grade,
                'grade_label' => $item->grade_label,
                'remarks' => $item->remarks,
                'teacher_comment' => $item->teacher_comment,
            ])
            ->values()
            ->all();
    }

    /**
     * @return array{position:int|null,total:int}
     */
    private function rankForStudent(
        int $studentId,
        int $examId,
        int $classId
    ): array {
        $studentIds = StudentClassEnrolment::query()
            ->where('class_id', $classId)
            ->pluck('student_id')
            ->unique();

        $marks = ExamMark::query()
            ->where('exam_id', $examId)
            ->whereIn('student_id', $studentIds)
            ->orderByRaw('percentage IS NULL ASC')
            ->orderByDesc('percentage')
            ->orderByDesc('total_score')
            ->get([
                'student_id',
                'percentage',
                'total_score',
            ]);

        $total = $marks->count();
        $position = null;
        $lastPercent = null;
        $lastPosition = 0;

        foreach ($marks->values() as $index => $mark) {
            $currentPosition = $index + 1;

            if (
                $lastPercent !== null
                && $mark->percentage !== null
                && (float) $mark->percentage === (float) $lastPercent
            ) {
                $displayPosition = $lastPosition;
            } else {
                $displayPosition = $currentPosition;
                $lastPosition = $currentPosition;
                $lastPercent = $mark->percentage;
            }

            if ((int) $mark->student_id === $studentId) {
                $position = $displayPosition;
                break;
            }
        }

        return [
            'position' => $position,
            'total' => $total,
        ];
    }

    /*
    |--------------------------------------------------------------------------
    | Individual PDF generation
    |--------------------------------------------------------------------------
    */

    public function generateStudentPdf(
        Student $student,
        int $examId
    ): string {
        $ctx = $this->context->resolve();

        $data = $this->studentReportData($student, $examId);

        $institution = $ctx['data']['platform_name']
            ?? $ctx['data']['contacts']['name']
            ?? config('app.name', 'Institution');

        $logoUrl = $this->resolveLogo(
            $ctx['data']['images']['logo'] ?? null
        );

        $payload = [
            ...$data,
            'institution_name' => $institution,
            'logo_url' => $logoUrl,
            'generated_at' => now()->toIso8601String(),
        ];

        $filename = sprintf(
            'report-card-%s-%s-%s.pdf',
            Str::slug($data['student']['admission_number'] ?? 'student'),
            Str::slug($data['exam']['code'] ?? 'exam'),
            now()->format('YmdHis'),
        );

        $disk = Storage::disk('local');

        $disk->makeDirectory('report-cards');

        $relativePath = 'report-cards/' . $filename;
        $absolutePath = $disk->path($relativePath);

        Pdf::view('pdf.tenant.report-card', $payload)
            ->driver('cloudflare')
            ->format('a4')
            ->orientation('portrait')
            ->margins(0, 0, 0, 0)
            ->footerView('pdf.tenant.report-card-footer')
            ->save($absolutePath);

        if (
            !$disk->exists($relativePath)
            || $disk->size($relativePath) === 0
        ) {
            $disk->delete($relativePath);

            throw new RuntimeException(
                "Failed to generate report card PDF: {$absolutePath}"
            );
        }

        return $absolutePath;
    }

    /*
    |--------------------------------------------------------------------------
    | Bulk report card ZIP generation
    |--------------------------------------------------------------------------
    */

    /**
     * @return array{batch:string,filename:string,path:string,count:int}
     */
    public function generateBulkZip(
        ClassModel $class,
        int $examId,
        ?int $streamId = null,
        ?int $pathwayId = null,
    ): array {
        $exam = Exam::query()
            ->with('scopes')
            ->findOrFail($examId);

        $this->validateExamForClass($exam, $class);
        $this->validateStream($class, $streamId);

        $studentIds = StudentClassEnrolment::query()
            ->where('class_id', $class->id)
            ->when(
                $streamId,
                fn($query, $id) => $query->where('class_stream_id', $id)
            )
            ->when(
                $pathwayId,
                fn($query, $id) => $query->where('pathway_id', $id)
            )
            ->pluck('student_id')
            ->unique()
            ->values();

        if ($studentIds->isEmpty()) {
            throw new RuntimeException(
                'No students found for the selected scope.'
            );
        }

        $markedStudentIds = ExamMark::query()
            ->where('exam_id', $examId)
            ->whereIn('student_id', $studentIds)
            ->pluck('student_id')
            ->unique()
            ->values();

        if ($markedStudentIds->isEmpty()) {
            throw new RuntimeException(
                'No students have marks for the selected examination.'
            );
        }

        $students = Student::query()
            ->whereIn('id', $markedStudentIds)
            ->with('user:id,first_name,middle_name,last_name,name')
            ->get();

        $batch = Str::uuid()->toString();

        $disk = Storage::disk('local');
        $tmpDir = "report-cards/batch-{$batch}";

        $disk->makeDirectory($tmpDir);

        $count = 0;

        try {
            foreach ($students as $student) {
                try {
                    $pdfPath = $this->generateStudentPdf(
                        $student,
                        $examId
                    );

                    $basename = basename($pdfPath);

                    $disk->copy(
                        'report-cards/' . $basename,
                        "{$tmpDir}/{$basename}"
                    );

                    $disk->delete('report-cards/' . $basename);

                    $count++;
                } catch (\Throwable $exception) {
                    Log::warning('Report card generation failed.', [
                        'student_id' => $student->id,
                        'exam_id' => $examId,
                        'class_id' => $class->id,
                        'error' => $exception->getMessage(),
                    ]);
                }
            }

            if ($count === 0) {
                throw new RuntimeException(
                    'No report cards could be generated.'
                );
            }

            $scope = $streamId
                ? 'stream-' . $streamId
                : ($pathwayId ? 'pathway-' . $pathwayId : 'all');

            $zipName = sprintf(
                'report-cards-%s-%s-%s.zip',
                Str::slug($class->name),
                $scope,
                now()->format('YmdHis'),
            );

            $zipRelative = "report-cards/{$zipName}";
            $zipAbsolute = $disk->path($zipRelative);

            $zip = new \ZipArchive();

            if (
                $zip->open(
                    $zipAbsolute,
                    \ZipArchive::CREATE | \ZipArchive::OVERWRITE
                ) !== true
            ) {
                throw new RuntimeException(
                    'Unable to create ZIP archive.'
                );
            }

            foreach ($disk->files($tmpDir) as $file) {
                $zip->addFile(
                    $disk->path($file),
                    basename($file)
                );
            }

            $zip->close();

            if (
                !$disk->exists($zipRelative)
                || $disk->size($zipRelative) === 0
            ) {
                throw new RuntimeException(
                    'The generated ZIP archive is empty.'
                );
            }

            return [
                'batch' => $batch,
                'filename' => $zipName,
                'path' => $zipAbsolute,
                'count' => $count,
            ];
        } finally {
            $disk->deleteDirectory($tmpDir);
        }
    }

    /*
    |--------------------------------------------------------------------------
    | Logo helper
    |--------------------------------------------------------------------------
    */

    private function resolveLogo(?string $logoPath): ?string
    {
        if (blank($logoPath)) {
            return null;
        }

        if (Str::startsWith($logoPath, 'data:image/')) {
            return $logoPath;
        }

        $path = parse_url($logoPath, PHP_URL_PATH) ?: $logoPath;
        $path = ltrim($path, '/');

        if (Str::startsWith($path, 'storage/')) {
            $path = Str::after($path, 'storage/');
        }

        foreach (['public', 'local'] as $diskName) {
            $disk = Storage::disk($diskName);

            if (!$disk->exists($path)) {
                continue;
            }

            $contents = $disk->get($path);
            $mime = (new \finfo(FILEINFO_MIME_TYPE))->buffer($contents) ?: null;

            if (!$mime || !Str::startsWith($mime, 'image/')) {
                return null;
            }

            return sprintf(
                'data:%s;base64,%s',
                $mime,
                base64_encode($contents)
            );
        }

        if (Str::startsWith($logoPath, 'https://')) {
            return $logoPath;
        }

        return null;
    }
}