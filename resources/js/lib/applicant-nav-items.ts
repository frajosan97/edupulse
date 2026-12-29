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
 */
export function getApplicantNavItems(): ApplicantNavItem[] {
    return [
        {
            id: "new-application",
            label: "Apply",
            href: "/applications/create",
            icon: FilePlus2,
        },
    ];
}