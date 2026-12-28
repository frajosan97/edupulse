<?php

declare(strict_types=1);

namespace Database\Seeders\Tenant;

use App\Models\User;
use Illuminate\Database\Seeder;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;
use Spatie\Permission\PermissionRegistrar;

class RolePermissionSeeder extends Seeder
{
    /**
     * Optional override for the institution level.
     * When null, the level is read from the initialized tenant.
     */
    public ?string $institutionLevel = null;

    /*
    |-----------------------------------------------------------------------
    | Permission Groups (source of truth for every permission the system uses)
    |-----------------------------------------------------------------------
    */

    /**
     * @var array<string, list<string>>
     */
    private const PERMISSION_GROUPS = [
        'dashboard' => ['view'],
        'users' => ['view', 'create', 'update', 'delete', 'restore', 'export'],
        'roles' => ['view', 'create', 'update', 'delete', 'restore', 'export'],
        'settings' => ['view', 'update'],

        'students' => ['view', 'create', 'update', 'delete', 'restore', 'export'],
        'parents' => ['view', 'create', 'update', 'delete', 'restore', 'export'],
        'guardians' => ['view', 'create', 'update', 'delete', 'restore', 'export'],
        'staff' => ['view', 'create', 'update', 'delete', 'restore', 'export'],
        'academics' => ['view', 'create', 'update', 'delete', 'restore', 'export'],
        'academic-years' => ['view', 'create', 'update', 'delete', 'restore', 'export'],
        'academic-periods' => ['view', 'create', 'update', 'delete', 'restore', 'export'],
        'departments' => ['view', 'create', 'update', 'delete', 'restore', 'export'],
        'classes' => ['view', 'create', 'update', 'delete', 'restore', 'export'],
        'streams' => ['view', 'create', 'update', 'delete', 'restore', 'export'],
        'subjects' => ['view', 'create', 'update', 'delete', 'restore', 'export'],
        'courses' => ['view', 'create', 'update', 'delete', 'restore', 'export'],
        'programmes' => ['view', 'create', 'update', 'delete', 'restore', 'export'],

        'admissions' => ['view', 'create', 'update', 'delete', 'restore', 'approve', 'export'],
        'applications' => ['view', 'create', 'update', 'delete', 'restore', 'approve', 'reject', 'export'], // [FIX 7] aligned with admissions

        'examinations' => ['view', 'create', 'update', 'delete', 'restore', 'publish'],
        'assessments' => ['view', 'create', 'update', 'delete', 'restore', 'grade'],
        'results' => ['view', 'create', 'update', 'publish', 'export'],
        'report-cards' => ['view', 'create', 'publish', 'export'],
        'online-examinations' => ['view', 'create', 'update', 'delete', 'restore', 'publish'],

        /* ------------------------------------------------------------------ */
        /* Finance & Accounting                                               */
        /* ------------------------------------------------------------------ */
        // [FIX 6] removed 'delete' — `finance.delete` had no referent; it is a
        // namespace gate, not an entity. Operational deletes are covered by
        // the resource-specific groups (invoices.delete, expenses.delete, …).
        'finance' => ['view', 'create', 'update', 'approve', 'export', 'reconcile', 'close', 'audit'],
        'chart-of-accounts' => ['view', 'create', 'update', 'delete', 'restore', 'export'],
        'financial-accounts' => ['view', 'create', 'update', 'delete', 'restore', 'export'],
        'journal-entries' => ['view', 'create', 'update', 'delete', 'post', 'reverse'],
        'ledger' => ['view', 'export'],
        'trial-balance' => ['view', 'export'],

        'fee-categories' => ['view', 'create', 'update', 'delete', 'restore', 'export'],
        'fee-structures' => ['view', 'create', 'update', 'delete', 'restore', 'export'],
        'student-fee-assignments' => ['view', 'create', 'update', 'delete', 'restore', 'export'],
        'financial-aid-types' => ['view', 'create', 'update', 'delete', 'restore', 'export'],
        'student-financial-aids' => ['view', 'create', 'update', 'approve'],

        'invoices' => ['view', 'create', 'update', 'delete', 'issue', 'cancel', 'export'],
        'invoice-adjustments' => ['view', 'create', 'update', 'delete', 'approve'],
        'payment-methods' => ['view', 'create', 'update', 'delete', 'restore', 'export'],
        'payments' => ['view', 'create', 'update', 'reverse', 'approve', 'export'],
        'payment-allocations' => ['view', 'create', 'delete'],
        'student-credits' => ['view', 'create', 'update', 'allocate', 'cancel', 'delete'],
        'student-credit-applications' => ['view', 'create', 'delete'],
        'refunds' => ['view', 'create', 'update', 'approve', 'reject', 'process', 'cancel', 'delete'],

        'expense-categories' => ['view', 'create', 'update', 'delete', 'restore', 'export'],
        'expenses' => ['view', 'create', 'update', 'delete', 'approve', 'export'],
        'expense-payments' => ['view', 'create', 'update', 'reverse'],
        'suppliers' => ['view', 'create', 'update', 'delete', 'restore', 'export'],

        'budgets' => ['view', 'create', 'update', 'delete', 'approve'],

        'attendance' => ['view', 'create', 'update', 'delete', 'export'],
        'timetable' => ['view', 'create', 'update', 'delete', 'restore', 'export'],

        'communication' => ['view', 'create', 'update', 'delete', 'send'],
        'messages' => ['view', 'create', 'delete', 'send'],
        'announcements' => ['view', 'create', 'update', 'delete', 'publish'],
        'portals' => ['view', 'update'],
        'school-slides' => ['view', 'create', 'update', 'delete', 'restore', 'export'],

        'e-learning' => ['view', 'create', 'update', 'delete', 'restore', 'export'],
        'lessons' => ['view', 'create', 'update', 'delete', 'publish'],
        'assignments' => ['view', 'create', 'update', 'delete', 'grade'],

        'library' => ['view', 'create', 'update', 'delete', 'restore', 'export'],
        'books' => ['view', 'create', 'update', 'delete', 'restore', 'export'],
        'book-issues' => ['view', 'create', 'update', 'delete', 'restore', 'export'],

        'human-resources' => ['view', 'create', 'update', 'delete', 'export'],
        'payroll' => ['view', 'create', 'update', 'approve', 'export'],

        'transport' => ['view', 'create', 'update', 'delete', 'restore', 'export'],
        'vehicles' => ['view', 'create', 'update', 'delete', 'restore', 'export'],
        'routes' => ['view', 'create', 'update', 'delete', 'restore', 'export'],

        'accommodation' => ['view', 'create', 'update', 'delete', 'restore', 'export'],
        'hostels' => ['view', 'create', 'update', 'delete', 'restore', 'export'],

        'inventory' => ['view', 'create', 'update', 'delete', 'restore', 'export'],
        'procurement' => ['view', 'create', 'update', 'delete', 'approve'],
        'assets' => ['view', 'create', 'update', 'delete', 'restore', 'export'],

        'research' => ['view', 'create', 'update', 'delete', 'approve'],
        'theses' => ['view', 'create', 'update', 'delete', 'approve'],
        'graduation' => ['view', 'create', 'update', 'delete', 'approve'],

        'student-welfare' => ['view', 'create', 'update', 'delete', 'restore', 'export'],
        'discipline' => ['view', 'create', 'update', 'delete', 'restore', 'export'],
        'health' => ['view', 'create', 'update', 'delete', 'restore', 'export'],
        'clinic' => ['view', 'create', 'update', 'delete', 'restore', 'export'],

        'analytics' => ['view', 'export'],
        'biometric' => ['view', 'manage'],
        'alumni' => ['view', 'create', 'update', 'delete', 'restore', 'export'],
        'events' => ['view', 'create', 'update', 'delete', 'publish'],
        'website' => ['view', 'update', 'publish'],
        'campuses' => ['view', 'create', 'update', 'delete', 'restore', 'export'],
        'security' => ['view', 'create', 'update', 'delete', 'restore', 'export'],
        'visitors' => ['view', 'create', 'update', 'delete', 'restore', 'export'],
        'careers' => ['view', 'create', 'update', 'delete', 'restore', 'export'],
        'internships' => ['view', 'create', 'update', 'delete', 'restore', 'export'],

        'records' => ['delete'],
        'reports' => ['view', 'export'],
    ];

