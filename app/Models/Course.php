<?php

namespace App\Models;

use App\Concerns\HasSchoolImages;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Course extends Model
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
        'programme_id',
        'name',
        'code',
        'description',
        'is_active',
    ];

    protected $casts = [
        'is_active' => 'boolean',
    ];

    // ---------------------------------------------------------------------
    // Relationships
    // ---------------------------------------------------------------------

    public function programme(): BelongsTo
    {
        return $this->belongsTo(Programme::class);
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

    public function scopeForProgramme($query, int $programmeId)
    {
        return $query->where('programme_id', $programmeId);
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

        if (($programmeId = $filters['programme_id'] ?? null) !== null) {
            $query->where('programme_id', (int) $programmeId);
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

        return $query->orderBy('courses.' . $sort, $direction);
    }

    // ---------------------------------------------------------------------
    // Accessors
    // ---------------------------------------------------------------------

    public function getDisplayNameAttribute(): string
    {
        return "{$this->name} ({$this->code})";
    }

    /**
     * Full label including programme, e.g. "BSC-CS / SEC".
     */
    public function getFullLabelAttribute(): string
    {
        return $this->programme
            ? "{$this->programme->code} / {$this->code}"
            : $this->code;
    }

    public function getEnrolmentCountAttribute(): int
    {
        return $this->enrolments()->count();
    }

    // ---------------------------------------------------------------------
    // Helpers
    // ---------------------------------------------------------------------

    public function canBeDeleted(): bool
    {
        return $this->units()->count() === 0;
    }
}