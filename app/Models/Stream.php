<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Str;

class Stream extends Model
{
    use HasFactory;

    public const RESOURCE_COLUMNS = [
        'id',
        'name',
        'code',
        'is_active',
        'created_at',
    ];

    public const SORTS = [
        'name',
        'code',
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
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'is_active' => 'boolean',
        ];
    }

    /*
    |--------------------------------------------------------------------------
    | Boot
    |--------------------------------------------------------------------------
    */

    protected static function booted(): void
    {
        static::creating(function (self $stream): void {
            if (blank($stream->code)) {
                $stream->code = static::generateCode($stream);
            }
        });

        static::updating(function (self $stream): void {
            if (blank($stream->code)) {
                $stream->code = static::generateCode($stream);
            }
        });
    }

    /**
     * Generate a unique stream code from the stream name.
     *
     * Format: {NAME_SLUG}
     *   e.g.  NORTH   /   SOUTH   /   EAST
     *
     * Collisions get a numeric suffix:
     *   NORTH-2, NORTH-3, …
     */
    public static function generateCode(self $stream): string
    {
        $base = Str::upper(Str::slug((string) $stream->name, '-')) ?: 'STREAM';

        $candidate = $base;
        $suffix = 1;

        while (
            static::query()
                ->where('code', $candidate)
                ->when($stream->exists, fn($q) => $q->whereKeyNot($stream->getKey()))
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
     * @return BelongsToMany<ClassModel, $this, ClassStream>
     */
    public function classes(): BelongsToMany
    {
        return $this->belongsToMany(ClassModel::class, 'class_streams', 'stream_id', 'class_id')
            ->using(ClassStream::class)
            ->withPivot(['capacity', 'is_active'])
            ->withTimestamps();
    }

    /**
     * @return HasMany<ClassStream, $this>
     */
    public function classStreams(): HasMany
    {
        return $this->hasMany(ClassStream::class, 'stream_id');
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

    public function scopeOrdered(Builder $query): Builder
    {
        return $query->orderBy('name');
    }

    /**
     * Reusable filter scope for the index controller.
     *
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

        return $query->orderBy('streams.' . $sort, $direction);
    }
}