    /*
    |-----------------------------------------------------------------------
    | Teaching Access
    |-----------------------------------------------------------------------
    */

    /**
     * @var array<string, list<string>>
     */
    private const TEACHING_ACCESS = [
        'dashboard' => ['view'],
        'students' => ['view'],
        'parents' => ['view'],
        'guardians' => ['view'],
        'academics' => ['view'],
        'classes' => ['view'],
        'streams' => ['view'],
        'subjects' => ['view'],
        'courses' => ['view'],
        'attendance' => ['view', 'create', 'update'],
        'timetable' => ['view'],
        'examinations' => ['view'],
        'assessments' => ['view', 'create', 'update', 'grade'],
        'results' => ['view', 'create', 'update'],
        'report-cards' => ['view'],
        'e-learning' => ['view'],
        'lessons' => ['view', 'create', 'update', 'publish'],
        'assignments' => ['view', 'create', 'update', 'grade'],
        'communication' => ['view', 'send'],
        'messages' => ['view', 'create', 'send'],
        'announcements' => ['view'],
        'school-slides' => ['view'],
        'library' => ['view'],
        'student-welfare' => ['view', 'create'],
        'discipline' => ['view', 'create'],
        'reports' => ['view'],
    ];

    /*
    |-----------------------------------------------------------------------
    | Role Access
    |-----------------------------------------------------------------------
    */

