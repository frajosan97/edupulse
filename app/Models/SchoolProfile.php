<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\DivisionLevel;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

class SchoolProfile extends Model
{
    use HasFactory, SoftDeletes;

    protected $fillable = [
        // Institutional identity
        'school_name',
        'abbreviation',
        'registration_number',

        // Institution classification
        'institution_type',
        'highest_division_level',
        'ownership_type',
        'education_level',

        // Institutional information
        'motto',
        'mission',
        'vision',
        'core_values',

        // Geographic relationships
        'county_id',
        'constituency_id',
        'ward_id',
        'location_id',

        // Physical and postal addresses
        'physical_address',
        'postal_address',
        'postal_code',

        // Primary contact information
        'website',
        'email',
        'phone',

        // Additional information
        'extra',
    ];

    protected function casts(): array
    {
        return [
            'core_values' => 'array',
            'extra' => 'array',
            'highest_division_level' => DivisionLevel::class,
        ];
    }

    /*
    |--------------------------------------------------------------------------
    | Geographic Relationships
    |--------------------------------------------------------------------------
    */

    public function county(): BelongsTo
    {
        return $this->belongsTo(County::class);
    }

    public function constituency(): BelongsTo
    {
        return $this->belongsTo(Constituency::class);
    }

    public function ward(): BelongsTo
    {
        return $this->belongsTo(Ward::class);
    }

    public function location(): BelongsTo
    {
        return $this->belongsTo(Location::class);
    }

    /*
    |--------------------------------------------------------------------------
    | Helpers
    |--------------------------------------------------------------------------
    */

    /**
     * Get the current institution profile (singleton per tenant).
     */
    public static function current(): ?self
    {
        return static::query()->first();
    }

    /**
     * Resolve the institution's highest division level, falling back
     * to Faculty when no profile exists yet.
     */
    public static function highestLevel(): DivisionLevel
    {
        return static::current()?->highest_division_level
            ?? DivisionLevel::Faculty;
    }
}