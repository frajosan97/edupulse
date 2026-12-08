import { House, Building } from "lucide-react";
import type { SidebarMenuGroup } from "./types";

export const accommodationMenu: SidebarMenuGroup[] = [
    {
        label: "Accommodation",
        module: "accommodation",
        items: [
            {
                title: "Accommodation",
                href: "/accommodation",
                icon: House,
                permission: "accommodation.view",
            },
            {
                title: "Hostels",
                href: "/hostels",
                icon: Building,
                permission: "hostels.view",
            },
        ],
    },
];