    /**
     * @var array<string, array<string, list<string>>>
     */
    private const ROLE_ACCESS = [
        User::ROLE_TEACHER => self::TEACHING_ACCESS,
        User::ROLE_LECTURER => self::TEACHING_ACCESS,
        User::ROLE_PROFESSOR => self::TEACHING_ACCESS,

        User::ROLE_STUDENT => [
            'dashboard' => ['view'],
            'students' => ['view'],
            'academics' => ['view'],
            'classes' => ['view'],
            'subjects' => ['view'],
            'courses' => ['view'],
            'timetable' => ['view'],
            'attendance' => ['view'],
            'examinations' => ['view'],
            'assessments' => ['view'],
            'results' => ['view'],
            'report-cards' => ['view'],
            'e-learning' => ['view'],
            'lessons' => ['view'],
            'assignments' => ['view'],
            'messages' => ['view', 'create'],
            'announcements' => ['view'],
            'library' => ['view'],
            'books' => ['view'],
            'book-issues' => ['view'],
            'finance' => ['view'],
            'invoices' => ['view'],
            'payments' => ['view'],
            'accommodation' => ['view'],
            'transport' => ['view'],
            'events' => ['view'],
            'careers' => ['view'],
            'internships' => ['view'],
        ],

        User::ROLE_PARENT => [
            'dashboard' => ['view'],
            'students' => ['view'],
            'academics' => ['view'],
            'attendance' => ['view'],
            'timetable' => ['view'],
            'examinations' => ['view'],
            'assessments' => ['view'],
            'results' => ['view'],
            'report-cards' => ['view'],
            'messages' => ['view', 'create'],
            'announcements' => ['view'],
            'finance' => ['view'],
            'invoices' => ['view'],
            'payments' => ['view'],
            'events' => ['view'],
            'student-welfare' => ['view'],
        ],

            /*
             * Finance Manager — full operational control of finance.
             *
             * Can delete operational records (invoices drafts, expenses, refunds,
             * credits, payment allocations) but NOT reference data (chart of
             * accounts, financial accounts, fee structures/categories, expense
             * categories, suppliers). Reference data is admin-only via the policy
             * `before()` bypass — marking them inactive is the finance role's
             * "soft-retire" path.
             */
        User::ROLE_FINANCE => [
            'dashboard' => ['view'],

            // Student records needed for billing
            'students' => ['view', 'create', 'update'],
            'parents' => ['view'],
            'guardians' => ['view'],

            // Accounting — reference data: view/create/update (no delete)
            'finance' => ['view', 'create', 'update', 'approve', 'export', 'reconcile', 'close', 'audit'],
            'chart-of-accounts' => ['view', 'create', 'update'],
            'financial-accounts' => ['view', 'create', 'update'],
            'journal-entries' => ['view', 'create', 'update', 'post', 'reverse'],
            'ledger' => ['view', 'export'],
            'trial-balance' => ['view', 'export'],

            // Student fees & financial aid — reference data: no delete
            'fee-categories' => ['view', 'create', 'update'],
            'fee-structures' => ['view', 'create', 'update'],
            'student-fee-assignments' => ['view', 'create', 'update'],
            'financial-aid-types' => ['view', 'create', 'update'],
            'student-financial-aids' => ['view', 'create', 'update', 'approve'],

            // Invoicing — drafts can be deleted by finance
            'invoices' => ['view', 'create', 'update', 'delete', 'issue', 'cancel', 'export'],
            'invoice-adjustments' => ['view', 'create', 'update', 'approve'],

            // Payments, allocations, credits, refunds
            'payments' => ['view', 'create', 'update', 'reverse', 'approve', 'export'],
            'payment-allocations' => ['view', 'create', 'delete'],
            'student-credits' => ['view', 'create', 'update', 'allocate', 'cancel', 'delete'],
            'student-credit-applications' => ['view', 'create', 'delete'],
            // [FIX 5] refunds: finance is the approver/processor
            'refunds' => ['view', 'create', 'update', 'approve', 'reject', 'process', 'cancel', 'delete'],

            // Expenses & procurement
            'expense-categories' => ['view', 'create', 'update'],
            'expenses' => ['view', 'create', 'update', 'delete', 'export'],
            'expense-payments' => ['view', 'create', 'update', 'reverse'],
            'suppliers' => ['view', 'create', 'update'],

            // Budgets & reports
            'budgets' => ['view', 'create', 'update', 'approve'],
            'reports' => ['view', 'export'],
            'analytics' => ['view', 'export'],
        ],

        User::ROLE_REGISTRAR => [
            'dashboard' => ['view'],
            'students' => ['view', 'create', 'update', 'export'],
            'parents' => ['view', 'create', 'update'],
            'guardians' => ['view', 'create', 'update'],
            'admissions' => ['view', 'create', 'update', 'approve', 'export'],
            'applications' => ['view', 'create', 'update', 'approve', 'reject', 'export'], // [FIX 7]
            'academics' => ['view', 'create', 'update'],
            'academic-years' => ['view', 'create', 'update'],
            'academic-periods' => ['view', 'create', 'update'],
            'departments' => ['view', 'create', 'update'],
            'classes' => ['view', 'create', 'update'],
            'streams' => ['view', 'create', 'update'],
            'subjects' => ['view', 'create', 'update'],
            'courses' => ['view', 'create', 'update'],
            'programmes' => ['view', 'create', 'update'],
            'reports' => ['view', 'export'],
        ],

        User::ROLE_ADMISSIONS_OFFICER => [
            'dashboard' => ['view'],
            'students' => ['view', 'create', 'update'],
            'parents' => ['view', 'create', 'update'],
            'guardians' => ['view', 'create', 'update'],
            'admissions' => ['view', 'create', 'update', 'approve', 'export'],
            'applications' => ['view', 'create', 'update', 'approve', 'reject', 'export'], // [FIX 7]
            'communication' => ['view', 'send'],
            'messages' => ['view', 'create', 'send'],
            'reports' => ['view', 'export'],
        ],

        User::ROLE_LIBRARIAN => [
            'dashboard' => ['view'],
            'students' => ['view'],
            'staff' => ['view'],
            'library' => ['view', 'create', 'update', 'delete', 'restore', 'export'],
            'books' => ['view', 'create', 'update', 'delete', 'restore', 'export'],
            'book-issues' => ['view', 'create', 'update', 'delete', 'restore', 'export'],
            'reports' => ['view', 'export'],
        ],

        User::ROLE_HR_MANAGER => [
            'dashboard' => ['view'],
            'staff' => ['view', 'create', 'update', 'delete', 'export'],
            'human-resources' => ['view', 'create', 'update', 'delete', 'export'],
            'payroll' => ['view', 'create', 'update', 'approve', 'export'],
            'attendance' => ['view', 'export'],
            'reports' => ['view', 'export'],
        ],

        User::ROLE_HOD => [
            'dashboard' => ['view'],
            'students' => ['view'],
            'staff' => ['view'],
            'departments' => ['view'],
            'academics' => ['view'],
            'classes' => ['view'],
            'streams' => ['view'],
            'subjects' => ['view'],
            'courses' => ['view'],
            'timetable' => ['view'],
            'attendance' => ['view', 'export'],
            'examinations' => ['view'],
            'assessments' => ['view'],
            'results' => ['view', 'export'],
            'reports' => ['view', 'export'],
        ],

        User::ROLE_TRANSPORT_MANAGER => [
            'dashboard' => ['view'],
            'students' => ['view'],
            'staff' => ['view'],
            'transport' => ['view', 'create', 'update', 'delete', 'restore', 'export'],
            'vehicles' => ['view', 'create', 'update', 'delete', 'restore', 'export'],
            'routes' => ['view', 'create', 'update', 'delete', 'restore', 'export'],
            'reports' => ['view', 'export'],
        ],

        User::ROLE_HOSTEL_MANAGER => [
            'dashboard' => ['view'],
            'students' => ['view'],
            'accommodation' => ['view', 'create', 'update', 'delete', 'restore', 'export'],
            'hostels' => ['view', 'create', 'update', 'delete', 'restore', 'export'],
            'reports' => ['view', 'export'],
        ],

        User::ROLE_BOARDING_MASTER => [
            'dashboard' => ['view'],
            'students' => ['view'],
            'accommodation' => ['view', 'create', 'update', 'delete', 'restore', 'export'],
            'hostels' => ['view', 'create', 'update', 'delete', 'restore', 'export'],
            'reports' => ['view', 'export'],
        ],
    ];

