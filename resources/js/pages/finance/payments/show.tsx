// resources/js/Pages/tenant/finance/payments/show.tsx
import { Head, Link, router, usePage } from "@inertiajs/react";
import { useEffect, useMemo, useState } from "react";
import {
    ArrowLeft,
    Banknote,
    CheckCircle2,
    CreditCard,
    FileText,
    Info,
    Layers,
    PieChart,
    RotateCcw,
    Trash2,
} from "lucide-react";
import { toast } from "sonner";

import { PaymentReceiptButton } from "./receipt";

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
    index as paymentsIndex,
    reverse as paymentsReverse,
    destroy as paymentsDestroy,
} from "@/routes/payments";

import type { Payment } from "@/types/finance";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

interface Props {
    payment: Payment;
    can: {
        reverse: boolean;
        delete: boolean;
    };
}

type PaymentTab = "allocations" | "breakdown" | "details";
type AllocationItem = NonNullable<Payment["allocations"]>[number];

/* -------------------------------------------------------------------------- */
/* Constants & Helpers                                                        */
/* -------------------------------------------------------------------------- */

const STATUS_META: Record<
    string,
    { label: string; dot: string; text: string }
> = {
    completed: {
        label: "Completed",
        dot: "bg-emerald-600",
        text: "text-emerald-700 dark:text-emerald-400",
    },
    pending: {
        label: "Pending",
        dot: "bg-amber-500",
        text: "text-amber-700 dark:text-amber-400",
    },
    failed: {
        label: "Failed",
        dot: "bg-rose-600",
        text: "text-rose-700 dark:text-rose-400",
    },
    reversed: {
        label: "Reversed",
        dot: "bg-muted-foreground/60",
        text: "text-muted-foreground",
    },
};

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

/** Display name for a payment's configured method, with graceful fallback. */
function methodDisplayName(payment: Payment): string {
    return payment.payment_method?.name ?? "—";
}

