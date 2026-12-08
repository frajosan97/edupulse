<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Pathway extends Model
{
    use HasFactory;

    protected $fillable = [
        'curriculum_id',
        'name',
        'code',
        'description',
        'is_active',
    ];

    protected $casts = [
        'is_active' => 'boolean',
    ];

    // ---------------------------------------------------------------------
    // Relationships
    // ---------------------------------------------------------------------

    public function curriculum(): BelongsTo
    {
        return $this->belongsTo(Curriculum::class);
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
        return $query->orderBy('name');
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
     * Typical CBC pathways. Useful when seeding a new curriculum.
     * Returns an array of ['name' => ..., 'code' => ...].
     */
    public static function cbcDefaults(): array
    {
        return [
            ['name' => 'Science, Technology, Engineering and Mathematics', 'code' => 'STEM'],
            ['name' => 'Social Sciences', 'code' => 'SOCIAL'],
            ['name' => 'Arts and Sports Science', 'code' => 'ARTS'],
        ];
    }
}