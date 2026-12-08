<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class AssessmentResult extends Model
{
    use HasFactory;

    protected $fillable = [
        'assessment_id',
        'grading_system_id',
        'score',
        'maximum_score',
        'percentage',
        'grade',
        'grade_points',
        'status',
        'remarks',
        'entered_by',
        'verified_by',
        'marked_at',
        'verified_at',
        'published_at',
    ];

    protected $casts = [
        'score' => 'float',
        'maximum_score' => 'float',
        'percentage' => 'float',
        'grade_points' => 'float',
        'marked_at' => 'datetime',
        'verified_at' => 'datetime',
        'published_at' => 'datetime',
    ];

    // ---------------------------------------------------------------------
    // Relationships
    // ---------------------------------------------------------------------

    public function assessment(): BelongsTo
    {
        return $this->belongsTo(Assessment::class);
    }

    public function gradingSystem(): BelongsTo
    {
        return $this->belongsTo(GradingSystem::class);
    }

    public function enteredBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'entered_by');
    }

    public function verifiedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'verified_by');
    }

    // ---------------------------------------------------------------------
    // Scopes
    // ---------------------------------------------------------------------

    public function scopePending($query)
    {
        return $query->where('status', 'pending');
    }

    public function scopeMarked($query)
    {
        return $query->where('status', 'marked');
    }

    public function scopeAbsent($query)
    {
        return $query->where('status', 'absent');
    }

    public function scopeExempt($query)
    {
        return $query->where('status', 'exempt');
    }

    public function scopeWithheld($query)
    {
        return $query->where('status', 'withheld');
    }

    public function scopePublished($query)
    {
        return $query->whereNotNull('published_at');
    }

    public function scopeForAssessment($query, int $assessmentId)
    {
        return $query->where('assessment_id', $assessmentId);
    }

    public function scopeVerified($query)
    {
        return $query->whereNotNull('verified_at');
    }

    // ---------------------------------------------------------------------
    // Accessors
    // ---------------------------------------------------------------------

    public function getHasScoreAttribute(): bool
    {
        return $this->score !== null;
    }

    public function getComputedPercentageAttribute(): ?float
    {
        if ($this->percentage !== null) {
            return $this->percentage;
        }

        if ($this->score === null || !$this->maximum_score) {
            return null;
        }

        return round(($this->score / $this->maximum_score) * 100, 2);
    }

    public function getIsVerifiedAttribute(): bool
    {
        return $this->verified_at !== null;
    }

    // ---------------------------------------------------------------------
    // Helpers
    // ---------------------------------------------------------------------

    public function mark(float $score, float $maximumScore, ?string $grade = null, ?float $gradePoints = null): bool
    {
        if ($maximumScore <= 0) {
            return false;
        }

        $percentage = round(($score / $maximumScore) * 100, 2);

        return $this->update([
            'score' => $score,
            'maximum_score' => $maximumScore,
            'percentage' => $percentage,
            'grade' => $grade,
            'grade_points' => $gradePoints,
            'status' => 'marked',
            'marked_at' => now(),
        ]);
    }

    public function markAbsent(?string $remarks = null): bool
    {
        return $this->update([
            'status' => 'absent',
            'remarks' => $remarks ?? $this->remarks,
        ]);
    }

    public function exempt(?string $remarks = null): bool
    {
        return $this->update([
            'status' => 'exempt',
            'remarks' => $remarks ?? $this->remarks,
        ]);
    }

    public function withhold(?string $remarks = null): bool
    {
        return $this->update([
            'status' => 'withheld',
            'remarks' => $remarks ?? $this->remarks,
        ]);
    }

    public function verify(?int $userId = null): bool
    {
        return $this->update([
            'verified_by' => $userId ?? auth()->id(),
            'verified_at' => now(),
        ]);
    }

    public function publish(): bool
    {
        return $this->update(['published_at' => now()]);
    }

    /**
     * Resolve the grading system for this result.
     * Priority: result-specific → global default.
     *
     * If you later attach results to units/subjects/classes, extend the chain here:
     * $this->gradingSystem
     *   ?? $this->assessment?->examinationSession?->academicYear?->...
     *   ?? GradingSystem::getDefault();
     */
    public function resolveGradingSystem(): ?GradingSystem
    {
        return $this->gradingSystem ?? GradingSystem::getDefault();
    }

    /**
     * Auto-grade the result using its resolved grading system.
     * Expects score + maximum_score to already be set.
     */
    public function autoGrade(): bool
    {
        if ($this->score === null || !$this->maximum_score) {
            return false;
        }

        $system = $this->resolveGradingSystem();

        if (!$system) {
            return false;
        }

        $percentage = $this->computed_percentage;
        $scale = $system->gradeForScore($percentage);

        return $this->update([
            'grading_system_id' => $system->id,
            'percentage' => $percentage,
            'grade' => $scale?->grade,
            'grade_points' => $scale?->points,
        ]);
    }
}