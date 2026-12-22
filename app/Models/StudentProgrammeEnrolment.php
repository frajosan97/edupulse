<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class StudentProgrammeEnrolment extends Model
{
    use HasFactory;

    protected $fillable = [
        'student_id',
        'programme_id',
        'course_id',
        'academic_year_id',
        'enrolment_date',
        'expected_completion_date',
        'completion_date',
        'status',
        'remarks',
    ];

    protected $casts = [
        'enrolment_date' => 'date',
        'expected_completion_date' => 'date',
        'completion_date' => 'date',
    ];

    // ---------------------------------------------------------------------
    // Relationships
    // ---------------------------------------------------------------------

    public function student(): BelongsTo
    {
        return $this->belongsTo(Student::class);
    }

    public function programme(): BelongsTo
    {
        return $this->belongsTo(Programme::class);
    }

    public function course(): BelongsTo
    {
        return $this->belongsTo(Course::class);
    }

    public function academicYear(): BelongsTo
    {
        return $this->belongsTo(AcademicYear::class);
    }

    /**
     * Units registered against this programme enrolment.
     */
    public function studentUnits(): HasMany
    {
        return $this->hasMany(StudentUnit::class, 'student_programme_enrolment_id');
    }

    // ---------------------------------------------------------------------
    // Scopes
    // ---------------------------------------------------------------------

    public function scopeEnrolled($query)
    {
        return $query->where('status', 'enrolled');
    }

    public function scopeDeferred($query)
    {
        return $query->where('status', 'deferred');
    }

    public function scopeCompleted($query)
    {
        return $query->where('status', 'completed');
    }

    public function scopeWithdrawn($query)
    {
        return $query->where('status', 'withdrawn');
    }

    public function scopeTransferred($query)
    {
        return $query->where('status', 'transferred');
    }

    public function scopeActive($query)
    {
        return $query->whereIn('status', ['enrolled', 'deferred']);
    }

    public function scopeForYear($query, int $academicYearId)
    {
        return $query->where('academic_year_id', $academicYearId);
    }

    public function scopeForStudent($query, int $studentId)
    {
        return $query->where('student_id', $studentId);
    }

    public function scopeForProgramme($query, int $programmeId)
    {
        return $query->where('programme_id', $programmeId);
    }

    // ---------------------------------------------------------------------
    // Accessors
    // ---------------------------------------------------------------------

    public function getIsActiveAttribute(): bool
    {
        return in_array($this->status, ['enrolled', 'deferred']);
    }

    public function getDisplayLabelAttribute(): string
    {
        $programme = $this->programme?->code ?? 'N/A';
        $course = $this->course?->code;
        $year = $this->academicYear?->code ?? '';

        return trim("{$year} {$programme}" . ($course ? " / {$course}" : ''));
    }

    // ---------------------------------------------------------------------
    // Helpers
    // ---------------------------------------------------------------------

    public function markCompleted(?string $remarks = null): bool
    {
        return $this->update([
            'status' => 'completed',
            'completion_date' => $this->completion_date ?? now(),
            'remarks' => $remarks ?? $this->remarks,
        ]);
    }

    public function markDeferred(?string $remarks = null): bool
    {
        return $this->update([
            'status' => 'deferred',
            'remarks' => $remarks ?? $this->remarks,
        ]);
    }

    public function markWithdrawn(?string $remarks = null): bool
    {
        return $this->update([
            'status' => 'withdrawn',
            'completion_date' => $this->completion_date ?? now(),
            'remarks' => $remarks ?? $this->remarks,
        ]);
    }

    public function markTransferred(?string $remarks = null): bool
    {
        return $this->update([
            'status' => 'transferred',
            'completion_date' => $this->completion_date ?? now(),
            'remarks' => $remarks ?? $this->remarks,
        ]);
    }
}