/** Unboxed status dot indicator (zero-pill hairline convention) */
function StatusIndicator({ status }: { status: string }) {
    const key = String(status ?? "").toLowerCase();
    const meta = STATUS_META[key] ?? {
        label: key ? key.charAt(0).toUpperCase() + key.slice(1) : "Unknown",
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
 * Self-contained interactive SVG donut showing Allocated vs Unallocated/Credit.
 */
function AllocationDonutChart({
    total,
    allocated,
    unallocated,
    currency,
}: {
    total: number;
    allocated: number;
    unallocated: number;
    currency: string;
}) {
    const [hovered, setHovered] = useState<"allocated" | "unallocated" | null>(
        null,
    );

    const safeAllocated = Math.max(0, allocated);
    const safeUnallocated = Math.max(0, unallocated);
    const base = Math.max(total, safeAllocated + safeUnallocated);
    const allocPct =
        base > 0 ? Math.min(100, Math.round((safeAllocated / base) * 100)) : 0;

    if (base <= 0) {
        return (
            <div className="flex flex-col items-center justify-center py-8 text-center">
                <div className="flex h-24 w-24 items-center justify-center rounded-full border-4 border-dashed border-border font-mono text-xs text-muted-foreground">
                    0%
                </div>
                <p className="mt-3 text-xs text-muted-foreground">
                    No payment amount to allocate yet.
                </p>
            </div>
        );
    }

    const radius = 56;
    const strokeWidth = 17;
    const circumference = 2 * Math.PI * radius;
    const allocDash = (safeAllocated / base) * circumference;
    const unallocDash = (safeUnallocated / base) * circumference;

    return (
        <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative h-36 w-36 shrink-0">
                <svg
                    viewBox="0 0 152 152"
                    className="h-full w-full -rotate-90"
                    role="img"
                    aria-label="Payment allocation breakdown"
                >
                    <circle
                        cx="76"
                        cy="76"
                        r={radius}
                        fill="none"
                        stroke="hsl(var(--muted))"
                        strokeWidth={strokeWidth}
                    />
                    {safeAllocated > 0 && (
                        <circle
                            cx="76"
                            cy="76"
                            r={radius}
                            fill="none"
                            stroke="#0F5C4D"
                            strokeWidth={
                                hovered === "allocated"
                                    ? strokeWidth + 3
                                    : strokeWidth
                            }
                            strokeDasharray={`${Math.max(0, allocDash - 1.5)} ${circumference}`}
                            strokeDashoffset={0}
                            className="cursor-pointer transition-all duration-200"
                            opacity={hovered === "unallocated" ? 0.35 : 1}
                            onMouseEnter={() => setHovered("allocated")}
                            onMouseLeave={() => setHovered(null)}
                        />
                    )}
                    {safeUnallocated > 0 && (
                        <circle
                            cx="76"
                            cy="76"
                            r={radius}
                            fill="none"
                            stroke="#D97706"
                            strokeWidth={
                                hovered === "unallocated"
                                    ? strokeWidth + 3
                                    : strokeWidth
                            }
                            strokeDasharray={`${Math.max(0, unallocDash - 1.5)} ${circumference}`}
                            strokeDashoffset={-allocDash}
                            className="cursor-pointer transition-all duration-200"
                            opacity={hovered === "allocated" ? 0.35 : 1}
                            onMouseEnter={() => setHovered("unallocated")}
                            onMouseLeave={() => setHovered(null)}
                        />
                    )}
                </svg>

                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-3 text-center">
                    <span className="font-mono text-xl font-semibold tabular-nums text-foreground">
                        {hovered === "unallocated"
                            ? `${100 - allocPct}%`
                            : `${allocPct}%`}
                    </span>
                    <span className="text-[11px] font-medium text-muted-foreground">
                        {hovered === "unallocated" ? "Credit" : "Allocated"}
                    </span>
                </div>
            </div>

            <ul className="w-full space-y-2.5 text-xs">
                <li
                    onMouseEnter={() => setHovered("allocated")}
                    onMouseLeave={() => setHovered(null)}
                    className="flex cursor-pointer items-center justify-between gap-3 rounded-lg px-2.5 py-2 hover:bg-muted/50"
                >
                    <div className="flex items-center gap-2">
                        <span className="h-2.5 w-2.5 rounded-sm bg-[#0F5C4D]" />
                        <span className="font-medium text-foreground">
                            Allocated
                        </span>
                    </div>
                    <span className="font-mono font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                        {currency} {formatMoney(safeAllocated)}
                    </span>
                </li>
                <li
                    onMouseEnter={() => setHovered("unallocated")}
                    onMouseLeave={() => setHovered(null)}
                    className="flex cursor-pointer items-center justify-between gap-3 rounded-lg px-2.5 py-2 hover:bg-muted/50"
                >
                    <div className="flex items-center gap-2">
                        <span className="h-2.5 w-2.5 rounded-sm bg-[#D97706]" />
                        <span className="font-medium text-foreground">
                            Unallocated / Credit
                        </span>
                    </div>
                    <span className="font-mono font-semibold tabular-nums text-amber-700 dark:text-amber-400">
                        {currency} {formatMoney(safeUnallocated)}
                    </span>
                </li>
            </ul>
        </div>
    );
}

/* -------------------------------------------------------------------------- */
/* Page                                                                       */
/* -------------------------------------------------------------------------- */

export default function PaymentShow({ payment, can }: Props) {
    const { flash } = usePage<{
        flash?: {
            toast?: {
                type?: "success" | "error" | "warning" | "info";
                message?: string;
            } | null;
            auto_print?: boolean | null;
        } | null;
    }>().props;

    const shouldAutoPrint = useMemo(() => {
        if (flash?.auto_print) return true;
        if (typeof window === "undefined") return false;
        const params = new URLSearchParams(window.location.search);
        return params.get("print") === "1" || params.get("auto_print") === "1";
    }, [flash?.auto_print]);

    const clearAutoPrintParam = () => {
        if (typeof window === "undefined") return;
        const url = new URL(window.location.href);
        if (
            !url.searchParams.has("print") &&
            !url.searchParams.has("auto_print")
        ) {
            return;
        }
        url.searchParams.delete("print");
        url.searchParams.delete("auto_print");
        window.history.replaceState(
            {},
            "",
            url.pathname + url.search + url.hash,
        );
    };

    const [activeTab, setActiveTab] = useState<PaymentTab>("allocations");

    const [reverseOpen, setReverseOpen] = useState(false);
    const [reversing, setReversing] = useState(false);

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

    const allocations: AllocationItem[] = useMemo(
        () => payment.allocations ?? [],
        [payment.allocations],
    );

    const totalAmount = toNumber(payment.amount);
    const allocatedAmount = toNumber(payment.allocated_amount);
    const unallocatedAmount = toNumber(payment.unallocated_amount);
    const allocPct =
        totalAmount > 0
            ? Math.min(100, Math.round((allocatedAmount / totalAmount) * 100))
            : 0;

    const methodName = methodDisplayName(payment);

    /* ---------- KPI cards ---------- */

    const stats = useMemo(
        () => [
            {
                id: "amount",
                title: "Amount",
                icon: Banknote,
                value: `${payment.currency} ${formatMoney(totalAmount)}`,
                hint: methodName,
                accent: true,
            },
            {
                id: "allocated",
                title: "Allocated",
                icon: CheckCircle2,
                value: `${payment.currency} ${formatMoney(allocatedAmount)}`,
                hint: `${allocPct}% · ${allocations.length} invoice${allocations.length === 1 ? "" : "s"}`,
                tone:
                    allocatedAmount > 0 && unallocatedAmount <= 0
                        ? ("success" as const)
                        : undefined,
            },
            {
                id: "unallocated",
                title: "Unallocated",
                icon: CreditCard,
                value: `${payment.currency} ${formatMoney(unallocatedAmount)}`,
                hint:
                    unallocatedAmount > 0
                        ? "Held as student credit"
                        : "Fully allocated",
                tone:
                    unallocatedAmount > 0
                        ? ("warning" as const)
                        : ("success" as const),
            },
            {
                id: "paid",
                title: "Paid at",
                icon: FileText,
                value: formatDate(payment.paid_at),
                hint: payment.reference_number ?? "No reference",
            },
        ],
        [
            payment.currency,
            payment.paid_at,
            payment.reference_number,
            totalAmount,
            allocatedAmount,
            unallocatedAmount,
            allocPct,
            allocations.length,
            methodName,
        ],
    );

    /* ---------- Allocations DataTable state (no search box) ---------- */

    const [filters, setFilters] = useState<DataTableFilters>({
        search: "",
        sort: "",
        dir: "asc",
        per_page: 10,
        page: 1,
    });

    const sortedAllocations = useMemo(() => {
        const field = filters.sort || "";
        if (!field) return allocations;
        const dir = filters.dir === "desc" ? -1 : 1;
        return [...allocations].sort((a, b) => {
            if (field === "amount")
                return (toNumber(a.amount) - toNumber(b.amount)) * dir;
            const invA = a.invoice?.invoice_number ?? `#${a.fee_invoice_id}`;
            const invB = b.invoice?.invoice_number ?? `#${b.fee_invoice_id}`;
            return invA.localeCompare(invB) * dir;
        });
    }, [allocations, filters]);

    const perPage = Math.max(Number(filters.per_page) || 10, 1);
    const lastPage = Math.max(1, Math.ceil(sortedAllocations.length / perPage));
    const safePage = Math.min(Math.max(1, Number(filters.page) || 1), lastPage);
    const startIdx = (safePage - 1) * perPage;
    const visibleAllocations = sortedAllocations.slice(
        startIdx,
        startIdx + perPage,
    );

    const rowIndexMap = useMemo(() => {
        const map = new Map<number, number>();
        visibleAllocations.forEach((a, idx) => {
            map.set(a.id, startIdx + idx + 1);
        });
        return map;
    }, [visibleAllocations, startIdx]);

    const allocationsPaginator: LengthAwarePaginator<AllocationItem> = useMemo(
        () => ({
            data: visibleAllocations,
            current_page: safePage,
            last_page: lastPage,
            per_page: perPage,
            total: sortedAllocations.length,
            from: sortedAllocations.length === 0 ? null : startIdx + 1,
            to:
                sortedAllocations.length === 0
                    ? null
                    : startIdx + visibleAllocations.length,
            links: [],
        }),
        [
            visibleAllocations,
            safePage,
            lastPage,
            perPage,
            sortedAllocations.length,
            startIdx,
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

    const columns: DataTableColumn<AllocationItem>[] = useMemo(
        () => [
            {
                key: "index",
                label: "#",
                sortable: false,
                align: "center",
                width: "48px",
                className:
                    "font-mono text-xs text-muted-foreground tabular-nums",
                cell: (a) => rowIndexMap.get(a.id) ?? "—",
            },
            {
                key: "invoice",
                label: "Invoice",
                sortable: true,
                sortKey: "invoice",
                className:
                    "font-mono text-xs font-medium text-foreground whitespace-nowrap",
                cell: (a) =>
                    a.invoice?.invoice_number ?? `#${a.fee_invoice_id}`,
            },
            {
                key: "amount",
                label: `Allocated (${payment.currency})`,
                sortable: true,
                sortKey: "amount",
                align: "right",
                className:
                    "font-mono text-xs font-semibold tabular-nums text-foreground whitespace-nowrap",
                cell: (a) => formatMoney(a.amount),
            },
        ],
        [rowIndexMap, payment.currency],
    );

    /* ---------- Handlers ---------- */

    const confirmReverse = () => {
        if (reversing) return;
        setReversing(true);
        router.post(
            paymentsReverse.url(payment.id),
            {},
            {
                preserveScroll: true,
                onSuccess: () => setReverseOpen(false),
                onFinish: () => setReversing(false),
            },
        );
    };

    const confirmDelete = () => {
        if (deleting) return;
        setDeleting(true);
        router.delete(paymentsDestroy.url(payment.id), {
            preserveScroll: true,
            onSuccess: () => setDeleteOpen(false),
            onFinish: () => setDeleting(false),
        });
    };

    const tabs: Array<{
        id: PaymentTab;
        label: string;
        count?: number;
        icon: typeof FileText;
    }> = [
        {
            id: "allocations",
            label: "Allocations",
            count: allocations.length,
            icon: Layers,
        },
        { id: "breakdown", label: "Breakdown", icon: PieChart },
        { id: "details", label: "Details", icon: Info },
    ];

    return (
        <>
            <Head title={payment.receipt_number} />

            <div className="mx-auto w-full max-w-5xl space-y-5 p-4 md:p-6">
                <PageHeader
                    title={payment.receipt_number}
                    icon={
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                            <CreditCard className="h-5 w-5" />
                        </div>
                    }
                    meta={
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted-foreground">
                            <span>
                                {payment.student?.full_name ??
                                    payment.student?.admission_number ??
                                    "—"}
                            </span>
                            <span aria-hidden="true">·</span>
                            <StatusIndicator status={payment.status} />
                            <span aria-hidden="true">·</span>
                            <span>{methodName}</span>
                        </div>
                    }
                    actions={
                        <div className="flex flex-wrap items-center gap-2">
                            <Button variant="outline" size="sm" asChild>
                                <Link href={paymentsIndex().url}>
                                    <ArrowLeft className="mr-1.5 h-4 w-4" />
                                    Back
                                </Link>
                            </Button>

                            <PaymentReceiptButton
                                payment={payment}
                                autoPrint={shouldAutoPrint}
                                onAutoPrintDone={clearAutoPrintParam}
                                label="Print Receipt"
                            />

                            {can.reverse && (
                                <Button
                                    variant="outline"
                                    size="sm"
                                    className="text-amber-700 hover:bg-amber-500/10 hover:text-amber-700"
                                    onClick={() => setReverseOpen(true)}
                                >
                                    <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
                                    Reverse
                                </Button>
                            )}

                            {can.delete && (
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

                {/* Row 2: Tab Bar + Content Panels */}
                <div className="space-y-4">
                    <div
                        className="flex flex-wrap items-center gap-1 rounded-xl border border-border bg-muted/40 p-1"
                        role="tablist"
                        aria-label="Payment sections"
                    >
                        {tabs.map((tab) => {
                            const Icon = tab.icon;
                            const isActive = activeTab === tab.id;
                            return (
                                <button
                                    key={tab.id}
                                    type="button"
                                    role="tab"
                                    id={`payment-tab-${tab.id}`}
                                    aria-selected={isActive}
                                    aria-controls={`payment-panel-${tab.id}`}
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
                                                    ? "font-semibold text-primary"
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

                    {/* Tab: Allocations */}
                    {activeTab === "allocations" && (
                        <section
                            id="payment-panel-allocations"
                            role="tabpanel"
                            aria-labelledby="payment-tab-allocations"
                            className="overflow-hidden rounded-xl border border-border bg-card"
                        >
                            <div className="flex items-center justify-between gap-3 border-b border-border px-6 py-4">
                                <div>
                                    <h2 className="text-sm font-semibold text-foreground">
                                        Invoice allocations
                                    </h2>
                                    <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                                        {allocations.length}{" "}
                                        {allocations.length === 1
                                            ? "invoice"
                                            : "invoices"}{" "}
                                        settled by this receipt
                                    </p>
                                </div>
                                <span className="font-mono text-xs font-semibold tabular-nums text-foreground">
                                    {allocPct}% allocated
                                </span>
                            </div>

                            <DataTable<AllocationItem, DataTableFilters>
                                className="rounded-none border-0"
                                paginator={allocationsPaginator}
                                filters={filters}
                                columns={columns}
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
                                emptyIcon={Layers}
                                emptyTitle="No invoice allocations yet"
                                emptyDescription="This payment has not been allocated to any invoice yet."
                                onChange={(patch) =>
                                    setFilters((prev) => ({
                                        ...prev,
                                        ...patch,
                                        page: Number(patch.page) || 1,
                                    }))
                                }
                                onPageChange={(page) =>
                                    setFilters((prev) => ({ ...prev, page }))
                                }
                            />

                            {totalAmount > 0 && (
                                <div className="flex flex-col gap-2 border-t border-border bg-muted/40 px-6 py-3.5 text-xs sm:flex-row sm:items-center sm:justify-between">
                                    <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-muted-foreground tabular-nums">
                                        <span>
                                            Allocated:{" "}
                                            <span className="font-mono font-medium text-emerald-700 dark:text-emerald-400">
                                                {payment.currency}{" "}
                                                {formatMoney(allocatedAmount)}
                                            </span>
                                        </span>
                                        <span>
                                            Unallocated:{" "}
                                            <span className="font-mono font-medium text-amber-700 dark:text-amber-400">
                                                {payment.currency}{" "}
                                                {formatMoney(unallocatedAmount)}
                                            </span>
                                        </span>
                                    </div>
                                    <div className="flex items-baseline gap-2 sm:text-right">
                                        <span className="font-medium text-muted-foreground">
                                            Receipt total
                                        </span>
                                        <span className="font-mono text-sm font-semibold tabular-nums text-foreground">
                                            {payment.currency}{" "}
                                            {formatMoney(totalAmount)}
                                        </span>
                                    </div>
                                </div>
                            )}
                        </section>
                    )}

                    {/* Tab: Breakdown */}
                    {activeTab === "breakdown" && (
                        <section
                            id="payment-panel-breakdown"
                            role="tabpanel"
                            aria-labelledby="payment-tab-breakdown"
                            className="grid grid-cols-1 gap-5 lg:grid-cols-12 items-stretch"
                        >
                            <div className="flex flex-col justify-between gap-5 rounded-xl border border-border bg-card p-6 lg:col-span-6">
                                <div>
                                    <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                                        <PieChart className="h-4 w-4 text-primary" />
                                        Allocation split
                                    </h2>
                                    <p className="mt-0.5 text-xs text-muted-foreground">
                                        Share applied to invoices versus
                                        remaining student credit
                                    </p>
                                </div>
                                <AllocationDonutChart
                                    total={totalAmount}
                                    allocated={allocatedAmount}
                                    unallocated={unallocatedAmount}
                                    currency={payment.currency}
                                />
                            </div>

                            <div className="flex flex-col justify-between gap-4 rounded-xl border border-border bg-card p-6 lg:col-span-6">
                                <div>
                                    <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                                        <Banknote className="h-4 w-4 text-primary" />
                                        Receipt ledger
                                    </h2>
                                    <p className="mt-0.5 text-xs text-muted-foreground">
                                        Summary for {payment.receipt_number}
                                    </p>
                                </div>

                                <div className="space-y-2.5 text-sm">
                                    <div className="flex items-center justify-between">
                                        <span className="text-muted-foreground">
                                            Method
                                        </span>
                                        <span className="font-medium text-foreground">
                                            {methodName}
                                        </span>
                                    </div>
                                    <div className="flex items-center justify-between">
                                        <span className="text-muted-foreground">
                                            Account
                                        </span>
                                        <span className="font-medium text-foreground">
                                            {payment.financial_account?.name ??
                                                "—"}
                                        </span>
                                    </div>
                                    <div className="flex items-center justify-between">
                                        <span className="text-muted-foreground">
                                            Allocated
                                        </span>
                                        <span className="font-mono text-xs tabular-nums text-emerald-700 dark:text-emerald-400">
                                            {payment.currency}{" "}
                                            {formatMoney(allocatedAmount)}
                                        </span>
                                    </div>
                                    <div className="flex items-center justify-between">
                                        <span className="text-muted-foreground">
                                            Unallocated / Credit
                                        </span>
                                        <span className="font-mono text-xs tabular-nums text-amber-700 dark:text-amber-400">
                                            {payment.currency}{" "}
                                            {formatMoney(unallocatedAmount)}
                                        </span>
                                    </div>
                                    <div className="flex items-center justify-between border-t border-border pt-2.5 text-base font-semibold">
                                        <span>Total received</span>
                                        <span className="font-mono tabular-nums text-foreground">
                                            {payment.currency}{" "}
                                            {formatMoney(totalAmount)}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </section>
                    )}

                    {/* Tab: Details */}
                    {activeTab === "details" && (
                        <section
                            id="payment-panel-details"
                            role="tabpanel"
                            aria-labelledby="payment-tab-details"
                            className="rounded-xl border border-border bg-card p-6 space-y-4"
                        >
                            <div>
                                <h2 className="text-sm font-semibold text-foreground">
                                    Payment details
                                </h2>
                                <p className="mt-0.5 text-xs text-muted-foreground">
                                    Receipt metadata, account, and student
                                    reference
                                </p>
                            </div>

                            <dl className="grid grid-cols-1 gap-x-6 gap-y-4 border-t border-border pt-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
                                <div>
                                    <dt className="text-xs font-medium text-muted-foreground">
                                        Student
                                    </dt>
                                    <dd className="mt-1 font-medium text-foreground">
                                        {payment.student?.full_name ??
                                            payment.student?.admission_number ??
                                            "—"}
                                    </dd>
                                    {payment.student?.admission_number &&
                                        payment.student?.full_name && (
                                            <dd className="mt-0.5 font-mono text-xs text-muted-foreground">
                                                {
                                                    payment.student
                                                        .admission_number
                                                }
                                            </dd>
                                        )}
                                </div>

                                <div>
                                    <dt className="text-xs font-medium text-muted-foreground">
                                        Method
                                    </dt>
                                    <dd className="mt-1 font-medium text-foreground">
                                        {methodName}
                                    </dd>
                                </div>

                                <div>
                                    <dt className="text-xs font-medium text-muted-foreground">
                                        Status
                                    </dt>
                                    <dd className="mt-1">
                                        <StatusIndicator
                                            status={payment.status}
                                        />
                                    </dd>
                                </div>

                                <div>
                                    <dt className="text-xs font-medium text-muted-foreground">
                                        Reference Number
                                    </dt>
                                    <dd className="mt-1 font-mono text-xs text-foreground">
                                        {payment.reference_number ?? "—"}
                                    </dd>
                                </div>

                                <div>
                                    <dt className="text-xs font-medium text-muted-foreground">
                                        Financial Account
                                    </dt>
                                    <dd className="mt-1 font-medium text-foreground">
                                        {payment.financial_account?.name ?? "—"}
                                    </dd>
                                </div>

                                <div>
                                    <dt className="text-xs font-medium text-muted-foreground">
                                        Paid At
                                    </dt>
                                    <dd className="mt-1 font-mono text-xs tabular-nums text-foreground">
                                        {formatDate(payment.paid_at)}
                                    </dd>
                                </div>
                            </dl>
                        </section>
                    )}
                </div>
            </div>

            <AlertDialog open={reverseOpen} onOpenChange={setReverseOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Reverse payment?</AlertDialogTitle>
                        <AlertDialogDescription>
                            You are about to reverse{" "}
                            <strong>{payment.receipt_number}</strong>. All
                            invoice allocations will be reverted and the
                            affected invoices recalculated.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={reversing}>
                            Cancel
                        </AlertDialogCancel>
                        <AlertDialogAction
                            onClick={(e) => {
                                e.preventDefault();
                                confirmReverse();
                            }}
                            disabled={reversing}
                            className="bg-amber-600 text-white hover:bg-amber-600/90"
                        >
                            {reversing ? "Reversing..." : "Reverse Payment"}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>

            <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Delete payment?</AlertDialogTitle>
                        <AlertDialogDescription>
                            You are about to delete{" "}
                            <strong>{payment.receipt_number}</strong>. Only
                            pending payments can be deleted.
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
                            {deleting ? "Deleting..." : "Delete Payment"}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
}

PaymentShow.layout = {
    breadcrumbs: [
        { title: "Payments", href: "/payments" },
        { title: "Details", href: "#" },
    ],
};
