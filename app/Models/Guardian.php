<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Guardian extends Model
{
    use HasFactory, SoftDeletes;

    protected $fillable = [
        'user_id',
        'national_id',
        'passport_number',
        'alternative_phone',
        'occupation',
        'employer',
        'residential_address',
        'notes',
    ];

    // ---------------------------------------------------------------------
    // Relationships
    // ---------------------------------------------------------------------

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function students(): BelongsToMany
    {
        return $this->belongsToMany(Student::class, 'student_guardian')
            ->withPivot([
                'relationship',
                'is_primary',
                'is_emergency_contact',
                'can_pickup_student',
                'receives_academic_notifications',
                'receives_financial_notifications',
            ])
            ->withTimestamps();
    }

    public function primaryStudents(): BelongsToMany
    {
        return $this->students()->wherePivot('is_primary', true);
    }

    public function emergencyStudents(): BelongsToMany
    {
        return $this->students()->wherePivot('is_emergency_contact', true);
    }

    // ---------------------------------------------------------------------
    // Scopes
    // ---------------------------------------------------------------------

    public function scopeWithStudents($query)
    {
        return $query->has('students');
    }

    public function scopeWithoutStudents($query)
    {
        return $query->doesntHave('students');
    }

    public function scopeSearch($query, string $term)
    {
        return $query->where(function ($q) use ($term) {
            $q->where('national_id', 'like', "%{$term}%")
                ->orWhere('passport_number', 'like', "%{$term}%")
                ->orWhere('occupation', 'like', "%{$term}%")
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

    public function getPhoneAttribute(): ?string
    {
        return $this->user?->phone;
    }

    public function getEmailAttribute(): ?string
    {
        return $this->user?->email;
    }

    public function getStudentCountAttribute(): int
    {
        return $this->students()->count();
    }
}