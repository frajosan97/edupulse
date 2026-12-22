<?php

declare(strict_types=1);

namespace App\Services\Tenant;

use App\Models\ClassModel;
use App\Models\Course;
use App\Models\Exam;
use App\Models\ExamMark;
use App\Models\ExamMarkItem;
use App\Models\ExamMarkItemComponent;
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
     * Payload shape:
     *   marks[] = {
     *     student_id,
     *     items[] = {
     *       markable_type, markable_id,
     *       component, score, maximum_score, status, remarks
     *     }
     *   }
     *
     * Each (student, markable) becomes ONE exam_mark_item (component = '').
     * Each `component` inside the items[] becomes one
     * exam_mark_item_components row under that item. The item's own
     * score / maximum_score is the sum of its components.
     */
    public function bulkUpsert(Exam $exam, array $marks, ?int $userId = null): void
    {
        $markableType = SchoolProfile::institutionType()->markableType();

        DB::transaction(function () use ($exam, $marks, $userId, $markableType) {
            foreach ($marks as $entry) {
                $studentId = (int) ($entry['student_id'] ?? 0);
                if ($studentId <= 0)
                    continue;

                $student = Student::find($studentId);
                if (!$student)
                    continue;

                /** @var ExamMark $mark */
                $mark = ExamMark::firstOrCreate(
                    ['exam_id' => $exam->id, 'student_id' => $student->id],
                    ['status' => 'entered', 'entered_by' => $userId, 'entered_at' => now()],
                );

                if (!$mark instanceof ExamMark) {
                    throw new RuntimeException(sprintf(
                        'ExamMark::firstOrCreate returned %s, expected %s.',
                        get_debug_type($mark),
                        ExamMark::class,
                    ));
                }

                if (!$mark->wasRecentlyCreated) {
                    $mark->forceFill([
                        'entered_by' => $userId,
                        'entered_at' => now(),
                    ]);
                }

                // Group this student's items by (markable_type, markable_id)
                // so one exam_mark_item is created per markable.
                $grouped = collect($entry['items'] ?? [])
                    ->map(function ($it) use ($markableType) {
                        $it['markable_type'] = $markableType;
                        return $it;
                    })
                    ->groupBy(
                        fn($it) =>
                            ($it['markable_type'] ?? '') . '|' . ($it['markable_id'] ?? 0)
                    );

                foreach ($grouped as $group) {
                    $first = $group->first();
                    $mType = (string) ($first['markable_type'] ?? '');
                    $mId = (int) ($first['markable_id'] ?? 0);

                    if ($mType === '' || $mId <= 0) {
                        throw new InvalidArgumentException(
                            'An exam mark item needs a markable_type and markable_id.'
                        );
                    }

                    $expected = SchoolProfile::institutionType()->markableType();
                    if ($mType !== $expected) {
                        throw new InvalidArgumentException(sprintf(
                            'Markable type "%s" is not valid for this institution type; expected "%s".',
                            $mType,
                            $expected,
                        ));
                    }

                    $this->assertMarkableExists($mType, $mId);

                    /** @var ExamMarkItem $item */
                    $item = $mark->items()->firstOrCreate(
                        [
                            'markable_type' => $mType,
                            'markable_id' => $mId,
                            'component' => '',
                        ],
                        ['score' => null, 'maximum_score' => null, 'status' => 'pending'],
                    );

                    foreach ($group as $componentData) {
                        $component = trim((string) ($componentData['component'] ?? ''));

                        if ($component === '') {
                            // No component key — treat as item-level score
                            // (single-paper markable).
                            $item->fill([
                                'score' => $componentData['score'] ?? null,
                                'maximum_score' => $componentData['maximum_score'] ?? null,
                                'status' => $componentData['status'] ?? 'marked',
                                'remarks' => $componentData['remarks'] ?? null,
                            ])->save();
                        } else {
                            $this->upsertComponent($item, $componentData);
                        }
                    }

                    $item->recomputeTotals();
                }

                $mark->recomputeTotals();
            }

            ExamMark::recomputePositions($exam->id);
        });
    }

    /**
     * Upsert one exam_mark_item_components row.
     *
     * @param  array<string, mixed>  $data
     */
    public function upsertComponent(ExamMarkItem $item, array $data): ExamMarkItemComponent
    {
        $component = trim((string) ($data['component'] ?? ''));

        if ($component === '') {
            throw new InvalidArgumentException(
                'An exam mark component needs a component key (e.g. cat1, cat2, endterm).'
            );
        }

        /** @var ExamMarkItemComponent $comp */
        $comp = $item->components()->updateOrCreate(
            ['component' => $component],
            [
                'name' => $data['name'] ?? $this->prettyName($component),
                'score' => $data['score'] ?? null,
                'maximum_score' => $data['maximum_score'] ?? 100,
                'status' => $data['status'] ?? 'marked',
                'remarks' => $data['remarks'] ?? null,
                'is_active' => true,
            ],
        );

        if (!$comp->display_order) {
            $next = (int) ($item->components()->max('display_order') ?? 0) + 1;
            $comp->forceFill(['display_order' => $next])->save();
        }

        $comp->computeGrade();

        return $comp;
    }

    /**
     * Legacy alias kept for any caller that still uses upsertItem().
     *
     * @param  array<string, mixed>  $data
     */
    public function upsertItem(ExamMark $mark, array $data): ExamMarkItem
    {
        $markableType = (string) ($data['markable_type'] ?? '');
        $markableId = (int) ($data['markable_id'] ?? 0);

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

        $this->assertMarkableExists($markableType, $markableId);

        /** @var ExamMarkItem $item */
        $item = $mark->items()->firstOrCreate(
            [
                'markable_type' => $markableType,
                'markable_id' => $markableId,
                'component' => '',
            ],
            ['score' => null, 'maximum_score' => null, 'status' => 'pending'],
        );

        $component = trim((string) ($data['component'] ?? ''));

        if ($component !== '') {
            $this->upsertComponent($item, $data);
        } else {
            $item->fill([
                'score' => $data['score'] ?? null,
                'maximum_score' => $data['maximum_score'] ?? null,
                'status' => $data['status'] ?? 'marked',
                'remarks' => $data['remarks'] ?? null,
            ])->save();
        }

        $item->recomputeTotals();

        return $item;
    }

    private function prettyName(string $key): string
    {
        return ucwords(str_replace('_', ' ', $key));
    }

    private function assertMarkableExists(string $markableType, int $markableId): void
    {
        $exists = match ($markableType) {
            'subject' => Subject::query()->whereKey($markableId)->exists(),
            'unit' => Unit::query()->whereKey($markableId)->exists(),
            default => false,
        };

        if (!$exists) {
            throw new InvalidArgumentException(sprintf(
                'Markable %s #%d was not found (it may have been deleted or is outside your tenant).',
                $markableType,
                $markableId,
            ));
        }
    }

    /* ---------------------------------------------------------------------- */
    /* Grading system resolution                                              */
    /* ---------------------------------------------------------------------- */

    public function resolveGradingSystemForComponent(ExamMarkItemComponent $component): ?GradingSystem
    {
        $component->loadMissing(['examMarkItem.markable', 'examMarkItem.examMark.exam']);

        $item = $component->examMarkItem;
        if ($item) {
            return $this->resolveGradingSystemForItem($item);
        }

        return GradingSystem::getDefault();
    }

    public function resolveGradingSystemForItem(ExamMarkItem $item): ?GradingSystem
    {
        $item->loadMissing(['markable', 'examMark.exam', 'examMark.student']);

        if (
            $item->markable !== null
            && method_exists($item->markable, 'gradingSystem')
            && $item->markable->gradingSystem
        ) {
            return $item->markable->gradingSystem;
        }

        if ($item->examMark instanceof ExamMark) {
            return $this->resolveGradingSystemForMark($item->examMark);
        }

        return GradingSystem::getDefault();
    }

    public function resolveGradingSystemForMark(ExamMark $mark): ?GradingSystem
    {
        $mark->loadMissing(['exam', 'items', 'student']);

        $exam = $mark->exam;
        if (!$exam)
            return GradingSystem::getDefault();

        $item = $mark->items->first();
        $markable = null;

        if ($item) {
            $markable = match ($item->markable_type) {
                'subject' => Subject::query()->find($item->markable_id),
                'unit' => Unit::query()->find($item->markable_id),
                default => null,
            };
        }

        $context = $this->resolveContextForStudent($mark->student);
        return $exam->resolveGradingSystemFor($markable, $context);
    }

    /* ---------------------------------------------------------------------- */
    /* Context / markable resolution                                          */
    /* ---------------------------------------------------------------------- */

    public function resolveMarkable(array $data): ?Model
    {
        $usesClasses = SchoolProfile::institutionType()->usesClasses();

        if ($usesClasses) {
            $subjectId = (int) ($data['subject_id'] ?? 0);
            return $subjectId > 0
                ? Subject::query()->find($subjectId)
                : $this->fallbackSubject($data);
        }

        $unitId = (int) ($data['unit_id'] ?? 0);
        if ($unitId > 0) {
            $unit = Unit::query()->find($unitId);
            if ($unit)
                return $unit;
        }

        return $this->fallbackUnit($data);
    }

    private function fallbackUnit(array $data): ?Unit
    {
        $programmeId = (int) ($data['programme_id'] ?? 0);
        $courseId = (int) ($data['course_id'] ?? 0);

        return Unit::query()
            ->active()
            ->when($programmeId > 0, fn($q) => $q->where(function ($q) use ($programmeId) {
                $q->where('programme_id', $programmeId)->orWhereNull('programme_id');
            }))
            ->when($courseId > 0, fn($q) => $q->where(function ($q) use ($courseId) {
                $q->where('course_id', $courseId)->orWhereNull('course_id');
            }))
            ->orderBy('code')
            ->first();
    }

    private function fallbackSubject(array $data): ?Subject
    {
        $classId = (int) ($data['class_id'] ?? 0);
        $class = $classId > 0 ? ClassModel::query()->find($classId) : null;
        $curriculumId = $class?->curriculum_id;

        return Subject::query()
            ->when($curriculumId, fn($q) => $q->where('curriculum_id', $curriculumId))
            ->orderBy('code')
            ->first();
    }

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

    public function resolveGradingSystem(Exam $exam, ?Model $markable, ?Model $context): ?GradingSystem
    {
        return $exam->resolveGradingSystemFor($markable, $context);
    }

    private function resolveContextForStudent(?Student $student): ?Model
    {
        if (!$student)
            return null;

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

    /* ---------------------------------------------------------------------- */
    /* Recompute + publish                                                    */
    /* ---------------------------------------------------------------------- */

    public function recomputeExam(Exam $exam): void
    {
        DB::transaction(function () use ($exam) {
            ExamMark::query()
                ->where('exam_id', $exam->id)
                ->with(['items.components'])
                ->get()
                ->each(function (ExamMark $mark) {
                    foreach ($mark->items as $item) {
                        $item->recomputeTotals();
                    }
                    $mark->recomputeTotals();
                });

            ExamMark::recomputePositions($exam->id);
        });
    }

    public function publish(Exam $exam, ?int $userId = null): void
    {
        if ($exam->status === 'published')
            return;

        DB::transaction(function () use ($exam, $userId) {
            $exam->marks()->update(['status' => 'published', 'published_at' => now()]);
            $exam->update([
                'status' => 'published',
                'published_by' => $userId,
                'published_at' => now(),
            ]);
        });
    }
}