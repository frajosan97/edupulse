<?php

declare(strict_types=1);

namespace App\Services\Tenant;

use App\Models\ClassModel;
use App\Models\Course;
use App\Models\Exam;
use App\Models\ExamMark;
use App\Models\ExamMarkItem;
use App\Models\GradingSystem;
use App\Models\Programme;
use App\Models\SchoolProfile;
use App\Models\Student;
use App\Models\Subject;
use App\Models\Unit;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\DB;
use InvalidArgumentException;
use RuntimeException;

class ExamMarkService
{
    /**
     * Bulk upsert of marks for a set of students in one exam.
     *
     * @param  array<int, array{student_id: int, items: array<int, array<string, mixed>>}>  $marks
     */
    public function bulkUpsert(Exam $exam, array $marks, ?int $userId = null): void
    {
        $markableType = SchoolProfile::institutionType()->markableType();

        DB::transaction(function () use ($exam, $marks, $userId, $markableType) {
            foreach ($marks as $entry) {
                $studentId = (int) ($entry['student_id'] ?? 0);

                if ($studentId <= 0) {
                    continue;
                }

                $student = Student::find($studentId);

                if (!$student) {
                    continue;
                }

                /** @var ExamMark $mark */
                $mark = ExamMark::firstOrCreate(
                    [
                        'exam_id' => $exam->id,
                        'student_id' => $student->id,
                    ],
                    [
                        'status' => 'entered',
                        'entered_by' => $userId,
                        'entered_at' => now(),
                    ],
                );

                if (!$mark instanceof ExamMark) {
                    throw new RuntimeException(sprintf(
                        'ExamMark::firstOrCreate returned %s, expected %s.',
                        get_debug_type($mark),
                        ExamMark::class,
                    ));
                }

                foreach ($entry['items'] ?? [] as $itemData) {
                    $itemData['markable_type'] = $markableType;

                    $this->upsertItem($mark, $itemData);
                }

                $mark->recomputeTotals();
            }

            ExamMark::recomputePositions($exam->id);
        });
    }

    /**
     * Upsert a single exam_mark_item and recompute its grade.
     *
     * @param  array<string, mixed>  $data
     */
    public function upsertItem(ExamMark $mark, array $data): ExamMarkItem
    {
        $markableType = (string) ($data['markable_type'] ?? '');
        $markableId = (int) ($data['markable_id'] ?? 0);
        $component = (string) ($data['component'] ?? '');

        if ($markableType === '' || $markableId <= 0) {
            throw new InvalidArgumentException(
                'An exam mark item needs a markable_type and markable_id.'
            );
        }

        $expected = SchoolProfile::institutionType()->markableType();

        if ($markableType !== $expected) {
            throw new InvalidArgumentException(sprintf(
                'Markable type "%s" is not valid for this institution type; expected "%s".',
                $markableType,
                $expected,
            ));
        }

        /** @var ExamMarkItem $item */
        $item = $mark->items()->updateOrCreate(
            [
                'markable_type' => $markableType,
                'markable_id' => $markableId,
                'component' => $component,
            ],
            [
                'score' => $data['score'] ?? null,
                'maximum_score' => $data['maximum_score'] ?? null,
                'status' => $data['status'] ?? 'marked',
                'remarks' => $data['remarks'] ?? null,
            ],
        );

        $item->computeGrade();

        return $item;
    }

    /**
     * Recompute everything for an exam — totals, grades, positions.
     */
    public function recomputeExam(Exam $exam): void
    {
        DB::transaction(function () use ($exam) {
            ExamMark::query()
                ->where('exam_id', $exam->id)
                ->with('items')
                ->get()
                ->each(function (ExamMark $mark) {
                    $mark->recomputeTotals();
                });

            ExamMark::recomputePositions($exam->id);
        });
    }

    /**
     * Publish an exam — flips every mark's status to `published`
     * and stamps published_at on both the marks and the exam.
     */
    public function publish(Exam $exam, ?int $userId = null): void
    {
        DB::transaction(function () use ($exam, $userId) {
            $exam->marks()->update([
                'status' => 'published',
                'published_at' => now(),
            ]);

            $exam->update([
                'status' => 'published',
                'published_by' => $userId,
                'published_at' => now(),
            ]);
        });
    }

