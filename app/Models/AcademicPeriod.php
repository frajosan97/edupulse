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

    public const CODE_PREFIX = 'AP-';
    public const CODE_MAX_LENGTH = 50;

    /**
     * `code` is intentionally NOT fillable — it is owned by the backend
     * and derived from the academic year + name. Clients cannot set it
     * via mass assignment.
     */
    protected $fillable = [
        'academic_year_id',
        'name',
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
    | Boot
    |--------------------------------------------------------------------------
    */

    protected static function booted(): void
    {
        static::creating(function (self $period): void {
            if (blank($period->code)) {
                $period->code = static::generateCode($period);
            }
        });

        static::saving(function (self $period): void {
            // Regenerate if code is blank, or if the fields the code is
            // derived from changed AND the code wasn't manually overridden.
            $derivedFieldsChanged = $period->isDirty(['name', 'sequence', 'period_type', 'academic_year_id']);

            if (
                blank($period->code)
                || ($derivedFieldsChanged && $period->getOriginal('code') === $period->code)
            ) {
                $period->code = static::generateCode($period);
            }
        });
    }

    /*
    |--------------------------------------------------------------------------
    | Code generation
    |--------------------------------------------------------------------------
    */

    /**
     * Derive a stable, URL-safe code from the academic year code + period name.
     *
     * Examples (AY code = "AY-2025-2026"):
     *   "Term 1"        -> "AP-2025-2026-T1"
     *   "Semester 2"    -> "AP-2025-2026-S2"
     *   "First Quarter" -> "AP-2025-2026-FQ"
     *   ""              -> "AP-2025-2026-TERM-1"  (type + sequence fallback)
     */
    public static function generateCode(self $period): string
    {
        $yearCode = static::resolveYearCode($period);
        $namePart = static::nameToCodePart((string) $period->name);

        // Fallback: use period_type + sequence when name yields nothing
        if ($namePart === '') {
            $type = strtoupper((string) ($period->period_type ?: 'period'));
            $namePart = $type . '-' . (string) ($period->sequence ?? 1);
        }

        $code = self::CODE_PREFIX . $yearCode . '-' . $namePart;

        // Enforce max length — keep the prefix + year, trim from the name part.
        if (strlen($code) > self::CODE_MAX_LENGTH) {
            $code = substr($code, 0, self::CODE_MAX_LENGTH);
            $code = rtrim($code, '-');
        }

        return static::ensureUniqueCode($code, $period);
    }

    /**
     * The academic year part of the code, without the "AY-" prefix
     * (the "AY-" is stripped so the final code reads "AP-2025-2026-...").
     */
    protected static function resolveYearCode(self $period): string
    {
        $year = $period->relationLoaded('academicYear')
            ? $period->academicYear
            : $period->academicYear()->first();

        $yearCode = $year?->code ?? '';

        // Strip the AY- prefix so the final code reads AP-2025-2026-T1,
        // not AP-AY-2025-2026-T1.
        if (str_starts_with($yearCode, AcademicYear::CODE_PREFIX)) {
            $yearCode = substr($yearCode, strlen(AcademicYear::CODE_PREFIX));
        }

        return $yearCode !== '' ? $yearCode : 'YEAR';
    }

    /**
     * Convert a period name into a compact code part.
     *
     *   "Term 1"         -> "T1"
     *   "Semester 2"     -> "S2"
     *   "First Quarter"  -> "FQ"
     *   "Trimester 3"    -> "T3"
     *   "Term One"       -> "TO"
     */
    protected static function nameToCodePart(string $name): string
    {
        $name = trim($name);

        if ($name === '') {
            return '';
        }

        // Split into words, keep the first letter of each word.
        $words = preg_split('/\s+/', $name) ?: [];
        $part = '';

        foreach ($words as $word) {
            // Strip anything that isn't alphanumeric
            $word = preg_replace('/[^A-Za-z0-9]/', '', $word) ?? '';

            if ($word === '') {
                continue;
            }

            // If the word is purely numeric, keep the whole number (e.g. "1").
            if (ctype_digit($word)) {
                $part .= $word;
            } else {
                $part .= strtoupper($word[0]);
            }
        }

        return $part;
    }

    /**
     * Append a numeric suffix if the code is already taken.
     * A DB unique constraint on `code` should still be the hard guarantee.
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
     * Human-readable label, e.g. "AY-2025-2026 - Term 1".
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