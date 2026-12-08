<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class StudentSubject extends Model
{
    use HasFactory;

    protected $fillable = [
        'student_class_enrolment_id',
        'subject_id',
        'status',
        'selected_at',
        'remarks',
    ];

    protected $casts = [
        'selected_at' => 'date',
    ];

    // ---------------------------------------------------------------------
    // Relationships
    // ---------------------------------------------------------------------

    public function studentClassEnrolment(): BelongsTo
    {
        return $this->belongsTo(StudentClassEnrolment::class);
    }

    public function subject(): BelongsTo
    {
        return $this->belongsTo(Subject::class);
    }

    /**
     * Shortcut to the student via the class enrolment.
     */
    public function student(): ?Student
    {
        return $this->studentClassEnrolment?->student;
    }

    // ---------------------------------------------------------------------
    // Scopes
    // ---------------------------------------------------------------------

    public function scopeActive($query)
    {
        return $query->where('status', 'active');
    }

    public function scopeDropped($query)
    {
        return $query->where('status', 'dropped');
    }

    public function scopeCompleted($query)
    {
        return $query->where('status', 'completed');
    }

    public function scopeForSubject($query, int $subjectId)
    {
        return $query->where('subject_id', $subjectId);
    }

    public function scopeForEnrolment($query, int $studentClassEnrolmentId)
    {
        return $query->where('student_class_enrolment_id', $studentClassEnrolmentId);
    }

    // ---------------------------------------------------------------------
    // Accessors
    // ---------------------------------------------------------------------

    public function getIsActiveAttribute(): bool
    {
        return $this->status === 'active';
    }

    public function getDisplayLabelAttribute(): string
    {
        $subject = $this->subject?->name ?? 'N/A';

        return "{$subject} ({$this->status})";
    }

    // ---------------------------------------------------------------------
    // Helpers
    // ---------------------------------------------------------------------

    public function drop(?string $remarks = null): bool
    {
        if ($this->status !== 'active') {
            return false;
        }

        return $this->update([
            'status' => 'dropped',
            'remarks' => $remarks ?? $this->remarks,
        ]);
    }

    public function complete(?string $remarks = null): bool
    {
        if ($this->status !== 'active') {
            return false;
        }

        return $this->update([
            'status' => 'completed',
            'remarks' => $remarks ?? $this->remarks,
        ]);
    }
}