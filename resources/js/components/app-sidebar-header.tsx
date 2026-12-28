import { usePage } from "@inertiajs/react";
import { ChevronDown } from "lucide-react";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { Button } from "@/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { UserInfo } from "@/components/user-info";
import { UserMenuContent } from "@/components/user-menu-content";
import type { BreadcrumbItem as BreadcrumbItemType, User } from "@/types";

type HeaderPageProps = {
    auth?: {
        user?: User | null;
    };
};

export function AppSidebarHeader({
    breadcrumbs = [],
}: {
    breadcrumbs?: BreadcrumbItemType[];
}) {
    const { auth } = usePage<HeaderPageProps>().props;
    const user = auth?.user;

    return (
        <header className="bg-card/90 border-border sticky top-0 z-10 flex h-14 shrink-0 items-center justify-between gap-3 border-b px-4 backdrop-blur-md transition-[width,height] ease-linear md:px-5">
            <div className="flex min-w-0 items-center gap-2.5">
                <SidebarTrigger className="text-muted-foreground hover:text-foreground -ml-1" />
                {breadcrumbs.length > 0 && (
                    <>
                        <span
                            aria-hidden="true"
                            className="bg-border h-4 w-px shrink-0"
                        />
                        <div className="min-w-0 truncate text-xs font-medium">
                            <Breadcrumbs breadcrumbs={breadcrumbs} />
                        </div>
                    </>
                )}
            </div>

            {user && (
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button
                            variant="ghost"
                            className="hover:bg-muted/70 flex h-9.5 max-w-56 items-center gap-2 rounded-md px-2"
                        >
                            <UserInfo user={user} size="md" />
                            <ChevronDown className="text-muted-foreground size-3.5 shrink-0" />
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent
                        align="end"
                        sideOffset={8}
                        className="w-60 rounded-lg"
                    >
                        <UserMenuContent user={user} />
                    </DropdownMenuContent>
                </DropdownMenu>
            )}
        </header>
    );
}
