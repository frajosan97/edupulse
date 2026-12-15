<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class StudentClassEnrolment extends Model
{
    use HasFactory;

    protected $fillable = [
        'student_id',
        'academic_year_id',
        'class_id',
        'class_stream_id',
        'pathway_id',
        'enrolment_date',
        'completion_date',
        'status',
        'remarks',
    ];

    protected $casts = [
        'enrolment_date' => 'date',
        'completion_date' => 'date',
    ];

    // ---------------------------------------------------------------------
    // Relationships
    // ---------------------------------------------------------------------

    public function student(): BelongsTo
    {
        return $this->belongsTo(Student::class);
    }

    public function academicYear(): BelongsTo
    {
        return $this->belongsTo(AcademicYear::class);
    }

    public function class(): BelongsTo
    {
        return $this->belongsTo(ClassModel::class, 'class_id');
    }

    public function classStream(): BelongsTo
    {
        return $this->belongsTo(ClassStream::class, 'class_stream_id');
    }

    public function pathway(): BelongsTo
    {
        return $this->belongsTo(Pathway::class);
    }

    public function studentSubjects(): HasMany
    {
        return $this->hasMany(StudentSubject::class);
    }

    // ---------------------------------------------------------------------
    // Accessors
    // ---------------------------------------------------------------------

    /**
     * Convenience accessor for the stream behind the class stream.
     * Implemented as an accessor (not a relationship method) so Eloquent
     * does not try to resolve it as a relation.
     */
    public function getStreamAttribute(): ?Stream
    {
        return $this->classStream?->stream;
    }

    public function getIsActiveAttribute(): bool
    {
        return in_array($this->status, ['enrolled', 'repeated']);
    }

    public function getDisplayLabelAttribute(): string
    {
        $class = $this->class?->name ?? 'N/A';
        $stream = $this->stream?->name;
        $year = $this->academicYear?->code ?? '';

        return trim("{$year} {$class}" . ($stream ? " - {$stream}" : ''));
    }

    // ---------------------------------------------------------------------
    // Scopes
    // ---------------------------------------------------------------------

    public function scopeEnrolled($query)
    {
        return $query->where('status', 'enrolled');
    }

    public function scopeCompleted($query)
    {
        return $query->where('status', 'completed');
    }

    public function scopeRepeated($query)
    {
        return $query->where('status', 'repeated');
    }

    public function scopeTransferred($query)
    {
        return $query->where('status', 'transferred');
    }

    public function scopeWithdrawn($query)
    {
        return $query->where('status', 'withdrawn');
    }

    public function scopeForYear($query, int $academicYearId)
    {
        return $query->where('academic_year_id', $academicYearId);
    }

    public function scopeForStudent($query, int $studentId)
    {
        return $query->where('student_id', $studentId);
    }

    public function scopeActive($query)
    {
        return $query->whereIn('status', ['enrolled', 'repeated']);
    }

    // ---------------------------------------------------------------------
    // Helpers
    // ---------------------------------------------------------------------

    public function markCompleted(): bool
    {
        return $this->update([
            'status' => 'completed',
            'completion_date' => $this->completion_date ?? now(),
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

    public function markWithdrawn(?string $remarks = null): bool
    {
        return $this->update([
            'status' => 'withdrawn',
            'completion_date' => $this->completion_date ?? now(),
            'remarks' => $remarks ?? $this->remarks,
        ]);
    }
}