    /*
    |-----------------------------------------------------------------------
    | Run
    |-----------------------------------------------------------------------
    */

    public function run(): void
    {
        $permissionRegistrar = app(PermissionRegistrar::class);
        $permissionRegistrar->forgetCachedPermissions();

        $level = $this->resolveInstitutionLevel();

        $validTenantRoles = array_values(array_diff(
            User::rolesForInstitutionLevel($level),
            User::LANDLORD_ROLES,
        ));

        $this->guardRoleAccess($validTenantRoles);

        $neededPermissions = $this->buildNeededPermissions($validTenantRoles);

        $this->createPermissions($neededPermissions);

        $this->createRoles($validTenantRoles);

        // [FIX 3] load the permission id map once and reuse for every role sync.
        $permissionIds = Permission::pluck('id', 'name');

        $this->syncAdminRole($neededPermissions, $permissionIds);

        $this->syncOtherRoles($validTenantRoles, $permissionIds);

        $permissionRegistrar->forgetCachedPermissions();
    }

    /*
    |-----------------------------------------------------------------------
    | Pipeline Steps
    |-----------------------------------------------------------------------
    */

    /**
     * @param  list<string>  $validTenantRoles
     * @return list<string>
     */
    private function buildNeededPermissions(array $validTenantRoles): array
    {
        $needed = [];

        foreach ($validTenantRoles as $roleName) {
            if ($roleName === User::ROLE_ADMIN) {
                continue;
            }

            foreach (self::ROLE_ACCESS[$roleName] ?? [] as $resource => $actions) {
                foreach ($actions as $action) {
                    $needed[] = "{$resource}.{$action}";
                }
            }
        }

        return array_values(array_unique(array_merge(
            $needed,
            $this->flattenPermissionGroups(self::PERMISSION_GROUPS),
        )));
    }

