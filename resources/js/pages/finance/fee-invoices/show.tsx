// resources/js/Pages/tenant/finance/fee-invoices/show.tsx
import { Head, Link, router, usePage } from "@inertiajs/react";
import { useEffect, useMemo, useState } from "react";
import {
    ArrowLeft,
    Ban,
    CalendarDays,
    CheckCircle2,
    CircleDollarSign,
    CreditCard,
    FileText,
    Info,
    Layers,
    Pencil,
    PieChart,
    Printer,
    ReceiptText,
    Send,
    SlidersHorizontal,
    Trash2,
} from "lucide-react";
import { toast } from "sonner";

import { DataTable } from "@/components/data-table";
import type {
    DataTableColumn,
    DataTableFilters,
    LengthAwarePaginator,
    RouteAction,
} from "@/types/data-table";
import { PageHeader } from "@/components/page-header";
import { StatsCards } from "@/components/stats-card";
import { Button } from "@/components/ui/button";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";

import {
    index as invoicesIndex,
    issue as invoicesIssue,
    cancel as invoicesCancel,
    destroy as invoicesDestroy,
    pdf as invoicesPdf,
} from "@/routes/fee-invoices";
import { create as paymentsCreate } from "@/routes/payments";

import FeeInvoiceDialog from "@/components/modals/tenant/finance/fee-invoice-dialog";

import type {
    FeeInvoice,
    FeeInvoiceFormOptions,
    FeeInvoiceItem,
} from "@/types/finance";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

interface Props {
    invoice: FeeInvoice;
    options?: FeeInvoiceFormOptions;
    can: {
        update: boolean;
        delete: boolean;
        issue: boolean;
        cancel: boolean;
    };
}

type InvoiceTab = "items" | "summary" | "adjustments" | "details";
type ItemFilters = DataTableFilters & { category?: string };
type AdjustmentItem = NonNullable<FeeInvoice["adjustments"]>[number];

/* -------------------------------------------------------------------------- */
/* Constants & helpers                                                        */
/* -------------------------------------------------------------------------- */

const STATUS_META: Record<
    string,
    { label: string; dot: string; text: string }
> = {
    draft: {
        label: "Draft",
        dot: "bg-amber-500",
        text: "text-amber-700 dark:text-amber-400",
    },
    issued: {
        label: "Issued",
        dot: "bg-sky-600",
        text: "text-sky-700 dark:text-sky-400",
    },
    partially_paid: {
        label: "Partially Paid",
        dot: "bg-orange-500",
        text: "text-orange-700 dark:text-orange-400",
    },
    paid: {
        label: "Paid",
        dot: "bg-emerald-600",
        text: "text-emerald-700 dark:text-emerald-400",
    },
    cancelled: {
        label: "Cancelled",
        dot: "bg-muted-foreground/60",
        text: "text-muted-foreground",
    },
    overdue: {
        label: "Overdue",
        dot: "bg-rose-600",
        text: "text-rose-700 dark:text-rose-400",
    },
};

const CATEGORY_COLORS = [
    "#0F5C4D",
    "#2563EB",
    "#D97706",
    "#475569",
    "#0D9488",
    "#7C3AED",
];

function toNumber(value: number | string | null | undefined): number {
    if (value === null || value === undefined) return 0;
    const n = typeof value === "string" ? Number(value) : value;
    return Number.isFinite(n) ? n : 0;
}

function formatMoney(value: number | string | null | undefined): string {
    return toNumber(value).toLocaleString(undefined, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });
}

function formatDate(value: string | null | undefined): string {
    if (!value) return "—";
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return "—";
    return d.toLocaleDateString(undefined, {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });
}

function formatLabel(value: string | null | undefined): string {
    const clean = String(value ?? "")
        .replace(/[_-]+/g, " ")
        .trim();
    if (!clean) return "—";
    return clean.replace(/\b\w/g, (c) => c.toUpperCase());
}

/** Unboxed status dot indicator (zero-pill hairline convention) */
function StatusIndicator({ status }: { status: string }) {
    const key = String(status ?? "").toLowerCase();
    const meta = STATUS_META[key] ?? {
        label: formatLabel(status),
        dot: "bg-muted-foreground/60",
        text: "text-muted-foreground",
    };

    return (
        <span
            className={cn(
                "inline-flex items-center gap-1.5 text-xs font-medium",
                meta.text,
            )}
        >
            <span
                className={cn("h-1.5 w-1.5 rounded-full shrink-0", meta.dot)}
                aria-hidden="true"
            />
            {meta.label}
        </span>
    );
}

/**
 * Self-contained interactive SVG donut showing Paid vs Balance settlement.
 */
