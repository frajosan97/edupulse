<?php

declare(strict_types=1);

namespace App\Models;

use App\Services\Tenant\ExamMarkService;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ExamMarkItemComponent extends Model
{
    use HasFactory;

    protected $table = 'exam_mark_item_components';

    protected $fillable = [
        'exam_mark_item_id',
        'component',
        'name',
        'score',
        'maximum_score',
        'percentage',
        'grading_scale_id',
        'grade',
        'grade_label',
        'grade_points',
        'status',
        'remarks',
        'display_order',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'score' => 'float',
            'maximum_score' => 'float',
            'percentage' => 'float',
            'grade_points' => 'float',
            'display_order' => 'integer',
            'is_active' => 'boolean',
        ];
    }

    public function examMarkItem(): BelongsTo
    {
        return $this->belongsTo(ExamMarkItem::class);
    }

    public function gradingScale(): BelongsTo
    {
        return $this->belongsTo(GradingScale::class);
    }

    public function scopeActive(Builder $query): Builder
    {
        return $query->where('is_active', true);
    }

    public function scopeOrdered(Builder $query): Builder
    {
        return $query->orderBy('display_order')->orderBy('id');
    }

    public function scopeForItem(Builder $query, int $examMarkItemId): Builder
    {
        return $query->where('exam_mark_item_id', $examMarkItemId);
    }

    public function getDisplayLabelAttribute(): string
    {
        return $this->name ?: $this->component;
    }

    /**
     * Recompute percentage + grade for this component from
     * score / maximum_score via the grading-system chain.
     */
    public function computeGrade(): void
    {
        if ($this->score !== null && $this->maximum_score > 0) {
            $this->percentage = round(($this->score / $this->maximum_score) * 100, 2);
        } else {
            $this->percentage = null;
        }

        $system = app(ExamMarkService::class)->resolveGradingSystemForComponent($this);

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

    /**
     * Frontend payload shape.
     */
    public function toPayload(): array
    {
        return [
            'id' => $this->id,
            'component' => $this->component,
            'name' => $this->name ?: $this->component,
            'score' => $this->score !== null ? (float) $this->score : null,
            'maximum_score' => $this->maximum_score !== null ? (float) $this->maximum_score : 100.0,
            'percentage' => $this->percentage !== null ? (float) $this->percentage : null,
            'grade' => $this->grade,
            'grade_label' => $this->grade_label,
            'remarks' => $this->remarks,
            'status' => $this->status,
            'display_order' => $this->display_order,
            'is_active' => $this->is_active,
        ];
    }
}