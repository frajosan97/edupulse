import {
    School,
    Contact,
    Palette,
    Image,
} from "lucide-react";

import type { SidebarMenuGroup } from "./types";

export const administrationMenu: SidebarMenuGroup[] = [
    {
        label: "System Settings",
        items: [
            {
                title: "Profile Management",
                href: "/system-settings/school-profile",
                icon: School,
                permission: "school-profile.view",
            },
            {
                title: "Contacts Management",
                href: "/system-settings/school-contacts",
                icon: Contact,
                permission: "school-contacts.view",
            },
            {
                title: "Theme & Branding",
                href: "/system-settings/school-themes",
                icon: Palette,
                permission: "school-themes.view",
            },
            {
                title: "Slides & Images",
                href: "/system-settings/school-images",
                icon: Image,
                permission: "school-images.view",
            },
        ],
    },
];