    /**
     * [FIX 2] chunked upsert instead of N × updateOrCreate.
     *
     * @param  list<string>  $permissions
     */
    private function createPermissions(array $permissions): void
    {
        $now = now();

        $rows = array_map(
            static fn(string $name): array => [
                'name' => $name,
                'guard_name' => 'web',
                'created_at' => $now,
                'updated_at' => $now,
            ],
            $permissions,
        );

        // Chunk to stay under SQLite / MySQL placeholder limits.
        foreach (array_chunk($rows, 500) as $chunk) {
            Permission::upsert(
                $chunk,
                ['name', 'guard_name'],
                ['updated_at'],
            );
        }
    }

    /**
     * @param  list<string>  $validTenantRoles
     */
    private function guardRoleAccess(array $validTenantRoles): void
    {
        $allTenantRoles = array_values(array_diff(
            User::ALL_ROLES,
            User::LANDLORD_ROLES,
        ));

        $knownResources = array_keys(self::PERMISSION_GROUPS);
        $leaked = [];
        $unknownByRole = [];

        // [FIX 4] single pass over ROLE_ACCESS: leak check + resource typo check.
        foreach (self::ROLE_ACCESS as $role => $resources) {
            if (!in_array($role, $allTenantRoles, true)) {
                $leaked[] = $role;
            }

            $unknown = array_values(array_diff(
                array_keys($resources),
                $knownResources,
            ));

            if ($unknown !== []) {
                $unknownByRole[$role] = $unknown;
            }
        }

        if ($leaked !== []) {
            throw new \RuntimeException(
                'ROLE_ACCESS contains non-tenant roles: ' . implode(', ', $leaked)
            );
        }

        if ($unknownByRole !== []) {
            $message = 'ROLE_ACCESS references unknown resource(s): ';
            $parts = [];

            foreach ($unknownByRole as $role => $resources) {
                $parts[] = "{$role} [" . implode(', ', $resources) . ']';
            }

            throw new \RuntimeException(
                $message . implode('; ', $parts)
                . '. Check for typos against PERMISSION_GROUPS.'
            );
        }

        $missing = array_values(array_filter(
            $validTenantRoles,
            static fn(string $role): bool => $role !== User::ROLE_ADMIN
                && !isset(self::ROLE_ACCESS[$role]),
        ));

        if ($missing !== []) {
            throw new \RuntimeException(
                'Roles valid at this level have no ROLE_ACCESS entry: '
                . implode(', ', $missing)
            );
        }
    }

