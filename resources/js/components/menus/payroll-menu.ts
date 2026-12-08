import { Wallet } from "lucide-react";
import type { SidebarMenuGroup } from "./types";

export const payrollMenu: SidebarMenuGroup[] = [
    {
        label: "Payroll",
        module: "payroll",
        items: [
            {
                title: "Payroll",
                href: "/payroll",
                icon: Wallet,
                permission: "payroll.view",
            },
        ],
    },
];