<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class ExaminationSession extends Model
{
    use HasFactory, SoftDeletes;

    protected $fillable = [
        'academic_year_id',
        'academic_period_id',
        'name',
        'code',
        'session_type',
        'start_date',
        'end_date',
        'status',
        'description',
    ];

    protected $casts = [
        'start_date' => 'date',
        'end_date' => 'date',
    ];

    // ---------------------------------------------------------------------
    // Relationships
    // ---------------------------------------------------------------------

    public function academicYear(): BelongsTo
    {
        return $this->belongsTo(AcademicYear::class);
    }

    public function academicPeriod(): BelongsTo
    {
        return $this->belongsTo(AcademicPeriod::class);
    }

    public function assessments(): HasMany
    {
        return $this->hasMany(Assessment::class);
    }

    public function academicRecords(): HasMany
    {
        return $this->hasMany(AcademicRecord::class);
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

    public function scopePublished($query)
    {
        return $query->where('status', 'published');
    }

    public function scopeForYear($query, int $academicYearId)
    {
        return $query->where('academic_year_id', $academicYearId);
    }

    public function scopeForPeriod($query, int $academicPeriodId)
    {
        return $query->where('academic_period_id', $academicPeriodId);
    }

    public function scopeOfType($query, string $sessionType)
    {
        return $query->where('session_type', $sessionType);
    }

    public function scopeOrdered($query)
    {
        return $query->orderByDesc('start_date');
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
        $now = now();

        return $now->greaterThanOrEqualTo($this->start_date)
            && $now->lessThanOrEqualTo($this->end_date);
    }

    public function getDurationInDaysAttribute(): int
    {
        return $this->start_date->diffInDays($this->end_date);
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

    public function canPublish(): bool
    {
        return $this->status === 'completed';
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

    public function publish(): bool
    {
        return $this->canPublish() && $this->update(['status' => 'published']);
    }

    public function cancel(?string $reason = null): bool
    {
        if (in_array($this->status, ['published', 'cancelled'])) {
            return false;
        }

        return $this->update([
            'status' => 'cancelled',
            'description' => $reason ? trim($this->description . "\n" . $reason) : $this->description,
        ]);
    }
}