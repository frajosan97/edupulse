<?php

declare(strict_types=1);

namespace App\Models;

use Database\Factories\UserFactory;
use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Storage;
use Laravel\Fortify\Contracts\PasskeyUser;
use Laravel\Fortify\PasskeyAuthenticatable;
use Laravel\Fortify\TwoFactorAuthenticatable;
use Spatie\Permission\Traits\HasRoles;

/**
 * @property int $id
 * @property string $first_name
 * @property string|null $middle_name
 * @property string $last_name
 * @property string $name
 * @property string $email
 * @property Carbon|null $email_verified_at
 * @property string|null $phone
 * @property Carbon|null $phone_verified_at
 * @property 'male'|'female'|'other'|null $gender
 * @property string|null $avatar
 * @property string|null $signature
 * @property int|null $county_id
 * @property int|null $constituency_id
 * @property int|null $ward_id
 * @property int|null $location_id
 * @property 'pending'|'active'|'inactive'|'suspended' $status
 * @property string $password
 * @property bool $password_changed
 * @property string|null $remember_token
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property Carbon|null $deleted_at
 * @property-read County|null $county
 * @property-read Constituency|null $constituency
 * @property-read Ward|null $ward
 * @property-read Location|null $location
 * @property-read string|null $avatar_url
 * @property-read string|null $signature_url
 * @property-read string $full_name
 * @property-read string $initials
 * @property-read string $gender_label
 * @property-read string $status_label
 * @property-read bool $can_login
 * @property-read bool $is_admin
 * @property-read bool $is_sales
 * @property-read bool $is_teacher
 * @property-read bool $is_lecturer
 * @property-read bool $is_professor
 * @property-read bool $is_student
 * @property-read bool $is_parent
 * @property-read bool $is_finance
 */
#[Fillable([
    'first_name',
    'middle_name',
    'last_name',
    'email',
    'phone',
    'gender',
    'avatar',
    'signature',

    // ── GEO
    'county_id',
    'constituency_id',
    'ward_id',
    'location_id',

    'status',
    'password',
    'password_changed',
])]
#[Hidden([
    'password',
    'two_factor_secret',
    'two_factor_recovery_codes',
    'remember_token',
])]
class User extends Authenticatable implements MustVerifyEmail, PasskeyUser
{
    /** @use HasFactory<UserFactory> */
    use HasFactory, HasRoles, Notifiable, PasskeyAuthenticatable, SoftDeletes, TwoFactorAuthenticatable;

    /* -----------------------------------------------------------------
     | Role constants — tenant roles
     |-----------------------------------------------------------------*/

    public const ROLE_ADMIN = 'admin';
    public const ROLE_STUDENT = 'student';
    public const ROLE_PARENT = 'parent';

    public const ROLE_FINANCE = 'finance';

    public const ROLE_TEACHER = 'teacher';
    public const ROLE_LECTURER = 'lecturer';
    public const ROLE_PROFESSOR = 'professor';

    public const ROLE_REGISTRAR = 'registrar';
    public const ROLE_ADMISSIONS_OFFICER = 'admissions_officer';
    public const ROLE_LIBRARIAN = 'librarian';
    public const ROLE_HR_MANAGER = 'hr_manager';
    public const ROLE_HOD = 'hod';
    public const ROLE_TRANSPORT_MANAGER = 'transport_manager';
    public const ROLE_HOSTEL_MANAGER = 'hostel_manager';
    public const ROLE_BOARDING_MASTER = 'boarding_master';

    /**
     * @var list<string>
     */
    public const TEACHING_ROLES = [
        self::ROLE_TEACHER,
        self::ROLE_LECTURER,
        self::ROLE_PROFESSOR,
    ];

    /* -----------------------------------------------------------------
     | Role constants — landlord (central / platform) roles
     |-----------------------------------------------------------------*/

    public const ROLE_SALES = 'sales';

    /**
     * @var list<string>
     */
    public const LANDLORD_ROLES = [
        self::ROLE_SALES,
    ];

    /* -----------------------------------------------------------------
     | Role groupings
     |-----------------------------------------------------------------*/

    /**
     * @var list<string>
     */
    public const STAFF_ROLES = [
        self::ROLE_ADMIN,
        self::ROLE_FINANCE,
        self::ROLE_REGISTRAR,
        self::ROLE_ADMISSIONS_OFFICER,
        self::ROLE_LIBRARIAN,
        self::ROLE_HR_MANAGER,
        self::ROLE_HOD,
        self::ROLE_TRANSPORT_MANAGER,
        self::ROLE_HOSTEL_MANAGER,
        self::ROLE_BOARDING_MASTER,
        ...self::TEACHING_ROLES,
    ];

