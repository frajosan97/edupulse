import { GraduationCap, LayoutGrid, UserCheck } from "lucide-react";
import type { SidebarMenuGroup } from "./types";

export const platformMenu: SidebarMenuGroup[] = [
    {
        label: "Platform",
        items: [
            {
                title: "Dashboard",
                href: "/dashboard",
                icon: LayoutGrid,
                permission: "dashboard.view",
            },
            {
                title: "Staff Management",
                href: "/staff",
                icon: UserCheck,
                permission: "staff.view",
            },
            {
                title: "Students",
                href: "/students",
                icon: GraduationCap,
                permission: "students.view",
            },
        ],
    },
];