function SettlementDonutChart({
    total,
    paid,
    balance,
    currency,
}: {
    total: number;
    paid: number;
    balance: number;
    currency: string;
}) {
    const [hovered, setHovered] = useState<"paid" | "balance" | null>(null);

    const safePaid = Math.max(0, paid);
    const safeBalance = Math.max(0, balance);
    const base = Math.max(total, safePaid + safeBalance);
    const paidPct =
        base > 0 ? Math.min(100, Math.round((safePaid / base) * 100)) : 0;

    if (base <= 0) {
        return (
            <div className="flex flex-col items-center justify-center py-8 text-center">
                <div className="flex h-24 w-24 items-center justify-center rounded-full border-4 border-dashed border-border font-mono text-xs text-muted-foreground">
                    0%
                </div>
                <p className="mt-3 text-xs text-muted-foreground">
                    No billable amount on this invoice yet.
                </p>
            </div>
        );
    }

    const radius = 56;
    const strokeWidth = 17;
    const circumference = 2 * Math.PI * radius;
    const paidDash = (safePaid / base) * circumference;
    const balanceDash = (safeBalance / base) * circumference;

    return (
        <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative h-36 w-36 shrink-0">
                <svg
                    viewBox="0 0 152 152"
                    className="h-full w-full -rotate-90"
                    role="img"
                    aria-label="Invoice settlement progress"
                >
                    <circle
                        cx="76"
                        cy="76"
                        r={radius}
                        fill="none"
                        stroke="hsl(var(--muted))"
                        strokeWidth={strokeWidth}
                    />
                    {safePaid > 0 && (
                        <circle
                            cx="76"
                            cy="76"
                            r={radius}
                            fill="none"
                            stroke="#0F5C4D"
                            strokeWidth={
                                hovered === "paid"
                                    ? strokeWidth + 3
                                    : strokeWidth
                            }
                            strokeDasharray={`${Math.max(0, paidDash - 1.5)} ${circumference}`}
                            strokeDashoffset={0}
                            className="cursor-pointer transition-all duration-200"
                            opacity={hovered === "balance" ? 0.35 : 1}
                            onMouseEnter={() => setHovered("paid")}
                            onMouseLeave={() => setHovered(null)}
                        />
                    )}
                    {safeBalance > 0 && (
                        <circle
                            cx="76"
                            cy="76"
                            r={radius}
                            fill="none"
                            stroke="#DC2626"
                            strokeWidth={
                                hovered === "balance"
                                    ? strokeWidth + 3
                                    : strokeWidth
                            }
                            strokeDasharray={`${Math.max(0, balanceDash - 1.5)} ${circumference}`}
                            strokeDashoffset={-paidDash}
                            className="cursor-pointer transition-all duration-200"
                            opacity={hovered === "paid" ? 0.35 : 1}
                            onMouseEnter={() => setHovered("balance")}
                            onMouseLeave={() => setHovered(null)}
                        />
                    )}
                </svg>

                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-3 text-center">
                    <span className="font-mono text-xl font-semibold tabular-nums text-foreground">
                        {hovered === "balance"
                            ? `${100 - paidPct}%`
                            : `${paidPct}%`}
                    </span>
                    <span className="text-[11px] font-medium text-muted-foreground">
                        {hovered === "balance" ? "Remaining" : "Settled"}
                    </span>
                </div>
            </div>

            <ul className="w-full space-y-2.5 text-xs">
                <li
                    onMouseEnter={() => setHovered("paid")}
                    onMouseLeave={() => setHovered(null)}
                    className="flex cursor-pointer items-center justify-between gap-3 rounded-lg px-2.5 py-2 hover:bg-muted/50"
                >
                    <div className="flex items-center gap-2">
                        <span className="h-2.5 w-2.5 rounded-sm bg-[#0F5C4D]" />
                        <span className="font-medium text-foreground">
                            Amount paid
                        </span>
                    </div>
                    <span className="font-mono font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                        {currency} {formatMoney(safePaid)}
                    </span>
                </li>
                <li
                    onMouseEnter={() => setHovered("balance")}
                    onMouseLeave={() => setHovered(null)}
                    className="flex cursor-pointer items-center justify-between gap-3 rounded-lg px-2.5 py-2 hover:bg-muted/50"
                >
                    <div className="flex items-center gap-2">
                        <span className="h-2.5 w-2.5 rounded-sm bg-destructive" />
                        <span className="font-medium text-foreground">
                            Outstanding balance
                        </span>
                    </div>
                    <span
                        className={cn(
                            "font-mono font-semibold tabular-nums",
                            safeBalance > 0
                                ? "text-destructive"
                                : "text-emerald-700 dark:text-emerald-400",
                        )}
                    >
                        {currency} {formatMoney(safeBalance)}
                    </span>
                </li>
            </ul>
        </div>
    );
}

/**
 * Horizontal category breakdown aggregated strictly from invoice.items.
 */
function InvoiceCategoryBreakdown({
    items,
    currency,
}: {
    items: FeeInvoiceItem[];
    currency: string;
}) {
    const buckets = useMemo(() => {
        const map = new Map<
            string,
            { label: string; amount: number; count: number }
        >();
        for (const item of items) {
            const label = item.category?.name?.trim() || "Uncategorized";
            const amt = Math.max(0, toNumber(item.amount));
            const existing = map.get(label);
            if (existing) {
                existing.amount += amt;
                existing.count += 1;
            } else {
                map.set(label, { label, amount: amt, count: 1 });
            }
        }
        return Array.from(map.values()).sort(
            (a, b) => b.amount - a.amount || a.label.localeCompare(b.label),
        );
    }, [items]);

    const total = useMemo(
        () => buckets.reduce((sum, b) => sum + b.amount, 0),
        [buckets],
    );
    const maxAmount = useMemo(
        () => buckets.reduce((max, b) => Math.max(max, b.amount), 0),
        [buckets],
    );

    if (buckets.length === 0) return null;

    return (
        <div className="space-y-3">
            {buckets.map((bucket, idx) => {
                const barPct =
                    maxAmount > 0
                        ? Math.max(4, (bucket.amount / maxAmount) * 100)
                        : 0;
                const share =
                    total > 0
                        ? ((bucket.amount / total) * 100).toFixed(1)
                        : "0.0";
                return (
                    <div key={bucket.label} className="space-y-1.5">
                        <div className="flex items-center justify-between gap-3 text-xs">
                            <div className="flex items-center gap-2 min-w-0">
                                <span
                                    className="h-2.5 w-2.5 rounded-sm shrink-0"
                                    style={{
                                        backgroundColor:
                                            CATEGORY_COLORS[
                                                idx % CATEGORY_COLORS.length
                                            ],
                                    }}
                                />
                                <span className="truncate font-medium text-foreground">
                                    {bucket.label}
                                </span>
                                <span className="text-[11px] text-muted-foreground tabular-nums">
                                    ({bucket.count})
                                </span>
                            </div>
                            <div className="flex items-center gap-2.5 shrink-0 tabular-nums">
                                <span className="font-mono font-semibold text-foreground">
                                    {currency} {formatMoney(bucket.amount)}
                                </span>
                                <span className="w-11 text-right font-mono text-[11px] text-muted-foreground">
                                    {share}%
                                </span>
                            </div>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                            <div
                                className="h-full rounded-full transition-all duration-300"
                                style={{
                                    width: `${barPct}%`,
                                    backgroundColor:
                                        CATEGORY_COLORS[
                                            idx % CATEGORY_COLORS.length
                                        ],
                                }}
                            />
                        </div>
                    </div>
                );
            })}
        </div>
    );
}

