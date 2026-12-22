<?php

declare(strict_types=1);

namespace App\Models\Landlord;

use App\Models\Constituency;
use App\Models\County;
use App\Models\User;
use App\Models\Ward;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasManyThrough;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Carbon;
use Stancl\Tenancy\Contracts\TenantWithDatabase;
use Stancl\Tenancy\Database\Concerns\HasDatabase;
use Stancl\Tenancy\Database\Concerns\HasDomains;
use Stancl\Tenancy\Database\Models\Tenant as BaseTenant;

class Tenant extends BaseTenant implements TenantWithDatabase
{
    use HasDatabase;
    use HasDomains;
    use SoftDeletes;

    /*
    |-----------------------------------------------------------------------
    | Constants
    |-----------------------------------------------------------------------
    */

    public const STATUSES = [
        'pending',
        'active',
        'suspended',
        'cancelled',
    ];

    public const INSTITUTION_TYPES = [
        'primary',
        'secondary',
        'college',
        'university',
    ];

    public const INSTITUTION_GROUPS = [
        'primary_secondary' => ['primary', 'secondary'],
        'college_university' => ['college', 'university'],
    ];

    public const SORTS = [
        'name',
        'institution_type',
        'email',
        'phone',
        'student_count',
        'status',
        'created_at',
        'updated_at',
    ];

    public const RESOURCE_RELATIONS = [
        'county:id,name',
        'constituency:id,name',
        'ward:id,name',
    ];

    public const SORT_DIRECTIONS = ['asc', 'desc'];
    public const DEFAULT_SORT = 'name';
    public const DEFAULT_SORT_DIRECTION = 'desc';
    public const DEFAULT_PAGE_SIZE = 10;
    public const PAGE_SIZES = [10, 25, 50, 100];

    public const TENANT_MIGRATION_PATH = 'database/migrations/tenant';
    public const TENANT_COMMON_MIGRATION_PATH = 'database/migrations/tenant/common';
    public const TENANT_MODULE_MIGRATION_PATH = 'database/migrations/tenant/module';

    /*
    |-----------------------------------------------------------------------
    | Attributes
    |-----------------------------------------------------------------------
    */

    protected $fillable = [
        'id',
        'name',
        'institution_type',
        'email',
        'billing_email',
        'phone',
        'contact_name',
        'address',
        'tenancy_db_connection',
        'tenancy_db_name',
        'tenancy_db_host',
        'tenancy_db_port',
        'timezone',
        'currency',
        'county_id',
        'constituency_id',
        'ward_id',
        'status',
        'activated_at',
        'suspended_at',
        'cancelled_at',
        'trial_starts_at',
        'trial_ends_at',
        'student_count',
    ];

    protected $hidden = [
        'data',
    ];

    protected function casts(): array
    {
        return [
            'data' => 'array',
            'student_count' => 'integer',
            'tenancy_db_port' => 'integer',
            'activated_at' => 'datetime',
            'suspended_at' => 'datetime',
            'cancelled_at' => 'datetime',
            'trial_starts_at' => 'datetime',
            'trial_ends_at' => 'datetime',
        ];
    }

    public static function getCustomColumns(): array
    {
        return [
            'id',
            'name',
            'institution_type',
            'email',
            'billing_email',
            'phone',
            'contact_name',
            'address',
            'tenancy_db_connection',
            'tenancy_db_name',
            'tenancy_db_host',
            'tenancy_db_port',
            'timezone',
            'currency',
            'county_id',
            'constituency_id',
            'ward_id',
            'status',
            'activated_at',
            'suspended_at',
            'cancelled_at',
            'trial_starts_at',
            'trial_ends_at',
            'student_count',
        ];
    }

    /*
    |-----------------------------------------------------------------------
    | Accessors
    |-----------------------------------------------------------------------
    */

    protected function isActive(): Attribute
    {
        return Attribute::get(
            fn(): bool => $this->status === 'active'
        );
    }

    /*
    |-----------------------------------------------------------------------
    | Boot
    |-----------------------------------------------------------------------
    */

