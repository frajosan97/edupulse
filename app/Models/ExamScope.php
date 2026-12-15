<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\MorphTo;

class ExamScope extends Model
{
    use HasFactory;

    public const SCOPE_TYPES = [
        'class' => ClassModel::class,
        'programme' => Programme::class,
        'course' => Course::class,
        'department' => Department::class,
    ];

    public const SORTS = ['scope_type', 'created_at'];

    public const SORT_DIRECTIONS = ['asc', 'desc'];

    public const DEFAULT_SORT = 'scope_type';
    public const DEFAULT_SORT_DIRECTION = 'asc';
    public const DEFAULT_PAGE_SIZE = 25;
    public const PAGE_SIZES = [10, 25, 50, 100];

    protected $fillable = [
        'exam_id',
        'scope_type',
        'scope_id',
    ];

    /*
    |--------------------------------------------------------------------------
    | Relationships
    |--------------------------------------------------------------------------
    */

    public function exam(): BelongsTo
    {
        return $this->belongsTo(Exam::class);
    }

    public function scope(): MorphTo
    {
        return $this->morphTo('scope', 'scope_type', 'scope_id');
    }

    /*
    |--------------------------------------------------------------------------
    | Scopes
    |--------------------------------------------------------------------------
    */

    public function scopeOfType(Builder $query, string $type): Builder
    {
        return $query->where('scope_type', $type);
    }

    public function scopeForExam(Builder $query, int $examId): Builder
    {
        return $query->where('exam_id', $examId);
    }

    public function scopeFiltered(Builder $query, array $filters): Builder
    {
        if (!empty($filters['exam_id'])) {
            $query->where('exam_id', (int) $filters['exam_id']);
        }

        if (
            !empty($filters['scope_type'])
            && in_array($filters['scope_type'], array_keys(self::SCOPE_TYPES), true)
        ) {
            $query->where('scope_type', $filters['scope_type']);
        }

        if (!empty($filters['scope_id'])) {
            $query->where('scope_id', (int) $filters['scope_id']);
        }

        $sort = (string) ($filters['sort'] ?? self::DEFAULT_SORT);
        $direction = strtolower((string) ($filters['dir'] ?? self::DEFAULT_SORT_DIRECTION));

        if (!in_array($sort, self::SORTS, true)) {
            $sort = self::DEFAULT_SORT;
        }

        if (!in_array($direction, self::SORT_DIRECTIONS, true)) {
            $direction = self::DEFAULT_SORT_DIRECTION;
        }

        return $query->orderBy('exam_scopes.' . $sort, $direction);
    }
}