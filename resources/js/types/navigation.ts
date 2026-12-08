import type { InertiaLinkProps } from "@inertiajs/react";
import type { LucideIcon } from "lucide-react";
import type { EducationLevel } from "@/lib/nav-items";

export type BreadcrumbItem = {
    title: string;
    href: NonNullable<InertiaLinkProps["href"]>;
};

export type NavItem = {
    title: string;
    href?: NonNullable<InertiaLinkProps["href"]>;
    icon?: LucideIcon | null;
    isActive?: boolean;

    permission?: string;
    permissions?: string[];
    roles?: string[];
    institutionTypes?: EducationLevel[];

    children?: NavItem[];
};