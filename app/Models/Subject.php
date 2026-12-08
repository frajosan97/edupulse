<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Subject extends Model
{
    use HasFactory, SoftDeletes;

    protected $fillable = [
        'name',
        'code',
        'short_name',
        'description',
        'curriculum_id',
        'pathway_id',
        'grading_system_id',
        'type',
        'has_theory',
        'has_practical',
        'theory_hours',
        'practical_hours',
        'passing_score',
        'max_score',
        'theory_weightage',
        'practical_weightage',
        'is_active',
    ];

    protected $casts = [
        'has_theory' => 'boolean',
        'has_practical' => 'boolean',
        'theory_hours' => 'integer',
        'practical_hours' => 'integer',
        'passing_score' => 'float',
        'max_score' => 'float',
        'theory_weightage' => 'float',
        'practical_weightage' => 'float',
        'is_active' => 'boolean',
    ];

    // ---------------------------------------------------------------------
    // Relationships
    // ---------------------------------------------------------------------

    public function curriculum(): BelongsTo
    {
        return $this->belongsTo(Curriculum::class);
    }

    public function pathway(): BelongsTo
    {
        return $this->belongsTo(Pathway::class);
    }

    public function gradingSystem(): BelongsTo
    {
        return $this->belongsTo(GradingSystem::class);
    }

    public function teacherAssignments(): HasMany
    {
        return $this->hasMany(TeacherSubjectAssignment::class);
    }

    public function studentSubjects(): HasMany
    {
        return $this->hasMany(StudentSubject::class);
    }

    // ---------------------------------------------------------------------
    // Scopes
    // ---------------------------------------------------------------------

    public function scopeActive($query)
    {
        return $query->where('is_active', true);
    }

    public function scopeOfType($query, string $type)
    {
        return $query->where('type', $type);
    }

    public function scopeCore($query)
    {
        return $query->where('type', 'core');
    }

    public function scopeElective($query)
    {
        return $query->where('type', 'elective');
    }

    public function scopeForCurriculum($query, int $curriculumId)
    {
        return $query->where('curriculum_id', $curriculumId);
    }

    public function scopeForPathway($query, int $pathwayId)
    {
        return $query->where('pathway_id', $pathwayId);
    }

    public function scopeWithoutPathway($query)
    {
        return $query->whereNull('pathway_id');
    }

    public function scopeWithPractical($query)
    {
        return $query->where('has_practical', true);
    }

    public function scopeSearch($query, string $term)
    {
        return $query->where(function ($q) use ($term) {
            $q->where('name', 'like', "%{$term}%")
                ->orWhere('code', 'like', "%{$term}%")
                ->orWhere('short_name', 'like', "%{$term}%");
        });
    }

    // ---------------------------------------------------------------------
    // Accessors
    // ---------------------------------------------------------------------

    public function getDisplayNameAttribute(): string
    {
        return $this->short_name
            ? "{$this->name} ({$this->short_name})"
            : $this->name;
    }

    public function getTotalHoursAttribute(): int
    {
        return (int) ($this->theory_hours ?? 0) + (int) ($this->practical_hours ?? 0);
    }

    public function getIsCompositeAttribute(): bool
    {
        return $this->has_theory && $this->has_practical;
    }

    // ---------------------------------------------------------------------
    // Helpers
    // ---------------------------------------------------------------------

    public function isCore(): bool
    {
        return $this->type === 'core';
    }

    public function isElective(): bool
    {
        return $this->type === 'elective';
    }

    /**
     * Resolve the grading system: subject → curriculum → global default.
     */
    public function resolveGradingSystem(): ?GradingSystem
    {
        return $this->gradingSystem
            ?? $this->curriculum?->gradingSystem
            ?? GradingSystem::getDefault();
    }

    public function computeWeightedScore(?float $theoryScore, ?float $practicalScore): ?float
    {
        if (!$this->has_theory && !$this->has_practical) {
            return null;
        }

        $theoryWeight = $this->theory_weightage ?? 100;
        $practicalWeight = $this->practical_weightage ?? 0;

        if (!$this->has_practical) {
            return $theoryScore;
        }

        if (!$this->has_theory) {
            return $practicalScore;
        }

        $total = ($theoryScore ?? 0) * ($theoryWeight / 100)
            + ($practicalScore ?? 0) * ($practicalWeight / 100);

        return round($total, 2);
    }
}