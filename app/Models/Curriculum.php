<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Facades\DB;

class Curriculum extends Model
{
    use HasFactory;

    public const RESOURCE_COLUMNS = [
        'id',
        'grading_system_id',
        'name',
        'code',
        'description',
        'is_default',
        'is_active',
        'created_at',
    ];

    public const SORTS = [
        'name',
        'code',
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
        'grading_system_id',
        'name',
        'code',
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

    /* Relationships (unchanged) */
    public function gradingSystem(): BelongsTo
    {
        return $this->belongsTo(GradingSystem::class);
    }

    public function classes(): HasMany
    {
        return $this->hasMany(ClassModel::class, 'curriculum_id');
    }

    public function pathways(): HasMany
    {
        return $this->hasMany(Pathway::class, 'curriculum_id');
    }

    public function subjects(): HasMany
    {
        return $this->hasMany(Subject::class, 'curriculum_id');
    }

    /* Scopes */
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
                    ->orWhere('description', 'like', $term);
            });
        }

        if (!empty($filters['grading_system_id'])) {
            $query->where('grading_system_id', (int) $filters['grading_system_id']);
        }

        if (
            array_key_exists('is_active', $filters)
            && $filters['is_active'] !== null
            && $filters['is_active'] !== ''
        ) {
            $query->where('is_active', filter_var($filters['is_active'], FILTER_VALIDATE_BOOLEAN));
        }

        if (
            array_key_exists('is_default', $filters)
            && $filters['is_default'] !== null
            && $filters['is_default'] !== ''
        ) {
            $query->where('is_default', filter_var($filters['is_default'], FILTER_VALIDATE_BOOLEAN));
        }

        $sort = (string) ($filters['sort'] ?? self::DEFAULT_SORT);
        $direction = strtolower((string) ($filters['dir'] ?? self::DEFAULT_SORT_DIRECTION));

        if (!in_array($sort, self::SORTS, true)) {
            $sort = self::DEFAULT_SORT;
        }

        if (!in_array($direction, self::SORT_DIRECTIONS, true)) {
            $direction = self::DEFAULT_SORT_DIRECTION;
        }

        return $query->orderBy('curricula.' . $sort, $direction);
    }

    /* Helpers */
    public static function getDefault(): ?self
    {
        return static::active()->default()->first()
            ?? static::active()->first();
    }

    public function makeDefault(): bool
    {
        return DB::transaction(function (): bool {
            static::where('id', '!=', $this->id)->update(['is_default' => false]);

            return $this->update(['is_default' => true]);
        });
    }

    public function resolveGradingSystem(): ?GradingSystem
    {
        return $this->gradingSystem ?? GradingSystem::getDefault();
    }
}