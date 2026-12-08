<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class StudentUnit extends Model
{
    use HasFactory;

    protected $fillable = [
        'student_programme_enrolment_id',
        'unit_id',
        'academic_period_id',
        'attempt_number',
        'status',
        'registered_at',
        'dropped_at',
        'remarks',
    ];

    protected $casts = [
        'attempt_number' => 'integer',
        'registered_at' => 'date',
        'dropped_at' => 'date',
    ];

    // ---------------------------------------------------------------------
    // Relationships
    // ---------------------------------------------------------------------

    public function studentProgrammeEnrolment(): BelongsTo
    {
        return $this->belongsTo(StudentProgrammeEnrolment::class);
    }

    public function unit(): BelongsTo
    {
        return $this->belongsTo(Unit::class);
    }

    public function academicPeriod(): BelongsTo
    {
        return $this->belongsTo(AcademicPeriod::class);
    }

    /**
     * Shortcut to the student via the programme enrolment.
     */
    public function student(): ?Student
    {
        return $this->studentProgrammeEnrolment?->student;
    }

    // ---------------------------------------------------------------------
    // Scopes
    // ---------------------------------------------------------------------

    public function scopeRegistered($query)
    {
        return $query->where('status', 'registered');
    }

    public function scopeDropped($query)
    {
        return $query->where('status', 'dropped');
    }

    public function scopeCompleted($query)
    {
        return $query->where('status', 'completed');
    }

    public function scopeFailed($query)
    {
        return $query->where('status', 'failed');
    }

    public function scopeDeferred($query)
    {
        return $query->where('status', 'deferred');
    }

    public function scopeActive($query)
    {
        return $query->whereIn('status', ['registered', 'deferred']);
    }

    public function scopeForPeriod($query, int $academicPeriodId)
    {
        return $query->where('academic_period_id', $academicPeriodId);
    }

    public function scopeForUnit($query, int $unitId)
    {
        return $query->where('unit_id', $unitId);
    }

    public function scopeForEnrolment($query, int $enrolmentId)
    {
        return $query->where('student_programme_enrolment_id', $enrolmentId);
    }

    public function scopeLatestAttempt($query)
    {
        return $query->orderByDesc('attempt_number');
    }

    // ---------------------------------------------------------------------
    // Accessors
    // ---------------------------------------------------------------------

    public function getIsActiveAttribute(): bool
    {
        return in_array($this->status, ['registered', 'deferred']);
    }

    public function getIsRepeatAttribute(): bool
    {
        return $this->attempt_number > 1;
    }

    public function getDisplayLabelAttribute(): string
    {
        $unit = $this->unit?->code ?? 'N/A';
        $period = $this->academicPeriod?->name ?? '';
        $attempt = $this->attempt_number > 1 ? " (attempt {$this->attempt_number})" : '';

        return trim("{$period} {$unit}{$attempt}");
    }

    // ---------------------------------------------------------------------
    // Helpers
    // ---------------------------------------------------------------------

    public function drop(?string $remarks = null): bool
    {
        if ($this->status !== 'registered') {
            return false;
        }

        return $this->update([
            'status' => 'dropped',
            'dropped_at' => now(),
            'remarks' => $remarks ?? $this->remarks,
        ]);
    }

    public function complete(?string $remarks = null): bool
    {
        if (!in_array($this->status, ['registered', 'deferred'])) {
            return false;
        }

        return $this->update([
            'status' => 'completed',
            'remarks' => $remarks ?? $this->remarks,
        ]);
    }

    public function fail(?string $remarks = null): bool
    {
        if (!in_array($this->status, ['registered', 'deferred'])) {
            return false;
        }

        return $this->update([
            'status' => 'failed',
            'remarks' => $remarks ?? $this->remarks,
        ]);
    }

    public function defer(?string $remarks = null): bool
    {
        if ($this->status !== 'registered') {
            return false;
        }

        return $this->update([
            'status' => 'deferred',
            'remarks' => $remarks ?? $this->remarks,
        ]);
    }

    /**
     * Register a repeat attempt for the same student/programme/unit.
     * Returns the newly created StudentUnit row.
     */
    public function createRepeatAttempt(int $academicPeriodId): self
    {
        return static::create([
            'student_programme_enrolment_id' => $this->student_programme_enrolment_id,
            'unit_id' => $this->unit_id,
            'academic_period_id' => $academicPeriodId,
            'attempt_number' => $this->attempt_number + 1,
            'status' => 'registered',
            'registered_at' => now(),
        ]);
    }

    /**
     * The latest attempt for the same student / unit (any period).
     */
    public function latestAttemptForUnit(): ?self
    {
        return static::where('student_programme_enrolment_id', $this->student_programme_enrolment_id)
            ->where('unit_id', $this->unit_id)
            ->latestAttempt()
            ->first();
    }
}