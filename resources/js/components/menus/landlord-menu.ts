import {
    LayoutGrid,
    Boxes,
    School,
    Receipt,
    CreditCard,
    Database,
} from "lucide-react";
import type { NavItem } from "@/types";

export const landlordNavItems: NavItem[] = [
    { title: "Dashboard", href: "/", icon: LayoutGrid },
    { title: "Modules", href: "/modules", icon: Boxes },
    { title: "Tenants", href: "/tenants", icon: School },
    { title: "Invoices", href: "/invoices", icon: Receipt },
    { title: "Payments", href: "/payments", icon: CreditCard },
    { title: "Database", href: "/database", icon: Database },
];