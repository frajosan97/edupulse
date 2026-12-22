<?php

declare(strict_types=1);

namespace App\Services\Tenant;

use App\Enums\InstitutionType;
use App\Models\GradingSystem;
use App\Models\Student;
use App\Services\ActiveContextService;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use RuntimeException;
use setasign\Fpdi\Fpdi;
use Spatie\LaravelPdf\Facades\Pdf;

class CertificateService
{
    public function __construct(
        private readonly ActiveContextService $context,
    ) {
    }

    /**
     * Build certificate data for a student.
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
                'Certificates are only available for college/university institutions.'
            );
        }

        $student->loadMissing('user:id,first_name,middle_name,last_name,name');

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
            if (method_exists($department, 'school') && $department->school) {
                $schoolName = $department->school->name;
            } elseif (method_exists($department, 'faculty') && $department->faculty) {
                $schoolName = $department->faculty->name;
            }
        }

        // Resolve academic year (from marks or explicit param)
        $academicYear = null;

        if ($academicYearId !== null) {
            $academicYear = \App\Models\AcademicYear::find($academicYearId);
        } else {
            // Latest year the student has marks in
            $yearId = \App\Models\ExamMark::query()
                ->where('student_id', $student->id)
                ->whereHas('exam', fn($q) => $q->whereNotNull('academic_year_id'))
                ->with('exam:id,academic_year_id')
                ->orderByDesc('exam_id')
                ->first()?->exam?->academic_year_id;

            if ($yearId) {
                $academicYear = \App\Models\AcademicYear::find($yearId);
            }
        }

        $system = GradingSystem::getDefault();

        $institution = $ctx['data']['platform_name']
            ?? $ctx['data']['contacts']['name']
            ?? config('app.name', 'Institution');

        $logoUrl = $this->resolveLogo($ctx['data']['images']['logo'] ?? null);

        $certificateNumber = sprintf(
            'CERT-%06d-%04d',
            $student->id,
            $academicYear?->id ?? 0
        );

        return [
            'certificate_number' => $certificateNumber,
            'institution_name' => $institution,
            'logo_url' => $logoUrl,
            'student' => [
                'id' => $student->id,
                'name' => $student->user?->name,
                'registration_number' => $student->admission_number,
                'date_of_admission' => $student->admission_date
                    ? Carbon::parse($student->admission_date)->format('F Y')
                    : null,
            ],
            'program' => [
                'course' => $courseName,
                'school' => $schoolName,
                'department' => $departmentName,
                'academic_year' => $academicYear?->name,
                'academic_year_code' => $academicYear?->code,
            ],
            'signatures' => [
                'dean' => [
                    'title' => $schoolName
                        ? "Dean, School of {$schoolName}"
                        : ($departmentName
                            ? "Dean, Department of {$departmentName}"
                            : 'Dean, School of Studies'),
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

    /* ---------------------------------------------------------------------- */
    /* PDF generation                                                         */
    /* ---------------------------------------------------------------------- */

    public function generatePdf(
        Student $student,
        ?int $academicYearId = null
    ): string {
        $data = $this->build($student, $academicYearId);

        $filename = sprintf(
            'certificate-%s-%s-%s.pdf',
            Str::slug($data['student']['registration_number'] ?: (string) $student->id),
            Str::slug($data['program']['academic_year_code'] ?: 'year'),
            now()->format('YmdHis')
        );

        $disk = Storage::disk('local');
        $disk->makeDirectory('certificates');

        $relativePath = 'certificates/' . $filename;
        $absolutePath = $disk->path($relativePath);

        Pdf::view('pdf.tenant.certificate', $data)
            ->driver('cloudflare')
            ->format('a4')
            ->orientation('portrait')
            ->margins(0, 0, 0, 0)
            ->footerView('pdf.tenant.certificate-footer')
            ->save($absolutePath);

        if (!$disk->exists($relativePath)) {
            throw new RuntimeException("Failed to generate certificate PDF: {$absolutePath}");
        }

        if ($disk->size($relativePath) === 0) {
            $disk->delete($relativePath);
            throw new RuntimeException('The generated certificate PDF is empty.');
        }

        return $absolutePath;
    }

    /**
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
                if (!$student instanceof Student) {
                    throw new RuntimeException(
                        'Expected Student model, got ' . get_debug_type($student)
                    );
                }
                $perStudentPaths[] = $this->generatePdf($student, $academicYearId);
            }

            return $this->mergePdfs($perStudentPaths);
        } finally {
            foreach ($perStudentPaths as $path) {
                if (is_file($path)) {
                    @unlink($path);
                }
            }
        }
    }

    /**
     * @param  array<int, string>  $pdfPaths
     */
    private function mergePdfs(array $pdfPaths): string
    {
        if (empty($pdfPaths)) {
            throw new RuntimeException('No PDFs provided to merge.');
        }

        $disk = Storage::disk('local');
        $disk->makeDirectory('certificates');

        $filename = 'certificate-combined-' . Str::uuid() . '.pdf';
        $relative = 'certificates/' . $filename;
        $absolute = $disk->path($relative);

        $pdf = new Fpdi();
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

                $orientation = $size['orientation']
                    ?? ($size['width'] > $size['height'] ? 'L' : 'P');

                $pdf->AddPage($orientation, [$size['width'], $size['height']]);
                $pdf->useTemplate($tpl, 0, 0, $size['width'], $size['height']);

                $pagesAdded++;
            }
        }

        if ($pagesAdded === 0) {
            throw new RuntimeException('No pages were imported while merging certificates.');
        }

        $pdf->Output('F', $absolute);

        if (!is_file($absolute) || filesize($absolute) === 0) {
            @unlink($absolute);
            throw new RuntimeException(
                "Failed to write combined certificate PDF: {$absolute}"
            );
        }

        return $absolute;
    }

    /* ---------------------------------------------------------------------- */
    /* Logo resolution                                                        */
    /* ---------------------------------------------------------------------- */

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
            /** @var \Illuminate\Filesystem\FilesystemAdapter $disk */
            $disk = Storage::disk($diskName);

            if (!$disk->exists($path)) {
                continue;
            }

            $contents = $disk->get($path);
            $mime = $disk->mimeType($path);

            if (!$mime || !Str::startsWith($mime, 'image/')) {
                return null;
            }

            return sprintf('data:%s;base64,%s', $mime, base64_encode($contents));
        }

        if (Str::startsWith($logoPath, 'https://')) {
            return $logoPath;
        }

        return null;
    }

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