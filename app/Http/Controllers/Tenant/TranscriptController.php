<?php

declare(strict_types=1);

namespace App\Http\Controllers\Tenant;

use App\Http\Controllers\Controller;
use App\Models\AcademicYear;
use App\Models\SchoolProfile;
use App\Models\Student;
use App\Services\Tenant\TranscriptService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\BinaryFileResponse;
use Throwable;
use ZipArchive;

class TranscriptController extends Controller
{
    private const BATCH_ROOT = 'transcript-batches';
    private const MAX_BULK = 25;

    public function __construct(
        private readonly TranscriptService $transcripts,
    ) {
    }

    /* ---------------------------------------------------------------------- */
    /* Pages                                                                  */
    /* ---------------------------------------------------------------------- */

    public function index(Request $request): Response
    {
        $this->authorize('viewAny', Student::class);
        $this->ensureTranscriptInstitution();

        $filters = $request->only(['search', 'academic_year_id']);

        $query = Student::query()
            ->with([
                'user:id,first_name,middle_name,last_name,email',
                'programmeEnrolments' => function ($q) {
                    $q->with(['programme:id,name,code,department_id'])
                        ->orderByDesc('id');
                },
            ])
            ->orderBy('admission_number');

        if (!empty($filters['search'])) {
            $term = '%' . $filters['search'] . '%';
            $query->where(function ($q) use ($term) {
                $q->where('admission_number', 'like', $term)
                    ->orWhereHas('user', fn($uq) => $uq
                        ->where('first_name', 'like', $term)
                        ->orWhere('last_name', 'like', $term)
                        ->orWhere('email', 'like', $term));
            });
        }

        return Inertia::render('tertiary/transcripts/index', [
            'students' => $query->paginate(25)->withQueryString()->through(
                function (Student $s) {
                    $enrolment = $s->programmeEnrolments->first();
                    $programme = $enrolment?->programme;

                    return [
                        'id' => $s->id,
                        'admission_number' => $s->admission_number,
                        'name' => trim(($s->user->first_name ?? '') . ' ' . ($s->user->last_name ?? '')),
                        'email' => $s->user->email ?? null,
                        'is_active' => $s->is_active ?? true,
                        'programme' => $programme?->only(['id', 'name']),
                        'course' => $programme?->only(['id', 'name']),
                    ];
                }
            ),
            'options' => [
                'academicYears' => AcademicYear::query()
                    ->orderByDesc('id')
                    ->get(['id', 'name', 'code']),
            ],
            'filters' => $filters,
        ]);
    }

    public function show(Request $request, Student $student): Response
    {
        $this->authorize('view', $student);
        $this->ensureTranscriptInstitution();

        $academicYearId = $request->filled('academic_year_id')
            ? (int) $request->query('academic_year_id')
            : null;

        return Inertia::render('tertiary/transcripts/show', [
            'student' => [
                'id' => $student->id,
                'name' => $student->user?->name,
                'admission_number' => $student->admission_number,
            ],
            'pdfUrl' => route('transcripts.pdf', [
                'student' => $student->id,
                ...($academicYearId !== null ? ['academic_year_id' => $academicYearId] : []),
            ]),
            'options' => [
                'academicYears' => AcademicYear::query()
                    ->orderByDesc('id')
                    ->get(['id', 'name', 'code']),
            ],
            'selectedYearId' => $academicYearId,
        ]);
    }

    /* ---------------------------------------------------------------------- */
    /* Single PDF                                                             */
    /* ---------------------------------------------------------------------- */

    public function pdf(Request $request, Student $student): BinaryFileResponse
    {
        $this->authorize('view', $student);
        $this->ensureTranscriptInstitution();

        $academicYearId = $request->filled('academic_year_id')
            ? (int) $request->query('academic_year_id')
            : null;

        $pdfPath = $this->transcripts->generatePdf($student, $academicYearId);

        abort_unless(is_file($pdfPath), 404, 'Document not found.');

        $filename = 'transcript-' . ($student->admission_number ?? $student->id) . '.pdf';

        $disposition = $request->boolean('download') ? 'attachment' : 'inline';

        return response()->file($pdfPath, [
            'Content-Type' => 'application/pdf',
            'Content-Disposition' => $disposition . '; filename="' . $filename . '"',
            'X-Content-Type-Options' => 'nosniff',
            'Cache-Control' => 'no-store, max-age=0',
        ]);
    }

    /* ---------------------------------------------------------------------- */
    /* Bulk (synchronous)                                                     */
    /* ---------------------------------------------------------------------- */

