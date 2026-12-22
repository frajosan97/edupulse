<?php

declare(strict_types=1);

namespace App\Services\Tenant;

use App\Enums\InstitutionType;
use App\Models\ExamMark;
use App\Models\GradingSystem;
use App\Models\Student;
use App\Models\Unit;
use App\Services\ActiveContextService;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use RuntimeException;
use setasign\Fpdi\Fpdi;
use Spatie\LaravelPdf\Facades\Pdf;

class TranscriptService
{
    public function __construct(
        private readonly ActiveContextService $context,
    ) {
    }

    /**
     * Build all transcript data for a student.
     *
     * @return array<string, mixed>
     */
    public function build(
        Student $student,
        ?int $academicYearId = null
    ): array {
        $ctx = $this->context->resolve();

        if ($this->usesClasses($ctx)) {
            throw new RuntimeException(
                'Transcripts are only available for college/university institutions. '
                . 'Primary/secondary institutions should use report cards instead.'
            );
        }

        $student->loadMissing(
            'user:id,first_name,middle_name,last_name,name'
        );

        /*
        |--------------------------------------------------------------------------
        | Programme and enrolment information
        |--------------------------------------------------------------------------
        */

        $programmeEnrolment = $student->programmeEnrolments()
            ->with([
                'programme:id,name,code,department_id',
                'programme.department:id,name,school_id,faculty_id',
            ])
            ->orderByDesc('id')
            ->first();

        $programme = $programmeEnrolment?->programme;
        $department = $programme?->department;

        $courseName = $programme?->name;
        $departmentName = $department?->name;

        $schoolName = null;

        if ($department) {
            if (
                method_exists($department, 'school')
                && $department->school
            ) {
                $schoolName = $department->school->name;
            } elseif (
                method_exists($department, 'faculty')
                && $department->faculty
            ) {
                $schoolName = $department->faculty->name;
            }
        }

        /*
        |--------------------------------------------------------------------------
        | Academic year and examination marks
        |--------------------------------------------------------------------------
        */

        $baseMarks = ExamMark::query()
            ->where('student_id', $student->id)
            ->whereHas('exam', function ($query) {
                $query->whereNotNull('academic_year_id');
            });

        $firstMark = (clone $baseMarks)
            ->when(
                $academicYearId !== null,
                fn($query) => $query->whereHas(
                    'exam',
                    fn($exam) => $exam->where(
                        'academic_year_id',
                        $academicYearId
                    )
                )
            )
            ->with('exam.academicYear:id,name,code')
            ->orderByDesc('exam_id')
            ->first();

        $academicYear = $firstMark?->exam?->academicYear;

        $targetAcademicYearId = $academicYearId
            ?? $academicYear?->id;

        $marks = (clone $baseMarks)
            ->when(
                $targetAcademicYearId !== null,
                fn($query) => $query->whereHas(
                    'exam',
                    fn($exam) => $exam->where(
                        'academic_year_id',
                        $targetAcademicYearId
                    )
                )
            )
            ->with('items')
            ->orderBy('id')
            ->get();

        /*
        |--------------------------------------------------------------------------
        | Load units in one query
        |--------------------------------------------------------------------------
        */

        $unitItems = $marks
            ->flatMap(fn($mark) => $mark->items)
            ->filter(
                fn($item) => $item->markable_type === 'unit'
            )
            ->unique('markable_id')
            ->values();

        $unitIds = $unitItems
            ->pluck('markable_id')
            ->filter()
            ->unique()
            ->values();

        $unitModels = Unit::query()
            ->whereIn('id', $unitIds)
            ->get()
            ->keyBy('id');

        $units = $unitItems
            ->map(function ($item) use ($unitModels) {
                $unit = $unitModels->get($item->markable_id);

                return [
                    'code' => $unit?->code,
                    'name' => $unit?->name,

                    'credit_hours' => $this->creditHours($unit),

                    'grade' => $item->grade,
                    'grade_label' => $item->grade_label,

                    'percentage' => $item->percentage !== null
                        ? (float) $item->percentage
                        : null,

                    'score' => $item->score !== null
                        ? (float) $item->score
                        : null,

                    'maximum_score' => $item->maximum_score !== null
                        ? (float) $item->maximum_score
                        : null,
                ];
            })
            ->values()
            ->all();

        /*
        |--------------------------------------------------------------------------
        | Year of study
        |--------------------------------------------------------------------------
        */

        $yearOfStudy = ExamMark::query()
            ->where('student_id', $student->id)
            ->whereNotNull('percentage')
            ->whereHas('exam', function ($query) {
                $query->whereNotNull('academic_year_id');
            })
            ->with('exam:id,academic_year_id')
            ->get(['id', 'exam_id'])
            ->pluck('exam.academic_year_id')
            ->filter()
            ->unique()
            ->count();

        /*
        |--------------------------------------------------------------------------
        | Overall performance
        |--------------------------------------------------------------------------
        */

        $percentageValues = collect($units)
            ->pluck('percentage')
            ->filter(fn($value) => $value !== null)
            ->map(fn($value) => (float) $value);

        $percentage = $percentageValues->isEmpty()
            ? null
            : round($percentageValues->avg(), 2);

        $system = GradingSystem::getDefault();

        $classification = null;
        $overallGrade = null;

        if ($system && $percentage !== null) {
            $classification = $system
                ->classificationForValue($percentage)?->name;

            $overallGrade = $system
                ->gradeForScore($percentage)?->grade;
        }

        /*
        |--------------------------------------------------------------------------
        | Recommendation
        |--------------------------------------------------------------------------
        */

        $hasResults = count($units) > 0;

        $hasFail = collect($units)->contains(
            fn($unit) => in_array(
                strtoupper((string) $unit['grade']),
                ['E', 'F'],
                true
            )
        );

        $recommendation = match (true) {
            !$hasResults => 'NO RESULTS RECORDED',

            $hasFail => 'RETAKE FAILED UNITS',

            default => 'PASS, PROCEED TO NEXT YEAR OF STUDY',
        };

        /*
        |--------------------------------------------------------------------------
        | Transcript reference
        |--------------------------------------------------------------------------
        */

        $transcriptNumber = sprintf(
            'TR-%06d-%04d',
            $student->id,
            $targetAcademicYearId ?? 0
        );

        /*
        |--------------------------------------------------------------------------
        | Institution information
        |--------------------------------------------------------------------------
        */

        $institution = $ctx['data']['platform_name']
            ?? $ctx['data']['contacts']['name']
            ?? config('app.name', 'Institution');

        $logoUrl = $this->resolveLogo(
            $ctx['data']['images']['logo'] ?? null
        );

        /*
        |--------------------------------------------------------------------------
        | Grading legend
        |--------------------------------------------------------------------------
        */

        $legend = $this->buildLegend($system);
        $passMark = $this->passMark($system);

        /*
        |--------------------------------------------------------------------------
        | Final transcript data
        |--------------------------------------------------------------------------
        */

        return [
            'transcript_number' => $transcriptNumber,
            'institution_name' => $institution,
            'logo_url' => $logoUrl,
            'student' => [
                'id' => $student->id,
                'name' => $student->user?->name,
                'registration_number' => $student->admission_number,
                'date_of_admission' => $student->admission_date
                    ? Carbon::parse(
                        $student->admission_date
                    )->format('F Y')
                    : null,
            ],
            'program' => [
                'course' => $courseName,
                'school' => $schoolName,
                'department' => $departmentName,
                'year_of_study' => $yearOfStudy ?: 1,
                'academic_year' => $academicYear?->name,
                'academic_year_code' => $academicYear?->code,
            ],
            'units' => $units,
            'summary' => [
                'percentage' => $percentage,
                'grade' => $overallGrade,
                'classification' => $classification,
                'total_credits' => collect($units)->sum('credit_hours'),
            ],
            'recommendation' => $recommendation,
            'legend' => $legend,
            'pass_mark' => $passMark,
            'signatures' => [
                'dean' => [
                    'title' => $schoolName
                        ? "Dean, School of {$schoolName}"
                        : (
                            $departmentName
                            ? "Dean, Department of {$departmentName}"
                            : 'Dean, School of Studies'
                        ),
                    'name' => null,
                    'date' => null,
                ],

                'registrar' => [
                    'title' => 'Registrar, Academic Student Affairs',
                    'name' => null,
                    'date' => null,
                ],
            ],

            'generated_at' => now()->toIso8601String(),
        ];
    }

