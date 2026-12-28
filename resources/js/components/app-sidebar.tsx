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
        <Sidebar collapsible="icon" variant="sidebar">
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <Link
                            href={homeHref}
                            prefetch
                            className="text-sidebar-foreground hover:bg-sidebar-accent/50 flex h-14 w-full items-center gap-2.5 overflow-hidden rounded-md px-2 transition-colors group-data-[collapsible=icon]:mx-auto group-data-[collapsible=icon]:size-9 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0"
                        >
                            <AppLogo />
                        </Link>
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
