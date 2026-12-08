<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class StudentIdentifier extends Model
{
    use HasFactory;

    protected $fillable = [
        'student_id',
        'issuing_authority',
        'identifier_type',
        'identifier_value',
        'education_level',
        'assessment_stage',
        'issued_at',
        'is_verified',
        'verified_at',
        'metadata',
    ];

    protected $casts = [
        'issued_at' => 'date',
        'verified_at' => 'datetime',
        'is_verified' => 'boolean',
        'metadata' => 'array',
    ];

    // ---------------------------------------------------------------------
    // Relationships
    // ---------------------------------------------------------------------

    public function student(): BelongsTo
    {
        return $this->belongsTo(Student::class);
    }

    // ---------------------------------------------------------------------
    // Scopes
    // ---------------------------------------------------------------------

    public function scopeVerified($query)
    {
        return $query->where('is_verified', true);
    }

    public function scopeUnverified($query)
    {
        return $query->where('is_verified', false);
    }

    public function scopeOfType($query, string $type)
    {
        return $query->where('identifier_type', $type);
    }

    public function scopeFromAuthority($query, string $authority)
    {
        return $query->where('issuing_authority', $authority);
    }

    public function scopeForLevel($query, string $level)
    {
        return $query->where('education_level', $level);
    }

    // ---------------------------------------------------------------------
    // Helpers
    // ---------------------------------------------------------------------

    public function markVerified(): bool
    {
        return $this->update([
            'is_verified' => true,
            'verified_at' => now(),
        ]);
    }

    public function markUnverified(): bool
    {
        return $this->update([
            'is_verified' => false,
            'verified_at' => null,
        ]);
    }

    /**
     * Human-readable label for the identifier.
     */
    public function getDisplayLabelAttribute(): string
    {
        return "{$this->issuing_authority} {$this->identifier_type}: {$this->identifier_value}";
    }
}