    /*
    |--------------------------------------------------------------------------
    | PDF generation
    |--------------------------------------------------------------------------
    */

    /**
     * Generate the PDF and return its absolute file path.
     */
    public function generatePdf(
        Student $student,
        ?int $academicYearId = null
    ): string {
        $data = $this->build($student, $academicYearId);

        $filename = sprintf(
            'transcript-%s-%s-%s.pdf',

            Str::slug(
                $data['student']['registration_number']
                ?: (string) $student->id
            ),

            Str::slug(
                $data['program']['academic_year_code'] ?: 'year'
            ),

            now()->format('YmdHis')
        );

        $disk = Storage::disk('local');

        $disk->makeDirectory('transcripts');

        $relativePath = 'transcripts/' . $filename;

        $absolutePath = $disk->path($relativePath);

        Pdf::view('pdf.tenant.transcript', $data)
            ->driver('cloudflare')
            ->format('a4')
            ->orientation('portrait')
            ->margins(0, 0, 0, 0)
            ->footerView('pdf.tenant.transcript-footer')
            ->save($absolutePath);

        if (!$disk->exists($relativePath)) {
            throw new RuntimeException(
                "Failed to generate transcript PDF: {$absolutePath}"
            );
        }

        if ($disk->size($relativePath) === 0) {
            $disk->delete($relativePath);

            throw new RuntimeException(
                'The generated transcript PDF is empty.'
            );
        }

        return $absolutePath;
    }