/* -------------------------------------------------------------------------- */
/* Page                                                                       */
/* -------------------------------------------------------------------------- */

export default function FeeInvoiceShow({ invoice, options, can }: Props) {
    const { flash } = usePage<{
        flash?: {
            toast?: {
                type?: "success" | "error" | "warning" | "info";
                message?: string;
            } | null;
        } | null;
    }>().props;

    const [activeTab, setActiveTab] = useState<InvoiceTab>("items");

    const [editOpen, setEditOpen] = useState(false);

    const [issueOpen, setIssueOpen] = useState(false);
    const [issuing, setIssuing] = useState(false);

    const [cancelOpen, setCancelOpen] = useState(false);
    const [cancelling, setCancelling] = useState(false);

    const [deleteOpen, setDeleteOpen] = useState(false);
    const [deleting, setDeleting] = useState(false);

    useEffect(() => {
        const n = flash?.toast;
        if (!n?.message) return;
        switch (n.type) {
            case "success":
                toast.success(n.message);
                break;
            case "warning":
                toast.warning(n.message);
                break;
            case "info":
                toast.info(n.message);
                break;
            default:
                toast.error(n.message);
        }
    }, [flash?.toast]);

    const items: FeeInvoiceItem[] = useMemo(
        () => invoice.items ?? [],
        [invoice.items],
    );
    const adjustments: AdjustmentItem[] = useMemo(
        () => invoice.adjustments ?? [],
        [invoice.adjustments],
    );

    const totalAmount = toNumber(invoice.total);
    const paidAmount = toNumber(invoice.amount_paid);
    const balance = toNumber(invoice.balance);
    const discountAmount = toNumber(invoice.discount);
    const taxAmount = toNumber(invoice.tax);
    const isPaid = invoice.status === "paid" || balance <= 0;
    const isCancelled = invoice.status === "cancelled";
    const isDraft = invoice.status === "draft";

    const paidPct =
        totalAmount > 0
            ? Math.min(100, Math.round((paidAmount / totalAmount) * 100))
            : 0;

    /* ---------- Rollups ---------- */

    const itemsDiscountTotal = useMemo(
        () => items.reduce((sum, i) => sum + toNumber(i.discount), 0),
        [items],
    );
    const itemsSubtotal = useMemo(
        () => items.reduce((sum, i) => sum + toNumber(i.amount), 0),
        [items],
    );
    const adjustmentsTotal = useMemo(
        () => adjustments.reduce((sum, a) => sum + toNumber(a.amount), 0),
        [adjustments],
    );

    const availableCategories = useMemo(() => {
        const set = new Set<string>();
        for (const item of items) {
            if (item.category?.name) set.add(item.category.name);
        }
        return Array.from(set).sort((a, b) => a.localeCompare(b));
    }, [items]);

    /* ---------- KPI cards ---------- */

    const stats = useMemo(
        () => [
            {
                id: "total",
                title: "Total",
                icon: CircleDollarSign,
                value: `${invoice.currency} ${formatMoney(totalAmount)}`,
                hint: `${items.length} item${items.length === 1 ? "" : "s"}`,
                accent: true,
            },
            {
                id: "paid",
                title: "Paid",
                icon: CheckCircle2,
                value: `${invoice.currency} ${formatMoney(paidAmount)}`,
                hint:
                    discountAmount > 0
                        ? `${paidPct}% settled · Discount ${formatMoney(discountAmount)}`
                        : `${paidPct}% settled`,
                tone:
                    paidAmount > 0 && balance <= 0
                        ? ("success" as const)
                        : undefined,
            },
            {
                id: "balance",
                title: "Balance",
                icon: ReceiptText,
                value: `${invoice.currency} ${formatMoney(balance)}`,
                hint:
                    invoice.is_overdue && !isPaid && !isCancelled
                        ? "Overdue"
                        : balance <= 0
                          ? "Fully paid"
                          : "Outstanding",
                tone:
                    invoice.is_overdue && !isPaid && !isCancelled
                        ? ("danger" as const)
                        : balance <= 0
                          ? ("success" as const)
                          : undefined,
            },
            {
                id: "due",
                title: "Due date",
                icon: CalendarDays,
                value: formatDate(invoice.due_date),
                hint: `Issued ${formatDate(invoice.invoice_date)}`,
            },
        ],
        [
            invoice.currency,
            invoice.due_date,
            invoice.invoice_date,
            invoice.is_overdue,
            totalAmount,
            paidAmount,
            balance,
            discountAmount,
            paidPct,
            items.length,
            isPaid,
            isCancelled,
        ],
    );

    /* ---------- Items DataTable state (no search box) ---------- */

    const [itemFilters, setItemFilters] = useState<ItemFilters>({
        search: "",
        sort: "",
        dir: "asc",
        per_page: 10,
        page: 1,
        category: "",
    });

    const filteredItems = useMemo(() => {
        const cat = itemFilters.category || "";
        const list = items.filter((item) =>
            !cat ? true : (item.category?.name ?? "Uncategorized") === cat,
        );
        const field = itemFilters.sort || "";
        if (!field) return list;

        const dir = itemFilters.dir === "desc" ? -1 : 1;
        return [...list].sort((a, b) => {
            if (field === "quantity")
                return (toNumber(a.quantity) - toNumber(b.quantity)) * dir;
            if (field === "unit_price") {
                return (toNumber(a.unit_price) - toNumber(b.unit_price)) * dir;
            }
            if (field === "discount")
                return (toNumber(a.discount) - toNumber(b.discount)) * dir;
            if (field === "amount")
                return (toNumber(a.amount) - toNumber(b.amount)) * dir;
            if (field === "category") {
                return (
                    (a.category?.name ?? "").localeCompare(
                        b.category?.name ?? "",
                    ) * dir
                );
            }
            return (
                (a.description ?? "").localeCompare(b.description ?? "") * dir
            );
        });
    }, [items, itemFilters]);

    const itemPerPage = Math.max(Number(itemFilters.per_page) || 10, 1);
    const itemLastPage = Math.max(
        1,
        Math.ceil(filteredItems.length / itemPerPage),
    );
    const itemSafePage = Math.min(
        Math.max(1, Number(itemFilters.page) || 1),
        itemLastPage,
    );
    const itemStart = (itemSafePage - 1) * itemPerPage;
    const visibleItems = filteredItems.slice(
        itemStart,
        itemStart + itemPerPage,
    );

    const itemIndexMap = useMemo(() => {
        const map = new Map<number, number>();
        visibleItems.forEach((item, idx) => {
            map.set(item.id, itemStart + idx + 1);
        });
        return map;
    }, [visibleItems, itemStart]);

    const itemsPaginator: LengthAwarePaginator<FeeInvoiceItem> = useMemo(
        () => ({
            data: visibleItems,
            current_page: itemSafePage,
            last_page: itemLastPage,
            per_page: itemPerPage,
            total: filteredItems.length,
            from: filteredItems.length === 0 ? null : itemStart + 1,
            to:
                filteredItems.length === 0
                    ? null
                    : itemStart + visibleItems.length,
            links: [],
        }),
        [
            visibleItems,
            itemSafePage,
            itemLastPage,
            itemPerPage,
            filteredItems.length,
            itemStart,
        ],
    );

    /* ---------- Adjustments DataTable state (no search box) ---------- */

    const [adjFilters, setAdjFilters] = useState<DataTableFilters>({
        search: "",
        sort: "",
        dir: "asc",
        per_page: 10,
        page: 1,
    });

    const sortedAdjustments = useMemo(() => {
        const field = adjFilters.sort || "";
        if (!field) return adjustments;
        const dir = adjFilters.dir === "desc" ? -1 : 1;
        return [...adjustments].sort((a, b) => {
            if (field === "amount")
                return (toNumber(a.amount) - toNumber(b.amount)) * dir;
            if (field === "approver") {
                return (
                    (a.approver?.name ?? "").localeCompare(
                        b.approver?.name ?? "",
                    ) * dir
                );
            }
            if (field === "description") {
                return (
                    (a.description ?? "").localeCompare(b.description ?? "") *
                    dir
                );
            }
            return (
                String(a.adjustment_type ?? "").localeCompare(
                    String(b.adjustment_type ?? ""),
                ) * dir
            );
        });
    }, [adjustments, adjFilters]);

    const adjPerPage = Math.max(Number(adjFilters.per_page) || 10, 1);
    const adjLastPage = Math.max(
        1,
        Math.ceil(sortedAdjustments.length / adjPerPage),
    );
    const adjSafePage = Math.min(
        Math.max(1, Number(adjFilters.page) || 1),
        adjLastPage,
    );
    const adjStart = (adjSafePage - 1) * adjPerPage;
    const visibleAdjustments = sortedAdjustments.slice(
        adjStart,
        adjStart + adjPerPage,
    );

    const adjustmentsPaginator: LengthAwarePaginator<AdjustmentItem> = useMemo(
        () => ({
            data: visibleAdjustments,
            current_page: adjSafePage,
            last_page: adjLastPage,
            per_page: adjPerPage,
            total: sortedAdjustments.length,
            from: sortedAdjustments.length === 0 ? null : adjStart + 1,
            to:
                sortedAdjustments.length === 0
                    ? null
                    : adjStart + visibleAdjustments.length,
            links: [],
        }),
        [
            visibleAdjustments,
            adjSafePage,
            adjLastPage,
            adjPerPage,
            sortedAdjustments.length,
            adjStart,
        ],
    );

    const routeAction: RouteAction = useMemo(
        () => ({
            url: () =>
                typeof window !== "undefined"
                    ? `${window.location.pathname}${window.location.search}`
                    : "",
        }),
        [],
    );

    /* ---------- Columns ---------- */

    const itemColumns: DataTableColumn<FeeInvoiceItem>[] = useMemo(
        () => [
            {
                key: "index",
                label: "#",
                sortable: false,
                align: "center",
                width: "48px",
                className:
                    "font-mono text-xs text-muted-foreground tabular-nums",
                cell: (item) => itemIndexMap.get(item.id) ?? "—",
            },
            {
                key: "description",
                label: "Description",
                sortable: true,
                sortKey: "description",
                minWidth: "200px",
                className: "font-medium text-foreground",
                cell: (item) => item.description,
            },
            {
                key: "category",
                label: "Category",
                sortable: true,
                sortKey: "category",
                className: "text-xs text-muted-foreground whitespace-nowrap",
                cell: (item) => item.category?.name ?? "—",
            },
            {
                key: "quantity",
                label: "Qty",
                sortable: true,
                sortKey: "quantity",
                align: "right",
                className:
                    "font-mono text-xs tabular-nums text-muted-foreground whitespace-nowrap",
                cell: (item) => formatMoney(item.quantity),
            },
            {
                key: "unit_price",
                label: "Unit price",
                sortable: true,
                sortKey: "unit_price",
                align: "right",
                className:
                    "font-mono text-xs tabular-nums text-muted-foreground whitespace-nowrap",
                cell: (item) => formatMoney(item.unit_price),
            },
            {
                key: "discount",
                label: "Discount",
                sortable: true,
                sortKey: "discount",
                align: "right",
                className:
                    "font-mono text-xs tabular-nums text-muted-foreground whitespace-nowrap",
                cell: (item) =>
                    toNumber(item.discount) > 0
                        ? `-${formatMoney(item.discount)}`
                        : "—",
            },
            {
                key: "amount",
                label: `Amount (${invoice.currency})`,
                sortable: true,
                sortKey: "amount",
                align: "right",
                className:
                    "font-mono text-xs font-semibold tabular-nums text-foreground whitespace-nowrap",
                cell: (item) => formatMoney(item.amount),
            },
        ],
        [itemIndexMap, invoice.currency],
    );

    const adjustmentColumns: DataTableColumn<AdjustmentItem>[] = useMemo(
        () => [
            {
                key: "adjustment_type",
                label: "Type",
                sortable: true,
                sortKey: "adjustment_type",
                className:
                    "font-medium text-foreground capitalize whitespace-nowrap",
                cell: (a) => formatLabel(a.adjustment_type),
            },
            {
                key: "description",
                label: "Description",
                sortable: true,
                sortKey: "description",
                minWidth: "200px",
                className: "text-xs text-muted-foreground",
                cell: (a) => a.description ?? "—",
            },
            {
                key: "approver",
                label: "Approved by",
                sortable: true,
                sortKey: "approver",
                className: "text-xs text-muted-foreground whitespace-nowrap",
                cell: (a) => a.approver?.name ?? "—",
            },
            {
                key: "amount",
                label: `Amount (${invoice.currency})`,
                sortable: true,
                sortKey: "amount",
                align: "right",
                className:
                    "font-mono text-xs font-semibold tabular-nums text-destructive whitespace-nowrap",
                cell: (a) => `-${formatMoney(a.amount)}`,
            },
        ],
        [invoice.currency],
    );

    /* ---------- Handlers ---------- */

    const openRecordPayment = () => {
        const query: Record<string, string | number> = {
            student_id: invoice.student_id,
        };
        if (balance > 0) query.amount = balance;
        router.get(paymentsCreate({ query }).url);
    };

    const openPrintPdf = () => {
        window.open(invoicesPdf.url(invoice.id), "_blank");
    };

    const confirmIssue = () => {
        if (issuing) return;
        setIssuing(true);
        router.post(
            invoicesIssue.url(invoice.id),
            {},
            {
                preserveScroll: true,
                onSuccess: () => setIssueOpen(false),
                onFinish: () => setIssuing(false),
            },
        );
    };

    const confirmCancel = () => {
        if (cancelling) return;
        setCancelling(true);
        router.post(
            invoicesCancel.url(invoice.id),
            {},
            {
                preserveScroll: true,
                onSuccess: () => setCancelOpen(false),
                onFinish: () => setCancelling(false),
            },
        );
    };

    const confirmDelete = () => {
        if (deleting) return;
        setDeleting(true);
        router.delete(invoicesDestroy.url(invoice.id), {
            preserveScroll: true,
            onSuccess: () => setDeleteOpen(false),
            onFinish: () => setDeleting(false),
        });
    };

    const tabs: Array<{
        id: InvoiceTab;
        label: string;
        count?: number;
        icon: typeof FileText;
    }> = [
        { id: "items", label: "Items", count: items.length, icon: Layers },
        { id: "summary", label: "Summary & Breakdown", icon: PieChart },
        {
            id: "adjustments",
            label: "Adjustments",
            count: adjustments.length,
            icon: SlidersHorizontal,
        },
        { id: "details", label: "Details & Notes", icon: Info },
    ];

    return (
        <>
            <Head title={invoice.invoice_number} />

            <div className="mx-auto w-full max-w-6xl space-y-5 p-4 md:p-6">
                <PageHeader
                    title={invoice.invoice_number}
                    icon={
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                            <FileText className="h-5 w-5" />
                        </div>
                    }
                    meta={
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted-foreground">
                            <span>
                                {invoice.student?.full_name ??
                                    invoice.student?.admission_number ??
                                    "—"}
                            </span>
                            <span aria-hidden="true">·</span>
                            <StatusIndicator status={invoice.status} />
                            {invoice.is_overdue && !isPaid && !isCancelled && (
                                <>
                                    <span aria-hidden="true">·</span>
                                    <StatusIndicator status="overdue" />
                                </>
                            )}
                            {invoice.academic_year?.name && (
                                <>
                                    <span aria-hidden="true">·</span>
                                    <span>{invoice.academic_year.name}</span>
                                </>
                            )}
                        </div>
                    }
                    actions={
                        <div className="flex flex-wrap items-center gap-2">
                            <Button variant="outline" size="sm" asChild>
                                <Link href={invoicesIndex().url}>
                                    <ArrowLeft className="mr-1.5 h-4 w-4" />
                                    Back
                                </Link>
                            </Button>

                            <Button
                                variant="outline"
                                size="sm"
                                onClick={openPrintPdf}
                            >
                                <Printer className="mr-1.5 h-3.5 w-3.5" />
                                PDF
                            </Button>

                            {!isPaid && !isCancelled && balance > 0 && (
                                <Button size="sm" onClick={openRecordPayment}>
                                    <CreditCard className="mr-1.5 h-3.5 w-3.5" />
                                    Record Payment
                                </Button>
                            )}

                            {can.issue && isDraft && (
                                <Button
                                    variant="outline"
                                    size="sm"
                                    className="text-sky-600 hover:bg-sky-500/10 hover:text-sky-600"
                                    onClick={() => setIssueOpen(true)}
                                >
                                    <Send className="mr-1.5 h-3.5 w-3.5" />
                                    Issue
                                </Button>
                            )}

                            {can.update && isDraft && (
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setEditOpen(true)}
                                >
                                    <Pencil className="mr-1.5 h-3.5 w-3.5" />
                                    Edit
                                </Button>
                            )}

                            {can.cancel && !isCancelled && !isPaid && (
                                <Button
                                    variant="outline"
                                    size="sm"
                                    className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                                    onClick={() => setCancelOpen(true)}
                                >
                                    <Ban className="mr-1.5 h-3.5 w-3.5" />
                                    Cancel
                                </Button>
                            )}

                            {can.delete && isDraft && (
                                <Button
                                    variant="outline"
                                    size="sm"
                                    className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                                    onClick={() => setDeleteOpen(true)}
                                >
                                    <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                                    Delete
                                </Button>
                            )}
                        </div>
                    }
                />

                {/* Row 1: 4 KPI Cards */}
                <StatsCards data={stats} cols={4} />

                {/* Row 2: Tab Bar + Single-Surface Tab Panel */}
                <div className="space-y-4">
                    <div
                        className="flex flex-wrap items-center gap-1 rounded-xl border border-border bg-muted/40 p-1"
                        role="tablist"
                        aria-label="Invoice sections"
                    >
                        {tabs.map((tab) => {
                            const Icon = tab.icon;
                            const isActive = activeTab === tab.id;
                            return (
                                <button
                                    key={tab.id}
                                    type="button"
                                    role="tab"
                                    id={`invoice-tab-${tab.id}`}
                                    aria-selected={isActive}
                                    aria-controls={`invoice-panel-${tab.id}`}
                                    onClick={() => setActiveTab(tab.id)}
                                    className={cn(
                                        "inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-medium whitespace-nowrap transition-colors",
                                        isActive
                                            ? "border border-border/80 bg-card text-foreground shadow-xs"
                                            : "text-muted-foreground hover:text-foreground",
                                    )}
                                >
                                    <Icon
                                        className="h-3.5 w-3.5 shrink-0"
                                        aria-hidden="true"
                                    />
                                    <span>{tab.label}</span>
                                    {tab.count !== undefined && (
                                        <span
                                            className={cn(
                                                "font-mono text-[11px] tabular-nums",
                                                isActive
                                                    ? "text-primary font-semibold"
                                                    : "text-muted-foreground/80",
                                            )}
                                        >
                                            {tab.count}
                                        </span>
                                    )}
                                </button>
                            );
                        })}
                    </div>

                    {/* Tab Panel: Items */}
                    {activeTab === "items" && (
                        <section
                            id="invoice-panel-items"
                            role="tabpanel"
                            aria-labelledby="invoice-tab-items"
                            className="overflow-hidden rounded-xl border border-border bg-card"
                        >
                            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-6 py-4">
                                <div>
                                    <h2 className="text-sm font-semibold text-foreground">
                                        Invoice line items
                                    </h2>
                                    <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                                        {filteredItems.length === items.length
                                            ? `${items.length} item${items.length === 1 ? "" : "s"} billed`
                                            : `Showing ${filteredItems.length} of ${items.length} items`}
                                    </p>
                                </div>

                                {can.update && isDraft && (
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => setEditOpen(true)}
                                    >
                                        <Pencil className="mr-1.5 h-3.5 w-3.5" />
                                        Edit items
                                    </Button>
                                )}
                            </div>

                            <DataTable<FeeInvoiceItem, ItemFilters>
                                className="rounded-none border-0"
                                paginator={itemsPaginator}
                                filters={itemFilters}
                                columns={itemColumns}
                                routeAction={routeAction}
                                rowKey={(item) => item.id}
                                density="compact"
                                verticalAlign="middle"
                                defaultSort=""
                                defaultDir="asc"
                                pageSizeOptions={[10, 25, 50]}
                                showSearch={false}
                                showFilters={
                                    items.length > 0 &&
                                    availableCategories.length > 1
                                }
                                showDensityToggle={false}
                                emptyIcon={Layers}
                                emptyTitle="No items yet"
                                emptyDescription="This invoice has no line items recorded yet."
                                toolbar={
                                    availableCategories.length > 1 ? (
                                        <Select
                                            value={
                                                itemFilters.category || "all"
                                            }
                                            onValueChange={(value) =>
                                                setItemFilters((prev) => ({
                                                    ...prev,
                                                    category:
                                                        value === "all"
                                                            ? ""
                                                            : value,
                                                    page: 1,
                                                }))
                                            }
                                        >
                                            <SelectTrigger className="h-9 w-[170px] border-border bg-background text-xs">
                                                <SelectValue placeholder="All categories" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem
                                                    value="all"
                                                    className="text-xs"
                                                >
                                                    All categories
                                                </SelectItem>
                                                {availableCategories.map(
                                                    (cat) => (
                                                        <SelectItem
                                                            key={cat}
                                                            value={cat}
                                                            className="text-xs"
                                                        >
                                                            {cat}
                                                        </SelectItem>
                                                    ),
                                                )}
                                            </SelectContent>
                                        </Select>
                                    ) : undefined
                                }
                                onChange={(patch) =>
                                    setItemFilters((prev) => ({
                                        ...prev,
                                        ...patch,
                                        category:
                                            "category" in patch
                                                ? String(patch.category ?? "")
                                                : patch.sort === "" &&
                                                    patch.dir === "asc"
                                                  ? ""
                                                  : prev.category,
                                        page: Number(patch.page) || 1,
                                    }))
                                }
                                onPageChange={(page) =>
                                    setItemFilters((prev) => ({
                                        ...prev,
                                        page,
                                    }))
                                }
                            />

                            {items.length > 0 && (
                                <div className="flex flex-col gap-2 border-t border-border bg-muted/40 px-6 py-3.5 text-xs sm:flex-row sm:items-center sm:justify-between">
                                    <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-muted-foreground tabular-nums">
                                        {itemsDiscountTotal > 0 && (
                                            <span>
                                                Item discounts:{" "}
                                                <span className="font-mono font-medium text-destructive">
                                                    -{invoice.currency}{" "}
                                                    {formatMoney(
                                                        itemsDiscountTotal,
                                                    )}
                                                </span>
                                            </span>
                                        )}
                                        <span>
                                            Items subtotal:{" "}
                                            <span className="font-mono font-medium text-foreground">
                                                {invoice.currency}{" "}
                                                {formatMoney(itemsSubtotal)}
                                            </span>
                                        </span>
                                    </div>
                                    <div className="flex items-baseline gap-2 sm:text-right">
                                        <span className="font-medium text-muted-foreground">
                                            Invoice total
                                        </span>
                                        <span className="font-mono text-sm font-semibold tabular-nums text-foreground">
                                            {invoice.currency}{" "}
                                            {formatMoney(totalAmount)}
                                        </span>
                                    </div>
                                </div>
                            )}
                        </section>
                    )}

                    {/* Tab Panel: Summary & Breakdown */}
                    {activeTab === "summary" && (
                        <section
                            id="invoice-panel-summary"
                            role="tabpanel"
                            aria-labelledby="invoice-tab-summary"
                            className="space-y-5"
                        >
                            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 items-stretch">
                                <div className="rounded-xl border border-border bg-card p-6 lg:col-span-6 flex flex-col justify-between gap-5">
                                    <div>
                                        <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                                            <PieChart className="h-4 w-4 text-primary" />
                                            Settlement progress
                                        </h2>
                                        <p className="mt-0.5 text-xs text-muted-foreground">
                                            Amount paid relative to the invoice
                                            total
                                        </p>
                                    </div>
                                    <SettlementDonutChart
                                        total={totalAmount}
                                        paid={paidAmount}
                                        balance={balance}
                                        currency={invoice.currency}
                                    />
                                </div>

                                <div className="rounded-xl border border-border bg-card p-6 lg:col-span-6 flex flex-col justify-between gap-4">
                                    <div>
                                        <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                                            <ReceiptText className="h-4 w-4 text-primary" />
                                            Balance summary
                                        </h2>
                                        <p className="mt-0.5 text-xs text-muted-foreground">
                                            Full financial breakdown for{" "}
                                            {invoice.invoice_number}
                                        </p>
                                    </div>

                                    <div className="space-y-2 text-sm">
                                        <div className="flex items-center justify-between">
                                            <span className="text-muted-foreground">
                                                Subtotal
                                            </span>
                                            <span className="font-mono text-xs tabular-nums text-foreground">
                                                {invoice.currency}{" "}
                                                {formatMoney(invoice.subtotal)}
                                            </span>
                                        </div>
                                        {discountAmount > 0 && (
                                            <div className="flex items-center justify-between">
                                                <span className="text-muted-foreground">
                                                    Discount
                                                </span>
                                                <span className="font-mono text-xs tabular-nums text-destructive">
                                                    -{invoice.currency}{" "}
                                                    {formatMoney(
                                                        discountAmount,
                                                    )}
                                                </span>
                                            </div>
                                        )}
                                        {adjustmentsTotal > 0 && (
                                            <div className="flex items-center justify-between">
                                                <span className="text-muted-foreground">
                                                    Adjustments (
                                                    {adjustments.length})
                                                </span>
                                                <span className="font-mono text-xs tabular-nums text-destructive">
                                                    -{invoice.currency}{" "}
                                                    {formatMoney(
                                                        adjustmentsTotal,
                                                    )}
                                                </span>
                                            </div>
                                        )}
                                        {taxAmount > 0 && (
                                            <div className="flex items-center justify-between">
                                                <span className="text-muted-foreground">
                                                    Tax
                                                </span>
                                                <span className="font-mono text-xs tabular-nums text-foreground">
                                                    +{invoice.currency}{" "}
                                                    {formatMoney(taxAmount)}
                                                </span>
                                            </div>
                                        )}
                                        <div className="flex items-center justify-between border-t border-border pt-2 font-medium">
                                            <span>Total</span>
                                            <span className="font-mono text-sm tabular-nums">
                                                {invoice.currency}{" "}
                                                {formatMoney(totalAmount)}
                                            </span>
                                        </div>
                                        <div className="flex items-center justify-between text-muted-foreground">
                                            <span>Paid</span>
                                            <span className="font-mono text-xs tabular-nums text-emerald-700 dark:text-emerald-400">
                                                -{invoice.currency}{" "}
                                                {formatMoney(paidAmount)}
                                            </span>
                                        </div>
                                        <div className="flex items-center justify-between border-t border-border pt-2.5 text-base font-semibold">
                                            <span>Balance</span>
                                            <span
                                                className={cn(
                                                    "font-mono tabular-nums",
                                                    balance <= 0
                                                        ? "text-emerald-700 dark:text-emerald-400"
                                                        : invoice.is_overdue
                                                          ? "text-destructive"
                                                          : "text-foreground",
                                                )}
                                            >
                                                {invoice.currency}{" "}
                                                {formatMoney(balance)}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {items.length > 0 && (
                                <div className="rounded-xl border border-border bg-card p-6 space-y-4">
                                    <div className="flex items-center justify-between gap-3">
                                        <div>
                                            <h3 className="text-sm font-semibold text-foreground">
                                                Charges by category
                                            </h3>
                                            <p className="mt-0.5 text-xs text-muted-foreground">
                                                Distribution of line-item
                                                amounts across fee categories
                                            </p>
                                        </div>
                                        <span className="font-mono text-xs text-muted-foreground tabular-nums">
                                            {availableCategories.length || 1}{" "}
                                            {(availableCategories.length ||
                                                1) === 1
                                                ? "category"
                                                : "categories"}
                                        </span>
                                    </div>
                                    <InvoiceCategoryBreakdown
                                        items={items}
                                        currency={invoice.currency}
                                    />
                                </div>
                            )}
                        </section>
                    )}

                    {/* Tab Panel: Adjustments */}
                    {activeTab === "adjustments" && (
                        <section
                            id="invoice-panel-adjustments"
                            role="tabpanel"
                            aria-labelledby="invoice-tab-adjustments"
                            className="overflow-hidden rounded-xl border border-border bg-card"
                        >
                            <div className="flex items-center justify-between gap-3 border-b border-border px-6 py-4">
                                <div>
                                    <h2 className="text-sm font-semibold text-foreground">
                                        Adjustments & waivers
                                    </h2>
                                    <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                                        {adjustments.length}{" "}
                                        {adjustments.length === 1
                                            ? "adjustment"
                                            : "adjustments"}{" "}
                                        applied
                                    </p>
                                </div>
                                {adjustments.length > 0 && (
                                    <span className="font-mono text-xs font-semibold tabular-nums text-destructive">
                                        -{invoice.currency}{" "}
                                        {formatMoney(adjustmentsTotal)}
                                    </span>
                                )}
                            </div>

                            <DataTable<AdjustmentItem, DataTableFilters>
                                className="rounded-none border-0"
                                paginator={adjustmentsPaginator}
                                filters={adjFilters}
                                columns={adjustmentColumns}
                                routeAction={routeAction}
                                rowKey={(a) => a.id}
                                density="compact"
                                verticalAlign="middle"
                                defaultSort=""
                                defaultDir="asc"
                                pageSizeOptions={[10, 25]}
                                showSearch={false}
                                showFilters={false}
                                showDensityToggle={false}
                                emptyIcon={SlidersHorizontal}
                                emptyTitle="No adjustments recorded"
                                emptyDescription="Discounts, waivers, and credit adjustments applied to this invoice will appear here."
                                onChange={(patch) =>
                                    setAdjFilters((prev) => ({
                                        ...prev,
                                        ...patch,
                                        page: Number(patch.page) || 1,
                                    }))
                                }
                                onPageChange={(page) =>
                                    setAdjFilters((prev) => ({ ...prev, page }))
                                }
                            />
                        </section>
                    )}

                    {/* Tab Panel: Details & Notes */}
                    {activeTab === "details" && (
                        <section
                            id="invoice-panel-details"
                            role="tabpanel"
                            aria-labelledby="invoice-tab-details"
                            className="space-y-5"
                        >
                            <div className="rounded-xl border border-border bg-card p-6 space-y-4">
                                <div>
                                    <h2 className="text-sm font-semibold text-foreground">
                                        Invoice context
                                    </h2>
                                    <p className="mt-0.5 text-xs text-muted-foreground">
                                        Student, billing period, and lifecycle
                                        metadata
                                    </p>
                                </div>

                                <dl className="grid grid-cols-1 gap-x-6 gap-y-4 border-t border-border pt-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
                                    <div>
                                        <dt className="text-xs font-medium text-muted-foreground">
                                            Student
                                        </dt>
                                        <dd className="mt-1 font-medium text-foreground">
                                            {invoice.student?.full_name ??
                                                invoice.student
                                                    ?.admission_number ??
                                                "—"}
                                        </dd>
                                        {invoice.student?.admission_number &&
                                            invoice.student?.full_name && (
                                                <dd className="mt-0.5 font-mono text-xs text-muted-foreground">
                                                    {
                                                        invoice.student
                                                            .admission_number
                                                    }
                                                </dd>
                                            )}
                                    </div>

                                    <div>
                                        <dt className="text-xs font-medium text-muted-foreground">
                                            Academic Year
                                        </dt>
                                        <dd className="mt-1 font-medium text-foreground">
                                            {invoice.academic_year?.name ?? "—"}
                                        </dd>
                                        {invoice.academic_period && (
                                            <dd className="mt-0.5 text-xs text-muted-foreground">
                                                {invoice.academic_period.name}
                                            </dd>
                                        )}
                                    </div>

                                    <div>
                                        <dt className="text-xs font-medium text-muted-foreground">
                                            Status
                                        </dt>
                                        <dd className="mt-1 flex flex-wrap items-center gap-2">
                                            <StatusIndicator
                                                status={invoice.status}
                                            />
                                            {invoice.is_overdue &&
                                                !isPaid &&
                                                !isCancelled && (
                                                    <StatusIndicator status="overdue" />
                                                )}
                                        </dd>
                                    </div>

                                    <div>
                                        <dt className="text-xs font-medium text-muted-foreground">
                                            Invoice Date
                                        </dt>
                                        <dd className="mt-1 font-mono text-xs text-foreground tabular-nums">
                                            {formatDate(invoice.invoice_date)}
                                        </dd>
                                    </div>

                                    <div>
                                        <dt className="text-xs font-medium text-muted-foreground">
                                            Due Date
                                        </dt>
                                        <dd className="mt-1 font-mono text-xs text-foreground tabular-nums">
                                            {formatDate(invoice.due_date)}
                                        </dd>
                                    </div>

                                    <div>
                                        <dt className="text-xs font-medium text-muted-foreground">
                                            Currency
                                        </dt>
                                        <dd className="mt-1 font-mono text-xs font-medium text-foreground">
                                            {invoice.currency}
                                        </dd>
                                    </div>
                                </dl>
                            </div>

                            <div className="rounded-xl border border-border bg-card p-6 space-y-2">
                                <h3 className="text-sm font-semibold text-foreground">
                                    Notes
                                </h3>
                                <p className="text-sm leading-relaxed text-muted-foreground">
                                    {invoice.notes?.trim()
                                        ? invoice.notes
                                        : "No notes have been added to this invoice."}
                                </p>
                            </div>
                        </section>
                    )}
                </div>
            </div>

            {/* Edit dialog */}
            <FeeInvoiceDialog
                open={editOpen}
                onOpenChange={(open) => setEditOpen(open)}
                invoice={editOpen ? invoice : null}
                options={options}
                onSuccess={() => setEditOpen(false)}
            />

            {/* Issue confirm */}
            <AlertDialog open={issueOpen} onOpenChange={setIssueOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Issue invoice?</AlertDialogTitle>
                        <AlertDialogDescription>
                            You are about to issue{" "}
                            <strong>{invoice.invoice_number}</strong> to{" "}
                            {invoice.student?.full_name ?? "the student"}. Once
                            issued, the invoice becomes the authoritative bill
                            for the student.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={issuing}>
                            Cancel
                        </AlertDialogCancel>
                        <AlertDialogAction
                            onClick={(e) => {
                                e.preventDefault();
                                confirmIssue();
                            }}
                            disabled={issuing}
                            className="bg-sky-600 text-white hover:bg-sky-600/90"
                        >
                            {issuing ? "Issuing..." : "Issue Invoice"}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>

            {/* Cancel confirm */}
            <AlertDialog open={cancelOpen} onOpenChange={setCancelOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Cancel invoice?</AlertDialogTitle>
                        <AlertDialogDescription>
                            You are about to cancel{" "}
                            <strong>{invoice.invoice_number}</strong>. Only
                            invoices with no payments applied can be cancelled.
                            This cannot be undone.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={cancelling}>
                            Cancel
                        </AlertDialogCancel>
                        <AlertDialogAction
                            onClick={(e) => {
                                e.preventDefault();
                                confirmCancel();
                            }}
                            disabled={cancelling}
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                        >
                            {cancelling ? "Cancelling..." : "Cancel Invoice"}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>

            {/* Delete confirm */}
            <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Delete invoice?</AlertDialogTitle>
                        <AlertDialogDescription>
                            You are about to delete{" "}
                            <strong>{invoice.invoice_number}</strong>. Only
                            draft invoices can be deleted. This cannot be
                            undone.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={deleting}>
                            Cancel
                        </AlertDialogCancel>
                        <AlertDialogAction
                            onClick={(e) => {
                                e.preventDefault();
                                confirmDelete();
                            }}
                            disabled={deleting}
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                        >
                            {deleting ? "Deleting..." : "Delete Invoice"}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
}

FeeInvoiceShow.layout = {
    breadcrumbs: [
        { title: "Fee Invoices", href: "/fee-invoices" },
        { title: "Details", href: "#" },
    ],
};
