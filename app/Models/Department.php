<?php

namespace App\Models;

use App\Concerns\HasSchoolImages;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Department extends Model
{
    use HasFactory, SoftDeletes, HasSchoolImages;

    public const SORTS = ['name', 'code', 'is_active', 'created_at'];
    public const SORT_DIRECTIONS = ['asc', 'desc'];
    public const DEFAULT_SORT = 'name';
    public const DEFAULT_SORT_DIRECTION = 'asc';
    public const DEFAULT_PAGE_SIZE = 10;
    public const PAGE_SIZES = [10, 25, 50, 100];

    protected $primaryImageType = 'banner';

    protected $appends = ['image_url'];

    protected $fillable = [
        'faculty_id',
        'school_id',
        'head_of_department_id',
        'name',
        'code',
        'description',
        'email',
        'phone',
        'is_active',
    ];

    protected $casts = [
        'is_active' => 'boolean',
    ];

    // ---------------------------------------------------------------------
    // Relationships
    // ---------------------------------------------------------------------

    public function faculty(): BelongsTo
    {
        return $this->belongsTo(Faculty::class);
    }

    public function school(): BelongsTo
    {
        return $this->belongsTo(School::class);
    }

    public function headOfDepartment(): BelongsTo
    {
        return $this->belongsTo(User::class, 'head_of_department_id');
    }

    public function programmes(): HasMany
    {
        return $this->hasMany(Programme::class);
    }

    public function subjects(): HasMany
    {
        return $this->hasMany(Subject::class);
    }

    // ---------------------------------------------------------------------
    // Scopes
    // ---------------------------------------------------------------------

    public function scopeActive($query)
    {
        return $query->where('is_active', true);
    }

    public function scopeForFaculty($query, int $facultyId)
    {
        return $query->where('faculty_id', $facultyId);
    }

    public function scopeForSchool($query, int $schoolId)
    {
        return $query->where('school_id', $schoolId);
    }

    public function scopeOrdered($query)
    {
        return $query->orderBy('name');
    }

    // ---------------------------------------------------------------------
    // Accessors
    // ---------------------------------------------------------------------

    public function getDisplayNameAttribute(): string
    {
        return "{$this->name} ({$this->code})";
    }

    /**
     * Full hierarchical label, e.g. "FOE / SOE / DOE".
     */
    public function getFullLabelAttribute(): string
    {
        $parts = array_filter([
            $this->faculty?->code,
            $this->school?->code,
            $this->code,
        ]);

        return implode(' / ', $parts);
    }

    public function getProgrammeCountAttribute(): int
    {
        return $this->programmes()->count();
    }

    public function getSubjectCountAttribute(): int
    {
        return $this->subjects()->count();
    }

    // ---------------------------------------------------------------------
    // Helpers
    // ---------------------------------------------------------------------

    /**
     * A department can belong to a faculty, a school, or both.
     */
    public function belongsToFaculty(): bool
    {
        return $this->faculty_id !== null;
    }

    public function belongsToSchool(): bool
    {
        return $this->school_id !== null;
    }

    public function hasHeadOfDepartment(): bool
    {
        return $this->head_of_department_id !== null;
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

        if (($facultyId = $filters['faculty_id'] ?? null) !== null) {
            $query->where('faculty_id', (int) $facultyId);
        }

        if (($schoolId = $filters['school_id'] ?? null) !== null) {
            $query->where('school_id', (int) $schoolId);
        }

        if (($hodId = $filters['head_of_department_id'] ?? null) !== null) {
            $query->where('head_of_department_id', (int) $hodId);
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

        return $query->orderBy('departments.' . $sort, $direction);
    }

    public function canBeDeleted(): bool
    {
        return $this->programmes()->count() === 0
            && $this->subjects()->count() === 0;
    }
}