import type { SidebarMenuGroup } from "./types";
export { mergeMenuGroups } from "./menu-utils";

import { landlordNavItems } from "./landlord-menu";
import { platformMenu } from "./platform-menu";
import { academicsMenu } from "./academics-menu";
import { analyticsMenu } from "./analytics-menu";
import { financeMenu } from "./finance-menu";
import { attendanceMenu } from "./attendance-menu";
import { libraryMenu } from "./library-menu";
import { eLearningMenu } from "./e-learning-menu";
import { accommodationMenu } from "./accommodation-menu";
import { payrollMenu } from "./payroll-menu";
import { administrationMenu } from "./administration-menu";
import { studentMenu } from "./student-menu";

export type { SidebarMenuGroup } from "./types";
export { landlordNavItems, studentMenu };

export const tenantMenuGroups: SidebarMenuGroup[] = [
    // Core
    ...platformMenu,
    ...academicsMenu,

    // Module-gated
    ...analyticsMenu,
    ...financeMenu,
    ...attendanceMenu,
    ...libraryMenu,
    ...eLearningMenu,
    ...accommodationMenu,
    ...payrollMenu,

    // Administration
    ...administrationMenu,
];