    protected static function booted(): void
    {
        static::saving(function (self $tenant): void {
            if (
                $tenant->status === 'active'
                && (!$tenant->exists || $tenant->isDirty('status'))
                && !$tenant->activated_at
            ) {
                $tenant->activated_at = Carbon::now();
            }

            if (
                $tenant->status === 'suspended'
                && (!$tenant->exists || $tenant->isDirty('status'))
            ) {
                $tenant->suspended_at = Carbon::now();
            }

            if (
                $tenant->status === 'cancelled'
                && (!$tenant->exists || $tenant->isDirty('status'))
            ) {
                $tenant->cancelled_at = Carbon::now();
            }
        });
    }

    /*
    |-----------------------------------------------------------------------
    | Institution Level
    |-----------------------------------------------------------------------
    */

    /**
     * Resolve the tenant's institution level from the landlord-side
     * attributes. Returns null when missing or invalid so callers can
     * surface a clear error.
     *
     * Handles both storage shapes:
     *   - a real `institution_type` column on `tenants`
     *   - a key inside the `data` JSON column
     */
    public function institutionLevel(): ?string
    {
        $level = $this->institution_type
            ?? (is_array($this->data) ? ($this->data['institution_type'] ?? null) : null);

        if (
            !is_string($level)
            || !in_array($level, User::INSTITUTION_LEVELS, true)
        ) {
            return null;
        }

        return $level;
    }

    /*
    |-----------------------------------------------------------------------
    | Location Relationships
    |-----------------------------------------------------------------------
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

    /*
    |-----------------------------------------------------------------------
    | Module Relationships
    |-----------------------------------------------------------------------
    */

    public function modules(): BelongsToMany
    {
        return $this->belongsToMany(
            Module::class,
            'tenant_modules',
            'tenant_id',
            'module_id'
        )
            ->using(TenantModule::class)
            ->withPivot(TenantModule::PIVOT_COLUMNS)
            ->withTimestamps();
    }

    public function moduleAssignments(): HasMany
    {
        return $this->hasMany(
            TenantModule::class,
            'tenant_id',
            'id'
        );
    }

    /*
    |-----------------------------------------------------------------------
    | Billing Relationships
    |-----------------------------------------------------------------------
    */

    public function invoices(): HasMany
    {
        return $this->hasMany(Invoice::class, 'tenant_id', 'id');
    }

    public function payments(): HasManyThrough
    {
        return $this->hasManyThrough(
            Payment::class,
            Invoice::class,
            'tenant_id',
            'invoice_id',
            'id',
            'id'
        );
    }

    /*
    |-----------------------------------------------------------------------
    | Resource Loading
    |-----------------------------------------------------------------------
    */

    public function loadResourceRelations(): static
    {
        return $this->load([
            ...self::RESOURCE_RELATIONS,
            'domains',
            'moduleAssignments.module',
            'invoices.payments',
            'payments',
        ]);
    }

    public function scopeWithResourceRelations(Builder $query): Builder
    {
        return $query->with([
            ...self::RESOURCE_RELATIONS,
            'domains',
            'moduleAssignments.module',
            'invoices.payments',
            'payments',
        ]);
    }

    /*
    |-----------------------------------------------------------------------
    | Migration Paths
    |-----------------------------------------------------------------------
    */

    public function institutionGroup(): string
    {
        foreach (self::INSTITUTION_GROUPS as $group => $types) {
            if (in_array($this->institution_type, $types, true)) {
                return $group;
            }
        }

        return 'primary_secondary';
    }

    /**
     * Migration paths for every module assigned to this tenant.
     *
     * Ordering contract (do not reorder — grouped steps MUST run
     * before type-specific steps):
     *
     *   1. module:{name}                     — base, mandatory
     *   2. module:{name}/{group}             — grouped, optional
     *   3. module:{name}/{institution_type}  — type-specific, optional
     *
     * For each module we return up to three paths, so the runner can
     * pick whichever folder exists on disk:
     *
     *   - module:{name}                     — mandatory, no / in the label
     *   - module:{name}/{group}             — optional, has a /
     *   - module:{name}/{institution_type}  — optional, has a /
     *
     * @return array<string, string>
     */
    public function moduleMigrationPaths(): array
    {
        $this->loadMissing('moduleAssignments.module');

        $group = $this->institutionGroup();
        $type = $this->institution_type;

        $paths = [];

        foreach ($this->moduleAssignments as $assignment) {
            $module = $assignment->module;

            if ($module === null) {
                continue;
            }

            $name = $module->name;
            $base = sprintf(
                '%s/%s',
                self::TENANT_MODULE_MIGRATION_PATH,
                mb_strtolower($name),
            );

            // 1. Base — mandatory (no slash in the label).
            $paths["module:{$name}"] = $base;

            // 2. Grouped — optional (label contains a slash).
            //    e.g. module:analytics/primary_secondary
            $paths["module:{$name}/{$group}"] = "{$base}/{$group}";

            // 3. Per-type — optional (label contains a slash).
            //    e.g. module:analytics/secondary
            if (is_string($type) && $type !== '') {
                $paths["module:{$name}/{$type}"] = "{$base}/{$type}";
            }
        }

        return $paths;
    }

