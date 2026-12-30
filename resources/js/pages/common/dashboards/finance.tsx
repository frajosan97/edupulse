import { useCallback, useMemo, useState } from "react";
import {
    AlertCircle,
    Banknote,
    CreditCard,
    Download,
    Eye,
    FilePlus2,
    Landmark,
    Receipt,
    TrendingUp,
} from "lucide-react";
import { router } from "@inertiajs/react";
import { toast } from "sonner";
import type {
    FeeTrendItemProp,
    FinanceDashboardFinanceProp,
    FinanceDashboardPropsPayload,
    OutstandingBreakdownProp,
    PaymentMethodBucketProp,
    RecentInvoiceProp,
    RecentPaymentProp,
} from "@/types/dashboard";
import type {
    DataTableColumn,
    DataTableFilters,
    LengthAwarePaginator,
} from "@/types/data-table";
import {
    formatIsoDate,
    formatMoney,
    formatPaymentMethod,
    normalizeOutstandingBreakdown,
} from "@/lib/formatters";
import {
    generatePdfReport,
    type PdfKpi,
    type PdfSection,
} from "@/lib/pdf-report";
import * as InteractiveChartsModule from "@/components/charts/interactive-charts";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { ModuleDisabled } from "@/components/dashboard/module-disabled";
import { DataTable } from "@/components/data-table";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { StatsCards, type StatCardData } from "@/components/stats-card";
import {
    SalutationCard,
    SalutationFooterItem,
} from "@/components/dashboard/salutation-card";

// Wayfinder routes — paths match routes/web.php
import payments from "@/routes/payments";
import feeInvoices from "@/routes/fee-invoices";

type FinanceDashboardPageProps = Omit<
    FinanceDashboardPropsPayload,
    | "finance"
    | "byMethod"
    | "feeTrend"
    | "outstandingBreakdown"
    | "recentInvoices"
    | "recentPayments"
> & {
    finance: FinanceDashboardFinanceProp | null;
    byMethod: PaymentMethodBucketProp[];
    feeTrend: FeeTrendItemProp[];
    outstandingBreakdown: OutstandingBreakdownProp | [];
    recentInvoices: RecentInvoiceProp[];
    recentPayments: RecentPaymentProp[];
    currencySymbol?: string;
    currencyCode?: string;
    onNavigate?: (href: string) => void;
};

type InvoiceFilters = DataTableFilters & { status?: string };
type PaymentFilters = DataTableFilters & { method?: string };

type QuickActionItem = {
    id: string;
    label: string;
    icon: typeof CreditCard;
    href?: string;
    onClick?: () => void;
    disabled?: boolean;
};

const INVOICES_ROUTE = { url: () => feeInvoices.index().url };
const PAYMENTS_ROUTE = { url: () => payments.index().url };

const METHOD_COLORS = [
    "#0F5C4D",
    "#2563EB",
    "#D97706",
    "#475569",
    "#0D9488",
    "#7C3AED",
];

const INVOICE_STATUS_TONE: Record<string, string> = {
    overdue: "text-destructive font-medium",
    paid: "text-primary font-medium",
    partial: "text-amber-700 font-medium",
    partially_paid: "text-amber-700 font-medium",
    issued: "text-muted-foreground",
    unpaid: "text-muted-foreground",
    draft: "text-muted-foreground",
};

function formatInvoiceStatus(status: string): string {
    return String(status ?? "")
        .replace(/_/g, " ")
        .replace(/\b\w/g, (c) => c.toUpperCase());
}

function resolveComponent<T extends React.ComponentType<any>>(
    mod: Record<string, unknown>,
    name: string,
): T {
    const isRenderable = (c: unknown): c is T =>
        typeof c === "function" ||
        (typeof c === "object" && c !== null && "$$typeof" in c);

    if (isRenderable(mod[name])) return mod[name] as T;
    if (isRenderable(mod.default)) return mod.default as T;

    const def = mod.default;
    if (def && typeof def === "object" && isRenderable((def as any)[name])) {
        return (def as any)[name] as T;
    }

    const lower = name.toLowerCase();
    for (const key of Object.keys(mod)) {
        if (key.toLowerCase() === lower && isRenderable(mod[key])) {
            return mod[key] as T;
        }
    }

    throw new Error(
        `[FinanceDashboard] Could not resolve component "${name}" from module. ` +
            `Available exports: ${Object.keys(mod).join(", ") || "(none)"}.`,
    );
}

const FeeCollectionAreaLineChart = resolveComponent<
    React.ComponentType<{
        data: FeeTrendItemProp[];
        currencySymbol?: string;
    }>
>(InteractiveChartsModule, "FeeCollectionAreaLineChart");

/* -------------------------------------------------------------------------- */
/* Donut chart — self-contained interactive                                  */
/* -------------------------------------------------------------------------- */

