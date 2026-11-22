
import { useMemo } from "react";
import { usePage } from "@inertiajs/react";
import { useAppData } from "@/hooks/use-app-data";
import type { NavItem } from "@/types";

// --------------------------------------------------
// SUPPORTED SUBSCRIPTION MODULES
// --------------------------------------------------

export type ModuleKey =
    | "analytics"
    | "finance"
    | "attendance";

// --------------------------------------------------
// SIDEBAR MENU TYPES
// --------------------------------------------------

export type SidebarMenuGroup = {
    label: string;
    module?: ModuleKey;
    items: (NavItem & {
        permission?: string;
    })[];
};

type UseSidebarAccessOptions = {
    menuGroups: SidebarMenuGroup[];
};

// --------------------------------------------------
// INERTIA AUTH TYPES
// --------------------------------------------------

type AuthAccessData = {
    roles?: unknown;
    permissions?: unknown;
};

// --------------------------------------------------
// NORMALIZE ROLES AND PERMISSIONS
// Supports string arrays and objects with a name field.
// --------------------------------------------------

function normalizeNames(value: unknown): string[] {
    if (typeof value === "string") {
        return value.trim() ? [value.trim()] : [];
    }

    if (!Array.isArray(value)) {
        return [];
    }

    return value
        .map((item) => {
            if (typeof item === "string") {
                return item.trim();
            }

            if (
                item !== null &&
                typeof item === "object" &&
                "name" in item &&
                typeof item.name === "string"
            ) {
                return item.name.trim();
            }

            return "";
        })
        .filter((name) => name.length > 0);
}

// --------------------------------------------------
// NORMALIZE MODULE SLUG
// --------------------------------------------------

function normalizeModuleSlug(slug: unknown): ModuleKey | null {
    if (typeof slug !== "string") {
        return null;
    }

    const normalized = slug.trim().toLowerCase();

    const allowedModules: ModuleKey[] = [
        "analytics",
        "finance",
        "attendance",
    ];

    return allowedModules.includes(normalized as ModuleKey)
        ? (normalized as ModuleKey)
        : null;
}

// --------------------------------------------------
// FINANCE-ONLY RESTRICTIONS
// These permissions are hidden when Finance is the
// tenant's ONLY active subscription.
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
    } = appData;

    // --------------------------------------------------
    // AUTH DATA
    // Laravel shares roles and permissions under auth.
    // They are NOT under auth.user.
    // --------------------------------------------------

    const auth = (
        page.props as typeof page.props & {
            auth?: AuthAccessData;
        }
    ).auth;

    const roles = normalizeNames(auth?.roles);
    const permissions = normalizeNames(auth?.permissions);

    // --------------------------------------------------
    // ACCESS FILTERING
    // --------------------------------------------------

    return useMemo(() => {
        // --------------------------------------------------
        // NORMALIZE ROLES
        // --------------------------------------------------

        const normalizedRoles = new Set(
            roles.map((role) => role.toLowerCase())
        );

        // --------------------------------------------------
        // NORMALIZE PERMISSIONS
        // --------------------------------------------------

        const normalizedPermissions = new Set(permissions);

        // --------------------------------------------------
        // NORMALIZE ACTIVE TENANT MODULES
        // --------------------------------------------------

        const subscribedModules: ModuleKey[] = Array.isArray(
            rawModules
        )
            ? rawModules
                .filter(
                    (module) =>
                        module !== null &&
                        typeof module === "object"
                )
                .map((module) =>
                    normalizeModuleSlug(
                        (module as { slug?: unknown }).slug
                    )
                )
                .filter(
                    (module): module is ModuleKey =>
                        module !== null
                )
            : [];

        const normalizedModules = new Set(subscribedModules);

        // --------------------------------------------------
        // ROLE CHECKS
        // --------------------------------------------------

        const isAdmin = normalizedRoles.has("admin");

        // --------------------------------------------------
        // FINANCE-ONLY CHECK
        // --------------------------------------------------

        const isFinanceOnly =
            normalizedModules.size === 1 &&
            normalizedModules.has("finance");

        // --------------------------------------------------
        // MODULE ACCESS
        // --------------------------------------------------

        const moduleIsSubscribed = (
            module: ModuleKey
        ): boolean => {
            if (isLandlord) {
                return true;
            }

            return normalizedModules.has(module);
        };

        // --------------------------------------------------
        // FILTER MENU GROUPS
        // --------------------------------------------------

        const menus = menuGroups
            .filter((group) => {
                // Core groups do not require subscriptions.
                if (!group.module) {
                    return true;
                }

                // Landlord is unrestricted.
                if (isLandlord) {
                    return true;
                }

                // Subscription groups require an active module.
                return moduleIsSubscribed(group.module);
            })
            .map((group) => {
                const items = group.items.filter((item) => {
                    // Finance-only restrictions apply even to admins.
                    if (
                        !isLandlord &&
                        isFinanceOnly &&
                        item.permission &&
                        financeOnlyHiddenPermissions.has(
                            item.permission
                        )
                    ) {
                        return false;
                    }

                    // Admin bypasses individual permissions.
                    if (isAdmin) {
                        return true;
                    }

                    // Items without permissions remain visible.
                    if (!item.permission) {
                        return true;
                    }

                    // Other users must have the required permission.
                    return normalizedPermissions.has(
                        item.permission
                    );
                });

                return {
                    ...group,
                    items,
                };
            })
            .filter((group) => group.items.length > 0);

        // --------------------------------------------------
        // RETURN ACCESS HELPERS
        // --------------------------------------------------

        return {
            menus,

            isAdmin,
            isLandlord,
            isFinanceOnly,

            modules: subscribedModules,
            subscribedModules,

            hasModule: (module: ModuleKey): boolean =>
                moduleIsSubscribed(module),

            hasRole: (role: string): boolean =>
                normalizedRoles.has(
                    role.trim().toLowerCase()
                ),

            can: (permission: string): boolean =>
                isAdmin ||
                normalizedPermissions.has(permission),
        };
    }, [
        roles.join("|"),
        permissions.join("|"),
        rawModules,
        menuGroups,
        isLandlord,
    ]);
}

export default useSidebarAccess;
