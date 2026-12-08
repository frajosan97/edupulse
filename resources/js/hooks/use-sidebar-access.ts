import { useMemo } from "react";
import { usePage } from "@inertiajs/react";
import { useAppData } from "@/hooks/use-app-data";
import type { EducationLevel } from "@/lib/nav-items";
import type { SidebarMenuGroup } from "@/components/menus";
import type { DivisionLevel } from "@/types/school-profile";

// --------------------------------------------------
// TYPES
// --------------------------------------------------

type UseSidebarAccessOptions = {
    menuGroups: SidebarMenuGroup[];
};

type AuthAccessData = {
    roles?: unknown;
    permissions?: unknown;
};

type ModuleData = {
    slug?: unknown;
};

// --------------------------------------------------
// NORMALIZATION
// --------------------------------------------------

function normalizeNames(value: unknown): string[] {
    const values = Array.isArray(value) ? value : [value];

    return [
        ...new Set(
            values
                .map((item) => {
                    if (typeof item === "string") {
                        return item.trim().toLowerCase();
                    }

                    if (
                        item !== null &&
                        typeof item === "object" &&
                        "name" in item &&
                        typeof item.name === "string"
                    ) {
                        return item.name.trim().toLowerCase();
                    }

                    return "";
                })
                .filter(Boolean)
        ),
    ];
}

function normalizeModuleSlug(slug: unknown): string | null {
    if (typeof slug !== "string") {
        return null;
    }

    const normalized = slug.trim().toLowerCase();

    return normalized || null;
}

function normalizeModules(value: unknown): string[] {
    if (!Array.isArray(value)) {
        return [];
    }

    return [
        ...new Set(
            value
                .map((module) => {
                    if (typeof module === "string") {
                        return normalizeModuleSlug(module);
                    }

                    if (module !== null && typeof module === "object") {
                        return normalizeModuleSlug(
                            (module as ModuleData).slug
                        );
                    }

                    return null;
                })
                .filter(
                    (module): module is string => module !== null
                )
        ),
    ];
}

function normalizeInstitutionType(
    value: unknown
): EducationLevel | null {
    if (typeof value !== "string") {
        return null;
    }

    const normalized = value.trim().toLowerCase();

    return normalized ? (normalized as EducationLevel) : null;
}

function normalizeDivisionLevel(
    value: unknown
): DivisionLevel | null {
    if (typeof value !== "string") {
        return null;
    }

    const normalized = value.trim().toLowerCase();

    if (
        normalized === "faculty" ||
        normalized === "school" ||
        normalized === "department" ||
        normalized === "programme"
    ) {
        return normalized;
    }

    return null;
}

// --------------------------------------------------
// DIVISION HIERARCHY
// --------------------------------------------------

/**
 * Ordered highest → lowest. Mirrors App\Enums\DivisionLevel::hierarchy().
 */
const DIVISION_HIERARCHY: DivisionLevel[] = [
    "faculty",
    "school",
    "department",
    "programme",
];

function divisionIsVisible(
    itemLevel: DivisionLevel | undefined,
    highestLevel: DivisionLevel,
): boolean {
    if (!itemLevel) {
        return true;
    }

    const itemIndex = DIVISION_HIERARCHY.indexOf(itemLevel);
    const highestIndex = DIVISION_HIERARCHY.indexOf(highestLevel);

    return itemIndex >= highestIndex;
}

// --------------------------------------------------
// FINANCE-ONLY RESTRICTIONS
// --------------------------------------------------

const financeOnlyHiddenPermissions = new Set([
    "departments.view",
    "subjects.view",
    "school-slides.view",
]);

// --------------------------------------------------
// SIDEBAR ACCESS HOOK
// --------------------------------------------------

