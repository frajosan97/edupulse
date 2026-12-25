<?php

declare(strict_types=1);

namespace App\Http\Controllers\Tenant\Student;

use App\Http\Controllers\Controller;
use App\Http\Requests\Tenant\StoreStudentSubjectRequest;
use App\Models\Student;
use App\Models\StudentClassEnrolment;
use App\Models\StudentSubject;
use App\Models\Subject;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Throwable;

class StudentSubjectController extends Controller
{
    /**
     * Subjects eligible for the student's enrolment that are not yet
     * attached — used to populate the "add" dropdown.
     */
    public function available(Request $request, Student $student): array
    {
        $this->authorize('update', $student);

        $enrolment = $this->currentEnrolment($student);

        if (!$enrolment) {
            return [];
        }

        $enrolment->loadMissing('class.curriculum', 'studentSubjects');

        $class = $enrolment->class;
        $curriculumId = $class?->curriculum_id;

        if (!$curriculumId) {
            return [];
        }

        $requiresPathway = strcasecmp((string) $class->curriculum?->code, 'CBC') === 0;

        $attachedIds = $enrolment->studentSubjects->pluck('subject_id')->all();

        return Subject::query()
            ->forSchoolSync($curriculumId, $enrolment->pathway_id, $requiresPathway)
            ->whereNotIn('id', $attachedIds)
            ->orderBy('name')
            ->get()
            ->map(fn($s) => [
                'value' => $s->id,
                'label' => $s->display_name,
                'code' => $s->code,
                'type' => $s->type,
            ])
            ->all();
    }

    public function store(StoreStudentSubjectRequest $request, Student $student): RedirectResponse
    {
        $this->authorize('update', $student);

        try {
            $enrolment = $this->currentEnrolment($student);

            if (!$enrolment) {
                Inertia::flash('toast', [
                    'type' => 'error',
                    'message' => __('This student has no active class enrolment.'),
                ]);

                return back()->withInput();
            }

            $subjectId = (int) $request->validated('subject_id');

            $alreadyAttached = $enrolment->studentSubjects()
                ->where('subject_id', $subjectId)
                ->exists();

            if (!$alreadyAttached) {
                StudentSubject::query()->create([
                    'student_class_enrolment_id' => $enrolment->id,
                    'subject_id' => $subjectId,
                    'status' => 'active',
                    'selected_at' => now()->toDateString(),
                ]);
            }

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Subject added.'),
            ]);

            return back();
        } catch (Throwable $exception) {
            report($exception);

            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Failed to add subject.'),
            ]);

            return back()->withInput();
        }
    }

    public function destroy(Student $student, StudentSubject $studentSubject): RedirectResponse
    {
        $this->authorize('update', $student);

        try {
            // Ensure the row belongs to the student (via the enrolment).
            abort_unless(
                $studentSubject->studentClassEnrolment?->student_id === $student->id,
                404
            );

            $studentSubject->delete();

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Subject dropped.'),
            ]);

            return back();
        } catch (Throwable $exception) {
            report($exception);

            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Failed to drop subject.'),
            ]);

            return back();
        }
    }

    /**
     * The student's current class enrolment, or null if there isn't one.
     *
     * Guarded with `instanceof` so a misconfigured relationship that returns
     * stdClass rows fails loudly instead of producing cryptic "Call to
     * unknown method" warnings downstream.
     */
    private function currentEnrolment(Student $student): ?StudentClassEnrolment
    {
        $enrolment = $student->classEnrolments()
            ->whereIn('status', ['enrolled', 'repeated'])
            ->latest('id')
            ->first();

        if ($enrolment === null) {
            return null;
        }

        if (!$enrolment instanceof StudentClassEnrolment) {
            throw new \RuntimeException(
                'Student::classEnrolments() did not return StudentClassEnrolment instances — '
                . 'got ' . get_class($enrolment) . '. Check the relationship definition in '
                . Student::class . ' (it should be `hasMany(StudentClassEnrolment::class, \'student_id\')`).'
            );
        }

        return $enrolment;
    }
}