<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Subject extends Model
{
    use HasFactory, SoftDeletes;

    public const RESOURCE_COLUMNS = [
        'id',
        'department_id',
        'curriculum_id',
        'pathway_id',
        'grading_system_id',
        'name',
        'code',
        'short_name',
        'type',
        'is_active',
        'created_at',
    ];

    public const SORTS = [
        'name',
        'code',
        'short_name',
        'type',
        'is_active',
        'created_at',
    ];

    public const SORT_DIRECTIONS = ['asc', 'desc'];

    public const DEFAULT_SORT = 'name';
    public const DEFAULT_SORT_DIRECTION = 'asc';
    public const DEFAULT_PAGE_SIZE = 10;
    public const PAGE_SIZES = [10, 25, 50, 100];

    public const TYPES = ['core', 'elective'];

    protected $fillable = [
        'department_id',
        'name',
        'code',
        'short_name',
        'description',
        'curriculum_id',
        'pathway_id',
        'grading_system_id',
        'type',
        'has_theory',
        'has_practical',
        'theory_hours',
        'practical_hours',
        'passing_score',
        'max_score',
        'theory_weightage',
        'practical_weightage',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'has_theory' => 'boolean',
            'has_practical' => 'boolean',
            'theory_hours' => 'integer',
            'practical_hours' => 'integer',
            'passing_score' => 'float',
            'max_score' => 'float',
            'theory_weightage' => 'float',
            'practical_weightage' => 'float',
            'is_active' => 'boolean',
        ];
    }

    /* ────────────────────────────────────────────────────────────────────
     | Relationships
     | ──────────────────────────────────────────────────────────────────── */

    public function department(): BelongsTo
    {
        return $this->belongsTo(Department::class);
    }

    public function curriculum(): BelongsTo
    {
        return $this->belongsTo(Curriculum::class);
    }

    public function pathway(): BelongsTo
    {
        return $this->belongsTo(Pathway::class);
    }

    public function gradingSystem(): BelongsTo
    {
        return $this->belongsTo(GradingSystem::class);
    }

    public function teacherAssignments(): HasMany
    {
        return $this->hasMany(TeacherSubjectAssignment::class);
    }

    public function studentSubjects(): HasMany
    {
        return $this->hasMany(StudentSubject::class);
    }

    /* ────────────────────────────────────────────────────────────────────
     | Scopes
     | ──────────────────────────────────────────────────────────────────── */

    public function scopeActive(Builder $query): Builder
    {
        return $query->where('is_active', true);
    }

    public function scopeInactive(Builder $query): Builder
    {
        return $query->where('is_active', false);
    }

    public function scopeOfType(Builder $query, string $type): Builder
    {
        return $query->where('type', $type);
    }

    public function scopeCore(Builder $query): Builder
    {
        return $query->where('type', 'core');
    }

    public function scopeElective(Builder $query): Builder
    {
        return $query->where('type', 'elective');
    }

    public function scopeForDepartment(Builder $query, int $departmentId): Builder
    {
        return $query->where('department_id', $departmentId);
    }

    public function scopeForCurriculum(Builder $query, int $curriculumId): Builder
    {
        return $query->where('curriculum_id', $curriculumId);
    }

    public function scopeForPathway(Builder $query, int $pathwayId): Builder
    {
        return $query->where('pathway_id', $pathwayId);
    }

    public function scopeWithoutPathway(Builder $query): Builder
    {
        return $query->whereNull('pathway_id');
    }

    public function scopeWithPractical(Builder $query): Builder
    {
        return $query->where('has_practical', true);
    }

    public function scopeSearch(Builder $query, string $term): Builder
    {
        return $query->where(function (Builder $q) use ($term): void {
            $q->where('name', 'like', "%{$term}%")
                ->orWhere('code', 'like', "%{$term}%")
                ->orWhere('short_name', 'like', "%{$term}%");
        });
    }

    /**
     * Subjects eligible to be synced to a school-level student's class
     * enrolment.
     */
    public function scopeForSchoolSync(
        Builder $query,
        int $curriculumId,
        ?int $pathwayId,
        bool $requirePathway = false,
    ): Builder {
        return $query
            ->where('is_active', true)
            ->where(function (Builder $q) use ($curriculumId) {
                $q->where('curriculum_id', $curriculumId)
                    ->orWhereNull('curriculum_id');
            })
            ->when($requirePathway, function (Builder $q) use ($pathwayId) {
                $q->where(function (Builder $q) use ($pathwayId) {
                    $q->where('pathway_id', $pathwayId)
                        ->orWhereNull('pathway_id');
                });
            });
        // ->when(!$requirePathway, function (Builder $q) {
        //     $q->whereNull('pathway_id');
        // });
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
                    ->orWhere('code', 'like', $term)
                    ->orWhere('short_name', 'like', $term);
            });
        }

        if (!empty($filters['department_id'])) {
            $query->where('department_id', (int) $filters['department_id']);
        }

        if (!empty($filters['curriculum_id'])) {
            $query->where('curriculum_id', (int) $filters['curriculum_id']);
        }

        if (!empty($filters['pathway_id'])) {
            $query->where('pathway_id', (int) $filters['pathway_id']);
        }

        if (!empty($filters['grading_system_id'])) {
            $query->where('grading_system_id', (int) $filters['grading_system_id']);
        }

        $type = (string) ($filters['type'] ?? '');
        if ($type !== '' && in_array($type, self::TYPES, true)) {
            $query->where('type', $type);
        }

        if (
            array_key_exists('is_active', $filters)
            && $filters['is_active'] !== null
            && $filters['is_active'] !== ''
        ) {
            $query->where(
                'is_active',
                filter_var($filters['is_active'], FILTER_VALIDATE_BOOLEAN)
            );
        }

        $sort = (string) ($filters['sort'] ?? self::DEFAULT_SORT);
        $direction = strtolower((string) ($filters['dir'] ?? self::DEFAULT_SORT_DIRECTION));

        if (!in_array($sort, self::SORTS, true)) {
            $sort = self::DEFAULT_SORT;
        }

        if (!in_array($direction, self::SORT_DIRECTIONS, true)) {
            $direction = self::DEFAULT_SORT_DIRECTION;
        }

        return $query->orderBy('subjects.' . $sort, $direction);
    }

    /* ────────────────────────────────────────────────────────────────────
     | Accessors
     | ──────────────────────────────────────────────────────────────────── */

    public function getDisplayNameAttribute(): string
    {
        return $this->short_name
            ? "{$this->name} ({$this->short_name})"
            : $this->name;
    }

    public function getTotalHoursAttribute(): int
    {
        return (int) ($this->theory_hours ?? 0) + (int) ($this->practical_hours ?? 0);
    }

    public function getIsCompositeAttribute(): bool
    {
        return $this->has_theory && $this->has_practical;
    }

    /* ────────────────────────────────────────────────────────────────────
     | Helpers
     | ──────────────────────────────────────────────────────────────────── */

    public function isCore(): bool
    {
        return $this->type === 'core';
    }

    public function isElective(): bool
    {
        return $this->type === 'elective';
    }

    public function belongsToDepartment(): bool
    {
        return $this->department_id !== null;
    }

    public function resolveGradingSystem(): ?GradingSystem
    {
        return $this->gradingSystem
            ?? $this->curriculum?->gradingSystem
            ?? GradingSystem::getDefault();
    }

    public function computeWeightedScore(?float $theoryScore, ?float $practicalScore): ?float
    {
        if (!$this->has_theory && !$this->has_practical) {
            return null;
        }

        $theoryWeight = $this->theory_weightage ?? 100;
        $practicalWeight = $this->practical_weightage ?? 0;

        if (!$this->has_practical) {
            return $theoryScore;
        }

        if (!$this->has_theory) {
            return $practicalScore;
        }

        $total = ($theoryScore ?? 0) * ($theoryWeight / 100)
            + ($practicalScore ?? 0) * ($practicalWeight / 100);

        return round($total, 2);
    }
}