export function useSidebarAccess({
    menuGroups,
}: UseSidebarAccessOptions) {
    const appData = useAppData();
    const page = usePage();

    const {
        modules: rawModules = [],
        isLandlord,
        tenant,
        highestDivisionLevel: rawHighestDivisionLevel,
    } = appData;

    // Institution type lives on the tenant record.
    const rawInstitutionType = tenant?.institution_type ?? null;

    const auth = (
        page.props as typeof page.props & {
            auth?: AuthAccessData;
        }
    ).auth;

    const roles = normalizeNames(auth?.roles);
    const permissions = normalizeNames(auth?.permissions);
    const institutionType = normalizeInstitutionType(rawInstitutionType);
    const highestDivisionLevel: DivisionLevel =
        normalizeDivisionLevel(rawHighestDivisionLevel) ?? "faculty";

    return useMemo(() => {
        // ----------------------------------------------
        // NORMALIZED ACCESS DATA
        // ----------------------------------------------

        const normalizedRoles = new Set(roles);
        const normalizedPermissions = new Set(permissions);

        const subscribedModules = normalizeModules(rawModules);
        const normalizedModules = new Set(subscribedModules);

        const landlordAccess = Boolean(isLandlord);

        // ----------------------------------------------
        // ROLE CHECKS
        // ----------------------------------------------

        const isAdmin =
            normalizedRoles.has("admin") ||
            normalizedRoles.has("super_admin");

        const roleIsAssigned = (role: string): boolean =>
            normalizedRoles.has(role.trim().toLowerCase());

        const hasAnyRole = (requiredRoles: string[]): boolean =>
            requiredRoles.some((role) => roleIsAssigned(role));

        const hasAllRoles = (requiredRoles: string[]): boolean =>
            requiredRoles.every((role) => roleIsAssigned(role));

        // ----------------------------------------------
        // FINANCE-ONLY CHECK
        // ----------------------------------------------

        const isFinanceOnly =
            !landlordAccess &&
            normalizedModules.size === 1 &&
            normalizedModules.has("finance");

        // ----------------------------------------------
        // MODULE ACCESS
        // ----------------------------------------------

        const moduleIsSubscribed = (module: string): boolean => {
            if (landlordAccess) {
                return true;
            }

            const normalized = normalizeModuleSlug(module);

            return normalized !== null && normalizedModules.has(normalized);
        };

        // ----------------------------------------------
        // INSTITUTION TYPE
        // ----------------------------------------------

        const institutionTypeMatches = (
            allowed?: EducationLevel[]
        ): boolean => {
            if (!allowed?.length) {
                return true;
            }

            if (landlordAccess) {
                return true;
            }

            if (institutionType === null) {
                return false;
            }

            return allowed.includes(institutionType);
        };

        // ----------------------------------------------
        // DIVISION LEVEL
        // ----------------------------------------------

        const divisionIsEnabled = (
            itemLevel: DivisionLevel | undefined
        ): boolean => {
            // Landlord context has no division hierarchy.
            if (landlordAccess) {
                return true;
            }

            return divisionIsVisible(itemLevel, highestDivisionLevel);
        };

        // ----------------------------------------------
        // PERMISSION CHECKS
        // ----------------------------------------------

        const permissionIsGranted = (permission: string): boolean => {
            const normalized = permission.trim().toLowerCase();

            return (
                landlordAccess ||
                isAdmin ||
                normalizedPermissions.has(normalized)
            );
        };

        const hasAnyPermission = (
            requiredPermissions: string[]
        ): boolean =>
            requiredPermissions.some((permission) =>
                permissionIsGranted(permission)
            );

        const hasAllPermissions = (
            requiredPermissions: string[]
        ): boolean =>
            requiredPermissions.every((permission) =>
                permissionIsGranted(permission)
            );

        // ----------------------------------------------
        // MENU FILTERING
        // ----------------------------------------------

        const menus = menuGroups
            .filter((group) => {
                if (group.module && !moduleIsSubscribed(group.module)) {
                    return false;
                }

                return institutionTypeMatches(group.institutionTypes);
            })
            .map((group) => {
                const items = group.items.filter((item) => {
                    // Division-level gating.
                    if (!divisionIsEnabled(item.level)) {
                        return false;
                    }

                    // Finance-only restrictions.
                    if (
                        !landlordAccess &&
                        isFinanceOnly &&
                        item.permission &&
                        financeOnlyHiddenPermissions.has(
                            item.permission.trim().toLowerCase()
                        )
                    ) {
                        return false;
                    }

                    // Item-level institution-type restriction (if present).
                    if (
                        !institutionTypeMatches(
                            (item as { institutionTypes?: EducationLevel[] })
                                .institutionTypes
                        )
                    ) {
                        return false;
                    }

                    // Landlord and tenant admin.
                    if (landlordAccess || isAdmin) {
                        return true;
                    }

                    // Optional role restrictions.
                    if (
                        item.roles?.length &&
                        !hasAnyRole(item.roles)
                    ) {
                        return false;
                    }

                    // Permission restrictions.
                    if (item.permission) {
                        return permissionIsGranted(item.permission);
                    }

                    return true;
                });

                return {
                    ...group,
                    items,
                };
            })
            .filter((group) => group.items.length > 0);

        // ----------------------------------------------
        // RETURN
        // ----------------------------------------------

        return {
            menus,

            isAdmin,
            isLandlord: landlordAccess,
            isFinanceOnly,
            institutionType,
            highestDivisionLevel,

            modules: subscribedModules,
            subscribedModules,

            hasModule: moduleIsSubscribed,
            hasInstitutionType: institutionTypeMatches,
            hasDivisionLevel: divisionIsEnabled,

            hasRole: roleIsAssigned,
            hasAnyRole,
            hasAllRoles,

            can: permissionIsGranted,
            hasAnyPermission,
            hasAllPermissions,
        };
    }, [
        roles.join("|"),
        permissions.join("|"),
        rawModules,
        menuGroups,
        isLandlord,
        institutionType,
        highestDivisionLevel,
    ]);
}

export default useSidebarAccess;