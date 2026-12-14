import {
    BookOpen,
    FileText,
    Landmark,
    Tags,
    ClipboardList,
    ReceiptText,
    CreditCard,
    Truck,
} from "lucide-react";

import type { SidebarMenuGroup } from "./types";

export const financeMenu: SidebarMenuGroup[] = [
    {
        label: "Finance & Accounting",
        module: "finance",
        items: [
            // Basic Accounting
            {
                title: "Chart of Accounts",
                href: "/finance/chart-of-accounts",
                icon: BookOpen,
                permission: "chart-of-accounts.view",
            },
            {
                title: "Journal Entries",
                href: "/finance/journal-entries",
                icon: FileText,
                permission: "journal-entries.view",
            },
            {
                title: "General Ledger",
                href: "/finance/ledger",
                icon: Landmark,
                permission: "ledger.view",
            },

            // Student Fees
            {
                title: "Fee Categories",
                href: "/finance/fee-categories",
                icon: Tags,
                permission: "fee-categories.view",
            },
            {
                title: "Fee Structures",
                href: "/finance/fee-structures",
                icon: ClipboardList,
                permission: "fee-structures.view",
            },
            {
                title: "Invoices",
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

            // Expenses & Procurement
            {
                title: "Expenses",
                href: "/finance/expenses",
                icon: ClipboardList,
                permission: "expenses.view",
            },
            {
                title: "Suppliers",
                href: "/finance/suppliers",
                icon: Truck,
                permission: "suppliers.view",
            },
        ],
    },
];