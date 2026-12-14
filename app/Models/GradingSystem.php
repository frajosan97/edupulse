<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

class GradingSystem extends Model
{
    use HasFactory, SoftDeletes;

    public const RESOURCE_COLUMNS = [
        'id',
        'name',
        'code',
        'type',
        'description',
        'is_default',
        'is_active',
        'created_at',
    ];

    public const TYPES = ['844', 'cbc', 'gpa'];

    public const SORTS = [
        'name',
        'code',
        'type',
        'is_default',
        'is_active',
        'created_at',
    ];

    public const SORT_DIRECTIONS = ['asc', 'desc'];

    public const DEFAULT_SORT = 'name';
    public const DEFAULT_SORT_DIRECTION = 'asc';
    public const DEFAULT_PAGE_SIZE = 10;
    public const PAGE_SIZES = [10, 25, 50, 100];

    protected $fillable = [
        'name',
        'code',
        'type',
        'description',
        'is_default',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'is_default' => 'boolean',
            'is_active' => 'boolean',
        ];
    }

    /**
     * Per-instance cache of ordered scales, so gradeForScore()
     * doesn't re-query on every call within a request/loop.
     */
    protected ?Collection $scalesCache = null;

    /**
     * Same caching for classifications.
     */
    protected ?Collection $classificationsCache = null;

    /*
    |--------------------------------------------------------------------------
    | Relationships
    |--------------------------------------------------------------------------
    */

    /**
     * @return HasMany<GradingScale, $this>
     */
    public function scales(): HasMany
    {
        return $this->hasMany(GradingScale::class);
    }

    /**
     * @return HasMany<GradingClassification, $this>
     */
    public function classifications(): HasMany
    {
        return $this->hasMany(GradingClassification::class);
    }

    /*
    |--------------------------------------------------------------------------
    | Scopes
    |--------------------------------------------------------------------------
    */

    public function scopeActive(Builder $query): Builder
    {
        return $query->where('is_active', true);
    }

    public function scopeInactive(Builder $query): Builder
    {
        return $query->where('is_active', false);
    }

    public function scopeDefault(Builder $query): Builder
    {
        return $query->where('is_default', true);
    }

    public function scopeOfType(Builder $query, string $type): Builder
    {
        return $query->where('type', $type);
    }

    public function scopeOrdered(Builder $query): Builder
    {
        return $query->orderBy('name');
    }

    public function scopeFiltered(Builder $query, array $filters): Builder
    {
        $search = trim((string) ($filters['search'] ?? ''));

        if ($search !== '') {
            $term = '%' . addcslashes($search, '\\%_') . '%';

            $query->where(function (Builder $query) use ($term): void {
                $query->where('name', 'like', $term)
                    ->orWhere('code', 'like', $term)
                    ->orWhere('description', 'like', $term);
            });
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

        if (
            array_key_exists('is_default', $filters)
            && $filters['is_default'] !== null
            && $filters['is_default'] !== ''
        ) {
            $query->where(
                'is_default',
                filter_var($filters['is_default'], FILTER_VALIDATE_BOOLEAN)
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

        return $query->orderBy('grading_systems.' . $sort, $direction);
    }

    /*
    |--------------------------------------------------------------------------
    | Accessors
    |--------------------------------------------------------------------------
    */

    public function getDisplayNameAttribute(): string
    {
        return "{$this->name} ({$this->code})";
    }

    /*
    |--------------------------------------------------------------------------
    | Helpers
    |--------------------------------------------------------------------------
    */

    public static function getDefault(): ?self
    {
        return static::active()->default()->first()
            ?? static::active()->first();
    }

    public function makeDefault(): bool
    {
        return DB::transaction(function () {
            static::where('id', '!=', $this->id)
                ->where('type', $this->type)
                ->update(['is_default' => false]);

            return $this->update(['is_default' => true]);
        });
    }

    public function gradeForScore(float $score): ?GradingScale
    {
        return $this->scales()
            ->where('minimum_score', '<=', $score)
            ->where('maximum_score', '>=', $score)
            ->ordered()
            ->first();
    }

    public function classificationForValue(float $value): ?GradingClassification
    {
        return $this->classifications()
            ->where('minimum_value', '<=', $value)
            ->where('maximum_value', '>=', $value)
            ->ordered()
            ->first();
    }

    public function gradeNameForScore(float $score): ?string
    {
        return $this->gradeForScore($score)?->grade;
    }

    public function gradeForScoreCached(float $score): ?GradingScale
    {
        $this->scalesCache ??= $this->scales()->ordered()->get();

        return $this->scalesCache->first(
            fn(GradingScale $scale) => $scale->matchesScore($score)
        );
    }

    public function refreshCaches(): void
    {
        $this->scalesCache = null;
        $this->classificationsCache = null;
    }

    protected static function booted(): void
    {
        static::saved(fn(self $model) => $model->refreshCaches());
        static::deleted(fn(self $model) => $model->refreshCaches());
    }
}