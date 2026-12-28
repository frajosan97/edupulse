// resources/js/lib/applicant-nav-items.ts
import {
    FilePlus2,
    type LucideIcon,
} from "lucide-react";

export interface ApplicantNavItem {
    id: string;
    label: string;
    href: string;
    icon?: LucideIcon;
    children?: ApplicantNavItem[];
}

/**
 * Nav items for the applications portal (applicant role).
 *
 * Mirrors the shape of `MarketingNavItem` from `@/lib/nav-items` so the
 * shared `Navbar` can consume it directly via its `items` prop.
 *
 * `id` is the stable key used for the `active` contract — the layout
 * derives `active` from the current URL and passes it to `<Navbar />`.
 */
export function getApplicantNavItems(): ApplicantNavItem[] {
    return [
        {
            id: "new-application",
            label: "Apply",
            href: "/applicant/applications/create",
            icon: FilePlus2,
        },
    ];
}

/**
 * Derive the active applicant nav id from the current Inertia URL.
 *
 * Order matters: check the most specific route first so
 * `/applicant/applications/create` resolves to "new-application"
 * rather than "applications".
 */
export function resolveApplicantActiveId(url: string): string | undefined {
    const path = url.split("?")[0];

    if (path === "/applicant/applications/create") {
        return "new-application";
    }

    if (path.startsWith("/applicant/profile")) {
        return "profile";
    }

    if (path.startsWith("/applicant/applications")) {
        return "applications";
    }

    return undefined;
}