    /**
     * [FIX 2] upsert instead of N × updateOrCreate.
     *
     * @param  list<string>  $roles
     */
    private function createRoles(array $roles): void
    {
        $now = now();

        Role::upsert(
            array_map(
                static fn(string $name): array => [
                    'name' => $name,
                    'guard_name' => 'web',
                    'created_at' => $now,
                    'updated_at' => $now,
                ],
                $roles,
            ),
            ['name', 'guard_name'],
            ['updated_at'],
        );
    }

    /**
     * [FIX 3] sync by permission IDs from a pre-loaded name => id map.
     *
     * @param  list<string>                    $permissions
     * @param  \Illuminate\Support\Collection  $permissionIds  name => id
     */
    private function syncAdminRole(array $permissions, $permissionIds): void
    {
        $ids = collect($permissions)
            ->map(static fn(string $name) => $permissionIds[$name] ?? null)
            ->filter()
            ->values();

        Role::findByName(User::ROLE_ADMIN, 'web')->syncPermissions($ids);
    }

    /**
     * [FIX 1] baseline is data-driven: a role only gets `dashboard.view` if its
     * ROLE_ACCESS map actually declares it. The old code hard-coded the grant
     * for every role, which silently added a permission the map didn't list.
     *
     * [FIX 3] syncs by permission IDs from the pre-loaded map.
     *
     * @param  list<string>                    $validTenantRoles
     * @param  \Illuminate\Support\Collection  $permissionIds  name => id
     */
    private function syncOtherRoles(array $validTenantRoles, $permissionIds): void
    {
        foreach ($validTenantRoles as $roleName) {
            if ($roleName === User::ROLE_ADMIN) {
                continue;
            }

            $resources = self::ROLE_ACCESS[$roleName] ?? [];

            $permissionNames = [];

            foreach ($resources as $resource => $actions) {
                foreach ($actions as $action) {
                    $permissionNames[] = "{$resource}.{$action}";
                }
            }

            // A role with no map at all gets the minimum viable dashboard gate.
            // (This branch only fires for roles that exist at this level but
            // have no ROLE_ACCESS entry — guardRoleAccess() already rejects
            // that case, so this is defensive.)
            if ($permissionNames === []) {
                $permissionNames = ['dashboard.view'];
            }

            $ids = collect($permissionNames)
                ->unique()
                ->map(static fn(string $name) => $permissionIds[$name] ?? null)
                ->filter()
                ->values();

            Role::findByName($roleName, 'web')->syncPermissions($ids);
        }
    }

    /*
    |-----------------------------------------------------------------------
    | Institution Level Resolution
    |-----------------------------------------------------------------------
    */

    private function resolveInstitutionLevel(): string
    {
        if ($this->institutionLevel !== null) {
            return $this->assertValidInstitutionLevel($this->institutionLevel);
        }

        if (tenancy()->initialized) {
            $level = tenant()->institutionLevel();

            if ($level !== null) {
                return $level;
            }
        }

        throw new \RuntimeException(
            'RolePermissionSeeder cannot resolve institution level. '
            . 'Tenant is not initialized, and no level was injected. '
            . 'Run inside tenancy()->initialize($tenant) with '
            . 'tenants.institution_level set, or pass '
            . '[\'institutionLevel\' => \'college\'] to Seeder::call().'
        );
    }

    private function assertValidInstitutionLevel(string $level): string
    {
        if (!in_array($level, User::INSTITUTION_LEVELS, true)) {
            throw new \InvalidArgumentException(
                "Invalid institution level '{$level}'. Expected one of: "
                . implode(', ', User::INSTITUTION_LEVELS)
            );
        }

        return $level;
    }

    /*
    |-----------------------------------------------------------------------
    | Helpers
    |-----------------------------------------------------------------------
    */

    /**
     * @param  array<string, list<string>>  $groups
     * @return list<string>
     */
    private function flattenPermissionGroups(array $groups): array
    {
        $out = [];

        foreach ($groups as $resource => $actions) {
            foreach ($actions as $action) {
                $out[] = "{$resource}.{$action}";
            }
        }

        return $out;
    }
}