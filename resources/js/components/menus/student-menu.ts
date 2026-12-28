import {
    Award,
    BookOpen,
    FileText,
    GraduationCap,
    LayoutDashboard,
    Wallet,
    BedDouble,
    Home,
    Receipt,
    ShieldCheck,
    Stethoscope,
} from "lucide-react";

import type { SidebarMenuGroup } from "./types";

export const studentMenu: SidebarMenuGroup[] = [
    {
        label: "Overview",
        items: [
            { title: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
        ],
    },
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
    {
        label: "Finance",
        items: [
            { title: "Fees & Payments", href: "/fees", icon: Wallet },
            { title: "Fee Statement", href: "/fee-statement", icon: Receipt },
            { title: "Invoices", href: "/invoices", icon: FileText },
        ],
    },
    {
        label: "Accommodation",
        institutionTypes: ["college", "university"],
        items: [
            { title: "My Hostel", href: "/hostel", icon: Home },
            { title: "Bed & Room", href: "/bed", icon: BedDouble },
            { title: "Health & Clinic", href: "/health", icon: Stethoscope },
            { title: "Discipline & Conduct", href: "/discipline", icon: ShieldCheck },
        ],
    },
];