    /**
     * Every migration step for this tenant.
     *
     * Ordering contract (do not reorder):
     *   1. tenant                            — mandatory
     *   2. common ({group})                  — mandatory
     *   3. common/{type}                     — optional (type-specific)
     *   4. module:{name} (base)              — mandatory
     *   5. module:{name}/{group}             — optional (grouped)
     *   6. module:{name}/{type}              — optional (type-specific)
     *
     * Grouped steps always run before type-specific steps, for both
     * the common migrations and every module.
     *
     * @return array<string, string>
     */
    public function migrationStepPaths(): array
    {
        $group = $this->institutionGroup();
        $type = $this->institution_type;

        $paths = [
            'tenant' => self::TENANT_MIGRATION_PATH,
            'common' => sprintf(
                '%s/%s',
                self::TENANT_COMMON_MIGRATION_PATH,
                $group,
            ),
        ];

        // Optional per-type common step.
        // e.g. common/secondary (label contains a slash → optional).
        if (is_string($type) && $type !== '') {
            $paths["common/{$type}"] = sprintf(
                '%s/%s',
                self::TENANT_COMMON_MIGRATION_PATH,
                $type,
            );
        }

        return array_merge($paths, $this->moduleMigrationPaths());
    }

    /**
     * A step is mandatory when its label has no slash.
     *
     *   tenant                             → true
     *   common                             → true
     *   common/secondary                   → false (optional)
     *   module:analytics                   → true
     *   module:analytics/primary_secondary → false (optional)
     *   module:analytics/secondary         → false (optional)
     */
    public function isMandatoryMigrationStep(string $label): bool
    {
        return substr_count($label, '/') === 0;
    }

    /*
    |-----------------------------------------------------------------------
    | Query Scopes
    |-----------------------------------------------------------------------
    */

    public function scopeActive(Builder $query): Builder
    {
        return $query->where('status', 'active');
    }

    public function scopeInactive(Builder $query): Builder
    {
        return $query->whereIn('status', [
            'pending',
            'suspended',
            'cancelled',
        ]);
    }

    public function scopeOfInstitutionType(
        Builder $query,
        string $institutionType
    ): Builder {
        if (!in_array($institutionType, self::INSTITUTION_TYPES, true)) {
            return $query;
        }

        return $query->where('institution_type', $institutionType);
    }

    public function scopeFiltered(
        Builder $query,
        array $filters
    ): Builder {
        $search = trim((string) ($filters['search'] ?? ''));
        $status = (string) ($filters['status'] ?? '');
        $institutionType = (string) ($filters['institution_type'] ?? '');
        $sort = (string) ($filters['sort'] ?? self::DEFAULT_SORT);
        $direction = strtolower((string) (
            $filters['dir'] ?? self::DEFAULT_SORT_DIRECTION
        ));

        if ($search !== '') {
            $term = '%' . addcslashes($search, '\\%_') . '%';

            $query->where(function (Builder $query) use ($term): void {
                $query->where('name', 'like', $term)
                    ->orWhere('email', 'like', $term)
                    ->orWhere('phone', 'like', $term)
                    ->orWhere('contact_name', 'like', $term);
            });
        }

        if (in_array($status, self::STATUSES, true)) {
            $query->where('status', $status);
        }

        if (in_array($institutionType, self::INSTITUTION_TYPES, true)) {
            $query->where('institution_type', $institutionType);
        }

        if (!in_array($sort, self::SORTS, true)) {
            $sort = self::DEFAULT_SORT;
        }

        if (!in_array($direction, self::SORT_DIRECTIONS, true)) {
            $direction = self::DEFAULT_SORT_DIRECTION;
        }

        return $query->orderBy('tenants.' . $sort, $direction);
    }
}