    public function bulk(Request $request): JsonResponse
    {
        $this->authorize('viewAny', Student::class);
        $this->ensureTranscriptInstitution();

        @set_time_limit(0);

        $data = $request->validate([
            'student_ids' => ['required', 'array', 'min:1', 'max:' . self::MAX_BULK],
            'student_ids.*' => ['integer', 'exists:students,id'],
            'academic_year_id' => ['nullable', 'integer', 'exists:academic_years,id'],
            'mode' => ['nullable', Rule::in(['per-student', 'combined'])],
        ]);

        $studentIds = array_map('intval', $data['student_ids']);

        $year = isset($data['academic_year_id']) && $data['academic_year_id'] !== null
            ? (int) $data['academic_year_id']
            : null;

        foreach ($studentIds as $id) {
            $this->authorize('view', Student::findOrFail($id));
        }

        $mode = $data['mode'] ?? 'per-student';
        $batch = (string) Str::uuid();

        $disk = Storage::disk('local');
        $batchDir = self::BATCH_ROOT . '/' . $batch;
        $zipRelative = $batchDir . '/transcripts.zip';
        $zipAbsolute = $disk->path($zipRelative);

        $disk->makeDirectory($batchDir);

        $failures = [];
        $files = [];
        $done = 0;
        $total = count($studentIds);

        try {
            if ($mode === 'combined') {
                $files[] = $this->transcripts->generateCombinedPdf(
                    $studentIds,
                    $year,
                );
                $done = $total;
            } else {
                foreach ($studentIds as $studentId) {
                    try {
                        $student = Student::findOrFail($studentId);
                        $files[] = $this->transcripts->generatePdf($student, $year);
                        $done++;
                    } catch (Throwable $e) {
                        $failures[] = [
                            'student_id' => $studentId,
                            'message' => $e->getMessage(),
                        ];
                        $done++;
                    }
                }
            }

            $this->zipFiles($files, $zipAbsolute);

            $this->writeStatus($batch, [
                'status' => 'completed',
                'total' => $total,
                'done' => $done,
                'failures' => $failures,
                'zip' => $zipRelative,
                'updated_at' => now()->toIso8601String(),
            ]);

            return response()->json([
                'batch_id' => $batch,
                'status' => 'completed',
                'total' => $total,
                'done' => $done,
                'failures' => $failures,
                'zip' => $zipRelative,
            ]);
        } catch (Throwable $e) {
            $this->writeStatus($batch, [
                'status' => 'failed',
                'total' => $total,
                'done' => $done,
                'failures' => $failures,
                'error' => $e->getMessage(),
                'updated_at' => now()->toIso8601String(),
            ]);

            return response()->json([
                'batch_id' => $batch,
                'status' => 'failed',
                'error' => $e->getMessage(),
            ], 500);
        } finally {
            foreach ($files as $file) {
                if (is_file($file)) {
                    @unlink($file);
                }
            }
        }
    }

    public function bulkStatus(string $batch): JsonResponse
    {
        $payload = $this->readStatus($batch);

        abort_if($payload === null, 404);

        return response()->json($payload);
    }

    public function bulkDownload(string $batch): BinaryFileResponse
    {
        $payload = $this->readStatus($batch);

        abort_if($payload === null, 404);
        abort_unless(($payload['status'] ?? null) === 'completed', 409, 'Batch not ready.');
        abort_unless(!empty($payload['zip']), 404, 'No archive.');

        $path = Storage::disk('local')->path($payload['zip']);

        abort_unless(is_file($path), 404);

        return response()->download($path, "transcripts-{$batch}.zip", [
            'Content-Type' => 'application/zip',
        ]);
    }

    /* ---------------------------------------------------------------------- */
    /* Helpers                                                                */
    /* ---------------------------------------------------------------------- */

    private function writeStatus(string $batch, array $payload): void
    {
        Storage::disk('local')->put(
            self::BATCH_ROOT . '/' . $batch . '/status.json',
            json_encode($payload, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES),
        );
    }

    private function readStatus(string $batch): ?array
    {
        $path = self::BATCH_ROOT . '/' . $batch . '/status.json';

        $disk = Storage::disk('local');

        if (!$disk->exists($path)) {
            return null;
        }

        $decoded = json_decode($disk->get($path), true);

        return is_array($decoded) ? $decoded : null;
    }

    private function zipFiles(array $files, string $zipAbsolute): void
    {
        $zip = new ZipArchive();

        if ($zip->open($zipAbsolute, ZipArchive::CREATE | ZipArchive::OVERWRITE) !== true) {
            throw new \RuntimeException("Could not create zip at {$zipAbsolute}");
        }

        foreach ($files as $file) {
            if (is_file($file)) {
                $zip->addFile($file, basename($file));
            }
        }

        $zip->close();
    }

    private function ensureTranscriptInstitution(): void
    {
        if (SchoolProfile::institutionType()->usesClasses()) {
            abort(403, __('Transcripts are only available for college/university institutions. Use report cards for primary/secondary.'));
        }
    }
}