import { useMemo } from "react";
import { Link } from "@inertiajs/react";

import { NavMain } from "@/components/nav-main";
import { NavUser } from "@/components/nav-user";

import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from "@/components/ui/sidebar";

import AppLogo from "@/components/app-logo";

import { useAppData } from "@/hooks/use-app-data";
import { useSidebarAccess } from "@/hooks/use-sidebar-access";

import {
    landlordNavItems,
    tenantMenuGroups,
    mergeMenuGroups,
    studentMenu,
} from "@/components/menus";

export function AppSidebar() {
    const { isLandlord, currentModule } = useAppData();
    const isStudent = currentModule === "student";

    const { menus } = useSidebarAccess({
        menuGroups: isStudent ? studentMenu : tenantMenuGroups,
    });

    const displayMenus = useMemo(() => mergeMenuGroups(menus), [menus]);

    const homeHref = isLandlord ? "/" : "/dashboard";

    return (
        <Sidebar collapsible="icon" variant="inset">
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton size="lg" asChild>
                            <Link href={homeHref} prefetch>
                                <AppLogo />
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent>
                {isLandlord && !isStudent ? (
                    <NavMain items={landlordNavItems} label="Platform" />
                ) : (
                    displayMenus.map((group, groupIndex) => (
                        <NavMain
                            key={`${group.label}-${groupIndex}`}
                            items={group.items}
                            label={group.label}
                        />
                    ))
                )}
            </SidebarContent>

            <SidebarFooter>
                <NavUser />
            </SidebarFooter>
        </Sidebar>
    );
}
