<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class GradingScale extends Model
{
    use HasFactory;

    protected $fillable = [
        'grading_system_id',
        'grade',
        'minimum_score',
        'maximum_score',
        'points',
        'description',
        'remark',
        'swahili_remark',
        'display_order',
    ];

    protected $casts = [
        'minimum_score' => 'float',
        'maximum_score' => 'float',
        'points' => 'float',
        'display_order' => 'integer',
    ];

    // ---------------------------------------------------------------------
    // Relationships
    // ---------------------------------------------------------------------

    public function gradingSystem(): BelongsTo
    {
        return $this->belongsTo(GradingSystem::class);
    }

    // ---------------------------------------------------------------------
    // Scopes
    // ---------------------------------------------------------------------

    public function scopeOrdered($query)
    {
        return $query->orderBy('display_order');
    }

    public function scopeByScoreDesc($query)
    {
        return $query->orderByDesc('minimum_score');
    }

    // ---------------------------------------------------------------------
    // Accessors
    // ---------------------------------------------------------------------

    public function getScoreRangeLabelAttribute(): string
    {
        return "{$this->minimum_score} – {$this->maximum_score}";
    }

    public function getFullLabelAttribute(): string
    {
        return "{$this->grade} ({$this->score_range_label})";
    }

    // ---------------------------------------------------------------------
    // Helpers
    // ---------------------------------------------------------------------

    /**
     * Whether a given score falls within this grade's range (inclusive).
     */
    public function matchesScore(float $score): bool
    {
        return $score >= $this->minimum_score && $score <= $this->maximum_score;
    }
}