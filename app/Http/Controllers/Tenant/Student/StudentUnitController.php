<?php

declare(strict_types=1);

namespace App\Http\Controllers\Tenant\Student;

use App\Http\Controllers\Controller;
use App\Http\Requests\Tenant\RegisterStudentUnitRequest;
use App\Http\Resources\Tenant\StudentUnitResource;
use App\Models\AcademicPeriod;
use App\Models\Student;
use App\Models\StudentProgrammeEnrolment;
use App\Models\StudentUnit;
use App\Models\Unit;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

class StudentUnitController extends Controller
{
    /* ────────────────────────────────────────────────────────────────────
     | Portal page
     | ──────────────────────────────────────────────────────────────────── */

    public function index(Request $request): Response
    {
        $student = $this->authenticatedStudent($request);

        $enrolment = $this->currentEnrolment($student);

        abort_if(!$enrolment, 403, 'No active programme enrolment found.');

        $enrolment->load([
            'programme',
            'course',
            'academicYear',
            'studentUnits.unit',
            'studentUnits.academicPeriod',
        ]);

        $periods = AcademicPeriod::query()
            ->where('academic_year_id', $enrolment->academic_year_id)
            ->orderBy('sequence')
            ->get([
                'id',
                'name',
                'code',
                'period_type',
                'sequence',
                'start_date',
                'end_date',
            ]);

        $activePeriod = $this->activePeriod($periods);

        return Inertia::render('tertiary/student-units/index', [
            'student' => [
                'id' => $student->id,
                'name' => $student->name,
                'admission_number' => $student->admission_number,
            ],
            'enrolment' => [
                'id' => $enrolment->id,
                'programme_id' => $enrolment->programme_id,
                'programme_name' => $enrolment->programme?->name,
                'programme_code' => $enrolment->programme?->code,
                'course_id' => $enrolment->course_id,
                'course_name' => $enrolment->course?->name,
                'course_code' => $enrolment->course?->code,
                'academic_year_id' => $enrolment->academic_year_id,
                'academic_year_code' => $enrolment->academicYear?->code,
                'status' => $enrolment->status,
            ],
            'periods' => $periods,
            'active_period_id' => $activePeriod?->id,
            'active_period_name' => $activePeriod?->name,
            'units' => $enrolment->studentUnits
                ->sortByDesc('id')
                ->map(fn(StudentUnit $u) => (new StudentUnitResource($u))->resolve())
                ->values()
                ->all(),
        ]);
    }

    /* ────────────────────────────────────────────────────────────────────
     | Available units (JSON)
     | ──────────────────────────────────────────────────────────────────── */

    public function available(Request $request): JsonResponse
    {
        $student = $this->authenticatedStudent($request);

        $enrolment = $this->currentEnrolment($student);

        if (!$enrolment) {
            return response()->json([]);
        }

        $periodId = $request->integer('academic_period_id') ?: null;

        try {
            // Units already held for the target period cannot be re-registered.
            $alreadyThisPeriod = $enrolment->studentUnits()
                ->when($periodId !== null, fn($q) => $q->where('academic_period_id', $periodId))
                ->whereIn('status', ['registered', 'deferred', 'completed'])
                ->pluck('unit_id')
                ->all();

            $units = Unit::query()
                ->active()
                ->forProgrammeEnrolment($enrolment, $periodId)
                ->whereNotIn('id', $alreadyThisPeriod)
                ->orderBy('code')
                ->get()
                ->map(fn($u) => [
                    'value' => $u->id,
                    'label' => $u->name,
                    'code' => $u->code,
                    'credits' => $u->credits,          // accessor alias
                    'credit_hours' => $u->credit_hours, // real column
                    'type' => null,                     // Unit has no `type`; keep shape stable
                ])
                ->all();

            return response()->json($units);
        } catch (Throwable $exception) {
            report($exception);

            Log::error('Failed to load available units.', [
                'student_id' => $student->id,
                'enrolment_id' => $enrolment->id,
                'programme_id' => $enrolment->programme_id,
                'course_id' => $enrolment->course_id,
                'period_id' => $periodId,
                'exception' => $exception->getMessage(),
            ]);

            return response()->json([
                'error' => 'Failed to load available units.',
            ], 500);
        }
    }

    /* ────────────────────────────────────────────────────────────────────
     | Register one or more units
     | ──────────────────────────────────────────────────────────────────── */

