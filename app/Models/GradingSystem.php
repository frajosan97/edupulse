<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class GradingSystem extends Model
{
    use HasFactory, SoftDeletes;

    protected $fillable = [
        'name',
        'code',
        'type',
        'description',
        'is_default',
        'is_active',
    ];

    protected $casts = [
        'is_default' => 'boolean',
        'is_active' => 'boolean',
    ];

    // ---------------------------------------------------------------------
    // Relationships
    // ---------------------------------------------------------------------

    public function scales(): HasMany
    {
        return $this->hasMany(GradingScale::class);
    }

    public function classifications(): HasMany
    {
        return $this->hasMany(GradingClassification::class);
    }

    // ---------------------------------------------------------------------
    // Scopes
    // ---------------------------------------------------------------------

    public function scopeActive($query)
    {
        return $query->where('is_active', true);
    }

    public function scopeDefault($query)
    {
        return $query->where('is_default', true);
    }

    public function scopeOfType($query, string $type)
    {
        return $query->where('type', $type);
    }

    // ---------------------------------------------------------------------
    // Accessors
    // ---------------------------------------------------------------------

    public function getDisplayNameAttribute(): string
    {
        return "{$this->name} ({$this->code})";
    }

    // ---------------------------------------------------------------------
    // Helpers
    // ---------------------------------------------------------------------

    /**
     * Get the default active grading system.
     */
    public static function getDefault(): ?self
    {
        return static::active()->default()->first()
            ?? static::active()->first();
    }

    /**
     * Mark this grading system as the default, unsetting any others.
     */
    public function makeDefault(): bool
    {
        static::where('id', '!=', $this->id)->update(['is_default' => false]);

        return $this->update(['is_default' => true]);
    }

    /**
     * Resolve a numeric score to its matching grading scale.
     * Scales are checked in display order; the first match wins.
     */
    public function gradeForScore(float $score): ?GradingScale
    {
        return $this->scales()
            ->ordered()
            ->get()
            ->first(fn(GradingScale $scale) => $scale->matchesScore($score));
    }

    /**
     * Resolve a numeric value (e.g. GPA, mean score) to its classification.
     */
    public function classificationForValue(float $value): ?GradingClassification
    {
        return $this->classifications()
            ->ordered()
            ->get()
            ->first(fn(GradingClassification $c) => $c->matchesValue($value));
    }

    /**
     * Convenience: resolve a score to a grade string.
     */
    public function gradeNameForScore(float $score): ?string
    {
        return $this->gradeForScore($score)?->grade;
    }
}