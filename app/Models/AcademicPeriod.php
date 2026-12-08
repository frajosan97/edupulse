<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

class AcademicPeriod extends Model
{
    use HasFactory, SoftDeletes;

    public const RESOURCE_COLUMNS = [
        'id',
        'academic_year_id',
        'name',
        'code',
        'period_type',
        'sequence',
        'start_date',
        'end_date',
        'is_current',
        'status',
        'created_at',
    ];

    public const SORTS = [
        'name',
        'code',
        'period_type',
        'sequence',
        'start_date',
        'end_date',
        'is_current',
        'status',
        'created_at',
    ];

    public const PERIOD_TYPES = [
        'term',
        'semester',
        'trimester',
        'quarter',
    ];

    public const STATUSES = [
        'active',
        'completed',
        'upcoming',
    ];

    public const SORT_DIRECTIONS = ['asc', 'desc'];

    public const DEFAULT_SORT = 'sequence';
    public const DEFAULT_SORT_DIRECTION = 'asc';
    public const DEFAULT_PAGE_SIZE = 10;
    public const PAGE_SIZES = [10, 25, 50, 100];

    protected $fillable = [
        'academic_year_id',
        'name',
        'code',
        'period_type',
        'sequence',
        'start_date',
        'end_date',
        'is_current',
        'status',
    ];

    protected function casts(): array
    {
        return [
            'sequence' => 'integer',
            'start_date' => 'date',
            'end_date' => 'date',
            'is_current' => 'boolean',
        ];
    }

    /*
    |--------------------------------------------------------------------------
    | Relationships
    |--------------------------------------------------------------------------
    */

    /**
     * @return BelongsTo<AcademicYear, $this>
     */
    public function academicYear(): BelongsTo
    {
        return $this->belongsTo(AcademicYear::class);
    }

    /*
    |--------------------------------------------------------------------------
    | Scopes
    |--------------------------------------------------------------------------
    */

    public function scopeActive(Builder $query): Builder
    {
        return $query->where('status', 'active');
    }

    public function scopeCurrent(Builder $query): Builder
    {
        return $query->where('is_current', true);
    }

    public function scopeCompleted(Builder $query): Builder
    {
        return $query->where('status', 'completed');
    }

    public function scopeUpcoming(Builder $query): Builder
    {
        return $query->where('status', 'upcoming');
    }

    public function scopeOfType(Builder $query, string $type): Builder
    {
        return $query->where('period_type', $type);
    }

    public function scopeOrdered(Builder $query): Builder
    {
        return $query->orderBy('sequence');
    }

    /**
     * Periods currently within their date range.
     */
    public function scopeOngoing(Builder $query): Builder
    {
        $now = now();

        return $query->where('start_date', '<=', $now)
            ->where('end_date', '>=', $now);
    }

    public function scopeFiltered(
        Builder $query,
        array $filters
    ): Builder {
        $search = trim((string) ($filters['search'] ?? ''));

        if ($search !== '') {
            $term = '%' . addcslashes($search, '\\%_') . '%';

            $query->where(function (Builder $query) use ($term): void {
                $query->where('name', 'like', $term)
                    ->orWhere('code', 'like', $term)
                    ->orWhere('period_type', 'like', $term);
            });
        }

        if (!empty($filters['academic_year_id'])) {
            $query->where(
                'academic_year_id',
                $filters['academic_year_id']
            );
        }

        $status = (string) ($filters['status'] ?? '');

        if (in_array($status, self::STATUSES, true)) {
            $query->where('status', $status);
        }

        $periodType = (string) ($filters['period_type'] ?? '');

        if (in_array($periodType, self::PERIOD_TYPES, true)) {
            $query->where('period_type', $periodType);
        }

        if (
            array_key_exists('is_current', $filters)
            && $filters['is_current'] !== null
        ) {
            $isCurrent = filter_var(
                $filters['is_current'],
                FILTER_VALIDATE_BOOLEAN
            );

            $query->where('is_current', $isCurrent);
        }

        $sort = (string) ($filters['sort'] ?? self::DEFAULT_SORT);

        $direction = strtolower(
            (string) ($filters['dir'] ?? self::DEFAULT_SORT_DIRECTION)
        );

        if (!in_array($sort, self::SORTS, true)) {
            $sort = self::DEFAULT_SORT;
        }

        if (!in_array($direction, self::SORT_DIRECTIONS, true)) {
            $direction = self::DEFAULT_SORT_DIRECTION;
        }

        return $query->orderBy('academic_periods.' . $sort, $direction);
    }

    /*
    |--------------------------------------------------------------------------
    | Accessors
    |--------------------------------------------------------------------------
    */

    /**
     * Whether the period is currently active by date.
     */
    public function getIsOngoingAttribute(): bool
    {
        $now = now();
        $startDate = $this->start_date;
        $endDate = $this->end_date;

        return $startDate !== null
            && $endDate !== null
            && $now->greaterThanOrEqualTo($startDate)
            && $now->lessThanOrEqualTo($endDate);
    }

    /**
     * Duration in days.
     */
    public function getDurationInDaysAttribute(): int
    {
        if (!$this->start_date || !$this->end_date) {
            return 0;
        }

        return (int) $this->start_date->diffInDays($this->end_date);
    }

    /**
     * Human-readable label, e.g. "2026 - Term 1".
     */
    public function getDisplayNameAttribute(): string
    {
        return $this->academicYear
            ? "{$this->academicYear->code} - {$this->name}"
            : $this->name;
    }

    /*
    |--------------------------------------------------------------------------
    | Helpers
    |--------------------------------------------------------------------------
    */

    /**
     * Get the current period across all academic years.
     */
    public static function getCurrent(): ?self
    {
        return static::current()->first()
            ?? static::ongoing()->active()->ordered()->first();
    }

    /**
     * Mark this period as current and unset others in the same year.
     */
    public function makeCurrent(): bool
    {
        return static::getConnectionResolver()
            ->connection()
            ->transaction(function (): bool {
                static::query()
                    ->where('academic_year_id', $this->academic_year_id)
                    ->where('id', '!=', $this->id)
                    ->update(['is_current' => false]);

                return $this->update(['is_current' => true]);
            });
    }

    /**
     * Get the next period in the same academic year.
     */
    public function next(): ?self
    {
        return static::query()
            ->where('academic_year_id', $this->academic_year_id)
            ->where('sequence', '>', $this->sequence)
            ->ordered()
            ->first();
    }

    /**
     * Get the previous period in the same academic year.
     */
    public function previous(): ?self
    {
        return static::query()
            ->where('academic_year_id', $this->academic_year_id)
            ->where('sequence', '<', $this->sequence)
            ->orderByDesc('sequence')
            ->first();
    }
}