    /**
     * @var list<string>
     */
    public const ALL_ROLES = [
        ...self::STAFF_ROLES,
        self::ROLE_STUDENT,
        self::ROLE_PARENT,
        ...self::LANDLORD_ROLES,
    ];

    /* -----------------------------------------------------------------
     | Institution level constants
     |-----------------------------------------------------------------*/

    public const INSTITUTION_PRIMARY = 'primary';
    public const INSTITUTION_SECONDARY = 'secondary';
    public const INSTITUTION_COLLEGE = 'college';
    public const INSTITUTION_UNIVERSITY = 'university';

    /**
     * @var list<string>
     */
    public const INSTITUTION_LEVELS = [
        self::INSTITUTION_PRIMARY,
        self::INSTITUTION_SECONDARY,
        self::INSTITUTION_COLLEGE,
        self::INSTITUTION_UNIVERSITY,
    ];

    /**
     * @var array<string, string>
     */
    public const INSTITUTION_LEVEL_LABELS = [
        self::INSTITUTION_PRIMARY => 'Primary School',
        self::INSTITUTION_SECONDARY => 'Secondary School',
        self::INSTITUTION_COLLEGE => 'College',
        self::INSTITUTION_UNIVERSITY => 'University',
    ];

    /* -----------------------------------------------------------------
     | Role grouping by institution level (TENANT roles only)
     |-----------------------------------------------------------------*/

    /**
     * @var list<string>
     */
    public const BASE_TENANT_ROLES = [
        self::ROLE_ADMIN,
        self::ROLE_STUDENT,
        self::ROLE_PARENT,
        self::ROLE_FINANCE,
    ];

    /**
     * @var array<string, list<string>>
     */
    public const ROLES_BY_INSTITUTION_LEVEL = [
        self::INSTITUTION_PRIMARY => [
            ...self::BASE_TENANT_ROLES,
            self::ROLE_TEACHER,
            self::ROLE_TRANSPORT_MANAGER,
        ],

        self::INSTITUTION_SECONDARY => [
            ...self::BASE_TENANT_ROLES,
            self::ROLE_TEACHER,
            self::ROLE_REGISTRAR,
            self::ROLE_ADMISSIONS_OFFICER,
            self::ROLE_LIBRARIAN,
            self::ROLE_HOD,
            self::ROLE_TRANSPORT_MANAGER,
            self::ROLE_BOARDING_MASTER,
        ],

        self::INSTITUTION_COLLEGE => [
            ...self::BASE_TENANT_ROLES,
            self::ROLE_LECTURER,
            self::ROLE_REGISTRAR,
            self::ROLE_ADMISSIONS_OFFICER,
            self::ROLE_LIBRARIAN,
            self::ROLE_HR_MANAGER,
            self::ROLE_HOD,
            self::ROLE_TRANSPORT_MANAGER,
            self::ROLE_HOSTEL_MANAGER,
        ],

        self::INSTITUTION_UNIVERSITY => [
            ...self::BASE_TENANT_ROLES,
            self::ROLE_LECTURER,
            self::ROLE_PROFESSOR,
            self::ROLE_REGISTRAR,
            self::ROLE_ADMISSIONS_OFFICER,
            self::ROLE_LIBRARIAN,
            self::ROLE_HR_MANAGER,
            self::ROLE_HOD,
            self::ROLE_TRANSPORT_MANAGER,
            self::ROLE_HOSTEL_MANAGER,
        ],
    ];

    /* -----------------------------------------------------------------
     | Contextual role labels
     |-----------------------------------------------------------------*/

    /**
     * @var array<string, array<string, string>>
     */
    public const ROLE_LABELS_BY_INSTITUTION_LEVEL = [
        self::INSTITUTION_PRIMARY => [
            self::ROLE_TEACHER => 'Teacher',
        ],
        self::INSTITUTION_SECONDARY => [
            self::ROLE_TEACHER => 'Teacher',
        ],
        self::INSTITUTION_COLLEGE => [
            self::ROLE_LECTURER => 'Lecturer',
        ],
        self::INSTITUTION_UNIVERSITY => [
            self::ROLE_LECTURER => 'Lecturer',
            self::ROLE_PROFESSOR => 'Professor',
        ],
    ];

    /* -----------------------------------------------------------------
     | Status constants
     |-----------------------------------------------------------------*/

    public const STATUS_PENDING = 'pending';
    public const STATUS_ACTIVE = 'active';
    public const STATUS_INACTIVE = 'inactive';
    public const STATUS_SUSPENDED = 'suspended';

    public const LOGIN_STATUSES = [self::STATUS_ACTIVE];
    public const GENDERS = ['male', 'female', 'other'];

    /* -----------------------------------------------------------------
     | Attributes
     |-----------------------------------------------------------------*/