function PaymentMethodDonutChart({
    data,
    currencySymbol = "",
}: {
    data: PaymentMethodBucketProp[];
    currencySymbol?: string;
}) {
    const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

    const totalAmount = useMemo(
        () =>
            data.reduce((sum, m) => sum + Math.max(0, Number(m.total) || 0), 0),
        [data],
    );
    const totalTx = useMemo(
        () =>
            data.reduce((sum, m) => sum + Math.max(0, Number(m.count) || 0), 0),
        [data],
    );

    if (data.length === 0 || totalAmount <= 0) {
        return <EmptyState title="No payment methods recorded yet" />;
    }

    const radius = 58;
    const strokeWidth = 18;
    const circumference = 2 * Math.PI * radius;
    let runningOffset = 0;

    const active = hoveredIdx !== null ? data[hoveredIdx] : null;
    const activeShare = active
        ? Math.round((Math.max(0, active.total) / totalAmount) * 100)
        : 100;

    return (
        <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative h-40 w-40 shrink-0">
                <svg
                    viewBox="0 0 156 156"
                    className="h-full w-full -rotate-90"
                    role="img"
                    aria-label="Collections by payment method"
                >
                    <circle
                        cx="78"
                        cy="78"
                        r={radius}
                        fill="none"
                        stroke="currentColor"
                        className="text-muted"
                        strokeWidth={strokeWidth}
                    />
                    {data.map((item, idx) => {
                        const value = Math.max(0, Number(item.total) || 0);
                        const dash = (value / totalAmount) * circumference;
                        const offset = -runningOffset;
                        runningOffset += dash;
                        const isHovered = hoveredIdx === idx;
                        const color = METHOD_COLORS[idx % METHOD_COLORS.length];

                        return (
                            <circle
                                key={item.method}
                                cx="78"
                                cy="78"
                                r={radius}
                                fill="none"
                                stroke={color}
                                strokeWidth={
                                    isHovered ? strokeWidth + 3 : strokeWidth
                                }
                                strokeDasharray={`${Math.max(0, dash - 1.5)} ${circumference}`}
                                strokeDashoffset={offset}
                                opacity={
                                    hoveredIdx === null || isHovered ? 1 : 0.35
                                }
                                className="cursor-pointer transition-all duration-150"
                                onMouseEnter={() => setHoveredIdx(idx)}
                                onMouseLeave={() => setHoveredIdx(null)}
                            />
                        );
                    })}
                </svg>

                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-3 text-center">
                    <span className="max-w-[96px] truncate text-[10px] font-medium text-muted-foreground">
                        {active
                            ? formatPaymentMethod(active.method)
                            : "Total collected"}
                    </span>
                    <span className="mt-0.5 font-mono text-xs font-semibold tabular-nums text-foreground">
                        {active
                            ? `${activeShare}%`
                            : formatMoney(totalAmount, currencySymbol)}
                    </span>
                    <span className="font-mono text-[10px] tabular-nums text-muted-foreground">
                        {active ? `${active.count} tx` : `${totalTx} tx`}
                    </span>
                </div>
            </div>

            <ul className="w-full min-w-0 flex-1 space-y-2">
                {data.map((item, idx) => {
                    const share = Math.round(
                        (Math.max(0, item.total) / totalAmount) * 100,
                    );
                    const color = METHOD_COLORS[idx % METHOD_COLORS.length];
                    const isHovered = hoveredIdx === idx;
                    return (
                        <li
                            key={item.method}
                            onMouseEnter={() => setHoveredIdx(idx)}
                            onMouseLeave={() => setHoveredIdx(null)}
                            className={`flex items-center justify-between gap-3 rounded-lg px-2 py-1 text-xs transition-colors ${
                                isHovered ? "bg-muted/60" : ""
                            }`}
                        >
                            <div className="flex min-w-0 items-center gap-2">
                                <span
                                    className="h-2.5 w-2.5 shrink-0 rounded-[3px]"
                                    style={{ backgroundColor: color }}
                                    aria-hidden="true"
                                />
                                <span className="truncate font-medium text-foreground">
                                    {formatPaymentMethod(item.method)}
                                </span>
                                <span className="shrink-0 tabular-nums text-muted-foreground">
                                    · {item.count}
                                </span>
                            </div>
                            <div className="shrink-0 text-right font-mono tabular-nums">
                                <span className="font-semibold text-foreground">
                                    {formatMoney(item.total, currencySymbol)}
                                </span>
                                <span className="ml-1.5 text-muted-foreground">
                                    {share}%
                                </span>
                            </div>
                        </li>
                    );
                })}
            </ul>
        </div>
    );
}

/* -------------------------------------------------------------------------- */
/* Page                                                                       */
/* -------------------------------------------------------------------------- */

