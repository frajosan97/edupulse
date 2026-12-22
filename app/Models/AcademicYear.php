<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class AcademicYear extends Model
{
    use HasFactory, SoftDeletes;

    public const RESOURCE_COLUMNS = [
        'id',
        'name',
        'code',
        'start_date',
        'end_date',
        'is_current',
        'status',
        'description',
        'created_at',
    ];

    public const SORTS = [
        'name',
        'code',
        'start_date',
        'end_date',
        'is_current',
        'status',
        'created_at',
    ];

    public const STATUSES = [
        'active',
        'completed',
        'upcoming',
    ];

    public const SORT_DIRECTIONS = ['asc', 'desc'];

    public const DEFAULT_SORT = 'start_date';
    public const DEFAULT_SORT_DIRECTION = 'desc';
    public const DEFAULT_PAGE_SIZE = 10;
    public const PAGE_SIZES = [10, 25, 50, 100];

    public const CODE_PREFIX = 'AY-';
    public const CODE_MAX_LENGTH = 50;

    /**
     * `code` is intentionally NOT fillable — it is owned by the backend
     * and derived from `name`. This prevents clients from setting it
     * directly via mass assignment.
     */
    protected $fillable = [
        'name',
        'start_date',
        'end_date',
        'is_current',
        'status',
        'description',
    ];

    protected function casts(): array
    {
        return [
            'start_date' => 'date',
            'end_date' => 'date',
            'is_current' => 'boolean',
        ];
    }

    /*
    |--------------------------------------------------------------------------
    | Boot
    |--------------------------------------------------------------------------
    */

    protected static function booted(): void
    {
        static::creating(function (self $year): void {
            // Only generate if the caller hasn't explicitly set one
            // (e.g. seeders or imports that want a fixed code).
            if (blank($year->code)) {
                $year->code = static::generateCode((string) $year->name, $year);
            }
        });

        static::saving(function (self $year): void {
            // Keep code in sync with name on update, but only when the
            // name changed OR the code is still empty. This preserves
            // manually-set codes and avoids surprising regenerations.
            if (
                blank($year->code)
                || ($year->isDirty('name') && $year->getOriginal('code') === $year->code)
            ) {
                $year->code = static::generateCode((string) $year->name, $year);
            }
        });
    }

    /*
    |--------------------------------------------------------------------------
    | Code generation
    |--------------------------------------------------------------------------
    */

    /**
     * Derive a stable, URL-safe code from the name, prefixed with AY-.
     *
     * Examples:
     *   "2025/2026"      -> "AY-2025-2026"
     *   "2025 - 2026"    -> "AY-2025-2026"
     *   "Year 2025/26"   -> "AY-YEAR-2025-26"
     */
    public static function generateCode(string $name, ?self $ignore = null): string
    {
        $code = trim($name);

        // Slashes, pipes, backslashes -> dash
        $code = preg_replace('/\s*[\/\\\\|]\s*/', '-', $code) ?? $code;
        // Remaining whitespace -> dash
        $code = preg_replace('/\s+/', '-', $code) ?? $code;
        // Collapse repeated dashes
        $code = preg_replace('/-+/', '-', $code) ?? $code;
        // Strip anything not alphanumeric or dash
        $code = preg_replace('/[^A-Za-z0-9-]/', '', $code) ?? $code;
        // Trim leading/trailing dashes
        $code = trim($code, '-');

        $code = strtoupper($code);

        // Fallback if name was empty / only symbols
        if ($code === '') {
            $code = 'YEAR-' . now()->format('YmdHis');
        }

        // Prefix + enforce max length on the whole thing.
        // Prefix is applied BEFORE the length check so AY- can never be cut off.
        $code = self::CODE_PREFIX . $code;

        if (strlen($code) > self::CODE_MAX_LENGTH) {
            $code = substr($code, 0, self::CODE_MAX_LENGTH);
            $code = rtrim($code, '-');
        }

        return static::ensureUniqueCode($code, $ignore);
    }

    /**
     * Append a numeric suffix if the code is already taken.
     * Runs inside a loop so concurrent inserts are handled best-effort;
     * a DB unique constraint on `code` should still be the hard guarantee.
     */
    protected static function ensureUniqueCode(string $code, ?self $ignore = null): string
    {
        $base = $code;
        $suffix = 1;

        while (
            static::query()
                ->where('code', $code)
                ->when($ignore?->exists, fn(Builder $q) => $q->whereKeyNot($ignore->getKey()))
                ->exists()
        ) {
            $code = $base . '-' . $suffix++;
        }

        return $code;
    }

    /*
    |--------------------------------------------------------------------------
    | Relationships
    |--------------------------------------------------------------------------
    */

    /**
     * @return HasMany<AcademicPeriod, $this>
     */
    public function periods(): HasMany
    {
        return $this->hasMany(AcademicPeriod::class);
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

    public function scopeOrdered(Builder $query): Builder
    {
        return $query->orderByDesc('start_date');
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
                    ->orWhere('code', 'like', $term);
            });
        }

        $status = (string) ($filters['status'] ?? '');

        if (in_array($status, self::STATUSES, true)) {
            $query->where('status', $status);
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

        return $query->orderBy('academic_years.' . $sort, $direction);
    }

    /*
    |--------------------------------------------------------------------------
    | Accessors
    |--------------------------------------------------------------------------
    */

    /**
     * Whether the academic year is currently within its date range.
     */
    public function getIsOngoingAttribute(): bool
    {
        $now = now();
        $startDate = $this->start_date;
        $endDate = $this->end_date;

        return $startDate !== null
            && $endDate !== null
            && $now->greaterThanOrEqualTo((string) $startDate)
            && $now->lessThanOrEqualTo((string) $endDate);
    }

    /**
     * Duration of the academic year in days.
     */
    public function getDurationInDaysAttribute(): int
    {
        if (!$this->start_date || !$this->end_date) {
            return 0;
        }

        return (int) \Illuminate\Support\Carbon::parse($this->start_date)
            ->diffInDays(\Illuminate\Support\Carbon::parse($this->end_date));
    }

    /**
     * Human-readable label, e.g. "2026 Academic Year (AY-2026)".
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

    /**
     * Get the current academic year (falls back to the active one).
     */
    public static function getCurrent(): ?self
    {
        return static::current()->first()
            ?? static::active()->ordered()->first();
    }

    /**
     * Mark this year as the current one and unset any others.
     */
    public function makeCurrent(): bool
    {
        return static::getConnectionResolver()
            ->connection()
            ->transaction(function (): bool {
                static::query()
                    ->where('id', '!=', $this->id)
                    ->update(['is_current' => false]);

                return $this->update(['is_current' => true]);
            });
    }

    /**
     * Get the current (or next upcoming) academic period for this year.
     */
    public function getCurrentPeriod(): ?AcademicPeriod
    {
        $now = now();

        return $this->periods()
            ->where('is_current', true)
            ->first()
            ?? $this->periods()
                ->where('start_date', '<=', $now)
                ->where('end_date', '>=', $now)
                ->orderBy('sequence')
                ->first();
    }
}