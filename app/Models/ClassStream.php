<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\Pivot;

class ClassStream extends Pivot
{
    protected $table = 'class_streams';

    public $incrementing = true;

    protected $fillable = [
        'class_id',
        'stream_id',
        'capacity',
        'is_active',
    ];

    protected $casts = [
        'capacity' => 'integer',
        'is_active' => 'boolean',
    ];

    // ---------------------------------------------------------------------
    // Relationships
    // ---------------------------------------------------------------------

    public function class(): BelongsTo
    {
        return $this->belongsTo(ClassModel::class, 'class_id');
    }

    public function stream(): BelongsTo
    {
        return $this->belongsTo(Stream::class);
    }

    public function enrolments(): HasMany
    {
        return $this->hasMany(StudentClassEnrolment::class, 'class_stream_id');
    }

    // ---------------------------------------------------------------------
    // Scopes
    // ---------------------------------------------------------------------

    public function scopeActive($query)
    {
        return $query->where('is_active', true);
    }

    // ---------------------------------------------------------------------
    // Helpers
    // ---------------------------------------------------------------------

    /**
     * Number of enrolled students currently in this class stream.
     */
    public function getEnrolledCountAttribute(): int
    {
        return $this->enrolments()
            ->whereIn('status', ['enrolled', 'repeated'])
            ->count();
    }

    /**
     * Whether the stream has reached its capacity.
     */
    public function getIsFullAttribute(): bool
    {
        return $this->capacity !== null
            && $this->enrolled_count >= $this->capacity;
    }

    /**
     * Remaining seats.
     */
    public function getAvailableSlotsAttribute(): ?int
    {
        return $this->capacity !== null
            ? max(0, $this->capacity - $this->enrolled_count)
            : null;
    }
}