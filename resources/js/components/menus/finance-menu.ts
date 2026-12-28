// resources/js/components/sidebar/menus/finance-menu.ts
import {
    BarChart3,
    BookOpen,
    CalendarCheck,
    ClipboardList,
    CreditCard,
    FileCheck2,
    FileText,
    Landmark,
    Lock,
    PiggyBank,
    ReceiptText,
    RefreshCcw,
    Scale,
    Settings2,
    Tags,
    Truck,
    Undo2,
    Wallet,
} from "lucide-react";

import type { SidebarMenuGroup } from "./types";

export const financeMenu: SidebarMenuGroup[] = [
    /* ------------------------------------------------------------------ */
    /* 1. Setup                                                           */
    /* ------------------------------------------------------------------ */
    {
        label: "Setup",
        module: "finance",
        items: [
            {
                title: "Chart of Accounts",
                href: "/chart-of-accounts",
                icon: BookOpen,
                permission: "chart-of-accounts.view",
            },
            {
                title: "Financial Accounts",
                href: "/financial-accounts",
                icon: Wallet,
                permission: "financial-accounts.view",
            },
            {
                title: "Fee Categories",
                href: "/fee-categories",
                icon: Tags,
                permission: "fee-categories.view",
            },
            {
                title: "Fee Structures",
                href: "/fee-structures",
                icon: ClipboardList,
                permission: "fee-structures.view",
            },
            {
                title: "Expense Categories",
                href: "/expense-categories",
                icon: Tags,
                permission: "expense-categories.view",
            },
            {
                title: "Vendors / Suppliers",
                href: "/vendors",
                icon: Truck,
                permission: "suppliers.view",
            },
            {
                title: "Payment Methods",
                href: "/payment-methods",
                icon: Wallet,
                permission: "payment-methods.view",
            },
        ],
    },

    /* ------------------------------------------------------------------ */
    /* 2. Student Finance (billing cycle)                                 */
    /* ------------------------------------------------------------------ */
    {
        label: "Student Finance",
        module: "finance",
        items: [
            {
                title: "Invoices",
                href: "/fee-invoices",
                icon: ReceiptText,
                permission: "invoices.view",
            },
            {
                title: "Payments",
                href: "/payments",
                icon: CreditCard,
                permission: "payments.view",
            },
            {
                title: "Student Credits",
                href: "/student-credits",
                icon: PiggyBank,
                permission: "student-credits.view",
            },
            {
                title: "Refunds",
                href: "/refunds",
                icon: Undo2,
                permission: "refunds.view",
            },
        ],
    },

    /* ------------------------------------------------------------------ */
    /* 3. Expenses (spending cycle)                                       */
    /* ------------------------------------------------------------------ */
    {
        label: "Expenses",
        module: "finance",
        items: [
            {
                title: "Expenses",
                href: "/expenses",
                icon: FileText,
                permission: "expenses.view",
            },
            {
                title: "Pending Approvals",
                href: "/expenses?status=pending",
                icon: FileCheck2,
                permission: "finance.approve",
            },
        ],
    },

    /* ------------------------------------------------------------------ */
    /* 4. Ledger                                                          */
    /* ------------------------------------------------------------------ */
    {
        label: "Ledger",
        module: "finance",
        items: [
            {
                title: "Journal Entries",
                href: "/journal-entries",
                icon: FileText,
                permission: "journal-entries.view",
            },
            {
                title: "General Ledger",
                href: "/ledger",
                icon: Landmark,
                permission: "ledger.view",
            },
            {
                title: "Trial Balance",
                href: "/trial-balance",
                icon: Scale,
                permission: "trial-balance.view",
            },
        ],
    },

    /* ------------------------------------------------------------------ */
    /* 5. Reporting & Control                                             */
    /* ------------------------------------------------------------------ */
    {
        label: "Reporting & Control",
        module: "finance",
        items: [
            {
                title: "Reports",
                href: "/finance-reports",
                icon: BarChart3,
                permission: "finance.reports.view",
            },
            {
                title: "Audit Trail",
                href: "/audit-trail",
                icon: FileCheck2,
                permission: "finance.audit",
            },
            {
                title: "Reconciliation",
                href: "/reconciliation",
                icon: RefreshCcw,
                permission: "finance.reconcile",
            },
            {
                title: "Period Close",
                href: "/period-close",
                icon: Lock,
                permission: "finance.close",
            },
            {
                title: "Year-End Close",
                href: "/year-end-close",
                icon: CalendarCheck,
                permission: "finance.close",
            },
            {
                title: "Finance Settings",
                href: "/system-settings/school-profile",
                icon: Settings2,
                permission: "settings.view",
            },
        ],
    },
];