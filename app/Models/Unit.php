<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Unit extends Model
{
    use HasFactory, SoftDeletes;

    public const SORTS = ['name', 'code', 'is_active', 'created_at'];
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

    public function scopeActive($query)
    {
        return $query->where('is_active', true);
    }

    public function scopeForProgramme($query, int $programmeId)
    {
        return $query->where('programme_id', $programmeId);
    }

    public function scopeForCourse($query, int $courseId)
    {
        return $query->where('course_id', $courseId);
    }

    public function scopeProgrammeLevel($query)
    {
        return $query->whereNull('course_id');
    }

    public function scopeCourseLevel($query)
    {
        return $query->whereNotNull('course_id');
    }

    public function scopeOrdered($query)
    {
        return $query->orderBy('code');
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
     * unit-specific first, then the programme's default, then the global default.
     */
    public function resolveGradingSystem(): ?GradingSystem
    {
        return $this->gradingSystem
            ?? GradingSystem::getDefault();
    }
}