    protected $appends = [
        'avatar_url',
        'signature_url',
        'full_name',
        'initials',
    ];

    /* -----------------------------------------------------------------
     | Casts
     |-----------------------------------------------------------------*/

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'phone_verified_at' => 'datetime',
            'password' => 'hashed',
            'password_changed' => 'boolean',
            'two_factor_confirmed_at' => 'datetime',
        ];
    }

    /* -----------------------------------------------------------------
     | Name accessors
     |-----------------------------------------------------------------*/

    protected function fullName(): Attribute
    {
        return Attribute::get(fn(): string => (string) ($this->attributes['name'] ?? ''));
    }

    protected function initials(): Attribute
    {
        return Attribute::get(function (): string {
            return collect([$this->first_name, $this->last_name])
                ->filter()
                ->map(fn(string $part): string => mb_strtoupper(mb_substr($part, 0, 1)))
                ->implode('');
        });
    }

    /* -----------------------------------------------------------------
     | Gender accessor
     |-----------------------------------------------------------------*/

    protected function genderLabel(): Attribute
    {
        return Attribute::get(fn(): string => match ($this->attributes['gender'] ?? null) {
            'male' => 'Male',
            'female' => 'Female',
            'other' => 'Other',
            default => 'Not specified',
        });
    }

    /* -----------------------------------------------------------------
     | Status accessors
     |-----------------------------------------------------------------*/

    protected function statusLabel(): Attribute
    {
        return Attribute::get(fn(): string => match ($this->attributes['status'] ?? null) {
            self::STATUS_PENDING => 'Pending',
            self::STATUS_ACTIVE => 'Active',
            self::STATUS_INACTIVE => 'Inactive',
            self::STATUS_SUSPENDED => 'Suspended',
            default => 'Unknown',
        });
    }

    protected function canLogin(): Attribute
    {
        return Attribute::get(
            fn(): bool =>
                $this->status === self::STATUS_ACTIVE
                && $this->email_verified_at !== null
                && $this->deleted_at === null
        );
    }

    /* -----------------------------------------------------------------
     | Media URL accessors
     |-----------------------------------------------------------------*/

    protected function avatarUrl(): Attribute
    {
        return Attribute::get(function (): ?string {
            $path = $this->attributes['avatar'] ?? null;

            return $path ? Storage::url($path) : null;
        });
    }

    protected function signatureUrl(): Attribute
    {
        return Attribute::get(function (): ?string {
            $path = $this->attributes['signature'] ?? null;

            return $path ? Storage::url($path) : null;
        });
    }

    /* -----------------------------------------------------------------
     | Geography relationships (optional, person-level)
     |-----------------------------------------------------------------*/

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

    /* -----------------------------------------------------------------
     | Profile relationships
     |-----------------------------------------------------------------*/

    public function teacher(): HasOne
    {
        return $this->hasOne(Teacher::class, 'user_id');
    }

    public function student(): HasOne
    {
        return $this->hasOne(Student::class, 'user_id');
    }

    public function guardian(): HasOne
    {
        return $this->hasOne(Guardian::class, 'user_id');
    }

    /* -----------------------------------------------------------------
     | Guardian ↔ Student relationships
     |-----------------------------------------------------------------*/

    public function wards(): BelongsToMany
    {
        return $this->belongsToMany(
            Student::class,
            'student_guardian',
            'guardian_id',
            'student_id'
        )
            ->using(StudentGuardian::class)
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

    public function primaryWards(): BelongsToMany
    {
        return $this->wards()->wherePivot('is_primary', true);
    }

    /* -----------------------------------------------------------------
     | Assessment / academic-record actor relationships
     |-----------------------------------------------------------------*/

    public function enteredAssessmentResults(): HasMany
    {
        return $this->hasMany(AssessmentResult::class, 'entered_by');
    }

    public function verifiedAssessmentResults(): HasMany
    {
        return $this->hasMany(AssessmentResult::class, 'verified_by');
    }

    public function publishedAcademicRecords(): HasMany
    {
        return $this->hasMany(AcademicRecord::class, 'published_by');
    }

    /* -----------------------------------------------------------------
     | Role accessors
     |-----------------------------------------------------------------*/

    protected function isAdmin(): Attribute
    {
        return Attribute::get(fn(): bool => $this->hasRole(self::ROLE_ADMIN));
    }

    protected function isSales(): Attribute
    {
        return Attribute::get(fn(): bool => $this->hasRole(self::ROLE_SALES));
    }

    protected function isTeacher(): Attribute
    {
        return Attribute::get(fn(): bool => $this->hasRole(self::ROLE_TEACHER));
    }

    protected function isLecturer(): Attribute
    {
        return Attribute::get(fn(): bool => $this->hasRole(self::ROLE_LECTURER));
    }

    protected function isProfessor(): Attribute
    {
        return Attribute::get(fn(): bool => $this->hasRole(self::ROLE_PROFESSOR));
    }

    protected function isStudent(): Attribute
    {
        return Attribute::get(fn(): bool => $this->hasRole(self::ROLE_STUDENT));
    }

    protected function isParent(): Attribute
    {
        return Attribute::get(fn(): bool => $this->hasRole(self::ROLE_PARENT));
    }

    protected function isFinance(): Attribute
    {
        return Attribute::get(fn(): bool => $this->hasRole(self::ROLE_FINANCE));
    }

    /* -----------------------------------------------------------------
     | Convenience helpers
     |-----------------------------------------------------------------*/

    public function isStaff(): bool
    {
        return $this->hasAnyRole(self::STAFF_ROLES);
    }

    public function isTeaching(): bool
    {
        return $this->hasAnyRole(self::TEACHING_ROLES);
    }

    public function isLandlord(): bool
    {
        return $this->hasAnyRole(self::LANDLORD_ROLES);
    }

    public function primaryRole(): ?string
    {
        return $this->roles->first()?->name;
    }

    public function isActive(): bool
    {
        return $this->status === self::STATUS_ACTIVE;
    }

    public function isPending(): bool
    {
        return $this->status === self::STATUS_PENDING;
    }

    public function isSuspended(): bool
    {
        return $this->status === self::STATUS_SUSPENDED;
    }

    public static function roleLabel(string $name): string
    {
        return ucfirst(str_replace('_', ' ', $name));
    }

    public function primaryRoleLabel(): ?string
    {
        $role = $this->primaryRole();

        return $role ? self::roleLabel($role) : null;
    }

    /**
     * @return array<int, array{value: string, label: string}>
     */
    public function roleOptions(): array
    {
        return $this->roles
            ->map(fn($r): array => [
                'value' => $r->name,
                'label' => self::roleLabel($r->name),
            ])
            ->values()
            ->all();
    }

    /* -----------------------------------------------------------------
     | Institution-level role helpers
     |-----------------------------------------------------------------*/

    public static function institutionLevelLabel(string $level): string
    {
        return self::INSTITUTION_LEVEL_LABELS[$level]
            ?? ucfirst(str_replace('_', ' ', $level));
    }

    /**
     * @return list<string>
     */
    public static function rolesForInstitutionLevel(string $level): array
    {
        return self::ROLES_BY_INSTITUTION_LEVEL[$level] ?? self::BASE_TENANT_ROLES;
    }

    /**
     * @return array<int, array{value: string, label: string}>
     */
    public static function roleOptionsForInstitutionLevel(string $level): array
    {
        return array_map(
            fn(string $role): array => [
                'value' => $role,
                'label' => self::roleLabelForInstitutionLevel($role, $level),
            ],
            self::rolesForInstitutionLevel($level),
        );
    }

    public static function roleLabelForInstitutionLevel(string $role, string $level): string
    {
        return self::ROLE_LABELS_BY_INSTITUTION_LEVEL[$level][$role]
            ?? self::roleLabel($role);
    }

    public static function roleIsValidForInstitutionLevel(string $role, string $level): bool
    {
        return in_array($role, self::rolesForInstitutionLevel($level), true);
    }

    /**
     * @return list<string>
     */
    public function rolesForLevel(string $level): array
    {
        $valid = self::rolesForInstitutionLevel($level);

        return $this->roles
            ->pluck('name')
            ->filter(fn(string $name): bool => in_array($name, $valid, true))
            ->values()
            ->all();
    }

    public function primaryRoleLabelForInstitutionLevel(string $level): ?string
    {
        $role = $this->primaryRole();

        return $role ? self::roleLabelForInstitutionLevel($role, $level) : null;
    }

    /* -----------------------------------------------------------------
     | Scopes
     |-----------------------------------------------------------------*/

    public function scopeActive($query)
    {
        return $query->where('status', self::STATUS_ACTIVE);
    }

    public function scopeWithRole($query, string $role)
    {
        return $query->whereHas('roles', fn($q) => $q->where('name', $role));
    }

    public function scopeTeaching($query)
    {
        return $query->whereHas(
            'roles',
            fn($q) => $q->whereIn('name', self::TEACHING_ROLES),
        );
    }

    public function scopeSearch($query, string $term)
    {
        return $query->where(function ($q) use ($term) {
            $q->where('first_name', 'like', "%{$term}%")
                ->orWhere('middle_name', 'like', "%{$term}%")
                ->orWhere('last_name', 'like', "%{$term}%")
                ->orWhere('name', 'like', "%{$term}%")
                ->orWhere('email', 'like', "%{$term}%")
                ->orWhere('phone', 'like', "%{$term}%");
        });
    }
}