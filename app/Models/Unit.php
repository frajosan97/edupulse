<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Unit extends Model
{
    use HasFactory, SoftDeletes;

    public const SORTS = ['name', 'code', 'credit_hours', 'is_active', 'created_at'];
    public const SORT_DIRECTIONS = ['asc', 'desc'];
    public const DEFAULT_SORT = 'name';
    public const DEFAULT_SORT_DIRECTION = 'asc';
    public const DEFAULT_PAGE_SIZE = 10;
    public const PAGE_SIZES = [10, 25, 50, 100];

    protected $fillable = [
        'programme_id',
        'course_id',
        'grading_system_id',
        'name',
        'code',
        'credit_hours',
        'contact_hours',
        'description',
        'is_active',
    ];

    protected $casts = [
        'credit_hours' => 'integer',
        'contact_hours' => 'integer',
        'is_active' => 'boolean',
    ];

    // ---------------------------------------------------------------------
    // Relationships
    // ---------------------------------------------------------------------

    public function programme(): BelongsTo
    {
        return $this->belongsTo(Programme::class);
    }

    public function course(): BelongsTo
    {
        return $this->belongsTo(Course::class);
    }

    public function gradingSystem(): BelongsTo
    {
        return $this->belongsTo(GradingSystem::class);
    }

    public function studentUnits(): HasMany
    {
        return $this->hasMany(StudentUnit::class);
    }

    public function lecturerAssignments(): HasMany
    {
        return $this->hasMany(LecturerUnitAssignment::class);
    }

    // ---------------------------------------------------------------------
    // Scopes
    // ---------------------------------------------------------------------

    public function scopeActive(Builder $query): Builder
    {
        return $query->where('is_active', true);
    }

    public function scopeForProgramme(Builder $query, int $programmeId): Builder
    {
        return $query->where('programme_id', $programmeId);
    }

    public function scopeForCourse(Builder $query, int $courseId): Builder
    {
        return $query->where('course_id', $courseId);
    }

    public function scopeProgrammeLevel(Builder $query): Builder
    {
        return $query->whereNull('course_id');
    }

    public function scopeCourseLevel(Builder $query): Builder
    {
        return $query->whereNotNull('course_id');
    }

    public function scopeOrdered(Builder $query): Builder
    {
        return $query->orderBy('code');
    }

    /**
     * Units eligible for a given programme enrolment.
     *
     * Inclusion rules (additive):
     *  - is_active = true
     *  - programme matches OR is null (shared units)
     *  - course matches OR is null (programme-level units apply to all
     *    courses in that programme)
     *
     * NOTE: When the enrolment has NO course (programme-level enrolment),
     * we do NOT restrict to programme-level units only — all units in the
     * programme are eligible. Restricting to `course_id IS NULL` here was
     * the bug that hid every course-level unit.
     *
     * @param  int|null  $periodId  Reserved for future academic-period filtering.
     */
    public function scopeForProgrammeEnrolment(
        Builder $query,
        StudentProgrammeEnrolment $enrolment,
        ?int $periodId = null,
    ): Builder {
        return $query
            ->where('is_active', true)
            ->when(
                $enrolment->programme_id !== null,
                fn(Builder $q) => $q->where(function (Builder $q) use ($enrolment) {
                    $q->where('programme_id', $enrolment->programme_id)
                        ->orWhereNull('programme_id');
                }),
                // No programme on the enrolment → match nothing rather than
                // leaking every unit in the database.
                fn(Builder $q) => $q->whereRaw('1 = 0')
            )
            ->when(
                $enrolment->course_id !== null,
                fn(Builder $q) => $q->where(function (Builder $q) use ($enrolment) {
                    $q->where('course_id', $enrolment->course_id)
                        ->orWhereNull('course_id');
                })
                // When the enrolment has no course, no course filter is applied,
                // so both programme-level and course-level units are included.
            );
    }

    public function scopeFiltered(Builder $query, array $filters): Builder
    {
        $search = trim((string) ($filters['search'] ?? ''));
        if ($search !== '') {
            $term = '%' . addcslashes($search, '\\%_') . '%';
            $query->where(function (Builder $q) use ($term) {
                $q->where('name', 'like', $term)
                    ->orWhere('code', 'like', $term);
            });
        }

        if (($programmeId = $filters['programme_id'] ?? null) !== null) {
            $query->where('programme_id', (int) $programmeId);
        }

        if (($courseId = $filters['course_id'] ?? null) !== null) {
            $query->where('course_id', (int) $courseId);
        }

        if (
            array_key_exists('is_active', $filters)
            && $filters['is_active'] !== null
            && $filters['is_active'] !== ''
        ) {
            $query->where('is_active', filter_var($filters['is_active'], FILTER_VALIDATE_BOOLEAN));
        }

        $sort = (string) ($filters['sort'] ?? self::DEFAULT_SORT);
        if (!in_array($sort, self::SORTS, true)) {
            $sort = self::DEFAULT_SORT;
        }

        $direction = strtolower((string) ($filters['dir'] ?? self::DEFAULT_SORT_DIRECTION));
        if (!in_array($direction, self::SORT_DIRECTIONS, true)) {
            $direction = self::DEFAULT_SORT_DIRECTION;
        }

        return $query->orderBy('units.' . $sort, $direction);
    }

    // ---------------------------------------------------------------------
    // Accessors
    // ---------------------------------------------------------------------

    public function getDisplayNameAttribute(): string
    {
        return "{$this->name} ({$this->code})";
    }

    /**
     * Full hierarchical label, e.g. "BSC-CS / SEC / CS101".
     */
    public function getFullLabelAttribute(): string
    {
        $parts = array_filter([
            $this->programme?->code,
            $this->course?->code,
            $this->code,
        ]);

        return implode(' / ', $parts);
    }

    /**
     * Alias kept for the frontend, which reads `credits`.
     */
    public function getCreditsAttribute(): ?int
    {
        return $this->credit_hours;
    }

    public function getActiveRegistrationCountAttribute(): int
    {
        return $this->studentUnits()->where('status', 'registered')->count();
    }

    // ---------------------------------------------------------------------
    // Helpers
    // ---------------------------------------------------------------------

    /**
     * A unit is either programme-level (no course) or course-level.
     */
    public function isProgrammeLevel(): bool
    {
        return $this->course_id === null;
    }

    public function isCourseLevel(): bool
    {
        return $this->course_id !== null;
    }

    public function canBeDeleted(): bool
    {
        return $this->studentUnits()->count() === 0
            && $this->lecturerAssignments()->count() === 0;
    }

    /**
     * Get the grading system this unit resolves to:
     * unit-specific first, then the global default.
     */
    public function resolveGradingSystem(): ?GradingSystem
    {
        return $this->gradingSystem
            ?? GradingSystem::getDefault();
    }
}