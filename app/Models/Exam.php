<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Exam extends Model
{
    use HasFactory, SoftDeletes;

    public const RESOURCE_COLUMNS = [
        'id',
        'academic_year_id',
        'academic_period_id',
        'grading_system_id',
        'name',
        'code',
        'exam_type',
        'status',
        'start_date',
        'end_date',
        'created_at',
    ];

    public const SORTS = [
        'name',
        'code',
        'exam_type',
        'status',
        'start_date',
        'end_date',
        'created_at',
    ];

    public const SORT_DIRECTIONS = ['asc', 'desc'];

    public const DEFAULT_SORT = 'start_date';
    public const DEFAULT_SORT_DIRECTION = 'desc';
    public const DEFAULT_PAGE_SIZE = 10;
    public const PAGE_SIZES = [10, 25, 50, 100];

    public const EXAM_TYPES = [
        'opening',
        'mid_term',
        'end_term',
        'cat',
        'mock',
        'national',
        'final',
        'supplementary',
        'special',
        'continuous',
    ];

    public const STATUSES = [
        'draft',
        'scheduled',
        'ongoing',
        'completed',
        'marked',
        'moderated',
        'published',
        'cancelled',
    ];

    protected $fillable = [
        'academic_year_id',
        'academic_period_id',
        'grading_system_id',
        'name',
        'code',
        'exam_type',
        'weight_percentage',
        'paper_number',
        'start_date',
        'end_date',
        'duration_minutes',
        'status',
        'instructions',
        'created_by',
        'published_by',
        'published_at',
    ];

    protected function casts(): array
    {
        return [
            'weight_percentage' => 'float',
            'duration_minutes' => 'integer',
            'start_date' => 'date',
            'end_date' => 'date',
            'published_at' => 'datetime',
        ];
    }

    /*
    |--------------------------------------------------------------------------
    | Relationships
    |--------------------------------------------------------------------------
    */

    public function academicYear(): BelongsTo
    {
        return $this->belongsTo(AcademicYear::class);
    }

    public function academicPeriod(): BelongsTo
    {
        return $this->belongsTo(AcademicPeriod::class);
    }

    public function gradingSystem(): BelongsTo
    {
        return $this->belongsTo(GradingSystem::class);
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function publisher(): BelongsTo
    {
        return $this->belongsTo(User::class, 'published_by');
    }

    public function scopes(): HasMany
    {
        return $this->hasMany(ExamScope::class);
    }

    public function marks(): HasMany
    {
        return $this->hasMany(ExamMark::class);
    }

    /*
    |--------------------------------------------------------------------------
    | Scopes
    |--------------------------------------------------------------------------
    */

    public function scopeActive(Builder $query): Builder
    {
        return $query->whereIn('status', ['scheduled', 'ongoing']);
    }

    public function scopePublished(Builder $query): Builder
    {
        return $query->where('status', 'published');
    }

    public function scopeOfType(Builder $query, string $type): Builder
    {
        return $query->where('exam_type', $type);
    }

    public function scopeForYear(Builder $query, int $yearId): Builder
    {
        return $query->where('academic_year_id', $yearId);
    }

    /**
     * @param  array<string, mixed>  $filters
     */
    public function scopeFiltered(Builder $query, array $filters): Builder
    {
        $search = trim((string) ($filters['search'] ?? ''));

        if ($search !== '') {
            $term = '%' . addcslashes($search, '\\%_') . '%';

            $query->where(function (Builder $query) use ($term): void {
                $query->where('name', 'like', $term)
                    ->orWhere('code', 'like', $term);
            });
        }

        if (!empty($filters['academic_year_id'])) {
            $query->where('academic_year_id', (int) $filters['academic_year_id']);
        }

        if (!empty($filters['academic_period_id'])) {
            $query->where('academic_period_id', (int) $filters['academic_period_id']);
        }

        if (
            !empty($filters['exam_type'])
            && in_array($filters['exam_type'], self::EXAM_TYPES, true)
        ) {
            $query->where('exam_type', $filters['exam_type']);
        }

        if (
            !empty($filters['status'])
            && in_array($filters['status'], self::STATUSES, true)
        ) {
            $query->where('status', $filters['status']);
        }

        $sort = (string) ($filters['sort'] ?? self::DEFAULT_SORT);
        $direction = strtolower((string) ($filters['dir'] ?? self::DEFAULT_SORT_DIRECTION));

        if (!in_array($sort, self::SORTS, true)) {
            $sort = self::DEFAULT_SORT;
        }

        if (!in_array($direction, self::SORT_DIRECTIONS, true)) {
            $direction = self::DEFAULT_SORT_DIRECTION;
        }

        return $query->orderBy('exams.' . $sort, $direction);
    }

    /*
    |--------------------------------------------------------------------------
    | Helpers
    |--------------------------------------------------------------------------
    */

    /**
     * A general exam has no scope rows — it applies to all eligible students.
     */
    public function isGeneral(): bool
    {
        return !$this->scopes()->exists();
    }

    /**
     * Whether this exam applies to a specific student.
     * True if general, or if any of the student's classes / programmes sit
     * in the exam's scopes.
     */
    public function appliesTo(Student $student): bool
    {
        if ($this->isGeneral()) {
            return true;
        }

        $scopes = $this->scopes()->get();

        $classIds = $student->classEnrolments()
            ->whereIn('status', ['enrolled', 'repeated'])
            ->pluck('class_id')
            ->all();

        $programmeIds = $student->programmeEnrolments()
            ->whereIn('status', ['enrolled', 'deferred'])
            ->pluck('programme_id')
            ->all();

        foreach ($scopes as $scope) {
            if ($scope->scope_type === 'class' && in_array($scope->scope_id, $classIds, false)) {
                return true;
            }

            if ($scope->scope_type === 'programme' && in_array($scope->scope_id, $programmeIds, false)) {
                return true;
            }
        }

        return false;
    }

    /**
     * Resolve the grading system for this exam — exam-specific wins,
     * otherwise the institution's default.
     */
    public function resolveGradingSystem(): ?GradingSystem
    {
        return $this->gradingSystem ?? GradingSystem::getDefault();
    }

    /**
     * Resolve the grading system for a specific marks-entry context.
     *
     * Priority order (highest first):
     *   1. this exam's own grading system
     *   2. the markable's grading system — Subject or Unit
     *   3. the context's grading system — ClassModel, Programme or Course
     *      (with the class's curriculum grading system as part of the
     *      class step, via ClassModel::resolveGradingSystem())
     *   4. global default
     *
     * The markable's and context's own resolveGradingSystem() helpers
     * are NOT used directly for steps 2 and 3 — because both fall back
     * to the global default, which would short-circuit the next step
     * in the chain. Only the explicit grading-system relation (plus
     * curriculum for the class) is checked at each step.
     *
     * @param  Model|null  $markable  Subject or Unit
     * @param  Model|null  $context   ClassModel | Programme | Course
     */
    public function resolveGradingSystemFor(
        ?Model $markable = null,
        ?Model $context = null,
    ): ?GradingSystem {
        // 1. Exam's own grading system.
        if ($this->gradingSystem) {
            return $this->gradingSystem;
        }

        // 2. The markable's explicit grading system (subject / unit).
        if (
            $markable !== null
            && method_exists($markable, 'gradingSystem')
            && $markable->gradingSystem
        ) {
            return $markable->gradingSystem;
        }

        if ($context !== null) {
            $resolved = method_exists($context, 'resolveGradingSystem')
                ? $context->resolveGradingSystem()
                : (method_exists($context, 'gradingSystem')
                    ? $context->gradingSystem
                    : null);

            if ($resolved) {
                return $resolved;
            }
        }

        // 4. Global default.
        return GradingSystem::getDefault();
    }
}