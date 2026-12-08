<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

class Teacher extends Model
{
    use HasFactory, SoftDeletes;

    protected $fillable = [
        'user_id',
        'employee_number',
        'tsc_number',
        'national_id',
        'highest_qualification',
        'specialization',
        'professional_bio',
        'employment_type',
        'employment_date',
        'termination_date',
        'employment_status',
        'residential_address',
        'notes',
    ];

    protected $casts = [
        'employment_date' => 'date',
        'termination_date' => 'date',
    ];

    // ---------------------------------------------------------------------
    // Relationships
    // ---------------------------------------------------------------------

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    // ---------------------------------------------------------------------
    // Scopes
    // ---------------------------------------------------------------------

    public function scopeActive($query)
    {
        return $query->where('employment_status', 'active');
    }

    public function scopeOnLeave($query)
    {
        return $query->where('employment_status', 'on_leave');
    }

    public function scopeSuspended($query)
    {
        return $query->where('employment_status', 'suspended');
    }

    public function scopeTerminated($query)
    {
        return $query->where('employment_status', 'terminated');
    }

    public function scopePermanent($query)
    {
        return $query->where('employment_type', 'permanent');
    }

    public function scopeContract($query)
    {
        return $query->where('employment_type', 'contract');
    }

    public function scopeWithTsc($query)
    {
        return $query->whereNotNull('tsc_number');
    }

    public function scopeSearch($query, string $term)
    {
        return $query->where(function ($q) use ($term) {
            $q->where('employee_number', 'like', "%{$term}%")
                ->orWhere('tsc_number', 'like', "%{$term}%")
                ->orWhere('national_id', 'like', "%{$term}%")
                ->orWhere('specialization', 'like', "%{$term}%")
                ->orWhereHas('user', function ($uq) use ($term) {
                    $uq->where('name', 'like', "%{$term}%")
                        ->orWhere('email', 'like', "%{$term}%")
                        ->orWhere('phone', 'like', "%{$term}%");
                });
        });
    }

    // ---------------------------------------------------------------------
    // Accessors
    // ---------------------------------------------------------------------

    public function getFullNameAttribute(): ?string
    {
        return $this->user?->name;
    }

    public function getIsActiveAttribute(): bool
    {
        return $this->employment_status === 'active';
    }

    /**
     * Number of years of service (up to termination or today).
     */
    public function getYearsOfServiceAttribute(): ?float
    {
        if (!$this->employment_date) {
            return null;
        }

        $end = $this->termination_date ?? now();

        return round($this->employment_date->diffInYears($end, true), 2);
    }
}