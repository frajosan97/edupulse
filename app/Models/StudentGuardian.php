<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\Pivot;

class StudentGuardian extends Pivot
{
    protected $table = 'student_guardian';

    public $incrementing = true;

    protected $casts = [
        'is_primary' => 'boolean',
        'is_emergency_contact' => 'boolean',
        'can_pickup_student' => 'boolean',
        'receives_academic_notifications' => 'boolean',
        'receives_financial_notifications' => 'boolean',
    ];

    // ---------------------------------------------------------------------
    // Relationships
    // ---------------------------------------------------------------------

    public function student()
    {
        return $this->belongsTo(Student::class);
    }

    public function guardian()
    {
        return $this->belongsTo(Guardian::class);
    }

    // ---------------------------------------------------------------------
    // Scopes
    // ---------------------------------------------------------------------

    public function scopePrimary($query)
    {
        return $query->where('is_primary', true);
    }

    public function scopeEmergencyContacts($query)
    {
        return $query->where('is_emergency_contact', true);
    }

    public function scopeCanPickup($query)
    {
        return $query->where('can_pickup_student', true);
    }

    public function scopeReceivesAcademic($query)
    {
        return $query->where('receives_academic_notifications', true);
    }

    public function scopeReceivesFinancial($query)
    {
        return $query->where('receives_financial_notifications', true);
    }
}