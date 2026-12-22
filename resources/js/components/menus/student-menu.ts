import {
    Award,
    BookOpen,
    CalendarRange,
    FileText,
    GraduationCap,
    LayoutDashboard,
    Wallet,
    BedDouble,
    CreditCard,
    HeartHandshake,
    Home,
    Receipt,
    ShieldCheck,
    Stethoscope,
    Utensils,
} from "lucide-react";

import type { SidebarMenuGroup } from "./types";

export const studentMenu: SidebarMenuGroup[] = [
    // ==============================================
    // Overview (all institution types)
    // ==============================================
    {
        label: "Overview",
        items: [
            { title: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
        ],
    },

    // ==============================================
    // 1) ACADEMICS
    // ==============================================
    {
        label: "Academics",
        institutionTypes: ["primary", "secondary"],
        items: [
            { title: "My Subjects", href: "/subjects", icon: BookOpen },
            { title: "Assignments", href: "/assignments", icon: FileText },
            { title: "Results", href: "/results", icon: GraduationCap },
            { title: "Report Cards", href: "/report-cards", icon: Award },
        ],
    },
    {
        label: "Academics",
        institutionTypes: ["college", "university"],
        items: [
            { title: "Units Registration", href: "/student-units", icon: GraduationCap },
            { title: "Results", href: "/results", icon: GraduationCap },
            { title: "Transcript", href: "/transcript", icon: FileText },
        ],
    },

    // ==============================================
    // 2) FINANCE (all institution types)
    // ==============================================
    {
        label: "Finance",
        items: [
            { title: "Fees & Payments", href: "/fees", icon: Wallet },
            { title: "Fee Statement", href: "/fee-statement", icon: Receipt },
            { title: "Invoices", href: "/invoices", icon: FileText },
            { title: "Payment Plans", href: "/payment-plans", icon: CreditCard },
            { title: "Bursaries & Scholarships", href: "/bursaries", icon: HeartHandshake },
            { title: "HELB / Loans", href: "/helb", icon: CreditCard, institutionTypes: ["college", "university"] },
        ],
    },

    // ==============================================
    // 3) ACCOMMODATION
    // ==============================================
    {
        label: "Accommodation",
        institutionTypes: ["college", "university"],
        items: [
            { title: "My Hostel", href: "/hostel", icon: Home },
            { title: "Bed & Room", href: "/bed", icon: BedDouble },
            { title: "Leave / Exit Pass", href: "/leave", icon: CalendarRange },
            { title: "Meals", href: "/meals", icon: Utensils },
            { title: "Accommodation Fees", href: "/hostel-fees", icon: Wallet },
            { title: "Health & Clinic", href: "/health", icon: Stethoscope },
            { title: "Discipline & Conduct", href: "/discipline", icon: ShieldCheck },
        ],
    },
];