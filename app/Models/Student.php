<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasManyThrough;
use Illuminate\Database\Eloquent\SoftDeletes;

class Student extends Model
{
    use HasFactory, SoftDeletes;

    protected $fillable = [
        'user_id',
        'admission_number',
        'admission_date',
        'leaving_date',
        'date_of_birth',
        'birth_certificate_entry_number',
        'citizenship',
        'nationality',
        'disability_status',
        'special_needs_details',
        'residential_address',
        'student_status',
        'notes',
    ];

    protected $casts = [
        'admission_date' => 'date',
        'leaving_date' => 'date',
        'date_of_birth' => 'date',
    ];

    // ---------------------------------------------------------------------
    // Relationships
    // ---------------------------------------------------------------------

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function identifiers(): HasMany
    {
        return $this->hasMany(StudentIdentifier::class);
    }

    public function guardians(): BelongsToMany
    {
        return $this->belongsToMany(Guardian::class, 'student_guardian')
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

    public function primaryGuardian(): BelongsToMany
    {
        return $this->guardians()->wherePivot('is_primary', true);
    }

    public function emergencyContacts(): BelongsToMany
    {
        return $this->guardians()->wherePivot('is_emergency_contact', true);
    }

    // Class enrolments (primary / secondary)
    public function classEnrolments(): HasMany
    {
        return $this->hasMany(StudentClassEnrolment::class);
    }

    // Programme enrolments (college / university)
    public function programmeEnrolments(): HasMany
    {
        return $this->hasMany(StudentProgrammeEnrolment::class);
    }

    // Subject enrolments (primary / secondary) — through class enrolment.
    // StudentSubject has no student_id; it links via student_class_enrolment_id.
    public function studentSubjects(): HasManyThrough
    {
        return $this->hasManyThrough(
            StudentSubject::class,
            StudentClassEnrolment::class,
            'student_id',                  // FK on student_class_enrolments → students.id
            'student_class_enrolment_id',  // FK on student_subjects → student_class_enrolments.id
            'id',                          // PK on students
            'id',                          // PK on student_class_enrolments
        );
    }

    // Unit enrolments (college / university) — through programme enrolment.
    // StudentUnit has no student_id; it links via student_programme_enrolment_id.
    public function studentUnits(): HasManyThrough
    {
        return $this->hasManyThrough(
            StudentUnit::class,
            StudentProgrammeEnrolment::class,
            'student_id',                     // FK on student_programme_enrolments → students.id
            'student_programme_enrolment_id', // FK on student_units → student_programme_enrolments.id
            'id',                             // PK on students
            'id',                             // PK on student_programme_enrolments
        );
    }

    // Exam marks (per exam)
    public function examMarks(): HasMany
    {
        return $this->hasMany(ExamMark::class);
    }

    // ---------------------------------------------------------------------
    // Scopes
    // ---------------------------------------------------------------------

    public function scopeActive($query)
    {
        return $query->where('student_status', 'active');
    }

    public function scopeInactive($query)
    {
        return $query->whereIn('student_status', ['inactive', 'graduated', 'transferred', 'withdrawn']);
    }

    public function scopeGraduated($query)
    {
        return $query->where('student_status', 'graduated');
    }

    public function scopeWithDisability($query)
    {
        return $query->where('disability_status', '!=', 'none');
    }

    public function scopeSearch($query, string $term)
    {
        return $query->where(function ($q) use ($term) {
            $q->where('admission_number', 'like', "%{$term}%")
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

    public function getAgeAttribute(): ?int
    {
        return $this->date_of_birth?->age;
    }

    public function getIsActiveAttribute(): bool
    {
        return $this->student_status === 'active';
    }

    public function getHasSpecialNeedsAttribute(): bool
    {
        return $this->disability_status !== 'none';
    }

    // ---------------------------------------------------------------------
    // Helpers
    // ---------------------------------------------------------------------

    /**
     * Get an identifier of a given type (e.g. 'upi', 'knec_index').
     */
    public function getIdentifier(string $type, ?string $authority = null): ?StudentIdentifier
    {
        return $this->identifiers()
            ->where('identifier_type', $type)
            ->when($authority, fn($q) => $q->where('issuing_authority', $authority))
            ->first();
    }

    /**
     * Assign or update an identifier.
     */
    public function setIdentifier(
        string $authority,
        string $type,
        string $value,
        array $attributes = []
    ): StudentIdentifier {
        return $this->identifiers()->updateOrCreate(
            [
                'issuing_authority' => $authority,
                'identifier_type' => $type,
                'identifier_value' => $value,
            ],
            $attributes
        );
    }

    /**
     * Get the student's primary guardian.
     */
    public function getPrimaryGuardian(): ?Guardian
    {
        return $this->primaryGuardian()->first()
            ?? $this->guardians()->first();
    }
}