<?php

declare(strict_types=1);

namespace App\Models;

use App\Services\Tenant\ExamMarkService;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\MorphTo;

class ExamMarkItem extends Model
{
    use HasFactory;

    public const MARKABLE_TYPES = [
        'subject' => Subject::class,
        'unit' => Unit::class,
        'course' => Course::class,
        'paper' => 'paper',
    ];

    public const SORTS = [
        'score',
        'percentage',
        'grade',
        'grade_points',
        'status',
        'created_at',
    ];

    public const SORT_DIRECTIONS = ['asc', 'desc'];

    public const DEFAULT_SORT = 'created_at';
    public const DEFAULT_SORT_DIRECTION = 'desc';
    public const DEFAULT_PAGE_SIZE = 50;
    public const PAGE_SIZES = [10, 25, 50, 100];

    public const STATUSES = [
        'pending',
        'marked',
        'absent',
        'exempt',
        'withheld',
        'irregularity',
        'cancelled',
    ];

    protected $fillable = [
        'exam_mark_id',
        'markable_type',
        'markable_id',
        'component',
        'score',
        'maximum_score',
        'percentage',
        'grading_scale_id',
        'grade',
        'grade_label',
        'grade_points',
        'status',
        'remarks',
    ];

    protected function casts(): array
    {
        return [
            'score' => 'float',
            'maximum_score' => 'float',
            'percentage' => 'float',
            'grade_points' => 'float',
        ];
    }

    /*
    |--------------------------------------------------------------------------
    | Relationships
    |--------------------------------------------------------------------------
    */

    public function examMark(): BelongsTo
    {
        return $this->belongsTo(ExamMark::class);
    }

    public function markable(): MorphTo
    {
        return $this->morphTo('markable', 'markable_type', 'markable_id');
    }

    public function gradingScale(): BelongsTo
    {
        return $this->belongsTo(GradingScale::class);
    }

    public function components(): HasMany
    {
        return $this->hasMany(ExamMarkItemComponent::class)->ordered();
    }

    /*
    |--------------------------------------------------------------------------
    | Scopes
    |--------------------------------------------------------------------------
    */

    public function scopeOfType(Builder $query, string $type): Builder
    {
        return $query->where('markable_type', $type);
    }

    public function scopeForMark(Builder $query, int $markId): Builder
    {
        return $query->where('exam_mark_id', $markId);
    }

    /**
     * @param  array<string, mixed>  $filters
     */
    public function scopeFiltered(Builder $query, array $filters): Builder
    {
        if (!empty($filters['exam_mark_id'])) {
            $query->where('exam_mark_id', (int) $filters['exam_mark_id']);
        }

        if (
            !empty($filters['markable_type'])
            && array_key_exists($filters['markable_type'], self::MARKABLE_TYPES)
        ) {
            $query->where('markable_type', $filters['markable_type']);
        }

        if (!empty($filters['markable_id'])) {
            $query->where('markable_id', (int) $filters['markable_id']);
        }

        if (isset($filters['component']) && $filters['component'] !== '') {
            $query->where('component', (string) $filters['component']);
        }

        if (
            !empty($filters['status'])
            && in_array($filters['status'], self::STATUSES, true)
        ) {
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

        return $query->orderBy('exam_mark_items.' . $sort, $direction);
    }

    /*
    |--------------------------------------------------------------------------
    | Helpers
    |--------------------------------------------------------------------------
    */

    /**
     * Compute percentage and grade for this item, walking the full
     * grading-system chain: markable (subject / unit) → exam →
     * context (class / programme / course) → global default.
     */
    public function computeGrade(): void
    {
        if ($this->score !== null && $this->maximum_score > 0) {
            $this->percentage = round(($this->score / $this->maximum_score) * 100, 2);
        } else {
            $this->percentage = null;
        }

        $system = app(ExamMarkService::class)->resolveGradingSystemForItem($this);

        if ($system && $this->percentage !== null) {
            $scale = $system->gradeForScore($this->percentage);

            if ($scale) {
                $this->grading_scale_id = $scale->id;
                $this->grade = $scale->grade;
                $this->grade_label = $scale->grade_label;
                $this->grade_points = $scale->points;
            }
        }

        $this->save();
    }

    public function recomputeTotals(): void
    {
        $components = $this->components()->active()->get();

        if ($components->isEmpty()) {
            // Single-paper markable — the item's own score is the total.
            $totalScore = (float) ($this->score ?? 0);
            $maxScore = (float) ($this->maximum_score ?? 0);
        } else {
            // Multi-paper markable — sum of component scores.
            $totalScore = (float) $components->sum('score');
            $maxScore = (float) $components->sum('maximum_score');
            $this->score = $totalScore;
            $this->maximum_score = $maxScore;
        }

        $this->percentage = $maxScore > 0
            ? round(($totalScore / $maxScore) * 100, 2)
            : null;

        $system = app(ExamMarkService::class)
            ->resolveGradingSystemForItem($this);

        if ($system && $this->percentage !== null) {
            $scale = $system->gradeForScore($this->percentage);

            if ($scale) {
                $this->grading_scale_id = $scale->id;
                $this->grade = $scale->grade;
                $this->grade_label = $scale->grade_label;
                $this->grade_points = $scale->points;
            }
        }

        $this->save();
    }
}