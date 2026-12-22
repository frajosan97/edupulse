<?php

declare(strict_types=1);

namespace App\Services\Tenant;

use App\Enums\InstitutionType;
use App\Models\ClassModel;
use App\Models\Exam;
use App\Models\ExamMark;
use App\Models\StudentClassEnrolment;
use App\Models\Subject;
use App\Services\ActiveContextService;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use RuntimeException;
use Spatie\LaravelPdf\Facades\Pdf;

class MeritListService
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

    private function examForClass(
        ClassModel $class,
        int $examId,
        ?int $academicYearId = null,
    ): Exam {
        $exam = Exam::query()
            ->with([
                'academicYear:id,name,code',
                'scopes',
            ])
            ->findOrFail($examId);

        if (
            $academicYearId !== null
            && (int) $exam->academic_year_id !== $academicYearId
        ) {
            throw new RuntimeException(
                'The examination does not belong to the selected academic year.'
            );
        }

        $appliesToClass = $exam->scopes->isEmpty()
            || $exam->scopes->contains(
                fn($scope) => $scope->scope_type === 'class'
                    && (int) $scope->scope_id === (int) $class->id
            );

        if (!$appliesToClass) {
            throw new RuntimeException(
                'The selected examination does not apply to this class.'
            );
        }

        return $exam;
    }

    private function resolveExam(
        ClassModel $class,
        ?int $examId,
        ?int $academicYearId = null,
    ): ?Exam {
        if ($examId !== null) {
            return $this->examForClass(
                $class,
                $examId,
                $academicYearId
            );
        }

        return Exam::query()
            ->forClass((int) $class->id)
            ->when(
                $academicYearId,
                fn($query) => $query->where(
                    'academic_year_id',
                    $academicYearId
                )
            )
            ->with([
                'academicYear:id,name,code',
                'scopes',
            ])
            ->latest('id')
            ->first();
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
    | Class analysis
    |--------------------------------------------------------------------------
    */

    /**
     * @return array<string, mixed>
     */
    public function analyzeClass(
        ClassModel $class,
        int $examId,
        ?int $streamId = null,
        ?int $pathwayId = null,
    ): array {
        $ctx = $this->context->resolve();

        if (!$this->usesClasses($ctx)) {
            throw new RuntimeException(
                'Merit lists are only available for primary/secondary institutions.'
            );
        }

        $exam = $this->examForClass($class, $examId);

        $this->validateStream($class, $streamId);

        $studentIds = $this->studentIdsFor(
            (int) $class->id,
            $streamId,
            $pathwayId,
        );

        if ($studentIds->isEmpty()) {
            return $this->emptyAnalysis();
        }

        $marks = ExamMark::query()
            ->where('exam_id', $exam->id)
            ->whereIn('student_id', $studentIds)
            ->with([
                'student:id,user_id,admission_number',
                'student.user:id,first_name,middle_name,last_name,name',
                'items',
            ])
            ->get();

        if ($marks->isEmpty()) {
            return $this->emptyAnalysis();
        }

        $meritList = $this->buildMeritList($marks);

        // All subject items are retained so distributions include every student.
        $subjectItems = $marks
            ->flatMap(fn($mark) => $mark->items)
            ->filter(fn($item) => $item->markable_type === 'subject')
            ->values();

        $subjectIds = $subjectItems
            ->pluck('markable_id')
            ->filter()
            ->unique()
            ->values();

        $subjectModels = Subject::query()
            ->whereIn('id', $subjectIds)
            ->get()
            ->keyBy('id');

        $overallGrades = $marks
            ->pluck('grade')
            ->filter()
            ->countBy()
            ->all();

        // Grade distribution by subject.
        $bySubject = [];

        foreach ($subjectItems as $item) {
            $subject = $subjectModels->get($item->markable_id);

            $subjectKey = $subject?->code
                ?? 'S' . $item->markable_id;

            $bySubject[$subjectKey] ??= [];

            if ($item->grade) {
                $bySubject[$subjectKey][$item->grade] =
                    ($bySubject[$subjectKey][$item->grade] ?? 0) + 1;
            }
        }

        // Grade distribution by stream.
        $byStream = [];
        $streamByStudent = $this->streamMapFor((int) $class->id);

        if ($streamId === null) {
            foreach ($marks as $mark) {
                $streamName = $streamByStudent[$mark->student_id]
                    ?? 'Unassigned';

                $byStream[$streamName] ??= [];

                if ($mark->grade) {
                    $byStream[$streamName][$mark->grade] =
                        ($byStream[$streamName][$mark->grade] ?? 0) + 1;
                }
            }
        }

        // Subject averages.
        $subjectBucket = [];

        foreach ($subjectItems as $item) {
            $subject = $subjectModels->get($item->markable_id);

            $key = $subject?->code ?? 'S' . $item->markable_id;

            $subjectBucket[$key]['name'] = $subject?->name
                ?? 'Subject ' . $item->markable_id;

            $subjectBucket[$key]['values'][] = $item->percentage !== null
                ? (float) $item->percentage
                : null;
        }

        $subjectAverages = [];

        foreach ($subjectBucket as $key => $bucket) {
            $values = array_filter(
                $bucket['values'],
                fn($value) => $value !== null
            );

            $subjectAverages[$key] = [
                'name' => $bucket['name'],
                'mean' => count($values) > 0
                    ? round(array_sum($values) / count($values), 2)
                    : null,
                'count' => count($values),
            ];
        }

        uasort(
            $subjectAverages,
            fn($a, $b) => ($b['mean'] ?? 0) <=> ($a['mean'] ?? 0)
        );

        // Stream averages.
        $streamAverages = [];

        if ($streamId === null && !empty($byStream)) {
            foreach (array_keys($byStream) as $streamName) {
                $streamMarks = $marks->filter(
                    fn($mark) => (
                        $streamByStudent[$mark->student_id] ?? 'Unassigned'
                    ) === $streamName
                );

                $percentages = $streamMarks
                    ->pluck('percentage')
                    ->filter(fn($value) => $value !== null);

                $streamAverages[$streamName] = [
                    'mean' => $percentages->isEmpty()
                        ? null
                        : round($percentages->avg(), 2),
                    'count' => $streamMarks->count(),
                ];
            }

            uasort(
                $streamAverages,
                fn($a, $b) => ($b['mean'] ?? 0) <=> ($a['mean'] ?? 0)
            );
        }

        $percentages = $marks
            ->pluck('percentage')
            ->filter(fn($value) => $value !== null);

        $summary = [
            'students' => $marks->count(),

            'mean' => $percentages->isEmpty()
                ? null
                : round($percentages->avg(), 2),

            'highest' => $percentages->isEmpty()
                ? null
                : round($percentages->max(), 2),

            'lowest' => $percentages->isEmpty()
                ? null
                : round($percentages->min(), 2),

            'pass_rate' => $this->passRate($marks),
        ];

        return [
            'overview' => [
                'exam' => [
                    'id' => $exam->id,
                    'name' => $exam->name,
                    'code' => $exam->code,
                    'academic_year' => $exam->academicYear?->name,
                ],
                'subject_averages' => $subjectAverages,
                'stream_averages' => $streamAverages,
                'summary' => $summary,
            ],

            'merit_list' => $meritList,

            'grade_distribution' => [
                'overall' => $overallGrades,
                'by_subject' => $bySubject,
                'by_stream' => $byStream,
            ],

            'summary' => $summary,
        ];
    }

    /*
    |--------------------------------------------------------------------------
    | Merit list rows
    |--------------------------------------------------------------------------
    */

    /**
     * @return array<int, array<string, mixed>>
     */
    public function meritListRows(
        ClassModel $class,
        ?int $examId = null,
        ?int $streamId = null,
        ?int $pathwayId = null,
        ?int $academicYearId = null,
    ): array {
        $exam = $this->resolveExam(
            $class,
            $examId,
            $academicYearId
        );

        if (!$exam) {
            return [];
        }

        $this->validateStream($class, $streamId);

        $studentIds = $this->studentIdsFor(
            (int) $class->id,
            $streamId,
            $pathwayId
        );

        if ($studentIds->isEmpty()) {
            return [];
        }

        $marks = ExamMark::query()
            ->where('exam_id', $exam->id)
            ->whereIn('student_id', $studentIds)
            ->with([
                'student:id,user_id,admission_number',
                'student.user:id,first_name,middle_name,last_name,name',
            ])
            ->get();

        $streamByStudent = $this->streamMapFor((int) $class->id);
        $pathwayByStudent = $this->pathwayMapFor((int) $class->id);

        $ranked = $this->buildMeritList($marks);

        return array_map(
            function (array $row) use ($streamByStudent, $pathwayByStudent): array {
                $studentId = $row['student_id'];

                $row['stream'] = $streamByStudent[$studentId] ?? null;
                $row['pathway'] = $pathwayByStudent[$studentId] ?? null;

                return $row;
            },
            $ranked
        );
    }

    /*
    |--------------------------------------------------------------------------
    | Class merit list PDF
    |--------------------------------------------------------------------------
    */

    public function generateClassPdf(
        ClassModel $class,
        ?int $examId = null,
        ?int $streamId = null,
        ?int $pathwayId = null,
        ?int $academicYearId = null,
    ): string {
        $ctx = $this->context->resolve();

        $exam = $this->resolveExam(
            $class,
            $examId,
            $academicYearId
        );

        if (!$exam) {
            throw new RuntimeException(
                'No examination found for this class.'
            );
        }

        $this->validateStream($class, $streamId);

        $rows = $this->meritListRows(
            $class,
            (int) $exam->id,
            $streamId,
            $pathwayId,
            $academicYearId
        );

        $institution = $ctx['data']['platform_name']
            ?? $ctx['data']['contacts']['name']
            ?? config('app.name', 'Institution');

        $logoUrl = $this->resolveLogo(
            $ctx['data']['images']['logo'] ?? null
        );

        $percentages = collect($rows)
            ->pluck('percentage')
            ->filter(fn($value) => $value !== null);

        $payload = [
            'class' => [
                'name' => $class->name,
            ],

            'exam' => [
                'name' => $exam->name,
                'code' => $exam->code,
                'academic_year' => $exam->academicYear?->name,
            ],

            'ranking' => $rows,

            'summary' => [
                'count' => count($rows),

                'mean' => $percentages->isEmpty()
                    ? null
                    : round($percentages->avg(), 2),

                'highest' => $percentages->isEmpty()
                    ? null
                    : round($percentages->max(), 2),

                'lowest' => $percentages->isEmpty()
                    ? null
                    : round($percentages->min(), 2),
            ],

            'institution_name' => $institution,
            'logo_url' => $logoUrl,
            'generated_at' => now()->toIso8601String(),
        ];

        $filename = sprintf(
            'merit-list-%s-%s.pdf',
            Str::slug($class->name),
            now()->format('YmdHis'),
        );

        $disk = Storage::disk('local');

        $disk->makeDirectory('merit-lists');

        $relativePath = 'merit-lists/' . $filename;
        $absolutePath = $disk->path($relativePath);

        Pdf::view('pdf.tenant.merit-list', $payload)
            ->driver('cloudflare')
            ->format('a4')
            ->orientation('portrait')
            ->margins(0, 0, 0, 0)
            ->footerView('pdf.tenant.merit-list-footer')
            ->save($absolutePath);

        if (
            !$disk->exists($relativePath)
            || $disk->size($relativePath) === 0
        ) {
            $disk->delete($relativePath);

            throw new RuntimeException(
                "Failed to generate merit list PDF: {$absolutePath}"
            );
        }

        return $absolutePath;
    }

    /*
    |--------------------------------------------------------------------------
    | Student ID resolution
    |--------------------------------------------------------------------------
    */

    /**
     * @return Collection<int, int>
     */
    private function studentIdsFor(
        int $classId,
        ?int $streamId = null,
        ?int $pathwayId = null,
    ): Collection {
        return StudentClassEnrolment::query()
            ->where('class_id', $classId)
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
    }

    /*
    |--------------------------------------------------------------------------
    | Stream mapping
    |--------------------------------------------------------------------------
    */

    /**
     * @return array<int, string>
     */
    private function streamMapFor(int $classId): array
    {
        return StudentClassEnrolment::query()
            ->where('class_id', $classId)
            ->with([
                'classStream.stream:id,name',
            ])
            ->get([
                'id',
                'student_id',
                'class_stream_id',
            ])
            ->mapWithKeys(fn($enrolment) => [
                $enrolment->student_id => $enrolment->classStream?->stream?->name,
            ])
            ->filter(fn($name) => $name !== null)
            ->all();
    }

    /*
    |--------------------------------------------------------------------------
    | Pathway mapping
    |--------------------------------------------------------------------------
    */

    /**
     * @return array<int, string>
     */
    private function pathwayMapFor(int $classId): array
    {
        return StudentClassEnrolment::query()
            ->where('class_id', $classId)
            ->with('pathway:id,name')
            ->get([
                'id',
                'student_id',
                'pathway_id',
            ])
            ->mapWithKeys(fn($enrolment) => [
                $enrolment->student_id => $enrolment->pathway?->name,
            ])
            ->filter(fn($name) => $name !== null)
            ->all();
    }

    /*
    |--------------------------------------------------------------------------
    | Ranking
    |--------------------------------------------------------------------------
    */

    /**
     * @param Collection<int, ExamMark> $marks
     * @return array<int, array<string, mixed>>
     */
    private function buildMeritList(Collection $marks): array
    {
        $sorted = $marks->sort(function (ExamMark $a, ExamMark $b): int {
            $percentageComparison = ($b->percentage ?? -1)
                <=> ($a->percentage ?? -1);

            if ($percentageComparison !== 0) {
                return $percentageComparison;
            }

            $scoreComparison = ($b->total_score ?? -1)
                <=> ($a->total_score ?? -1);

            if ($scoreComparison !== 0) {
                return $scoreComparison;
            }

            return strcmp(
                $a->student?->admission_number ?? '',
                $b->student?->admission_number ?? ''
            );
        })->values();

        $rows = [];
        $position = 0;
        $lastPercent = null;
        $lastPosition = 0;

        foreach ($sorted as $mark) {
            $position++;

            if (
                $lastPercent !== null
                && $mark->percentage !== null
                && (float) $mark->percentage === (float) $lastPercent
            ) {
                $displayPosition = $lastPosition;
            } else {
                $displayPosition = $position;
                $lastPosition = $position;
                $lastPercent = $mark->percentage;
            }

            $rows[] = [
                'position' => $displayPosition,
                'student_id' => $mark->student_id,
                'admission_number' => $mark->student?->admission_number,
                'name' => $mark->student?->user?->name,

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
            ];
        }

        return $rows;
    }

    /*
    |--------------------------------------------------------------------------
    | Pass rate
    |--------------------------------------------------------------------------
    */

    /**
     * @param Collection<int, ExamMark> $marks
     */
    private function passRate(Collection $marks): ?float
    {
        $total = $marks->count();

        if ($total === 0) {
            return null;
        }

        $passed = $marks->filter(
            fn($mark) => $mark->percentage !== null
                && $mark->percentage >= 40
        )->count();

        return round(($passed / $total) * 100, 2);
    }

    /*
    |--------------------------------------------------------------------------
    | Empty analysis
    |--------------------------------------------------------------------------
    */

    private function emptyAnalysis(): array
    {
        return [
            'overview' => null,
            'merit_list' => [],
            'grade_distribution' => [
                'overall' => [],
                'by_subject' => [],
                'by_stream' => [],
            ],
            'summary' => null,
        ];
    }

    /*
    |--------------------------------------------------------------------------
    | Logo resolution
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

    /*
    |--------------------------------------------------------------------------
    | Institution type
    |--------------------------------------------------------------------------
    */

    private function usesClasses(array $ctx): bool
    {
        $type = $ctx['data']['institution_type'] ?? null;

        if (!$type) {
            return false;
        }

        try {
            return InstitutionType::from($type)->usesClasses();
        } catch (\Throwable) {
            return false;
        }
    }
}