    public function store(RegisterStudentUnitRequest $request): RedirectResponse
    {
        try {
            $student = $this->authenticatedStudent($request);

            $enrolment = $this->currentEnrolment($student);

            if (!$enrolment) {
                Inertia::flash('toast', [
                    'type' => 'error',
                    'message' => __('No active programme enrolment found.'),
                ]);

                return back()->withInput();
            }

            $unitIds = $request->unitIds();
            $periodId = (int) $request->validated('academic_period_id');

            // Only units that actually pass the eligibility scope may be registered.
            $eligibleIds = Unit::query()
                ->active()
                ->forProgrammeEnrolment($enrolment, $periodId)
                ->whereIn('id', $unitIds)
                ->pluck('id')
                ->all();

            $ineligible = array_values(array_diff($unitIds, $eligibleIds));
            if ($ineligible !== []) {
                Inertia::flash('toast', [
                    'type' => 'error',
                    'message' => __('One or more selected units are not available for your programme.'),
                ]);

                return back()->withInput();
            }

            // Skip units already registered for this period.
            $already = $enrolment->studentUnits()
                ->whereIn('unit_id', $eligibleIds)
                ->where('academic_period_id', $periodId)
                ->whereIn('status', ['registered', 'deferred', 'completed'])
                ->pluck('unit_id')
                ->all();

            $toRegister = array_values(array_diff($eligibleIds, $already));

            if ($toRegister === []) {
                Inertia::flash('toast', [
                    'type' => 'error',
                    'message' => __('All selected units are already registered for this period.'),
                ]);

                return back()->withInput();
            }

            DB::transaction(function () use ($enrolment, $toRegister, $periodId) {
                foreach ($toRegister as $unitId) {
                    $prior = $enrolment->studentUnits()
                        ->where('unit_id', $unitId)
                        ->orderByDesc('attempt_number')
                        ->first();

                    $attempt = $prior ? ((int) $prior->attempt_number + 1) : 1;

                    $enrolment->studentUnits()->create([
                        'unit_id' => $unitId,
                        'academic_period_id' => $periodId,
                        'attempt_number' => $attempt,
                        'status' => 'registered',
                        'registered_at' => now()->toDateString(),
                    ]);
                }
            });

            $count = count($toRegister);
            $skipped = count($already);

            $message = $skipped > 0
                ? __(':count unit(s) registered. :skipped already registered.', [
                    'count' => $count,
                    'skipped' => $skipped,
                ])
                : __(':count unit(s) registered.', ['count' => $count]);

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => $message,
            ]);

            return back();
        } catch (Throwable $exception) {
            report($exception);

            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Failed to register units.'),
            ]);

            return back()->withInput();
        }
    }

    /* ────────────────────────────────────────────────────────────────────
     | Drop a unit
     | ──────────────────────────────────────────────────────────────────── */

    public function destroy(Request $request, StudentUnit $studentUnit): RedirectResponse
    {
        try {
            $student = $this->authenticatedStudent($request);

            abort_unless(
                $studentUnit->studentProgrammeEnrolment?->student_id === $student->id,
                404
            );

            if (!$studentUnit->drop()) {
                Inertia::flash('toast', [
                    'type' => 'error',
                    'message' => __('This unit can no longer be dropped.'),
                ]);

                return back();
            }

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Unit dropped.'),
            ]);

            return back();
        } catch (Throwable $exception) {
            report($exception);

            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Failed to drop unit.'),
            ]);

            return back();
        }
    }

    /* ────────────────────────────────────────────────────────────────────
     | Helpers
     | ──────────────────────────────────────────────────────────────────── */

    private function authenticatedStudent(Request $request): Student
    {
        $student = $request->user()?->student;

        abort_if(
            !$student instanceof Student,
            403,
            'No student profile is linked to your account.'
        );

        return $student;
    }

    private function currentEnrolment(Student $student): ?StudentProgrammeEnrolment
    {
        $enrolment = $student->programmeEnrolments()
            ->whereIn('status', ['enrolled', 'deferred'])
            ->latest('id')
            ->first();

        if ($enrolment === null) {
            return null;
        }

        if (!$enrolment instanceof StudentProgrammeEnrolment) {
            throw new \RuntimeException(
                'Student::programmeEnrolments() did not return StudentProgrammeEnrolment instances — got '
                . get_class($enrolment) . '.'
            );
        }

        return $enrolment;
    }

    private function activePeriod($periods): ?AcademicPeriod
    {
        $today = now()->toDateString();

        return $periods->first(
            fn(AcademicPeriod $p) =>
                $p->start_date
                && $p->end_date
                && $p->start_date <= $today
                && $p->end_date >= $today
        ) ?? $periods->first();
    }
}