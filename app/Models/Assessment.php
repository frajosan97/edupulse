<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Assessment extends Model
{
    use HasFactory, SoftDeletes;

    public const RESOURCE_COLUMNS = [
        'id',
        'assessment_period_id',
        'name',
        'code',
        'assessment_type',
        'weight_percentage',
        'paper_number',
        'start_date',
        'end_date',
        'duration_minutes',
        'status',
        'created_at',
    ];

    public const SORTS = [
        'name',
        'code',
        'assessment_type',
        'start_date',
        'end_date',
        'status',
        'created_at',
    ];

    public const SORT_DIRECTIONS = ['asc', 'desc'];
    public const DEFAULT_SORT = 'start_date';
    public const DEFAULT_SORT_DIRECTION = 'desc';
    public const DEFAULT_PAGE_SIZE = 10;
    public const PAGE_SIZES = [10, 25, 50, 100];

    public const ASSESSMENT_TYPES = [
        'national_exam',
        'school_based_assessment',
        'continuous_assessment',
        'cat',
        'assignment',
        'practical',
        'project',
        'oral',
        'coursework',
        'supplementary',
        'special',
    ];

    public const STATUSES = [
        'draft',
        'scheduled',
        'ongoing',
        'completed',
        'marked',
        'moderated',
        'published',
    ];

    protected $fillable = [
        'assessment_period_id',
        'name',
        'code',
        'assessment_type',
        'weight_percentage',
        'paper_number',
        'start_date',
        'end_date',
        'duration_minutes',
        'status',
        'instructions',
    ];

    protected function casts(): array
    {
        return [
            'weight_percentage' => 'float',
            'duration_minutes' => 'integer',
            'start_date' => 'date',
            'end_date' => 'date',
        ];
    }

    /*
    |--------------------------------------------------------------------------
    | Relationships
    |--------------------------------------------------------------------------
    */

    public function period(): BelongsTo
    {
        return $this->belongsTo(AssessmentPeriod::class, 'assessment_period_id');
    }

    public function results(): HasMany
    {
        return $this->hasMany(AssessmentResult::class);
    }

    /*
    |--------------------------------------------------------------------------
    | Scopes
    |--------------------------------------------------------------------------
    */

    public function scopeOfType(Builder $query, string $type): Builder
    {
        return $query->where('assessment_type', $type);
    }

    public function scopeFiltered(Builder $query, array $filters): Builder
    {
        $search = trim((string) ($filters['search'] ?? ''));

        if ($search !== '') {
            $term = '%' . addcslashes($search, '\\%_') . '%';
            $query->where(function (Builder $q) use ($term): void {
                $q->where('name', 'like', $term)->orWhere('code', 'like', $term);
            });
        }

        if (!empty($filters['assessment_period_id'])) {
            $query->where('assessment_period_id', (int) $filters['assessment_period_id']);
        }

        if (!empty($filters['assessment_type']) && in_array($filters['assessment_type'], self::ASSESSMENT_TYPES, true)) {
            $query->where('assessment_type', $filters['assessment_type']);
        }

        if (!empty($filters['status']) && in_array($filters['status'], self::STATUSES, true)) {
            $query->where('status', $filters['status']);
        }

        $sort = (string) ($filters['sort'] ?? self::DEFAULT_SORT);
        $direction = strtolower((string) ($filters['dir'] ?? self::DEFAULT_SORT_DIRECTION));

        if (!in_array($sort, self::SORTS, true)) {
            $sort = self::DEFAULT_SORT;
        }
        if (!in_array($direction, self::SORT_DIRECTIONS, true)) {
            $direction = self::DEFAULT_SORT_DIRECTION;
        }

        return $query->orderBy('assessments.' . $sort, $direction);
    }
}