<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class SubStrand extends Model
{
    use HasFactory;

    protected $fillable = [
        'strand_id',
        'name',
        'code',
        'description',
        'display_order',
        'is_active',
    ];

    protected $casts = [
        'display_order' => 'integer',
        'is_active' => 'boolean',
    ];

    // ---------------------------------------------------------------------
    // Relationships
    // ---------------------------------------------------------------------

    public function strand(): BelongsTo
    {
        return $this->belongsTo(Strand::class);
    }

    /**
     * Convenience accessor for the parent learning area.
     */
    public function learningArea(): ?LearningArea
    {
        return $this->strand?->learningArea;
    }

    // ---------------------------------------------------------------------
    // Scopes
    // ---------------------------------------------------------------------

    public function scopeActive($query)
    {
        return $query->where('is_active', true);
    }

    public function scopeForStrand($query, int $strandId)
    {
        return $query->where('strand_id', $strandId);
    }

    public function scopeOrdered($query)
    {
        return $query->orderBy('display_order')->orderBy('name');
    }

    // ---------------------------------------------------------------------
    // Accessors
    // ---------------------------------------------------------------------

    public function getDisplayNameAttribute(): string
    {
        return "{$this->name} ({$this->code})";
    }

    /**
     * Full hierarchical label, e.g. "Mathematics / Numbers / Counting 1-10".
     */
    public function getFullLabelAttribute(): string
    {
        $strand = $this->strand;
        $area = $strand?->learningArea;

        return array_filter([
            $area?->name,
            $strand?->name,
            $this->name,
        ]) ? implode(' / ', array_filter([
                $area?->name,
                $strand?->name,
                $this->name,
            ])) : $this->name;
    }
}