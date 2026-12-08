import type { NavItem } from "@/types";
import type { EducationLevel } from "@/lib/nav-items";
import type { DivisionLevel } from "@/types/school-profile";

export type SidebarMenuItem = NavItem & {
    level?: DivisionLevel;
};

export type SidebarMenuGroup = {
    label: string;
    module?: string;
    institutionTypes?: EducationLevel[];
    items: SidebarMenuItem[];
};