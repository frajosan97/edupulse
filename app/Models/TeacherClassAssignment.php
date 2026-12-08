<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class TeacherClassAssignment extends Model
{
    use HasFactory;

    protected $fillable = [
        'teacher_id',
        'academic_year_id',
        'academic_period_id',
        'class_id',
        'class_stream_id',
        'remarks',
    ];

    // ---------------------------------------------------------------------
    // Relationships
    // ---------------------------------------------------------------------

    public function teacher(): BelongsTo
    {
        return $this->belongsTo(Teacher::class);
    }

    public function academicYear(): BelongsTo
    {
        return $this->belongsTo(AcademicYear::class);
    }

    public function academicPeriod(): BelongsTo
    {
        return $this->belongsTo(AcademicPeriod::class);
    }

    public function class(): BelongsTo
    {
        return $this->belongsTo(ClassModel::class, 'class_id');
    }

    public function classStream(): BelongsTo
    {
        return $this->belongsTo(ClassStream::class);
    }

    public function stream(): ?Stream
    {
        return $this->classStream?->stream;
    }

    // ---------------------------------------------------------------------
    // Scopes
    // ---------------------------------------------------------------------

    public function scopeForTeacher($query, int $teacherId)
    {
        return $query->where('teacher_id', $teacherId);
    }

    public function scopeForYear($query, int $academicYearId)
    {
        return $query->where('academic_year_id', $academicYearId);
    }

    public function scopeForPeriod($query, int $academicPeriodId)
    {
        return $query->where('academic_period_id', $academicPeriodId);
    }

    public function scopeForClass($query, int $classId)
    {
        return $query->where('class_id', $classId);
    }

    public function scopeForStream($query, int $classStreamId)
    {
        return $query->where('class_stream_id', $classStreamId);
    }

    // ---------------------------------------------------------------------
    // Accessors
    // ---------------------------------------------------------------------

    public function getDisplayLabelAttribute(): string
    {
        $teacher = $this->teacher?->user?->name ?? "Teacher #{$this->teacher_id}";
        $class = $this->class?->name ?? "Class #{$this->class_id}";
        $stream = $this->stream?->name;
        $period = $this->academicPeriod?->name ?? '';

        $classLabel = $stream ? "{$class} - {$stream}" : $class;

        return trim("{$teacher} — {$classLabel} ({$period})");
    }
}