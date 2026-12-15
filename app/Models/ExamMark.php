<?php

declare(strict_types=1);

namespace App\Models;

use App\Services\Tenant\ExamMarkService;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class ExamMark extends Model
{
    use HasFactory;

    public const SORTS = [
        'total_score',
        'percentage',
        'grade',
        'grade_points',
        'position',
        'status',
        'created_at',
    ];

    public const SORT_DIRECTIONS = ['asc', 'desc'];

    public const DEFAULT_SORT = 'position';
    public const DEFAULT_SORT_DIRECTION = 'asc';
    public const DEFAULT_PAGE_SIZE = 50;
    public const PAGE_SIZES = [10, 25, 50, 100, 200];

    public const STATUSES = [
        'draft',
        'entered',
        'verified',
        'published',
    ];

    protected $fillable = [
        'exam_id',
        'student_id',
        'total_score',
        'maximum_score',
        'percentage',
        'grading_scale_id',
        'grade',
        'grade_label',
        'grade_points',
        'classification',
        'position',
        'class_size',
        'status',
        'remarks',
        'entered_by',
        'verified_by',
        'entered_at',
        'verified_at',
        'published_at',
    ];

    protected function casts(): array
    {
        return [
            'total_score' => 'float',
            'maximum_score' => 'float',
            'percentage' => 'float',
            'grade_points' => 'float',
            'position' => 'integer',
            'class_size' => 'integer',
            'entered_at' => 'datetime',
            'verified_at' => 'datetime',
            'published_at' => 'datetime',
        ];
    }

    /*
    |--------------------------------------------------------------------------
    | Relationships
    |--------------------------------------------------------------------------
    */

    public function exam(): BelongsTo
    {
        return $this->belongsTo(Exam::class);
    }

    public function student(): BelongsTo
    {
        return $this->belongsTo(Student::class);
    }

    public function gradingScale(): BelongsTo
    {
        return $this->belongsTo(GradingScale::class);
    }

    public function enteredBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'entered_by');
    }

    public function verifiedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'verified_by');
    }

    public function items(): HasMany
    {
        return $this->hasMany(ExamMarkItem::class);
    }

    /*
    |--------------------------------------------------------------------------
    | Scopes
    |--------------------------------------------------------------------------
    */

    public function scopePublished(Builder $query): Builder
    {
        return $query->where('status', 'published');
    }

    /**
     * @param  array<string, mixed>  $filters
     */
    public function scopeFiltered(Builder $query, array $filters): Builder
    {
        if (!empty($filters['exam_id'])) {
            $query->where('exam_id', (int) $filters['exam_id']);
        }

        if (!empty($filters['student_id'])) {
            $query->where('student_id', (int) $filters['student_id']);
        }

        if (
            !empty($filters['status'])
            && in_array($filters['status'], self::STATUSES, true)
        ) {
            $query->where('status', $filters['status']);
        }

        $search = trim((string) ($filters['search'] ?? ''));

        if ($search !== '') {
            $term = '%' . addcslashes($search, '\\%_') . '%';

            $query->whereHas('student', function (Builder $q) use ($term): void {
                $q->where('admission_number', 'like', $term)
                    ->orWhereHas('user', function (Builder $u) use ($term): void {
                        $u->where('first_name', 'like', $term)
                            ->orWhere('last_name', 'like', $term);
                    });
            });
        }

        $sort = (string) ($filters['sort'] ?? self::DEFAULT_SORT);
        $direction = strtolower((string) ($filters['dir'] ?? self::DEFAULT_SORT_DIRECTION));

        if (!in_array($sort, self::SORTS, true)) {
            $sort = self::DEFAULT_SORT;
        }

        if (!in_array($direction, self::SORT_DIRECTIONS, true)) {
            $direction = self::DEFAULT_SORT_DIRECTION;
        }

        return $query->orderBy('exam_marks.' . $sort, $direction);
    }

    /*
    |--------------------------------------------------------------------------
    | Helpers
    |--------------------------------------------------------------------------
    */
    
    public function recomputeTotals(): void
    {
        $items = $this->items()->get();

        $totalScore = (float) $items->sum('score');
        $maxScore = (float) $items->sum('maximum_score');

        $this->total_score = $totalScore;
        $this->maximum_score = $maxScore;
        $this->percentage = $maxScore > 0
            ? round(($totalScore / $maxScore) * 100, 2)
            : null;

        $system = app(ExamMarkService::class)->resolveGradingSystemForMark($this);

        if ($system && $this->percentage !== null) {
            $scale = $system->gradeForScore($this->percentage);

            if ($scale) {
                $this->grading_scale_id = $scale->id;
                $this->grade = $scale->grade;
                $this->grade_label = $scale->grade_label;
                $this->grade_points = $scale->points;
            }

            $classification = $system->classificationForValue($this->percentage);

            if ($classification) {
                $this->classification = $classification->name;
            }
        }

        $this->save();
    }

    /**
     * Recompute rank (position) across all students in the same exam.
     */
    public static function recomputePositions(int $examId): void
    {
        $marks = static::query()
            ->where('exam_id', $examId)
            ->whereNotNull('percentage')
            ->orderByDesc('percentage')
            ->get();

        $classSize = $marks->count();

        foreach ($marks as $index => $mark) {
            $mark->position = $index + 1;
            $mark->class_size = $classSize;
            $mark->save();
        }
    }
}