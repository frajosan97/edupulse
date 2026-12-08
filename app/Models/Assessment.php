<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Assessment extends Model
{
    use HasFactory, SoftDeletes;

    protected $fillable = [
        'examination_session_id',
        'name',
        'code',
        'assessment_type',
        'weight_percentage',
        'start_date',
        'end_date',
        'status',
        'instructions',
    ];

    protected $casts = [
        'weight_percentage' => 'float',
        'start_date' => 'date',
        'end_date' => 'date',
    ];

    // ---------------------------------------------------------------------
    // Relationships
    // ---------------------------------------------------------------------

    public function examinationSession(): BelongsTo
    {
        return $this->belongsTo(ExaminationSession::class);
    }

    public function results(): HasMany
    {
        return $this->hasMany(AssessmentResult::class);
    }

    // ---------------------------------------------------------------------
    // Scopes
    // ---------------------------------------------------------------------

    public function scopeDraft($query)
    {
        return $query->where('status', 'draft');
    }

    public function scopeScheduled($query)
    {
        return $query->where('status', 'scheduled');
    }

    public function scopeOngoing($query)
    {
        return $query->where('status', 'ongoing');
    }

    public function scopeCompleted($query)
    {
        return $query->where('status', 'completed');
    }

    public function scopeMarked($query)
    {
        return $query->where('status', 'marked');
    }

    public function scopePublished($query)
    {
        return $query->where('status', 'published');
    }

    public function scopeOfType($query, string $assessmentType)
    {
        return $query->where('assessment_type', $assessmentType);
    }

    public function scopeForSession($query, int $examinationSessionId)
    {
        return $query->where('examination_session_id', $examinationSessionId);
    }

    public function scopeOrdered($query)
    {
        return $query->orderBy('start_date')->orderBy('name');
    }

    // ---------------------------------------------------------------------
    // Accessors
    // ---------------------------------------------------------------------

    public function getDisplayNameAttribute(): string
    {
        return "{$this->name} ({$this->code})";
    }

    public function getIsOngoingAttribute(): bool
    {
        if (!$this->start_date || !$this->end_date) {
            return false;
        }

        $now = now();

        return $now->greaterThanOrEqualTo($this->start_date)
            && $now->lessThanOrEqualTo($this->end_date);
    }

    // ---------------------------------------------------------------------
    // Helpers
    // ---------------------------------------------------------------------

    public function canSchedule(): bool
    {
        return $this->status === 'draft';
    }

    public function canStart(): bool
    {
        return $this->status === 'scheduled';
    }

    public function canComplete(): bool
    {
        return $this->status === 'ongoing';
    }

    public function canMark(): bool
    {
        return $this->status === 'completed';
    }

    public function canPublish(): bool
    {
        return $this->status === 'marked';
    }

    public function schedule(): bool
    {
        return $this->canSchedule() && $this->update(['status' => 'scheduled']);
    }

    public function start(): bool
    {
        return $this->canStart() && $this->update(['status' => 'ongoing']);
    }

    public function complete(): bool
    {
        return $this->canComplete() && $this->update(['status' => 'completed']);
    }

    public function mark(): bool
    {
        return $this->canMark() && $this->update(['status' => 'marked']);
    }

    public function publish(): bool
    {
        return $this->canPublish() && $this->update(['status' => 'published']);
    }
}