export default function FinanceDashboard({
    moduleDisabled,
    finance,
    byMethod,
    feeTrend,
    outstandingBreakdown,
    recentInvoices,
    recentPayments,
    institution,
    user,
    institution_folder,
    role,
    currencySymbol = "",
    currencyCode = "",
    onNavigate,
}: FinanceDashboardPageProps) {
    // ----------------------------------------------------------------------
    // Navigation — no hook needed. onNavigate overrides; otherwise Inertia.
    // ----------------------------------------------------------------------
    const nav = useCallback(
        (href: string, opts?: { preserveState?: boolean }) => {
            if (typeof onNavigate === "function") {
                onNavigate(href);
                return;
            }
            router.visit(href, {
                preserveScroll: opts?.preserveState ?? false,
                preserveState: opts?.preserveState ?? false,
            });
        },
        [onNavigate],
    );

    // ----------------------------------------------------------------------
    // Client-side DataTable state
    // ----------------------------------------------------------------------
    const [invFilters, setInvFilters] = useState<InvoiceFilters>({
        status: "",
        sort: "due_date",
        dir: "asc",
        per_page: 5,
        page: 1,
    });
    const [payFilters, setPayFilters] = useState<PaymentFilters>({
        method: "",
        sort: "paid_at",
        dir: "desc",
        per_page: 5,
        page: 1,
    });

    const availableStatuses = useMemo(
        () =>
            Array.from(
                new Set(recentInvoices.map((i) => i.status).filter(Boolean)),
            ).sort(),
        [recentInvoices],
    );

    const availableMethods = useMemo(
        () =>
            Array.from(
                new Set(recentPayments.map((p) => p.method).filter(Boolean)),
            ).sort(),
        [recentPayments],
    );

    // Split: filter+sort memo, then paginate memo (paging doesn't re-sort)
    const filteredSortedInvoices = useMemo(() => {
        const statusFilter = String(invFilters.status ?? "").trim();
        const filtered = recentInvoices.filter(
            (i) => !statusFilter || i.status === statusFilter,
        );
        const sortKey = invFilters.sort ?? "due_date";
        const mul = invFilters.dir === "asc" ? 1 : -1;

        return [...filtered].sort((a, b) => {
            if (sortKey === "balance") {
                return (Number(a.balance) - Number(b.balance)) * mul;
            }
            return (
                String(
                    a[sortKey as keyof RecentInvoiceProp] ?? "",
                ).localeCompare(
                    String(b[sortKey as keyof RecentInvoiceProp] ?? ""),
                ) * mul
            );
        });
    }, [recentInvoices, invFilters.status, invFilters.sort, invFilters.dir]);

    const invoicePaginator = useMemo<
        LengthAwarePaginator<RecentInvoiceProp>
    >(() => {
        const perPage = Number(invFilters.per_page) || 5;
        const total = filteredSortedInvoices.length;
        const lastPage = Math.max(1, Math.ceil(total / perPage));
        const currentPage = Math.min(
            Math.max(1, Number(invFilters.page) || 1),
            lastPage,
        );
        const start = (currentPage - 1) * perPage;
        const data = filteredSortedInvoices.slice(start, start + perPage);

        return {
            data,
            current_page: currentPage,
            last_page: lastPage,
            per_page: perPage,
            total,
            from: total === 0 ? null : start + 1,
            to: total === 0 ? null : start + data.length,
            links: [],
        };
    }, [filteredSortedInvoices, invFilters.per_page, invFilters.page]);

    const filteredSortedPayments = useMemo(() => {
        const methodFilter = String(payFilters.method ?? "").trim();
        const filtered = recentPayments.filter(
            (p) => !methodFilter || p.method === methodFilter,
        );
        const sortKey = payFilters.sort ?? "paid_at";
        const mul = payFilters.dir === "asc" ? 1 : -1;

        return [...filtered].sort((a, b) => {
            if (sortKey === "amount") {
                return (Number(a.amount) - Number(b.amount)) * mul;
            }
            return (
                String(
                    a[sortKey as keyof RecentPaymentProp] ?? "",
                ).localeCompare(
                    String(b[sortKey as keyof RecentPaymentProp] ?? ""),
                ) * mul
            );
        });
    }, [recentPayments, payFilters.method, payFilters.sort, payFilters.dir]);

    const paymentPaginator = useMemo<
        LengthAwarePaginator<RecentPaymentProp>
    >(() => {
        const perPage = Number(payFilters.per_page) || 5;
        const total = filteredSortedPayments.length;
        const lastPage = Math.max(1, Math.ceil(total / perPage));
        const currentPage = Math.min(
            Math.max(1, Number(payFilters.page) || 1),
            lastPage,
        );
        const start = (currentPage - 1) * perPage;
        const data = filteredSortedPayments.slice(start, start + perPage);

        return {
            data,
            current_page: currentPage,
            last_page: lastPage,
            per_page: perPage,
            total,
            from: total === 0 ? null : start + 1,
            to: total === 0 ? null : start + data.length,
            links: [],
        };
    }, [filteredSortedPayments, payFilters.per_page, payFilters.page]);

    const invoiceColumns = useMemo<DataTableColumn<RecentInvoiceProp>[]>(
        () => [
            {
                key: "invoice_number",
                label: "Invoice #",
                sortable: true,
                className:
                    "font-mono text-xs text-card-foreground whitespace-nowrap",
                cell: (inv) => inv.invoice_number,
            },
            {
                key: "student",
                label: "Student",
                sortable: true,
                className: "font-medium text-foreground whitespace-nowrap",
                cell: (inv) => inv.student,
            },
            {
                key: "status",
                label: "Status",
                sortable: true,
                className: "text-xs whitespace-nowrap",
                cell: (inv) => (
                    <span
                        className={
                            INVOICE_STATUS_TONE[inv.status?.toLowerCase()] ??
                            "text-muted-foreground"
                        }
                    >
                        {formatInvoiceStatus(inv.status)}
                    </span>
                ),
            },
            {
                key: "due_date",
                label: "Due",
                sortable: true,
                className:
                    "font-mono text-xs text-muted-foreground whitespace-nowrap",
                cell: (inv) =>
                    inv.due_date ? formatIsoDate(inv.due_date) : "—",
            },
            {
                key: "balance",
                label: "Balance",
                sortable: true,
                align: "right",
                className:
                    "font-mono text-xs font-semibold tabular-nums text-foreground whitespace-nowrap",
                cell: (inv) => formatMoney(inv.balance, currencySymbol),
            },
        ],
        [currencySymbol],
    );

    const paymentColumns = useMemo<DataTableColumn<RecentPaymentProp>[]>(
        () => [
            {
                key: "receipt_number",
                label: "Receipt",
                sortable: true,
                className: "whitespace-nowrap",
                cell: (pay) => (
                    <div>
                        <div className="font-mono text-xs text-foreground">
                            {pay.receipt_number}
                        </div>
                        <div className="font-mono text-[11px] text-muted-foreground">
                            {formatIsoDate(pay.paid_at)}
                        </div>
                    </div>
                ),
            },
            {
                key: "student",
                label: "Student",
                sortable: true,
                className: "font-medium text-foreground whitespace-nowrap",
                cell: (pay) => pay.student,
            },
            {
                key: "method",
                label: "Method",
                sortable: true,
                className: "text-xs text-muted-foreground whitespace-nowrap",
                cell: (pay) => formatPaymentMethod(pay.method),
            },
            {
                key: "amount",
                label: "Amount",
                sortable: true,
                align: "right",
                className:
                    "font-mono text-xs font-semibold tabular-nums text-foreground whitespace-nowrap",
                cell: (pay) => formatMoney(pay.amount, currencySymbol),
            },
        ],
        [currencySymbol],
    );

    // ----------------------------------------------------------------------
    // Derived data — computed BEFORE quick actions so the PDF callback can
    // reference them without ordering issues.
    // ----------------------------------------------------------------------
    const breakdown = useMemo(
        () => normalizeOutstandingBreakdown(outstandingBreakdown),
        [outstandingBreakdown],
    );

    const collectionPct = useMemo(
        () =>
            finance && finance.invoiced > 0
                ? ((finance.collected / finance.invoiced) * 100).toFixed(1)
                : "0.0",
        [finance],
    );

    const statCards = useMemo<StatCardData[]>(() => {
        if (!finance) return [];
        return [
            {
                id: "invoiced",
                title: "Invoiced",
                value: formatMoney(finance.invoiced, currencySymbol),
                icon: Receipt,
                description: `${collectionPct}% collected overall`,
            },
            {
                id: "collected",
                title: "Collected",
                value: formatMoney(finance.collected, currencySymbol),
                icon: Banknote,
                description: `${formatMoney(finance.this_month, currencySymbol)} this month`,
                tone: "success",
            },
            {
                id: "outstanding",
                title: "Outstanding",
                value: formatMoney(finance.outstanding, currencySymbol),
                icon: AlertCircle,
                description: `${breakdown.overdue_count} overdue ${breakdown.overdue_count === 1 ? "invoice" : "invoices"}`,
                tone: breakdown.overdue_count > 0 ? "danger" : undefined,
            },
            {
                id: "today",
                title: "Today",
                value: formatMoney(finance.today_collections, currencySymbol),
                icon: TrendingUp,
                description: `${byMethod.length} active payment ${byMethod.length === 1 ? "method" : "methods"}`,
            },
        ];
    }, [
        finance,
        currencySymbol,
        collectionPct,
        breakdown.overdue_count,
        byMethod.length,
    ]);

    const statCardsForPdf = useMemo(
        () =>
            statCards.map((c) => ({
                title: String(c.title ?? ""),
                value: String(c.value ?? ""),
                description:
                    typeof c.description === "string" ? c.description : "",
            })),
        [statCards],
    );

    const hasAnyExportData =
        statCardsForPdf.length > 0 ||
        recentPayments.length > 0 ||
        recentInvoices.length > 0 ||
        feeTrend.length > 0 ||
        byMethod.length > 0;

    const outstandingBuckets = useMemo(
        () =>
            [
                {
                    label: "Overdue",
                    amount: breakdown.overdue_amount,
                    count: breakdown.overdue_count,
                    barClass: "bg-destructive",
                },
                {
                    label: "Partially paid",
                    amount: breakdown.partially_paid,
                    count: breakdown.partially_paid_count,
                    barClass: "bg-accent",
                },
                {
                    label: "Unpaid issued",
                    amount: breakdown.unpaid_issued,
                    count: breakdown.unpaid_issued_count,
                    barClass: "bg-primary",
                },
            ] as const,
        [breakdown],
    );

    // ----------------------------------------------------------------------
    // PDF export — data-only config; exporter handles theme/logo/appearance
    // ----------------------------------------------------------------------
    const exportFinancePdf = useCallback(async () => {
        if (!finance || !hasAnyExportData) {
            toast.info("There is no finance data to export yet.");
            return;
        }

        const kpis: PdfKpi[] = statCardsForPdf.map((c) => ({
            title: c.title,
            value: c.value,
            sub: c.description,
        }));

        const sections: PdfSection[] = [];

        // Financial Overview
        sections.push({
            type: "kv",
            title: "Financial Overview",
            rows: [
                [
                    "Total invoiced",
                    formatMoney(finance.invoiced, currencySymbol),
                ],
                [
                    "Total collected",
                    formatMoney(finance.collected, currencySymbol),
                ],
                [
                    "Outstanding balance",
                    formatMoney(finance.outstanding, currencySymbol),
                ],
                ["This month", formatMoney(finance.this_month, currencySymbol)],
                [
                    "Today's collections",
                    formatMoney(finance.today_collections, currencySymbol),
                ],
                ["Collection rate", `${collectionPct}%`],
            ],
        });

        // Outstanding Buckets
        sections.push({
            type: "kv",
            title: "Outstanding Buckets",
            rows: [
                [
                    "Overdue",
                    `${breakdown.overdue_count} · ${formatMoney(
                        breakdown.overdue_amount,
                        currencySymbol,
                    )}`,
                ],
                [
                    "Partially paid",
                    `${breakdown.partially_paid_count} · ${formatMoney(
                        breakdown.partially_paid,
                        currencySymbol,
                    )}`,
                ],
                [
                    "Unpaid issued",
                    `${breakdown.unpaid_issued_count} · ${formatMoney(
                        breakdown.unpaid_issued,
                        currencySymbol,
                    )}`,
                ],
                [
                    "Total outstanding",
                    formatMoney(breakdown.total_outstanding, currencySymbol),
                ],
            ],
        });

        // Collections by Method
        if (byMethod.length > 0) {
            sections.push({
                type: "table",
                title: "Collections by Method",
                columns: [
                    { header: "Method", weight: 1.6 },
                    { header: "Transactions", weight: 1, align: "right" },
                    { header: "Amount", weight: 1.2, align: "right" },
                ],
                rows: byMethod.map((m) => [
                    formatPaymentMethod(m.method),
                    m.count,
                    formatMoney(m.total, currencySymbol),
                ]),
            });
        }

        // Fee Collection Trend
        if (feeTrend.length > 0) {
            sections.push({
                type: "table",
                title: "Fee Collection Trend",
                columns: [
                    { header: "Period", weight: 1.4 },
                    { header: "Invoiced", weight: 1, align: "right" },
                    { header: "Collected", weight: 1, align: "right" },
                ],
                rows: feeTrend.map((row) => {
                    const r = row as unknown as {
                        month?: string;
                        period?: string;
                        invoiced?: number;
                        collected?: number;
                    };
                    return [
                        r.month ?? r.period ?? "—",
                        formatMoney(r.invoiced ?? 0, currencySymbol),
                        formatMoney(r.collected ?? 0, currencySymbol),
                    ];
                }),
            });
        }

        // Recent Payments
        if (filteredSortedPayments.length > 0) {
            sections.push({
                type: "table",
                title: "Recent Payments",
                columns: [
                    { header: "Receipt", weight: 1.1 },
                    { header: "Student", weight: 1.8 },
                    { header: "Method", weight: 1.1 },
                    { header: "Paid at", weight: 1 },
                    { header: "Amount", weight: 1, align: "right" },
                ],
                rows: filteredSortedPayments.map((pay) => [
                    pay.receipt_number,
                    pay.student,
                    formatPaymentMethod(pay.method),
                    formatIsoDate(pay.paid_at),
                    formatMoney(pay.amount, currencySymbol),
                ]),
            });
        }

        // Recent Invoices
        if (filteredSortedInvoices.length > 0) {
            sections.push({
                type: "table",
                title: "Recent Invoices",
                columns: [
                    { header: "Invoice #", weight: 1.1 },
                    { header: "Student", weight: 1.8 },
                    { header: "Status", weight: 1.1 },
                    { header: "Due", weight: 1 },
                    { header: "Balance", weight: 1, align: "right" },
                ],
                rows: filteredSortedInvoices.map((inv) => [
                    inv.invoice_number,
                    inv.student,
                    formatInvoiceStatus(inv.status),
                    inv.due_date ? formatIsoDate(inv.due_date) : "—",
                    formatMoney(inv.balance, currencySymbol),
                ]),
            });
        }

        const filename = `finance-dashboard-${new Date()
            .toISOString()
            .slice(0, 10)}`;

        const result = await generatePdfReport({
            title: "Finance Dashboard Report",
            subtitle: [user.role_label].filter(Boolean).join(" · "),
            institution: {
                name: institution.name || "Institution",
            },
            generatedBy: user.name || undefined,
            currencyCode: currencyCode || undefined,
            filename,
            kpis,
            sections,
        });

        if (!result.ok) {
            toast.error(result.error);
        }
    }, [
        finance,
        hasAnyExportData,
        statCardsForPdf,
        breakdown,
        collectionPct,
        byMethod,
        feeTrend,
        filteredSortedPayments,
        filteredSortedInvoices,
        institution.name,
        user.name,
        user.role_label,
        currencySymbol,
        currencyCode,
    ]);

    // ----------------------------------------------------------------------
    // Quick actions — Export sits alongside the others
    // ----------------------------------------------------------------------
    const quickActions = useMemo<QuickActionItem[]>(
        () => [
            {
                id: "record_payment",
                label: "Record payment",
                icon: CreditCard,
                href: payments.create?.().url ?? payments.index().url,
            },
            {
                id: "issue_invoice",
                label: "Issue invoice",
                icon: FilePlus2,
                href: feeInvoices.generate?.().url ?? feeInvoices.index().url,
            },
            {
                id: "overdue",
                label: "Overdue invoices",
                icon: AlertCircle,
                href: feeInvoices.index({ query: { status: "overdue" } }).url,
            },
            {
                id: "export",
                label: "Export PDF",
                icon: Download,
                onClick: () => {
                    void exportFinancePdf();
                },
                disabled: !hasAnyExportData,
            },
        ],
        [exportFinancePdf, hasAnyExportData],
    );

    const handleQuickAction = useCallback(
        (action: QuickActionItem) => {
            if (action.disabled) return;
            if (typeof action.onClick === "function") {
                action.onClick();
                return;
            }
            if (action.href) nav(action.href);
        },
        [nav],
    );

    // ----------------------------------------------------------------------
    // Module-disabled early return — after hooks, before any render
    // ----------------------------------------------------------------------
    if (moduleDisabled || !finance) {
        return (
            <DashboardShell
                institution={institution}
                user={user}
                institution_folder={institution_folder}
                role={role}
                title="Finance"
            >
                <ModuleDisabled moduleName="Finance" />
            </DashboardShell>
        );
    }

    // ----------------------------------------------------------------------
    // Salutation
    // ----------------------------------------------------------------------
    const salutationSummary = (
        <>
            {formatMoney(finance.this_month, currencySymbol)} collected this
            month · {formatMoney(finance.collected, currencySymbol)} total
            collected · {formatMoney(finance.outstanding, currencySymbol)}{" "}
            outstanding across {breakdown.overdue_count} overdue{" "}
            {breakdown.overdue_count === 1 ? "invoice" : "invoices"}.
        </>
    );

    const salutationFooter = (
        <>
            <SalutationFooterItem>
                {formatMoney(finance.today_collections, currencySymbol)} today
            </SalutationFooterItem>
            <SalutationFooterItem separator>
                {formatMoney(finance.this_month, currencySymbol)} this month
            </SalutationFooterItem>
            <SalutationFooterItem separator>
                {collectionPct}% collection rate
            </SalutationFooterItem>
        </>
    );

    return (
        <DashboardShell
            institution={institution}
            user={user}
            institution_folder={institution_folder}
            role={role}
            title="Finance"
            subtitle="Revenue, collections & outstanding"
        >
            {/* Row 1: Salutation + Quick Actions */}
            <section className="space-y-4">
                <SalutationCard
                    userName={user.name}
                    institutionName={institution.name}
                    bannerUrl={institution.banner_url}
                    meta={[user.role_label]}
                    summary={salutationSummary}
                    footer={salutationFooter}
                />
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 items-stretch">
                    {quickActions.map((action) => {
                        const Icon = action.icon;
                        return (
                            <button
                                key={action.id}
                                type="button"
                                disabled={action.disabled}
                                onClick={() => handleQuickAction(action)}
                                className="flex h-full min-h-[44px] items-center justify-center gap-2 rounded-xl border border-border bg-card px-3.5 py-3 text-xs font-medium text-card-foreground transition-colors whitespace-nowrap hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:border-border disabled:hover:text-card-foreground"
                            >
                                <Icon className="w-3.5 h-3.5 shrink-0" />
                                <span className="truncate">{action.label}</span>
                            </button>
                        );
                    })}
                </div>
            </section>

            {/* Row 2: KPI Stat Cards */}
            {statCards.length > 0 && (
                <StatsCards data={statCards} cols={4} staggerDelay={0.06} />
            )}

            {/* Row 3: Trend | Outstanding buckets */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                <div className="lg:col-span-7 flex flex-col rounded-xl border border-border bg-card p-6">
                    <div className="mb-4 flex items-start justify-between gap-4">
                        <div className="min-w-0">
                            <h2 className="text-sm font-semibold text-foreground">
                                Fee collection trend
                            </h2>
                            <p className="mt-0.5 text-xs text-muted-foreground">
                                Collected vs invoiced over the last 6 months
                                {currencyCode ? ` (${currencyCode})` : ""}
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={() => nav(feeInvoices.index().url)}
                            className="shrink-0 text-xs font-medium whitespace-nowrap text-primary hover:underline"
                        >
                            Open ledger
                        </button>
                    </div>
                    <div className="flex flex-1 items-end">
                        <FeeCollectionAreaLineChart
                            data={feeTrend}
                            currencySymbol={currencySymbol}
                        />
                    </div>
                </div>

                <div className="lg:col-span-5 flex flex-col justify-between rounded-xl border border-border bg-card p-6">
                    <div>
                        <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                                <h2 className="text-sm font-semibold text-foreground">
                                    Outstanding buckets
                                </h2>
                                <p className="mt-0.5 text-xs text-muted-foreground">
                                    Proportional invoice status breakdown
                                </p>
                            </div>
                            <span className="shrink-0 font-mono text-sm font-semibold tabular-nums text-foreground">
                                {formatMoney(
                                    breakdown.total_outstanding,
                                    currencySymbol,
                                )}
                            </span>
                        </div>

                        {/* Combined proportional bar */}
                        <div className="mt-5 flex h-2.5 w-full overflow-hidden rounded-[4px] bg-muted">
                            {breakdown.total_outstanding > 0 &&
                                outstandingBuckets.map((bucket) => {
                                    const pct =
                                        (bucket.amount /
                                            breakdown.total_outstanding) *
                                        100;
                                    if (pct <= 0) return null;
                                    return (
                                        <div
                                            key={bucket.label}
                                            className={`h-full ${bucket.barClass}`}
                                            style={{ width: `${pct}%` }}
                                            title={`${bucket.label}: ${Math.round(pct)}%`}
                                        />
                                    );
                                })}
                        </div>

                        <div className="mt-6 space-y-4">
                            {outstandingBuckets.map((bucket) => {
                                const share =
                                    breakdown.total_outstanding > 0
                                        ? Math.round(
                                              (bucket.amount /
                                                  breakdown.total_outstanding) *
                                                  100,
                                          )
                                        : 0;
                                return (
                                    <div
                                        key={bucket.label}
                                        className="space-y-1.5"
                                    >
                                        <div className="flex items-center justify-between gap-3 text-xs leading-tight">
                                            <span className="flex min-w-0 items-center gap-2 font-medium text-foreground">
                                                <span
                                                    className={`h-2 w-2 shrink-0 rounded-[2px] ${bucket.barClass}`}
                                                    aria-hidden="true"
                                                />
                                                <span className="truncate">
                                                    {bucket.label}
                                                </span>
                                                <span className="shrink-0 font-normal text-muted-foreground">
                                                    · {bucket.count}
                                                </span>
                                            </span>
                                            <span className="shrink-0 font-mono tabular-nums text-foreground">
                                                {formatMoney(
                                                    bucket.amount,
                                                    currencySymbol,
                                                )}
                                                <span className="ml-1.5 text-muted-foreground">
                                                    {share}%
                                                </span>
                                            </span>
                                        </div>
                                        <div className="h-1.5 w-full overflow-hidden rounded-[3px] bg-muted">
                                            <div
                                                className={`h-full rounded-[3px] ${bucket.barClass}`}
                                                style={{ width: `${share}%` }}
                                            />
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    <div className="mt-6 flex items-center justify-between gap-3 border-t border-border pt-4 text-xs">
                        <span className="truncate font-mono tabular-nums text-muted-foreground">
                            Invoiced:{" "}
                            {formatMoney(finance.invoiced, currencySymbol)}
                        </span>
                        <button
                            type="button"
                            onClick={() =>
                                nav(
                                    feeInvoices.index({
                                        query: { status: "overdue" },
                                    }).url,
                                )
                            }
                            className="shrink-0 font-medium whitespace-nowrap text-primary hover:underline"
                        >
                            Review overdue
                        </button>
                    </div>
                </div>
            </section>

            {/* Row 4: Donut | Recent payments */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                <div className="lg:col-span-5 flex flex-col justify-between rounded-xl border border-border bg-card p-6">
                    <div className="mb-4">
                        <h2 className="text-sm font-semibold text-foreground">
                            Collections by method
                        </h2>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                            Share of confirmed receipts by channel
                        </p>
                    </div>
                    <div className="flex flex-1 items-center">
                        <PaymentMethodDonutChart
                            data={byMethod}
                            currencySymbol={currencySymbol}
                        />
                    </div>
                </div>

                <div className="flex flex-col overflow-hidden rounded-xl border border-border bg-card lg:col-span-7">
                    <div className="flex items-center justify-between gap-4 border-b border-border px-6 py-4">
                        <div className="min-w-0">
                            <h2 className="text-sm font-semibold text-foreground">
                                Recent payments
                            </h2>
                            <p className="mt-0.5 text-xs text-muted-foreground">
                                Latest confirmed fee receipts
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={() => nav(payments.index().url)}
                            className="shrink-0 text-xs font-medium whitespace-nowrap text-primary hover:underline"
                        >
                            View all
                        </button>
                    </div>

                    <DataTable<RecentPaymentProp, PaymentFilters>
                        className="flex-1 rounded-none border-0"
                        paginator={paymentPaginator}
                        filters={payFilters}
                        columns={paymentColumns}
                        routeAction={PAYMENTS_ROUTE}
                        rowKey={(pay) => pay.id}
                        density="compact"
                        verticalAlign="middle"
                        defaultSort="paid_at"
                        defaultDir="desc"
                        pageSizeOptions={[5, 10, 25]}
                        showSearch={false}
                        showFilters={
                            recentPayments.length > 0 &&
                            availableMethods.length > 1
                        }
                        emptyIcon={Banknote}
                        emptyTitle="No payments recorded yet."
                        emptyDescription="Confirmed receipts will appear here automatically."
                        toolbar={
                            availableMethods.length > 1 ? (
                                <Select
                                    value={payFilters.method || "all"}
                                    onValueChange={(value) =>
                                        setPayFilters((prev) => ({
                                            ...prev,
                                            method:
                                                value === "all" ? "" : value,
                                            page: 1,
                                        }))
                                    }
                                >
                                    <SelectTrigger className="h-8 w-[150px] border-border bg-background text-xs">
                                        <SelectValue placeholder="All methods" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem
                                            value="all"
                                            className="text-xs"
                                        >
                                            All methods
                                        </SelectItem>
                                        {availableMethods.map((m) => (
                                            <SelectItem
                                                key={m}
                                                value={m}
                                                className="text-xs"
                                            >
                                                {formatPaymentMethod(m)}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            ) : undefined
                        }
                        actions={(pay) => (
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8"
                                title="View receipt"
                                aria-label={`View receipt ${pay.receipt_number}`}
                                onClick={(e) => {
                                    e.stopPropagation();
                                    nav(
                                        payments.index({
                                            query: {
                                                search: pay.receipt_number,
                                            },
                                        }).url,
                                        { preserveState: true },
                                    );
                                }}
                            >
                                <Eye className="h-4 w-4" />
                            </Button>
                        )}
                        onRowClick={(pay) =>
                            nav(
                                payments.index({
                                    query: { search: pay.receipt_number },
                                }).url,
                                { preserveState: true },
                            )
                        }
                        onChange={(patch) =>
                            setPayFilters((prev) => ({
                                ...prev,
                                ...patch,
                                method:
                                    "method" in patch
                                        ? String(patch.method ?? "")
                                        : patch.sort === "paid_at" &&
                                            patch.dir === "desc"
                                          ? ""
                                          : prev.method,
                                page: Number(patch.page) || 1,
                            }))
                        }
                        onPageChange={(page) =>
                            setPayFilters((prev) => ({ ...prev, page }))
                        }
                    />
                </div>
            </section>

            {/* Row 5: Recent invoices */}
            <section className="overflow-hidden rounded-xl border border-border bg-card">
                <div className="flex items-center justify-between gap-4 border-b border-border px-6 py-4">
                    <div className="min-w-0">
                        <h2 className="text-sm font-semibold text-foreground">
                            Recent invoices
                        </h2>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                            Latest issued invoices & balances
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={() => nav(feeInvoices.index().url)}
                        className="shrink-0 text-xs font-medium whitespace-nowrap text-primary hover:underline"
                    >
                        View all
                    </button>
                </div>

                <DataTable<RecentInvoiceProp, InvoiceFilters>
                    className="rounded-none border-0"
                    paginator={invoicePaginator}
                    filters={invFilters}
                    columns={invoiceColumns}
                    routeAction={INVOICES_ROUTE}
                    rowKey={(inv) => inv.id}
                    density="compact"
                    verticalAlign="middle"
                    defaultSort="due_date"
                    defaultDir="asc"
                    pageSizeOptions={[5, 10, 25]}
                    showSearch={false}
                    showFilters={
                        recentInvoices.length > 0 &&
                        availableStatuses.length > 1
                    }
                    emptyIcon={Receipt}
                    emptyTitle="No invoices yet."
                    emptyDescription="Issued student invoices will appear here automatically."
                    toolbar={
                        availableStatuses.length > 1 ? (
                            <Select
                                value={invFilters.status || "all"}
                                onValueChange={(value) =>
                                    setInvFilters((prev) => ({
                                        ...prev,
                                        status: value === "all" ? "" : value,
                                        page: 1,
                                    }))
                                }
                            >
                                <SelectTrigger className="h-8 w-[160px] border-border bg-background text-xs">
                                    <SelectValue placeholder="All statuses" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all" className="text-xs">
                                        All statuses
                                    </SelectItem>
                                    {availableStatuses.map((st) => (
                                        <SelectItem
                                            key={st}
                                            value={st}
                                            className="text-xs"
                                        >
                                            {formatInvoiceStatus(st)}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        ) : undefined
                    }
                    actions={(inv) => (
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            title="View invoice"
                            aria-label={`View invoice ${inv.invoice_number}`}
                            onClick={(e) => {
                                e.stopPropagation();
                                nav(
                                    feeInvoices.index({
                                        query: {
                                            search: inv.invoice_number,
                                        },
                                    }).url,
                                    { preserveState: true },
                                );
                            }}
                        >
                            <Eye className="h-4 w-4" />
                        </Button>
                    )}
                    onRowClick={(inv) =>
                        nav(
                            feeInvoices.index({
                                query: { search: inv.invoice_number },
                            }).url,
                            { preserveState: true },
                        )
                    }
                    onChange={(patch) =>
                        setInvFilters((prev) => ({
                            ...prev,
                            ...patch,
                            status:
                                "status" in patch
                                    ? String(patch.status ?? "")
                                    : patch.sort === "due_date" &&
                                        patch.dir === "asc"
                                      ? ""
                                      : prev.status,
                            page: Number(patch.page) || 1,
                        }))
                    }
                    onPageChange={(page) =>
                        setInvFilters((prev) => ({ ...prev, page }))
                    }
                />
            </section>
        </DashboardShell>
    );
}

FinanceDashboard.layout = {
    breadcrumbs: [{ title: "Dashboard", href: "/dashboard" }],
};