    /**
     * Generate one combined PDF containing a transcript page (or more) per student.
     *
     * Requires `setasign/fpdf` (for FPDF output methods) and `setasign/fpdi`
     * (for importing existing PDFs). Run:
     *
     *     composer require setasign/fpdf setasign/fpdi
     *
     * @param  array<int, int>  $studentIds
     */
    public function generateCombinedPdf(
        array $studentIds,
        ?int $academicYearId = null,
    ): string {
        /** @var Collection<int, Student> $students */
        $students = Student::query()
            ->with('user:id,first_name,middle_name,last_name,name')
            ->whereIn('id', $studentIds)
            ->orderBy('admission_number')
            ->get();

        if ($students->isEmpty()) {
            throw new RuntimeException('No students selected.');
        }

        $perStudentPaths = [];

        try {
            foreach ($students as $student) {
                // Explicit guard: some static analysers / IDE helpers widen the
                // collection item type to stdClass when relations are eager-loaded.
                if (!$student instanceof Student) {
                    throw new RuntimeException(
                        'Expected Student model, got ' . get_debug_type($student)
                    );
                }

                $perStudentPaths[] = $this->generatePdf($student, $academicYearId);
            }

            return $this->mergePdfs($perStudentPaths);
        } finally {
            // Clean up per-student temp files, even on failure.
            foreach ($perStudentPaths as $path) {
                if (is_file($path)) {
                    @unlink($path);
                }
            }
        }
    }

    /**
     * Merge an ordered list of PDF files into a single PDF using FPDI.
     *
     * @param  array<int, string>  $pdfPaths  Absolute paths to source PDFs
     */
    private function mergePdfs(array $pdfPaths): string
    {
        if (empty($pdfPaths)) {
            throw new RuntimeException('No PDFs provided to merge.');
        }

        $disk = Storage::disk('local');
        $disk->makeDirectory('transcripts');

        $filename = 'transcript-combined-' . Str::uuid() . '.pdf';
        $relative = 'transcripts/' . $filename;
        $absolute = $disk->path($relative);

        /*
         * Fpdi extends FPDF once `setasign/fpdf` is installed, so AddPage(),
         * useTemplate(), and Output() are all available here.
         */
        $pdf = new Fpdi();

        // Prevent FPDF from inserting automatic page breaks while importing.
        $pdf->SetAutoPageBreak(false);

        $pagesAdded = 0;

        foreach ($pdfPaths as $path) {
            if (!is_file($path)) {
                throw new RuntimeException("Source PDF not found: {$path}");
            }

            $pages = $pdf->setSourceFile($path);

            for ($i = 1; $i <= $pages; $i++) {
                $tpl = $pdf->importPage($i);
                $size = $pdf->getTemplateSize($tpl);

                // `getTemplateSize()` returns ['width', 'height', 'orientation'].
                // Use the returned orientation; fall back to P/L if missing.
                $orientation = $size['orientation']
                    ?? ($size['width'] > $size['height'] ? 'L' : 'P');

                $pdf->AddPage(
                    $orientation,
                    [$size['width'], $size['height']],
                );

                $pdf->useTemplate($tpl, 0, 0, $size['width'], $size['height']);

                $pagesAdded++;
            }
        }

        if ($pagesAdded === 0) {
            throw new RuntimeException('No pages were imported while merging transcripts.');
        }

        $pdf->Output('F', $absolute);

        if (!is_file($absolute) || filesize($absolute) === 0) {
            @unlink($absolute);
            throw new RuntimeException(
                "Failed to write combined transcript PDF: {$absolute}"
            );
        }

        return $absolute;
    }