    /* ---------------------------------------------------------------------- */
    /* Marking-context resolution                                             */
    /* ---------------------------------------------------------------------- */

    /**
     * Resolve the single markable (subject or unit) for a grid request.
     * Selects the full row so relations (grading system, curriculum)
     * can be read without additional column-list pitfalls.
     */
    public function resolveMarkable(array $data): ?Model
    {
        $usesClasses = SchoolProfile::institutionType()->usesClasses();

        return $usesClasses
            ? Subject::query()->where('id', $data['subject_id'] ?? 0)->first()
            : Unit::query()->where('id', $data['unit_id'] ?? 0)->first();
    }

    /**
     * Resolve the scope context for a grid request — the class for
     * primary/secondary, or the course/programme for college/university.
     */
    public function resolveContext(array $data): ?Model
    {
        $usesClasses = SchoolProfile::institutionType()->usesClasses();

        if ($usesClasses) {
            return !empty($data['class_id'])
                ? ClassModel::query()->find($data['class_id'])
                : null;
        }

        if (!empty($data['course_id'])) {
            return Course::query()->find($data['course_id']);
        }

        return !empty($data['programme_id'])
            ? Programme::query()->find($data['programme_id'])
            : null;
    }

    /**
     * Resolve the grading system for a grid request — exam → markable
     * → context (class/programme/course) → global default.
     */
    public function resolveGradingSystem(
        Exam $exam,
        ?Model $markable,
        ?Model $context,
    ): ?GradingSystem {
        return $exam->resolveGradingSystemFor($markable, $context);
    }

    /**
     * Resolve the grading system for a single ExamMarkItem.
     *
     * Chain: markable (subject/unit) explicit grading system → the
     * mark's full chain (exam → context → default).
     */
    public function resolveGradingSystemForItem(ExamMarkItem $item): ?GradingSystem
    {
        $item->loadMissing(['markable', 'examMark.exam', 'examMark.student']);

        // 1. Markable's explicit grading system (subject / unit).
        if (
            $item->markable !== null
            && method_exists($item->markable, 'gradingSystem')
            && $item->markable->gradingSystem
        ) {
            return $item->markable->gradingSystem;
        }

        // 2. The mark's full chain — exam → context → default.
        if ($item->examMark instanceof ExamMark) {
            return $this->resolveGradingSystemForMark($item->examMark);
        }

        // 3. Global default.
        return GradingSystem::getDefault();
    }

    /**
     * Resolve the grading system for an ExamMark — exam → first item's
     * markable → student's class/programme/course → global default.
     */
    public function resolveGradingSystemForMark(ExamMark $mark): ?GradingSystem
    {
        $mark->loadMissing(['exam', 'items', 'student']);

        $exam = $mark->exam;

        if (!$exam) {
            return GradingSystem::getDefault();
        }

        $item = $mark->items->first();
        $markable = null;

        if ($item) {
            $markable = $item->markable_type === 'subject'
                ? Subject::query()->find($item->markable_id)
                : Unit::query()->find($item->markable_id);
        }

        $context = $this->resolveContextForStudent($mark->student);

        return $exam->resolveGradingSystemFor($markable, $context);
    }

    /**
     * Resolve the context (class / programme / course) for a student,
     * based on their current enrolments.
     */
    private function resolveContextForStudent(?Student $student): ?Model
    {
        if (!$student) {
            return null;
        }

        $usesClasses = SchoolProfile::institutionType()->usesClasses();

        if ($usesClasses) {
            $classId = $student->classEnrolments()
                ->whereIn('status', ['enrolled', 'repeated'])
                ->orderByDesc('id')
                ->value('class_id');

            return $classId ? ClassModel::query()->find($classId) : null;
        }

        $programmeId = $student->programmeEnrolments()
            ->whereIn('status', ['enrolled', 'deferred'])
            ->orderByDesc('id')
            ->value('programme_id');

        return $programmeId ? Programme::query()->find($programmeId) : null;
    }
}