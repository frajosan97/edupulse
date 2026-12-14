<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\Pivot;

class ClassStream extends Pivot
{
    public const RESOURCE_COLUMNS = [
        'id',
        'class_id',
        'stream_id',
        'capacity',
        'is_active',
        'created_at',
    ];

    public const SORTS = [
        'class_id',
        'stream_id',
        'capacity',
        'is_active',
        'created_at',
    ];

    public const SORT_DIRECTIONS = ['asc', 'desc'];

    public const DEFAULT_SORT = 'class_id';
    public const DEFAULT_SORT_DIRECTION = 'asc';
    public const DEFAULT_PAGE_SIZE = 10;
    public const PAGE_SIZES = [10, 25, 50, 100];

    protected $table = 'class_streams';

    public $incrementing = true;

    protected $fillable = [
        'class_id',
        'stream_id',
        'capacity',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'capacity' => 'integer',
            'is_active' => 'boolean',
        ];
    }

    /*
    |--------------------------------------------------------------------------
    | Relationships
    |--------------------------------------------------------------------------
    */

    /**
     * @return BelongsTo<ClassModel, $this>
     */
    public function class(): BelongsTo
    {
        return $this->belongsTo(ClassModel::class, 'class_id');
    }

    /**
     * @return BelongsTo<Stream, $this>
     */
    public function stream(): BelongsTo
    {
        return $this->belongsTo(Stream::class);
    }

    /**
     * @return HasMany<StudentClassEnrolment, $this>
     */
    public function enrolments(): HasMany
    {
        return $this->hasMany(StudentClassEnrolment::class, 'class_stream_id');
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

    public function scopeForClass(Builder $query, int $classId): Builder
    {
        return $query->where('class_id', $classId);
    }

    public function scopeForStream(Builder $query, int $streamId): Builder
    {
        return $query->where('stream_id', $streamId);
    }

    /**
     * Reusable filter scope for the index controller.
     *
     * @param  array<string, mixed>  $filters
     */
    public function scopeFiltered(Builder $query, array $filters): Builder
    {
        if (!empty($filters['class_id'])) {
            $query->where('class_id', (int) $filters['class_id']);
        }

        if (!empty($filters['stream_id'])) {
            $query->where('stream_id', (int) $filters['stream_id']);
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

        return $query->orderBy('class_streams.' . $sort, $direction);
    }

    /*
    |--------------------------------------------------------------------------
    | Helpers
    |--------------------------------------------------------------------------
    */

    /**
     * Number of enrolled students currently in this class stream.
     */
    public function getEnrolledCountAttribute(): int
    {
        return $this->enrolments()
            ->whereIn('status', ['enrolled', 'repeated'])
            ->count();
    }

    /**
     * Whether the stream has reached its capacity.
     */
    public function getIsFullAttribute(): bool
    {
        return $this->capacity !== null
            && $this->enrolled_count >= $this->capacity;
    }

    /**
     * Remaining seats.
     */
    public function getAvailableSlotsAttribute(): ?int
    {
        return $this->capacity !== null
            ? max(0, $this->capacity - $this->enrolled_count)
            : null;
    }
}