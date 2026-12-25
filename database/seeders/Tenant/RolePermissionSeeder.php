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
        'users' => ['view', 'create', 'update', 'delete'],
        'roles' => ['view', 'create', 'update', 'delete'],
        'settings' => ['view', 'update'],

        'students' => ['view', 'create', 'update', 'delete', 'export'],
        'parents' => ['view', 'create', 'update', 'delete'],
        'guardians' => ['view', 'create', 'update', 'delete'],
        'staff' => ['view', 'create', 'update', 'delete', 'export'],
        'academics' => ['view', 'create', 'update', 'delete'],
        'academic-years' => ['view', 'create', 'update', 'delete'],
        'academic-periods' => ['view', 'create', 'update', 'delete'],
        'departments' => ['view', 'create', 'update', 'delete'],
        'classes' => ['view', 'create', 'update', 'delete'],
        'streams' => ['view', 'create', 'update', 'delete'],
        'subjects' => ['view', 'create', 'update', 'delete'],
        'courses' => ['view', 'create', 'update', 'delete'],
        'programmes' => ['view', 'create', 'update', 'delete'],

        'admissions' => ['view', 'create', 'update', 'delete', 'approve', 'export'],
        'applications' => ['view', 'create', 'update', 'delete', 'approve', 'reject'],

        'examinations' => ['view', 'create', 'update', 'delete', 'publish'],
        'assessments' => ['view', 'create', 'update', 'delete', 'grade'],
        'results' => ['view', 'create', 'update', 'publish', 'export'],
        'report-cards' => ['view', 'create', 'publish', 'export'],
        'online-examinations' => ['view', 'create', 'update', 'delete', 'publish'],

        /* ------------------------------------------------------------------ */
        /* Finance & Accounting                                               */
        /* ------------------------------------------------------------------ */
        'finance' => [
            'view',
            'create',
            'update',
            'delete',
            'approve',
            'export',
            'reconcile',
            'close',
            'audit',
        ],
        'chart-of-accounts' => ['view', 'create', 'update', 'delete'],
        'financial-accounts' => ['view', 'create', 'update', 'delete'],
        'journal-entries' => ['view', 'create', 'update', 'delete', 'post', 'reverse'],
        'ledger' => ['view', 'export'],
        'trial-balance' => ['view', 'export'],

        'fee-categories' => ['view', 'create', 'update', 'delete'],
        'fee-structures' => ['view', 'create', 'update', 'delete'],
        'student-fee-assignments' => ['view', 'create', 'update', 'delete'],
        'financial-aid-types' => ['view', 'create', 'update', 'delete'],
        'student-financial-aids' => ['view', 'create', 'update', 'delete', 'approve'],

        'invoices' => ['view', 'create', 'update', 'delete', 'issue', 'cancel', 'export'],
        'invoice-adjustments' => ['view', 'create', 'update', 'delete', 'approve'],
        'payment-methods' => ['view', 'create', 'update', 'delete'],
        'payments' => ['view', 'create', 'update', 'reverse', 'approve', 'export'],
        'payment-allocations' => ['view', 'create', 'delete'],
        'student-credits' => ['view', 'create', 'update', 'allocate', 'cancel', 'delete'],
        'student-credit-applications' => ['view', 'create', 'delete'],
        'refunds' => ['view', 'create', 'update', 'approve', 'reject', 'process', 'cancel', 'delete'],

        'expense-categories' => ['view', 'create', 'update', 'delete'],
        'expenses' => ['view', 'create', 'update', 'delete', 'approve', 'export'],
        'expense-payments' => ['view', 'create', 'update', 'reverse'],
        'suppliers' => ['view', 'create', 'update', 'delete'],

        'budgets' => ['view', 'create', 'update', 'delete', 'approve'],

        'attendance' => ['view', 'create', 'update', 'delete', 'export'],
        'timetable' => ['view', 'create', 'update', 'delete'],

        'communication' => ['view', 'create', 'update', 'delete', 'send'],
        'messages' => ['view', 'create', 'delete', 'send'],
        'announcements' => ['view', 'create', 'update', 'delete', 'publish'],
        'portals' => ['view', 'update'],
        'school-slides' => ['view', 'create', 'update', 'delete'],

        'e-learning' => ['view', 'create', 'update', 'delete'],
        'lessons' => ['view', 'create', 'update', 'delete', 'publish'],
        'assignments' => ['view', 'create', 'update', 'delete', 'grade'],

        'library' => ['view', 'create', 'update', 'delete'],
        'books' => ['view', 'create', 'update', 'delete'],
        'book-issues' => ['view', 'create', 'update', 'delete'],

        'human-resources' => ['view', 'create', 'update', 'delete', 'export'],
        'payroll' => ['view', 'create', 'update', 'approve', 'export'],

        'transport' => ['view', 'create', 'update', 'delete'],
        'vehicles' => ['view', 'create', 'update', 'delete'],
        'routes' => ['view', 'create', 'update', 'delete'],

        'accommodation' => ['view', 'create', 'update', 'delete'],
        'hostels' => ['view', 'create', 'update', 'delete'],

        'inventory' => ['view', 'create', 'update', 'delete'],
        'procurement' => ['view', 'create', 'update', 'delete', 'approve'],
        'assets' => ['view', 'create', 'update', 'delete'],

        'research' => ['view', 'create', 'update', 'delete', 'approve'],
        'theses' => ['view', 'create', 'update', 'delete', 'approve'],
        'graduation' => ['view', 'create', 'update', 'delete', 'approve'],

        'student-welfare' => ['view', 'create', 'update', 'delete'],
        'discipline' => ['view', 'create', 'update', 'delete'],
        'health' => ['view', 'create', 'update', 'delete'],
        'clinic' => ['view', 'create', 'update', 'delete'],

        'analytics' => ['view', 'export'],
        'biometric' => ['view', 'manage'],
        'alumni' => ['view', 'create', 'update', 'delete'],
        'events' => ['view', 'create', 'update', 'delete', 'publish'],
        'website' => ['view', 'update', 'publish'],
        'campuses' => ['view', 'create', 'update', 'delete'],
        'security' => ['view', 'create', 'update', 'delete'],
        'visitors' => ['view', 'create', 'update', 'delete'],
        'careers' => ['view', 'create', 'update', 'delete'],
        'internships' => ['view', 'create', 'update', 'delete'],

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

            /* ------------------------------------------------------------------ */
            /* Finance Manager — full operational control of finance              */
            /*                                                                    */
            /* Note on `delete`: finance CAN delete operational records (expenses, */
            /* invoices drafts, refunds, credits, etc.) but does NOT delete        */
            /* reference data (chart of accounts, financial accounts, fee         */
            /* structures/categories, expense categories, suppliers) — those are  */
            /* admin-only via the policy `before()` bypass. Marking them inactive  */
            /* is the finance role's "soft-retire" path.                           */
            /* ------------------------------------------------------------------ */
        User::ROLE_FINANCE => [
            'dashboard' => ['view'],

            // Student records needed for billing
            'students' => ['view', 'create', 'update'],
            'parents' => ['view'],
            'guardians' => ['view'],

            // Accounting — reference data: view/create/update (no delete)
            'finance' => ['view', 'create', 'update', 'delete', 'approve', 'export', 'reconcile', 'close', 'audit'],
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
            'refunds' => ['view', 'create', 'update', 'approve', 'reject', 'process', 'cancel', 'delete'],

            // Expenses & procurement
            'expense-categories' => ['view', 'create', 'update'],
            'expenses' => ['view', 'create', 'update', 'delete', 'approve', 'export'],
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
            'applications' => ['view', 'create', 'update', 'approve', 'reject'],
            'academics' => ['view', 'create', 'update'],
            'academic-years' => ['view', 'create', 'update'],
            'academic-periods' => ['view', 'create', 'update'],
            'departments' => ['view', 'create', 'update'],
            'classes' => ['view', 'create', 'update'],
            'streams' => ['view', 'create', 'update'],
            'subjects' => ['view', 'create', 'update'],
            'courses' => ['view', 'create', 'update'],
            'programmes' => ['view', 'create', 'update'],
            'examinations' => ['view', 'create', 'update'],
            'results' => ['view', 'update', 'publish', 'export'],
            'report-cards' => ['view', 'create', 'publish', 'export'],
            'graduation' => ['view', 'create', 'update', 'approve'],
            'reports' => ['view', 'export'],
        ],

        User::ROLE_ADMISSIONS_OFFICER => [
            'dashboard' => ['view'],
            'students' => ['view', 'create', 'update'],
            'parents' => ['view', 'create', 'update'],
            'guardians' => ['view', 'create', 'update'],
            'admissions' => ['view', 'create', 'update', 'approve', 'export'],
            'applications' => ['view', 'create', 'update', 'approve', 'reject'],
            'communication' => ['view', 'send'],
            'messages' => ['view', 'create', 'send'],
            'reports' => ['view', 'export'],
        ],

        User::ROLE_LIBRARIAN => [
            'dashboard' => ['view'],
            'students' => ['view'],
            'staff' => ['view'],
            'library' => ['view', 'create', 'update', 'delete'],
            'books' => ['view', 'create', 'update', 'delete'],
            'book-issues' => ['view', 'create', 'update', 'delete'],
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
            'transport' => ['view', 'create', 'update', 'delete'],
            'vehicles' => ['view', 'create', 'update', 'delete'],
            'routes' => ['view', 'create', 'update', 'delete'],
            'reports' => ['view', 'export'],
        ],

        User::ROLE_HOSTEL_MANAGER => [
            'dashboard' => ['view'],
            'students' => ['view'],
            'accommodation' => ['view', 'create', 'update', 'delete'],
            'hostels' => ['view', 'create', 'update', 'delete'],
            'reports' => ['view', 'export'],
        ],

            // FIX: was `'domitories'` (typo) — now correctly `'hostels'`
        User::ROLE_BOARDING_MASTER => [
            'dashboard' => ['view'],
            'students' => ['view'],
            'accommodation' => ['view', 'create', 'update', 'delete'],
            'hostels' => ['view', 'create', 'update', 'delete'],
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

        $this->syncAdminRole($neededPermissions);

        $this->syncOtherRoles($validTenantRoles, $level);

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
     * @param  list<string>  $permissions
     */
    private function createPermissions(array $permissions): void
    {
        foreach ($permissions as $permissionName) {
            Permission::updateOrCreate(
                ['name' => $permissionName, 'guard_name' => 'web'],
                ['name' => $permissionName, 'guard_name' => 'web'],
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

        $leaked = array_diff(array_keys(self::ROLE_ACCESS), $allTenantRoles);

        if ($leaked !== []) {
            throw new \RuntimeException(
                'ROLE_ACCESS contains non-tenant roles: ' . implode(', ', $leaked)
            );
        }

        $missing = array_values(array_filter(
            $validTenantRoles,
            fn(string $role): bool => $role !== User::ROLE_ADMIN
                && !isset(self::ROLE_ACCESS[$role]),
        ));

        if ($missing !== []) {
            throw new \RuntimeException(
                'Roles valid at this level have no ROLE_ACCESS entry: '
                . implode(', ', $missing)
            );
        }

        // NEW: catch typos in resource names inside ROLE_ACCESS by comparing
        // against PERMISSION_GROUPS. Any resource referenced by a role that
        // doesn't exist in PERMISSION_GROUPS is almost certainly a typo
        // (e.g. `'domitories'` → `'hostels'`).
        $knownResources = array_keys(self::PERMISSION_GROUPS);

        foreach (self::ROLE_ACCESS as $role => $resources) {
            $unknown = array_values(array_diff(
                array_keys($resources),
                $knownResources,
            ));

            if ($unknown !== []) {
                throw new \RuntimeException(
                    "ROLE_ACCESS[{$role}] references unknown resource(s): "
                    . implode(', ', $unknown)
                    . '. Check for typos against PERMISSION_GROUPS.'
                );
            }
        }
    }

    /**
     * @param  list<string>  $roles
     */
    private function createRoles(array $roles): void
    {
        foreach ($roles as $roleName) {
            Role::updateOrCreate(
                ['name' => $roleName, 'guard_name' => 'web'],
                ['name' => $roleName, 'guard_name' => 'web'],
            );
        }
    }

    /**
     * @param  list<string>  $permissions
     */
    private function syncAdminRole(array $permissions): void
    {
        Role::findByName(User::ROLE_ADMIN, 'web')
            ->syncPermissions(Permission::whereIn('name', $permissions)->get());
    }

    /**
     * @param  list<string>  $validTenantRoles
     */
    private function syncOtherRoles(array $validTenantRoles, string $level): void
    {
        foreach ($validTenantRoles as $roleName) {
            if ($roleName === User::ROLE_ADMIN) {
                continue;
            }

            $resources = self::ROLE_ACCESS[$roleName] ?? null;

            if ($resources === null) {
                Role::findByName($roleName, 'web')
                    ->syncPermissions(['dashboard.view']);

                continue;
            }

            $permissions = ['dashboard.view'];

            foreach ($resources as $resource => $actions) {
                foreach ($actions as $action) {
                    $permissions[] = "{$resource}.{$action}";
                }
            }

            Role::findByName($roleName, 'web')
                ->syncPermissions(array_values(array_unique($permissions)));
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