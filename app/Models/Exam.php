<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Str;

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
    | Boot
    |--------------------------------------------------------------------------
    */

    protected static function booted(): void
    {
        static::creating(function (self $exam): void {
            if (blank($exam->code)) {
                $exam->code = static::generateCode($exam);
            }
        });

        static::updating(function (self $exam): void {
            if (blank($exam->code)) {
                $exam->code = static::generateCode($exam);
            }
        });
    }

    /**
     * Generate a unique exam code from the academic year,
     * academic period and exam type.
     *
     * Format: {YEAR}-{PERIOD}-{EXAM_TYPE}
     *
     * Examples:
     * 2026-TERM-1-MID-TERM
     * 2026-TERM-1-END-TERM
     * 2026-TERM-2-CAT
     *
     * Duplicate codes receive a numeric suffix:
     * 2026-TERM-1-MID-TERM-2
     * 2026-TERM-1-MID-TERM-3
     */
    public static function generateCode(self $exam): string
    {
        $academicYear = $exam->academicYear
            ?? AcademicYear::query()->find($exam->academic_year_id);

        $academicPeriod = $exam->academicPeriod
            ?? AcademicPeriod::query()->find($exam->academic_period_id);

        $year = $academicYear
            ? (
                $academicYear->start_date
                ? date('Y', strtotime((string) $academicYear->start_date))
                : $academicYear->name
            )
            : null;

        $period = $academicPeriod?->name;

        $examType = $exam->exam_type ?: 'EXAM';

        $parts = array_filter([
            $year,
            $period,
            $examType,
        ], fn($value) => filled($value));

        $base = Str::upper(
            implode('-', array_map(
                fn($value) => Str::slug((string) $value, '-'),
                $parts,
            ))
        );

        $base = $base ?: 'EXAM';

        $candidate = $base;
        $suffix = 1;

        while (
            static::query()
                ->withTrashed()
                ->where('code', $candidate)
                ->when(
                    $exam->exists,
                    fn(Builder $query) => $query->whereKeyNot($exam->getKey())
                )
                ->exists()
        ) {
            $suffix++;
            $candidate = "{$base}-{$suffix}";
        }

        return $candidate;
    }

    /*
    |--------------------------------------------------------------------------
    | Relationships
    |--------------------------------------------------------------------------
    */

    /**
     * @return BelongsTo<AcademicYear, $this>
     */
    public function academicYear(): BelongsTo
    {
        return $this->belongsTo(AcademicYear::class);
    }

    /**
     * @return BelongsTo<AcademicPeriod, $this>
     */
    public function academicPeriod(): BelongsTo
    {
        return $this->belongsTo(AcademicPeriod::class);
    }

    /**
     * @return BelongsTo<GradingSystem, $this>
     */
    public function gradingSystem(): BelongsTo
    {
        return $this->belongsTo(GradingSystem::class);
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function publisher(): BelongsTo
    {
        return $this->belongsTo(User::class, 'published_by');
    }

    /**
     * @return HasMany<ExamScope, $this>
     */
    public function scopes(): HasMany
    {
        return $this->hasMany(ExamScope::class);
    }

    /**
     * @return HasMany<ExamMark, $this>
     */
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
        return $query->whereIn('status', [
            'scheduled',
            'ongoing',
        ]);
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

    public function scopeForPeriod(Builder $query, int $periodId): Builder
    {
        return $query->where('academic_period_id', $periodId);
    }

    public function scopeForClass(Builder $query, int $classId): Builder
    {
        return $query->where(function (Builder $query) use ($classId): void {
            $query->whereDoesntHave('scopes')
                ->orWhereHas('scopes', function (Builder $scopeQuery) use ($classId): void {
                    $scopeQuery
                        ->where('scope_type', 'class')
                        ->where('scope_id', $classId);
                });
        });
    }

    /**
     * @param array<string, mixed> $filters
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
            $query->where(
                'academic_year_id',
                (int) $filters['academic_year_id']
            );
        }

        if (!empty($filters['academic_period_id'])) {
            $query->where(
                'academic_period_id',
                (int) $filters['academic_period_id']
            );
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
        $direction = strtolower(
            (string) ($filters['dir'] ?? self::DEFAULT_SORT_DIRECTION)
        );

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
    | Accessors
    |--------------------------------------------------------------------------
    */

    public function getDisplayNameAttribute(): string
    {
        return $this->name;
    }

    public function getFullLabelAttribute(): string
    {
        return "{$this->name} ({$this->code})";
    }

    /*
    |--------------------------------------------------------------------------
    | Helpers
    |--------------------------------------------------------------------------
    */

    /**
     * A general exam has no scope rows.
     */
    public function isGeneral(): bool
    {
        return !$this->scopes()->exists();
    }

    /**
     * Whether this exam applies to a specific student.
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
            if (
                $scope->scope_type === 'class'
                && in_array($scope->scope_id, $classIds, false)
            ) {
                return true;
            }

            if (
                $scope->scope_type === 'programme'
                && in_array($scope->scope_id, $programmeIds, false)
            ) {
                return true;
            }
        }

        return false;
    }

    /**
     * Resolve the grading system for this exam.
     */
    public function resolveGradingSystem(): ?GradingSystem
    {
        return $this->gradingSystem
            ?? GradingSystem::getDefault();
    }

    /**
     * Resolve the grading system for a specific marks-entry context.
     */
    public function resolveGradingSystemFor(
        ?Model $markable = null,
        ?Model $context = null,
    ): ?GradingSystem {
        // 1. Exam-specific grading system.
        if ($this->gradingSystem) {
            return $this->gradingSystem;
        }

        // 2. Markable-specific grading system (subject / unit).
        if (
            $markable !== null
            && method_exists($markable, 'gradingSystem')
            && $markable->gradingSystem
        ) {
            return $markable->gradingSystem;
        }

        // 3. Context-specific grading system.
        if ($context !== null) {
            $resolved = method_exists($context, 'resolveGradingSystem')
                ? $context->resolveGradingSystem()
                : (
                    method_exists($context, 'gradingSystem')
                    ? $context->gradingSystem
                    : null
                );

            if ($resolved) {
                return $resolved;
            }
        }

        // 4. Global default.
        return GradingSystem::getDefault();
    }
}
