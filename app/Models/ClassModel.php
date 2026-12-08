<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class ClassModel extends Model
{
    use HasFactory;

    protected $table = 'classes';

    protected $fillable = [
        'curriculum_id',
        'grading_system_id',
        'name',
        'code',
        'level_order',
        'is_active',
    ];

    protected $casts = [
        'level_order' => 'integer',
        'is_active' => 'boolean',
    ];

    // ---------------------------------------------------------------------
    // Relationships
    // ---------------------------------------------------------------------

    public function curriculum(): BelongsTo
    {
        return $this->belongsTo(Curriculum::class);
    }

    public function gradingSystem(): BelongsTo
    {
        return $this->belongsTo(GradingSystem::class);
    }

    public function streams(): BelongsToMany
    {
        return $this->belongsToMany(Stream::class, 'class_streams')
            ->using(ClassStream::class)
            ->withPivot(['capacity', 'is_active'])
            ->withTimestamps();
    }

    public function classStreams(): HasMany
    {
        return $this->hasMany(ClassStream::class, 'class_id');
    }

    public function enrolments(): HasMany
    {
        return $this->hasMany(StudentClassEnrolment::class, 'class_id');
    }

    // ---------------------------------------------------------------------
    // Scopes
    // ---------------------------------------------------------------------

    public function scopeActive($query)
    {
        return $query->where('is_active', true);
    }

    public function scopeForCurriculum($query, int $curriculumId)
    {
        return $query->where('curriculum_id', $curriculumId);
    }

    public function scopeOrdered($query)
    {
        return $query->orderBy('level_order');
    }

    // ---------------------------------------------------------------------
    // Accessors
    // ---------------------------------------------------------------------

    public function getDisplayNameAttribute(): string
    {
        return $this->name;
    }

    public function getFullLabelAttribute(): string
    {
        return $this->curriculum
            ? "{$this->curriculum->code} - {$this->name}"
            : $this->name;
    }

    // ---------------------------------------------------------------------
    // Helpers
    // ---------------------------------------------------------------------

    public function nextClass(): ?self
    {
        return static::where('curriculum_id', $this->curriculum_id)
            ->where('level_order', '>', $this->level_order)
            ->orderBy('level_order')
            ->first();
    }

    public function previousClass(): ?self
    {
        return static::where('curriculum_id', $this->curriculum_id)
            ->where('level_order', '<', $this->level_order)
            ->orderByDesc('level_order')
            ->first();
    }

    /**
     * Resolve the grading system: class-specific → curriculum → global default.
     */
    public function resolveGradingSystem(): ?GradingSystem
    {
        return $this->gradingSystem
            ?? $this->curriculum?->gradingSystem
            ?? GradingSystem::getDefault();
    }
}