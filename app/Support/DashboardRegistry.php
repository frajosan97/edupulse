<?php

declare(strict_types=1);

namespace App\Support;

use App\Models\User;

/**
 * Single source of truth for:
 *  - which dashboard "page" each role lands on
 *  - which roles are allowed into each module
 *
 * Both DashboardController and EnsureRightUserAccess middleware
 * read from here so they can never drift apart.
 */
final class DashboardRegistry
{
    /**
     * Role => dashboard key (the tsx filename under common/dashboards).
     *
     * Multiple roles can share the same dashboard key.
     *
     * @var array<string, string>
     */
    public const ROLE_DASHBOARD = [
        User::ROLE_ADMIN => 'admin',
        User::ROLE_FINANCE => 'finance',
        User::ROLE_STUDENT => 'student',
        User::ROLE_PARENT => 'parent',

            // ── APPLICANT: online admissions applicants get their own portal
        User::ROLE_APPLICANT => 'applicant',

            // Shared teaching dashboard
        User::ROLE_TEACHER => 'teaching',
        User::ROLE_LECTURER => 'teaching',
        User::ROLE_PROFESSOR => 'teaching',

            // Shared admissions dashboard
        User::ROLE_REGISTRAR => 'admissions',
        User::ROLE_ADMISSIONS_OFFICER => 'admissions',

        User::ROLE_HOD => 'hod',
        User::ROLE_LIBRARIAN => 'librarian',
        User::ROLE_HR_MANAGER => 'hr',
        User::ROLE_TRANSPORT_MANAGER => 'transport',

            // Shared hostel dashboard
        User::ROLE_HOSTEL_MANAGER => 'hostel',
        User::ROLE_BOARDING_MASTER => 'hostel',
    ];

    /**
     * Module identifier => roles allowed to access it.
     *
     * The module identifier itself is always implicitly allowed
     * (e.g. role "finance" can always enter module "finance").
     *
     * @var array<string, array<int, string>>
     */
    public const MODULE_ROLES = [
        'admin' => [
            User::ROLE_ADMIN
        ],
        'admissions' => [
            User::ROLE_REGISTRAR,
            User::ROLE_ADMISSIONS_OFFICER
        ],
        'finance' => [
            User::ROLE_FINANCE
        ],
        'staff' => [
            User::ROLE_LECTURER,
            User::ROLE_PROFESSOR,
            User::ROLE_HOD
        ],
        'analytics' => [
            User::ROLE_TEACHER,
        ],
        'student' => [
            User::ROLE_STUDENT
        ],
        'applicant' => [
            User::ROLE_APPLICANT
        ],
    ];

    /**
     * Resolve the dashboard key for a role, or null if none configured.
     */
    public static function dashboardFor(string $role): ?string
    {
        return self::ROLE_DASHBOARD[$role] ?? null;
    }

    /**
     * Roles allowed to access a given module identifier.
     * Always includes the identifier itself so e.g. "finance" role
     * can enter the "finance" module even if the map omits it.
     *
     * @return array<int, string>
     */
    public static function rolesForModule(string $moduleIdentifier): array
    {
        $moduleIdentifier = strtolower($moduleIdentifier);

        $roles = self::MODULE_ROLES[$moduleIdentifier] ?? [];
        $roles[] = $moduleIdentifier;

        return array_values(array_unique($roles));
    }

    /**
     * Every role that lands on a given dashboard key.
     * Useful for authorization checks on the page itself.
     *
     * @return array<int, string>
     */
    public static function rolesForDashboard(string $dashboardKey): array
    {
        return array_keys(
            array_filter(self::ROLE_DASHBOARD, fn($key) => $key === $dashboardKey)
        );
    }
}