    /*
    |--------------------------------------------------------------------------
    | Logo resolution
    |--------------------------------------------------------------------------
    */

    /**
     * Convert a locally stored logo into a Base64 data URI.
     *
     * This avoids external image requests during Cloudflare rendering.
     */
    private function resolveLogo(?string $logoPath): ?string
    {
        if (blank($logoPath)) {
            return null;
        }

        // Already a Base64 image.
        if (Str::startsWith($logoPath, 'data:image/')) {
            return $logoPath;
        }

        $path = parse_url($logoPath, PHP_URL_PATH) ?: $logoPath;

        $path = ltrim($path, '/');

        // Handle public storage URLs.
        if (Str::startsWith($path, 'storage/')) {
            $path = Str::after($path, 'storage/');
        }

        foreach (['public', 'local'] as $diskName) {
            /** @var \Illuminate\Filesystem\FilesystemAdapter $disk */
            $disk = Storage::disk($diskName);

            if (!$disk->exists($path)) {
                continue;
            }

            $contents = $disk->get($path);

            $mime = $disk->mimeType($path);

            if (
                !$mime
                || !Str::startsWith($mime, 'image/')
            ) {
                return null;
            }

            return sprintf(
                'data:%s;base64,%s',
                $mime,
                base64_encode($contents)
            );
        }

        // Remote HTTPS URLs are supported as a fallback.
        if (Str::startsWith($logoPath, 'https://')) {
            return $logoPath;
        }

        return null;
    }

    /*
    |--------------------------------------------------------------------------
    | Grading legend
    |--------------------------------------------------------------------------
    */

    private function buildLegend(?GradingSystem $system): array
    {
        if ($system) {
            $scales = $system->scales()
                ->orderBy('display_order')
                ->orderByDesc('minimum_score')
                ->get();

            if ($scales->isNotEmpty()) {
                return $scales->map(function ($scale) {
                    $min = (int) round(
                        (float) $scale->minimum_score
                    );

                    $max = (int) round(
                        (float) $scale->maximum_score
                    );

                    return [
                        'grade' => (string) $scale->grade,
                        'range' => "{$min}%-{$max}%",
                        'label' => (string) (
                            $scale->grade_label ?: $scale->grade
                        ),
                    ];
                })->values()->all();
            }
        }

        return [
            ['grade' => 'A', 'range' => '70%-100%', 'label' => 'Excellent'],
            ['grade' => 'B', 'range' => '60%-69%', 'label' => 'Good'],
            ['grade' => 'C', 'range' => '50%-59%', 'label' => 'Satisfactory'],
            ['grade' => 'D', 'range' => '40%-49%', 'label' => 'Fair'],
            ['grade' => 'E', 'range' => '0%-39%', 'label' => 'Fail'],
        ];
    }

    /*
    |--------------------------------------------------------------------------
    | Passing mark
    |--------------------------------------------------------------------------
    */

    private function passMark(?GradingSystem $system): int
    {
        if (!$system) {
            return 40;
        }

        $passing = $system->scales()
            ->whereNotIn('grade', ['E', 'F'])
            ->orderBy('minimum_score')
            ->first();

        return $passing
            ? (int) round((float) $passing->minimum_score)
            : 40;
    }

    /*
    |--------------------------------------------------------------------------
    | Institution helpers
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

    /*
    |--------------------------------------------------------------------------
    | Unit helpers
    |--------------------------------------------------------------------------
    */

    private function creditHours(?Model $unit): ?int
    {
        if (
            $unit
            && isset($unit->credit_hours)
            && $unit->credit_hours !== null
        ) {
            return (int) $unit->credit_hours;
        }

        return null;
    }
}