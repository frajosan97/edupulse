<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class GradingClassification extends Model
{
    use HasFactory;

    protected $fillable = [
        'grading_system_id',
        'name',
        'minimum_value',
        'maximum_value',
        'description',
        'display_order',
    ];

    protected $casts = [
        'minimum_value' => 'float',
        'maximum_value' => 'float',
        'display_order' => 'integer',
    ];

    // ---------------------------------------------------------------------
    // Relationships
    // ---------------------------------------------------------------------

    public function gradingSystem(): BelongsTo
    {
        return $this->belongsTo(GradingSystem::class);
    }

    // ---------------------------------------------------------------------
    // Scopes
    // ---------------------------------------------------------------------

    public function scopeOrdered($query)
    {
        return $query->orderBy('display_order');
    }

    // ---------------------------------------------------------------------
    // Accessors
    // ---------------------------------------------------------------------

    public function getValueRangeLabelAttribute(): string
    {
        return "{$this->minimum_value} – {$this->maximum_value}";
    }

    // ---------------------------------------------------------------------
    // Helpers
    // ---------------------------------------------------------------------

    /**
     * Whether a given value falls within this classification's range (inclusive).
     */
    public function matchesValue(float $value): bool
    {
        return $value >= $this->minimum_value && $value <= $this->maximum_value;
    }
}