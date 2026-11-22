import { Link } from "@inertiajs/react";
import {
    BookOpen,
    CalendarCheck,
    ClipboardList,
    CreditCard,
    Database,
    FileCheck2,
    FilePenLine,
    FileText,
    GraduationCap,
    Layers,
    LayoutGrid,
    LibraryBig,
    ListChecks,
    MessageSquareMore,
    PencilRuler,
    Receipt,
    ReceiptText,
    ScrollText,
    TrendingUp,
    University,
    UserCheck,
    Users,
    Wallet,
} from "lucide-react";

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

import type { NavItem } from "@/types";
import AppLogo from "@/components/app-logo";
import { useAppData } from "@/hooks/use-app-data";
import {
    useSidebarAccess,
    type SidebarMenuGroup,
} from "@/hooks/use-sidebar-access";

// --------------------------------------------------
// LANDLORD NAVIGATION
// --------------------------------------------------

const landlordNavItems: NavItem[] = [
    { title: "Dashboard", href: "/", icon: LayoutGrid },
    { title: "Modules", href: "/modules", icon: ClipboardList },
    { title: "Tenants", href: "/tenants", icon: University },
    { title: "Invoices", href: "/invoices", icon: ReceiptText },
    { title: "Payments", href: "/payments", icon: CreditCard },
    { title: "Database", href: "/database", icon: Database },
];

// --------------------------------------------------
// TENANT NAVIGATION
//
// Core navigation:
// No module subscription required.
// Visibility is controlled by permissions.
//
// Subscription navigation:
// Requires an active tenant module.
// Visibility is controlled by permissions.
// --------------------------------------------------

const tenantMenuGroups: SidebarMenuGroup[] = [
    // --------------------------------------------------
    // CORE PLATFORM
    // --------------------------------------------------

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
            {
                title: "Departments",
                href: "/departments",
                icon: LibraryBig,
                permission: "departments.view",
            },
        ],
    },

    // --------------------------------------------------
    // CORE ACADEMICS
    // --------------------------------------------------

    {
        label: "Academics",
        items: [
            {
                title: "Classes & Groups",
                href: "/classes",
                icon: Users,
                permission: "classes.view",
            },
            {
                title: "Curriculum",
                href: "/curricula",
                icon: BookOpen,
                permission: "curricula.view",
            },
            {
                title: "Academic Pathways",
                href: "/pathways",
                icon: ScrollText,
                permission: "pathways.view",
            },
            {
                title: "Subjects & Courses",
                href: "/subjects",
                icon: PencilRuler,
                permission: "subjects.view",
            },
        ],
    },

    // --------------------------------------------------
    // ANALYTICS MODULE
    // Requires active Analytics subscription.
    // --------------------------------------------------

    {
        label: "Analytics",
        module: "analytics",
        items: [
            {
                title: "Grading Systems",
                href: "/grading-systems",
                icon: ListChecks,
                permission: "grading-systems.view",
            },
            {
                title: "Examinations",
                href: "/exams",
                icon: FileText,
                permission: "exams.view",
            },
            {
                title: "Marks Entry",
                href: "/results/create",
                icon: FilePenLine,
                permission: "results.create",
            },
            {
                title: "Academic Results",
                href: "/results",
                icon: FileCheck2,
                permission: "results.view",
            },
        ],
    },

    // --------------------------------------------------
    // FINANCE MODULE
    // Requires active Finance subscription.
    // --------------------------------------------------

    {
        label: "Finance",
        module: "finance",
        items: [
            {
                title: "Fee Structure",
                href: "/finance/fee-structures",
                icon: Layers,
                permission: "fee-structures.view",
            },
            {
                title: "Student Invoices",
                href: "/finance/invoices",
                icon: ReceiptText,
                permission: "invoices.view",
            },
            {
                title: "Payments",
                href: "/finance/payments",
                icon: CreditCard,
                permission: "payments.view",
            },
            {
                title: "Fee Balances",
                href: "/finance/balances",
                icon: Wallet,
                permission: "balances.view",
            },
            {
                title: "Expenses",
                href: "/finance/expenses",
                icon: ClipboardList,
                permission: "expenses.view",
            },
            {
                title: "Other Income",
                href: "/finance/income",
                icon: TrendingUp,
                permission: "income.view",
            },
            {
                title: "Receipts",
                href: "/finance/receipts",
                icon: Receipt,
                permission: "receipts.view",
            },
        ],
    },

    // --------------------------------------------------
    // ATTENDANCE MODULE
    // Requires active Attendance subscription.
    // --------------------------------------------------

    {
        label: "Attendance",
        module: "attendance",
        items: [
            {
                title: "Attendance",
                href: "/attendance",
                icon: CalendarCheck,
                permission: "attendance.view",
            },
        ],
    },

    // --------------------------------------------------
    // CORE COMMUNICATION
    // No module subscription required.
    // --------------------------------------------------

    {
        label: "Communication",
        items: [
            {
                title: "Messages",
                href: "/messages",
                icon: MessageSquareMore,
                permission: "messages.view",
            },
        ],
    },

    // --------------------------------------------------
    // CORE SYSTEM SETTINGS
    // No module subscription required.
    // --------------------------------------------------

    {
        label: "System",
        items: [
            {
                title: "Slides Management",
                href: "/school-slides",
                icon: ScrollText,
                permission: "school-slides.view",
            },
            {
                title: "Academic Year",
                href: "/academic-years",
                icon: CalendarCheck,
                permission: "academic-years.view",
            },
            {
                title: "Semester / Term",
                href: "/terms",
                icon: CalendarCheck,
                permission: "terms.view",
            },
        ],
    },
];

// --------------------------------------------------
// APP SIDEBAR
// --------------------------------------------------

export function AppSidebar() {
    const { isLandlord } = useAppData();

    const { menus } = useSidebarAccess({
        menuGroups: tenantMenuGroups,
    });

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
                {isLandlord ? (
                    <NavMain items={landlordNavItems} label="Platform" />
                ) : (
                    menus.map((group) => (
                        <NavMain
                            key={group.label}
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
