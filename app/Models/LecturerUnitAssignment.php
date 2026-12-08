<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class LecturerUnitAssignment extends Model
{
    use HasFactory;

    protected $fillable = [
        'teacher_id',
        'academic_period_id',
        'unit_id',
        'remarks',
    ];

    // ---------------------------------------------------------------------
    // Relationships
    // ---------------------------------------------------------------------

    public function teacher(): BelongsTo
    {
        return $this->belongsTo(Teacher::class);
    }

    public function academicPeriod(): BelongsTo
    {
        return $this->belongsTo(AcademicPeriod::class);
    }

    public function unit(): BelongsTo
    {
        return $this->belongsTo(Unit::class);
    }

    // ---------------------------------------------------------------------
    // Scopes
    // ---------------------------------------------------------------------

    public function scopeForTeacher($query, int $teacherId)
    {
        return $query->where('teacher_id', $teacherId);
    }

    public function scopeForPeriod($query, int $academicPeriodId)
    {
        return $query->where('academic_period_id', $academicPeriodId);
    }

    public function scopeForUnit($query, int $unitId)
    {
        return $query->where('unit_id', $unitId);
    }

    public function scopeForProgramme($query, int $programmeId)
    {
        return $query->whereHas('unit', fn($q) => $q->where('programme_id', $programmeId));
    }

    // ---------------------------------------------------------------------
    // Accessors
    // ---------------------------------------------------------------------

    public function getDisplayLabelAttribute(): string
    {
        $teacher = $this->teacher?->user?->name ?? "Teacher #{$this->teacher_id}";
        $unit = $this->unit?->code ?? "Unit #{$this->unit_id}";
        $period = $this->academicPeriod?->name ?? '';

        return trim("{$teacher} — {$unit} ({$period})");
    }

    // ---------------------------------------------------------------------
    // Helpers
    // ---------------------------------------------------------------------

    /**
     * Number of active students registered for this unit in this period.
     * Useful for workload reporting.
     */
    public function getRegisteredStudentCountAttribute(): int
    {
        return StudentUnit::where('unit_id', $this->unit_id)
            ->where('academic_period_id', $this->academic_period_id)
            ->where('status', 'registered')
            ->count();
    }
}