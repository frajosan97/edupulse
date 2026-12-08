<?php

namespace App\Models;

use App\Concerns\HasSchoolImages;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Programme extends Model
{
    use HasFactory, SoftDeletes, HasSchoolImages;

    public const SORTS = ['name', 'code', 'award_type', 'is_active', 'created_at'];
    public const SORT_DIRECTIONS = ['asc', 'desc'];
    public const DEFAULT_SORT = 'name';
    public const DEFAULT_SORT_DIRECTION = 'asc';
    public const DEFAULT_PAGE_SIZE = 10;
    public const PAGE_SIZES = [10, 25, 50, 100];

    public const AWARD_TYPES = [
        'certificate',
        'diploma',
        'higher_diploma',
        'bachelor',
        'postgraduate_diploma',
        'masters',
        'phd',
    ];

    protected $primaryImageType = 'banner';

    protected $appends = ['image_url'];

    protected $fillable = [
        'department_id',
        'grading_system_id',
        'name',
        'code',
        'award_type',
        'duration_value',
        'duration_unit',
        'total_credit_hours',
        'description',
        'is_active',
    ];

    protected $casts = [
        'duration_value' => 'integer',
        'total_credit_hours' => 'integer',
        'is_active' => 'boolean',
    ];

    // ---------------------------------------------------------------------
    // Relationships
    // ---------------------------------------------------------------------

    public function department(): BelongsTo
    {
        return $this->belongsTo(Department::class);
    }

    public function gradingSystem(): BelongsTo
    {
        return $this->belongsTo(GradingSystem::class);
    }

    public function courses(): HasMany
    {
        return $this->hasMany(Course::class);
    }

    public function enrolments(): HasMany
    {
        return $this->hasMany(StudentProgrammeEnrolment::class);
    }

    public function units(): HasMany
    {
        return $this->hasMany(Unit::class);
    }

    // ---------------------------------------------------------------------
    // Scopes
    // ---------------------------------------------------------------------

    public function scopeActive($query)
    {
        return $query->where('is_active', true);
    }

    public function scopeForDepartment($query, int $departmentId)
    {
        return $query->where('department_id', $departmentId);
    }

    public function scopeOfAwardType($query, string $awardType)
    {
        return $query->where('award_type', $awardType);
    }

    public function scopeOrdered($query)
    {
        return $query->orderBy('name');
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

        if (($departmentId = $filters['department_id'] ?? null) !== null) {
            $query->where('department_id', (int) $departmentId);
        }

        $awardType = (string) ($filters['award_type'] ?? '');
        if (in_array($awardType, self::AWARD_TYPES, true)) {
            $query->where('award_type', $awardType);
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

        return $query->orderBy('programmes.' . $sort, $direction);
    }

    // ---------------------------------------------------------------------
    // Accessors
    // ---------------------------------------------------------------------

    public function getDisplayNameAttribute(): string
    {
        return "{$this->name} ({$this->code})";
    }

    public function getDurationLabelAttribute(): ?string
    {
        if (!$this->duration_value || !$this->duration_unit) {
            return null;
        }

        return "{$this->duration_value} {$this->duration_unit}";
    }

    public function getActiveEnrolmentCountAttribute(): int
    {
        return $this->enrolments()->where('status', 'enrolled')->count();
    }

    // ---------------------------------------------------------------------
    // Helpers
    // ---------------------------------------------------------------------

    public function canBeDeleted(): bool
    {
        return $this->courses()->count() === 0
            && $this->units()->count() === 0;
    }

    /**
     * Resolve the grading system: programme-specific → global default.
     */
    public function resolveGradingSystem(): ?GradingSystem
    {
        return $this->gradingSystem ?? GradingSystem::getDefault();
    }
}