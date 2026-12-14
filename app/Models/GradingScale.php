<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

class GradingScale extends Model
{
    use HasFactory, SoftDeletes;

    public const RESOURCE_COLUMNS = [
        'id',
        'grading_system_id',
        'grade',
        'grade_label',
        'minimum_score',
        'maximum_score',
        'points',
        'description',
        'remark',
        'swahili_remark',
        'display_order',
        'created_at',
    ];

    public const SORTS = [
        'grade',
        'grade_label',
        'minimum_score',
        'maximum_score',
        'points',
        'display_order',
        'created_at',
    ];

    public const SORT_DIRECTIONS = ['asc', 'desc'];

    public const DEFAULT_SORT = 'display_order';
    public const DEFAULT_SORT_DIRECTION = 'asc';
    public const DEFAULT_PAGE_SIZE = 10;
    public const PAGE_SIZES = [10, 25, 50, 100];

    protected $fillable = [
        'grading_system_id',
        'grade',
        'grade_label',
        'minimum_score',
        'maximum_score',
        'points',
        'description',
        'remark',
        'swahili_remark',
        'display_order',
    ];

    protected function casts(): array
    {
        return [
            'minimum_score' => 'float',
            'maximum_score' => 'float',
            'points' => 'float',
            'display_order' => 'integer',
        ];
    }

    /*
    |--------------------------------------------------------------------------
    | Relationships
    |--------------------------------------------------------------------------
    */

    /**
     * @return BelongsTo<GradingSystem, $this>
     */
    public function gradingSystem(): BelongsTo
    {
        return $this->belongsTo(GradingSystem::class);
    }

    /*
    |--------------------------------------------------------------------------
    | Scopes
    |--------------------------------------------------------------------------
    */

    public function scopeOrdered(Builder $query): Builder
    {
        return $query->orderBy('display_order');
    }

    public function scopeByScoreDesc(Builder $query): Builder
    {
        return $query->orderByDesc('minimum_score');
    }

    public function scopeFiltered(Builder $query, array $filters): Builder
    {
        $search = trim((string) ($filters['search'] ?? ''));

        if ($search !== '') {
            $term = '%' . addcslashes($search, '\\%_') . '%';

            $query->where(function (Builder $query) use ($term): void {
                $query->where('grade', 'like', $term)
                    ->orWhere('grade_label', 'like', $term)
                    ->orWhere('remark', 'like', $term);
            });
        }

        if (!empty($filters['grading_system_id'])) {
            $query->where(
                'grading_system_id',
                (int) $filters['grading_system_id']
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

        return $query->orderBy('grading_scales.' . $sort, $direction);
    }

    /*
    |--------------------------------------------------------------------------
    | Accessors
    |--------------------------------------------------------------------------
    */

    public function getScoreRangeLabelAttribute(): string
    {
        return "{$this->minimum_score} – {$this->maximum_score}";
    }

    public function getFullLabelAttribute(): string
    {
        $grade = $this->grade_label ?? $this->grade;

        return "{$grade} ({$this->score_range_label})";
    }

    /*
    |--------------------------------------------------------------------------
    | Helpers
    |--------------------------------------------------------------------------
    */

    public function matchesScore(float $score): bool
    {
        return $score >= $this->minimum_score && $score <= $this->maximum_score;
    }
}