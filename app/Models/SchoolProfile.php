<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\DivisionLevel;
use App\Enums\InstitutionType;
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
            'institution_type' => InstitutionType::class,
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

    /**
     * Resolve the institution type, falling back to Secondary when
     * no profile exists or the column is null/unknown.
     */
    public static function institutionType(): InstitutionType
    {
        return static::current()?->institution_type
            ?? InstitutionType::Secondary;
    }

    /**
     * Whether the tenant's institution awards university-style
     * honours (First Class Honours, etc.).
     */
    public static function awardsHonours(): bool
    {
        return static::institutionType()->awardsHonours();
    }
}