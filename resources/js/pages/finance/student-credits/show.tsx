// resources/js/Pages/tenant/finance/student-credits/show.tsx
import { Head, Link, router, usePage } from "@inertiajs/react";
import { useEffect, useMemo, useState } from "react";
import {
    ArrowLeft,
    Ban,
    CircleDollarSign,
    FileText,
    Info,
    Layers,
    PieChart,
    PiggyBank,
    Plus,
    Trash2,
    Undo2,
    Wallet,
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

import ApplyCreditDialog from "@/components/modals/tenant/finance/apply-credit-dialog";

import {
    index as creditsIndex,
    cancel as creditsCancel,
    destroy as creditsDestroy,
} from "@/routes/student-credits";
import { create as refundsCreate } from "@/routes/refunds";

import type { StudentCredit, OpenInvoiceRef } from "@/types/finance";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

interface Props {
    credit: StudentCredit;
    open_invoices: OpenInvoiceRef[];
    can: {
        apply: boolean;
        cancel: boolean;
        delete: boolean;
    };
}

type CreditTab = "applications" | "refunds" | "breakdown" | "details";
type ApplicationItem = NonNullable<StudentCredit["applications"]>[number];
type RefundItem = NonNullable<StudentCredit["refunds"]>[number];

/* -------------------------------------------------------------------------- */
/* Constants & Helpers                                                        */
/* -------------------------------------------------------------------------- */

const STATUS_META: Record<
    string,
    { label: string; dot: string; text: string }
> = {
    available: {
        label: "Available",
        dot: "bg-emerald-600",
        text: "text-emerald-700 dark:text-emerald-400",
    },
    partially_used: {
        label: "Partially Used",
        dot: "bg-sky-600",
        text: "text-sky-700 dark:text-sky-400",
    },
    used: {
        label: "Used",
        dot: "bg-muted-foreground/60",
        text: "text-muted-foreground",
    },
    partially_refunded: {
        label: "Partially Refunded",
        dot: "bg-amber-500",
        text: "text-amber-700 dark:text-amber-400",
    },
    refunded: {
        label: "Refunded",
        dot: "bg-muted-foreground/60",
        text: "text-muted-foreground",
    },
    cancelled: {
        label: "Cancelled",
        dot: "bg-rose-600",
        text: "text-rose-700 dark:text-rose-400",
    },
    pending: {
        label: "Pending",
        dot: "bg-amber-500",
        text: "text-amber-700 dark:text-amber-400",
    },
    approved: {
        label: "Approved",
        dot: "bg-sky-600",
        text: "text-sky-700 dark:text-sky-400",
    },
    completed: {
        label: "Completed",
        dot: "bg-emerald-600",
        text: "text-emerald-700 dark:text-emerald-400",
    },
    rejected: {
        label: "Rejected",
        dot: "bg-rose-600",
        text: "text-rose-700 dark:text-rose-400",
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

function formatStatusLabel(raw: string): string {
    const key = String(raw ?? "").toLowerCase();
    return (
        STATUS_META[key]?.label ??
        (key
            ? key.replace(/[_-]+/g, " ").replace(/w/g, (c) => c.toUpperCase())
            : "Unknown")
    );
}

/** Unboxed status dot indicator (zero-pill hairline convention) */
function StatusIndicator({ status }: { status: string }) {
    const key = String(status ?? "").toLowerCase();
    const meta = STATUS_META[key] ?? {
        label: formatStatusLabel(key),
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
                className={cn("h-1.5 w-1.5 shrink-0 rounded-full", meta.dot)}
                aria-hidden="true"
            />
            {meta.label}
        </span>
    );
}

/** Build a client-side LengthAwarePaginator matching DataTable's contract */
function buildClientPaginator<T>(
    rows: T[],
    page: number,
    perPage: number,
): LengthAwarePaginator<T> {
    const safePerPage = Math.max(1, perPage);
    const total = rows.length;
    const lastPage = Math.max(1, Math.ceil(total / safePerPage));
    const currentPage = Math.min(Math.max(1, page), lastPage);
    const start = (currentPage - 1) * safePerPage;
    const slice = rows.slice(start, start + safePerPage);

    return {
        data: slice,
        current_page: currentPage,
        last_page: lastPage,
        per_page: safePerPage,
        total,
        from: total === 0 ? null : start + 1,
        to: total === 0 ? null : Math.min(total, start + slice.length),
        first_page_url: "",
        last_page_url: "",
        next_page_url: null,
        prev_page_url: null,
        path: "",
        links: [],
    };
}

/**
 * Interactive 3-segment SVG donut visualizing Applied vs Refunded vs Available credit.
 */
function CreditUtilizationDonutChart({
    total,
    used,
    refunded,
    balance,
    currency,
}: {
    total: number;
    used: number;
    refunded: number;
    balance: number;
    currency: string;
}) {
    const [hovered, setHovered] = useState<
        "used" | "refunded" | "balance" | null
    >(null);

    const safeUsed = Math.max(0, used);
    const safeRefunded = Math.max(0, refunded);
    const safeBalance = Math.max(0, balance);
    const base = Math.max(total, safeUsed + safeRefunded + safeBalance);

    if (base <= 0) {
        return (
            <div className="flex flex-col items-center justify-center py-8 text-center">
                <div className="flex h-24 w-24 items-center justify-center rounded-full border-4 border-dashed border-border font-mono text-xs text-muted-foreground">
                    0%
                </div>
                <p className="mt-3 text-xs text-muted-foreground">
                    No credit amount recorded yet.
                </p>
            </div>
        );
    }

    const segments = [
        {
            key: "used" as const,
            label: "Applied to invoices",
            value: safeUsed,
            pct: Math.round((safeUsed / base) * 100),
            stroke: "#0F5C4D",
            swatch: "bg-[#0F5C4D]",
            valueClass: "text-emerald-700 dark:text-emerald-400",
        },
        {
            key: "refunded" as const,
            label: "Refunded",
            value: safeRefunded,
            pct: Math.round((safeRefunded / base) * 100),
            stroke: "#D97706",
            swatch: "bg-[#D97706]",
            valueClass: "text-amber-700 dark:text-amber-400",
        },
        {
            key: "balance" as const,
            label: "Available balance",
            value: safeBalance,
            pct: Math.round((safeBalance / base) * 100),
            stroke: "#0284C7",
            swatch: "bg-[#0284C7]",
            valueClass: "text-sky-700 dark:text-sky-400",
        },
    ];

    const radius = 56;
    const strokeWidth = 17;
    const circumference = 2 * Math.PI * radius;

    let offset = 0;
    const arcs = segments.map((seg) => {
        const dash = (seg.value / base) * circumference;
        const arc = { ...seg, dash, offset };
        offset += dash;
        return arc;
    });

    const activeSeg = hovered
        ? (segments.find((s) => s.key === hovered) ?? null)
        : null;
    const utilizedPct = Math.min(
        100,
        Math.round(((safeUsed + safeRefunded) / base) * 100),
    );

    return (
        <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative h-36 w-36 shrink-0">
                <svg
                    viewBox="0 0 152 152"
                    className="h-full w-full -rotate-90"
                    role="img"
                    aria-label="Student credit utilization breakdown"
                >
                    <circle
                        cx="76"
                        cy="76"
                        r={radius}
                        fill="none"
                        stroke="hsl(var(--muted))"
                        strokeWidth={strokeWidth}
                    />
                    {arcs.map((arc) =>
                        arc.value > 0 ? (
                            <circle
                                key={arc.key}
                                cx="76"
                                cy="76"
                                r={radius}
                                fill="none"
                                stroke={arc.stroke}
                                strokeWidth={
                                    hovered === arc.key
                                        ? strokeWidth + 3
                                        : strokeWidth
                                }
                                strokeDasharray={`${Math.max(0, arc.dash - 1.5)} ${circumference}`}
                                strokeDashoffset={-arc.offset}
                                className="cursor-pointer transition-all duration-200"
                                opacity={
                                    hovered && hovered !== arc.key ? 0.35 : 1
                                }
                                onMouseEnter={() => setHovered(arc.key)}
                                onMouseLeave={() => setHovered(null)}
                            />
                        ) : null,
                    )}
                </svg>

                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-3 text-center">
                    <span className="font-mono text-xl font-semibold tabular-nums text-foreground">
                        {activeSeg ? `${activeSeg.pct}%` : `${utilizedPct}%`}
                    </span>
                    <span className="text-[11px] font-medium text-muted-foreground">
                        {activeSeg
                            ? activeSeg.key === "used"
                                ? "Applied"
                                : activeSeg.key === "refunded"
                                  ? "Refunded"
                                  : "Available"
                            : "Utilized"}
                    </span>
                </div>
            </div>

            <ul className="w-full space-y-2 text-xs">
                {segments.map((seg) => (
                    <li
                        key={seg.key}
                        onMouseEnter={() => setHovered(seg.key)}
                        onMouseLeave={() => setHovered(null)}
                        className="flex cursor-pointer items-center justify-between gap-3 rounded-lg px-2.5 py-2 transition-colors hover:bg-muted/50"
                    >
                        <div className="flex items-center gap-2 min-w-0">
                            <span
                                className={cn(
                                    "h-2.5 w-2.5 shrink-0 rounded-sm",
                                    seg.swatch,
                                )}
                            />
                            <span className="truncate font-medium text-foreground">
                                {seg.label}
                            </span>
                        </div>
                        <span
                            className={cn(
                                "shrink-0 font-mono font-semibold tabular-nums",
                                seg.valueClass,
                            )}
                        >
                            {currency} {formatMoney(seg.value)}
                        </span>
                    </li>
                ))}
            </ul>
        </div>
    );
}

/* -------------------------------------------------------------------------- */
/* Page Component                                                             */
/* -------------------------------------------------------------------------- */

export default function StudentCreditShow({
    credit,
    open_invoices,
    can,
}: Props) {
    const { flash } = usePage<{
        flash?: {
            toast?: {
                type?: "success" | "error" | "warning" | "info";
                message?: string;
            } | null;
        } | null;
    }>().props;

    const [activeTab, setActiveTab] = useState<CreditTab>("applications");
    const [applyOpen, setApplyOpen] = useState(false);
    const [cancelOpen, setCancelOpen] = useState(false);
    const [cancelling, setCancelling] = useState(false);
    const [deleteOpen, setDeleteOpen] = useState(false);
    const [deleting, setDeleting] = useState(false);

    const [appFilters, setAppFilters] = useState<DataTableFilters>({
        search: "",
        sort: "applied_at",
        dir: "desc",
        page: 1,
        per_page: 10,
    });

    const [refundFilters, setRefundFilters] = useState<DataTableFilters>({
        search: "",
        sort: "",
        dir: "asc",
        page: 1,
        per_page: 10,
    });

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

    const applications: ApplicationItem[] = useMemo(
        () => credit.applications ?? [],
        [credit.applications],
    );
    const refunds: RefundItem[] = useMemo(
        () => credit.refunds ?? [],
        [credit.refunds],
    );

    const totalAmount = toNumber(credit.amount);
    const usedAmount = toNumber(credit.amount_used);
    const refundedAmount = toNumber(credit.amount_refunded);
    const balanceAmount = toNumber(credit.balance);
    const utilizedPct =
        totalAmount > 0
            ? Math.min(
                  100,
                  Math.round(
                      ((usedAmount + refundedAmount) / totalAmount) * 100,
                  ),
              )
            : 0;

    /* ---------- Sorted client-side lists + O(1) index maps ---------- */

    const sortedApplications = useMemo(() => {
        const list = [...applications];
        const mul = appFilters.dir === "desc" ? -1 : 1;
        if (!appFilters.sort) return list;

        return list.sort((a, b) => {
            switch (appFilters.sort) {
                case "invoice": {
                    const invA =
                        a.invoice?.invoice_number ?? `#${a.fee_invoice_id}`;
                    const invB =
                        b.invoice?.invoice_number ?? `#${b.fee_invoice_id}`;
                    return invA.localeCompare(invB) * mul;
                }
                case "amount":
                    return (toNumber(a.amount) - toNumber(b.amount)) * mul;
                case "applied_at": {
                    const tA = a.applied_at
                        ? new Date(a.applied_at).getTime()
                        : 0;
                    const tB = b.applied_at
                        ? new Date(b.applied_at).getTime()
                        : 0;
                    return (tA - tB) * mul;
                }
                default:
                    return 0;
            }
        });
    }, [applications, appFilters.sort, appFilters.dir]);

    const appIndexMap = useMemo(() => {
        const m = new Map<string | number, number>();
        sortedApplications.forEach((item, idx) => m.set(item.id, idx + 1));
        return m;
    }, [sortedApplications]);

    const applicationsPaginator = useMemo(
        () =>
            buildClientPaginator(
                sortedApplications,
                appFilters.page ?? 1,
                appFilters.per_page ?? 10,
            ),
        [sortedApplications, appFilters.page, appFilters.per_page],
    );

    const sortedRefunds = useMemo(() => {
        const list = [...refunds];
        const mul = refundFilters.dir === "desc" ? -1 : 1;
        if (!refundFilters.sort) return list;

        return list.sort((a, b) => {
            switch (refundFilters.sort) {
                case "refund_number":
                    return (
                        String(a.refund_number ?? "").localeCompare(
                            String(b.refund_number ?? ""),
                        ) * mul
                    );
                case "amount":
                    return (toNumber(a.amount) - toNumber(b.amount)) * mul;
                case "status":
                    return (
                        String(a.status ?? "").localeCompare(
                            String(b.status ?? ""),
                        ) * mul
                    );
                default:
                    return 0;
            }
        });
    }, [refunds, refundFilters.sort, refundFilters.dir]);

    const refundIndexMap = useMemo(() => {
        const m = new Map<string | number, number>();
        sortedRefunds.forEach((item, idx) => m.set(item.id, idx + 1));
        return m;
    }, [sortedRefunds]);

    const refundsPaginator = useMemo(
        () =>
            buildClientPaginator(
                sortedRefunds,
                refundFilters.page ?? 1,
                refundFilters.per_page ?? 10,
            ),
        [sortedRefunds, refundFilters.page, refundFilters.per_page],
    );

    const routeAction: RouteAction = useMemo(
        () => ({
            url: () =>
                typeof window !== "undefined" ? window.location.pathname : "",
            method: "get",
        }),
        [],
    );

    /* ---------- DataTable Columns ---------- */

    const applicationColumns: DataTableColumn<ApplicationItem>[] = useMemo(
        () => [
            {
                key: "index",
                label: "#",
                align: "left",
                className: "w-12",
                cell: (a) => (
                    <span className="font-mono text-xs text-muted-foreground tabular-nums">
                        {appIndexMap.get(a.id) ?? "—"}
                    </span>
                ),
            },
            {
                key: "invoice",
                label: "Invoice",
                sortable: true,
                cell: (a) => (
                    <span className="font-mono text-xs font-medium text-foreground">
                        {a.invoice?.invoice_number ?? `#${a.fee_invoice_id}`}
                    </span>
                ),
            },
            {
                key: "applied_at",
                label: "Applied date",
                sortable: true,
                cell: (a) => (
                    <span className="text-xs text-muted-foreground tabular-nums">
                        {formatDate(a.applied_at)}
                    </span>
                ),
            },
            {
                key: "amount",
                label: `Applied (${credit.currency})`,
                align: "right",
                sortable: true,
                cell: (a) => (
                    <span className="font-mono text-xs font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                        {formatMoney(a.amount)}
                    </span>
                ),
            },
        ],
        [appIndexMap, credit.currency],
    );

    const refundColumns: DataTableColumn<RefundItem>[] = useMemo(
        () => [
            {
                key: "index",
                label: "#",
                align: "left",
                className: "w-12",
                cell: (r) => (
                    <span className="font-mono text-xs text-muted-foreground tabular-nums">
                        {refundIndexMap.get(r.id) ?? "—"}
                    </span>
                ),
            },
            {
                key: "refund_number",
                label: "Refund",
                sortable: true,
                cell: (r) => (
                    <span className="font-mono text-xs font-medium text-foreground">
                        {r.refund_number}
                    </span>
                ),
            },
            {
                key: "status",
                label: "Status",
                sortable: true,
                cell: (r) => <StatusIndicator status={r.status} />,
            },
            {
                key: "amount",
                label: `Amount (${credit.currency})`,
                align: "right",
                sortable: true,
                cell: (r) => (
                    <span className="font-mono text-xs font-semibold tabular-nums text-amber-700 dark:text-amber-400">
                        {formatMoney(r.amount)}
                    </span>
                ),
            },
        ],
        [refundIndexMap, credit.currency],
    );

    /* ---------- KPI Cards ---------- */

    const stats = useMemo(
        () => [
            {
                id: "amount",
                title: "Amount",
                icon: CircleDollarSign,
                value: `${credit.currency} ${formatMoney(totalAmount)}`,
                hint: credit.credit_number,
                accent: true,
            },
            {
                id: "used",
                title: "Applied",
                icon: Wallet,
                value: `${credit.currency} ${formatMoney(usedAmount)}`,
                hint: `${applications.length} ${applications.length === 1 ? "invoice" : "invoices"}`,
            },
            {
                id: "refunded",
                title: "Refunded",
                icon: FileText,
                value: `${credit.currency} ${formatMoney(refundedAmount)}`,
                hint: `${refunds.length} ${refunds.length === 1 ? "refund" : "refunds"}`,
            },
            {
                id: "balance",
                title: "Available",
                icon: PiggyBank,
                value: `${credit.currency} ${formatMoney(balanceAmount)}`,
                hint: balanceAmount > 0 ? "Ready to apply" : "Fully utilized",
                tone: balanceAmount > 0 ? ("success" as const) : undefined,
            },
        ],
        [
            credit.currency,
            credit.credit_number,
            totalAmount,
            usedAmount,
            refundedAmount,
            balanceAmount,
            applications.length,
            refunds.length,
        ],
    );

    const tabs: {
        id: CreditTab;
        label: string;
        icon: React.ComponentType<{ className?: string }>;
        count?: number;
    }[] = [
        {
            id: "applications",
            label: "Applications",
            icon: Layers,
            count: applications.length,
        },
        {
            id: "refunds",
            label: "Refunds",
            icon: Undo2,
            count: refunds.length,
        },
        {
            id: "breakdown",
            label: "Breakdown",
            icon: PieChart,
        },
        {
            id: "details",
            label: "Details",
            icon: Info,
        },
    ];

    /* ---------- Actions ---------- */

    const confirmCancel = () => {
        if (cancelling) return;
        setCancelling(true);
        router.post(
            creditsCancel.url(credit.id),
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
        router.delete(creditsDestroy.url(credit.id), {
            preserveScroll: true,
            onSuccess: () => setDeleteOpen(false),
            onFinish: () => setDeleting(false),
        });
    };

    return (
        <>
            <Head title={credit.credit_number} />

            <div className="mx-auto w-full max-w-5xl space-y-5 p-4 md:p-6">
                <PageHeader
                    title={credit.credit_number}
                    icon={
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                            <PiggyBank className="h-5 w-5" />
                        </div>
                    }
                    meta={
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted-foreground">
                            <span>
                                {credit.student?.full_name ??
                                    credit.student?.admission_number ??
                                    "—"}
                            </span>
                            <span aria-hidden="true">·</span>
                            <StatusIndicator status={credit.status} />
                            <span aria-hidden="true">·</span>
                            <span className="capitalize">
                                {credit.source_type}
                            </span>
                        </div>
                    }
                    actions={
                        <div className="flex flex-wrap items-center gap-2">
                            <Button variant="outline" size="sm" asChild>
                                <Link href={creditsIndex().url}>
                                    <ArrowLeft className="mr-1.5 h-3.5 w-3.5" />
                                    Back
                                </Link>
                            </Button>

                            {can.apply && (
                                <Button
                                    size="sm"
                                    onClick={() => setApplyOpen(true)}
                                >
                                    <Plus className="mr-1.5 h-3.5 w-3.5" />
                                    Apply to Invoice
                                </Button>
                            )}

                            {balanceAmount > 0 && can.apply && (
                                <Button variant="outline" size="sm" asChild>
                                    <Link
                                        href={
                                            refundsCreate({
                                                query: {
                                                    student_credit_id:
                                                        credit.id,
                                                },
                                            }).url
                                        }
                                    >
                                        <Undo2 className="mr-1.5 h-3.5 w-3.5" />
                                        Refund
                                    </Link>
                                </Button>
                            )}

                            {can.cancel && (
                                <Button
                                    variant="outline"
                                    size="sm"
                                    className="text-amber-700 hover:bg-amber-500/10 hover:text-amber-700"
                                    onClick={() => setCancelOpen(true)}
                                >
                                    <Ban className="mr-1.5 h-3.5 w-3.5" />
                                    Cancel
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

                {/* Row 2: Tab Bar + Panels */}
                <div className="space-y-4">
                    <div
                        className="flex flex-wrap items-center gap-1 rounded-xl border border-border bg-muted/40 p-1"
                        role="tablist"
                        aria-label="Student credit sections"
                    >
                        {tabs.map((tab) => {
                            const Icon = tab.icon;
                            const isActive = activeTab === tab.id;
                            return (
                                <button
                                    key={tab.id}
                                    type="button"
                                    role="tab"
                                    id={`credit-tab-${tab.id}`}
                                    aria-selected={isActive}
                                    aria-controls={`credit-panel-${tab.id}`}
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

                    {/* Tab: Applications */}
                    {activeTab === "applications" && (
                        <section
                            id="credit-panel-applications"
                            role="tabpanel"
                            aria-labelledby="credit-tab-applications"
                            className="overflow-hidden rounded-xl border border-border bg-card"
                        >
                            <div className="flex items-center justify-between gap-3 border-b border-border px-6 py-4">
                                <div>
                                    <h2 className="text-sm font-semibold text-foreground">
                                        Invoice applications
                                    </h2>
                                    <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                                        {applications.length}{" "}
                                        {applications.length === 1
                                            ? "invoice"
                                            : "invoices"}{" "}
                                        settled using this credit
                                    </p>
                                </div>
                                <span className="font-mono text-xs font-semibold tabular-nums text-foreground">
                                    {utilizedPct}% utilized
                                </span>
                            </div>

                            <DataTable<ApplicationItem, DataTableFilters>
                                className="rounded-none border-0"
                                paginator={applicationsPaginator}
                                filters={appFilters}
                                columns={applicationColumns}
                                routeAction={routeAction}
                                rowKey={(a) => a.id}
                                density="compact"
                                verticalAlign="middle"
                                defaultSort="applied_at"
                                defaultDir="desc"
                                pageSizeOptions={[10, 25]}
                                showSearch={false}
                                showFilters={false}
                                showDensityToggle={false}
                                emptyIcon={Layers}
                                emptyTitle="No invoice applications yet"
                                emptyDescription="This credit has not been applied to any invoice yet."
                                onChange={(patch) =>
                                    setAppFilters((prev) => ({
                                        ...prev,
                                        ...patch,
                                        page: Number(patch.page) || 1,
                                    }))
                                }
                                onPageChange={(page) =>
                                    setAppFilters((prev) => ({ ...prev, page }))
                                }
                            />

                            {totalAmount > 0 && (
                                <div className="flex flex-col gap-2 border-t border-border bg-muted/40 px-6 py-3.5 text-xs sm:flex-row sm:items-center sm:justify-between">
                                    <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-muted-foreground tabular-nums">
                                        <span>
                                            Applied:{" "}
                                            <span className="font-mono font-medium text-emerald-700 dark:text-emerald-400">
                                                {credit.currency}{" "}
                                                {formatMoney(usedAmount)}
                                            </span>
                                        </span>
                                        <span>
                                            Refunded:{" "}
                                            <span className="font-mono font-medium text-amber-700 dark:text-amber-400">
                                                {credit.currency}{" "}
                                                {formatMoney(refundedAmount)}
                                            </span>
                                        </span>
                                        <span>
                                            Available:{" "}
                                            <span className="font-mono font-medium text-sky-700 dark:text-sky-400">
                                                {credit.currency}{" "}
                                                {formatMoney(balanceAmount)}
                                            </span>
                                        </span>
                                    </div>
                                    <div className="flex items-baseline gap-2 sm:text-right">
                                        <span className="font-medium text-muted-foreground">
                                            Credit total
                                        </span>
                                        <span className="font-mono text-sm font-semibold tabular-nums text-foreground">
                                            {credit.currency}{" "}
                                            {formatMoney(totalAmount)}
                                        </span>
                                    </div>
                                </div>
                            )}
                        </section>
                    )}

                    {/* Tab: Refunds */}
                    {activeTab === "refunds" && (
                        <section
                            id="credit-panel-refunds"
                            role="tabpanel"
                            aria-labelledby="credit-tab-refunds"
                            className="overflow-hidden rounded-xl border border-border bg-card"
                        >
                            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-6 py-4">
                                <div>
                                    <h2 className="text-sm font-semibold text-foreground">
                                        Refund history
                                    </h2>
                                    <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                                        {refunds.length}{" "}
                                        {refunds.length === 1
                                            ? "refund"
                                            : "refunds"}{" "}
                                        issued from this credit
                                    </p>
                                </div>
                                {balanceAmount > 0 && can.apply && (
                                    <Button variant="outline" size="sm" asChild>
                                        <Link
                                            href={
                                                refundsCreate({
                                                    query: {
                                                        student_credit_id:
                                                            credit.id,
                                                    },
                                                }).url
                                            }
                                        >
                                            <Undo2 className="mr-1.5 h-3.5 w-3.5" />
                                            Issue Refund
                                        </Link>
                                    </Button>
                                )}
                            </div>

                            <DataTable<RefundItem, DataTableFilters>
                                className="rounded-none border-0"
                                paginator={refundsPaginator}
                                filters={refundFilters}
                                columns={refundColumns}
                                routeAction={routeAction}
                                rowKey={(r) => r.id}
                                density="compact"
                                verticalAlign="middle"
                                defaultSort=""
                                defaultDir="asc"
                                pageSizeOptions={[10, 25]}
                                showSearch={false}
                                showFilters={false}
                                showDensityToggle={false}
                                emptyIcon={Undo2}
                                emptyTitle="No refunds recorded"
                                emptyDescription="No portion of this student credit has been refunded."
                                onChange={(patch) =>
                                    setRefundFilters((prev) => ({
                                        ...prev,
                                        ...patch,
                                        page: Number(patch.page) || 1,
                                    }))
                                }
                                onPageChange={(page) =>
                                    setRefundFilters((prev) => ({
                                        ...prev,
                                        page,
                                    }))
                                }
                            />

                            {refunds.length > 0 && (
                                <div className="flex items-center justify-between border-t border-border bg-muted/40 px-6 py-3.5 text-xs">
                                    <span className="font-medium text-muted-foreground">
                                        Total refunded
                                    </span>
                                    <span className="font-mono text-sm font-semibold tabular-nums text-amber-700 dark:text-amber-400">
                                        {credit.currency}{" "}
                                        {formatMoney(refundedAmount)}
                                    </span>
                                </div>
                            )}
                        </section>
                    )}

                    {/* Tab: Breakdown */}
                    {activeTab === "breakdown" && (
                        <section
                            id="credit-panel-breakdown"
                            role="tabpanel"
                            aria-labelledby="credit-tab-breakdown"
                            className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-12"
                        >
                            <div className="flex flex-col justify-between gap-5 rounded-xl border border-border bg-card p-6 lg:col-span-6">
                                <div>
                                    <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                                        <PieChart className="h-4 w-4 text-primary" />
                                        Credit utilization
                                    </h2>
                                    <p className="mt-0.5 text-xs text-muted-foreground">
                                        Share applied, refunded, and remaining
                                        available balance
                                    </p>
                                </div>
                                <CreditUtilizationDonutChart
                                    total={totalAmount}
                                    used={usedAmount}
                                    refunded={refundedAmount}
                                    balance={balanceAmount}
                                    currency={credit.currency}
                                />
                            </div>

                            <div className="flex flex-col justify-between gap-4 rounded-xl border border-border bg-card p-6 lg:col-span-6">
                                <div>
                                    <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                                        <Wallet className="h-4 w-4 text-primary" />
                                        Credit ledger
                                    </h2>
                                    <p className="mt-0.5 text-xs text-muted-foreground">
                                        Balance summary for{" "}
                                        {credit.credit_number}
                                    </p>
                                </div>

                                <div className="space-y-2.5 text-sm">
                                    <div className="flex items-center justify-between">
                                        <span className="text-muted-foreground">
                                            Original credit
                                        </span>
                                        <span className="font-mono text-xs font-medium tabular-nums text-foreground">
                                            {credit.currency}{" "}
                                            {formatMoney(totalAmount)}
                                        </span>
                                    </div>
                                    <div className="flex items-center justify-between">
                                        <span className="text-muted-foreground">
                                            Applied to invoices
                                        </span>
                                        <span className="font-mono text-xs tabular-nums text-emerald-700 dark:text-emerald-400">
                                            - {credit.currency}{" "}
                                            {formatMoney(usedAmount)}
                                        </span>
                                    </div>
                                    <div className="flex items-center justify-between">
                                        <span className="text-muted-foreground">
                                            Refunded
                                        </span>
                                        <span className="font-mono text-xs tabular-nums text-amber-700 dark:text-amber-400">
                                            - {credit.currency}{" "}
                                            {formatMoney(refundedAmount)}
                                        </span>
                                    </div>
                                    <div className="flex items-center justify-between border-t border-border pt-2.5 text-base font-semibold">
                                        <span>Available balance</span>
                                        <span
                                            className={cn(
                                                "font-mono tabular-nums",
                                                balanceAmount > 0
                                                    ? "text-sky-700 dark:text-sky-400"
                                                    : "text-muted-foreground",
                                            )}
                                        >
                                            {credit.currency}{" "}
                                            {formatMoney(balanceAmount)}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </section>
                    )}

                    {/* Tab: Details */}
                    {activeTab === "details" && (
                        <section
                            id="credit-panel-details"
                            role="tabpanel"
                            aria-labelledby="credit-tab-details"
                            className="space-y-5"
                        >
                            <div className="overflow-hidden rounded-xl border border-border bg-card">
                                <div className="border-b border-border px-6 py-4">
                                    <h2 className="text-sm font-semibold text-foreground">
                                        Credit details
                                    </h2>
                                    <p className="mt-0.5 text-xs text-muted-foreground">
                                        Student ownership, origin record, and
                                        status metadata
                                    </p>
                                </div>

                                <dl className="grid grid-cols-1 divide-y divide-border sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-3">
                                    <div className="border-b border-border px-6 py-4 sm:border-r">
                                        <dt className="text-xs text-muted-foreground">
                                            Student
                                        </dt>
                                        <dd className="mt-1 text-sm font-medium text-foreground">
                                            {credit.student?.full_name ??
                                                credit.student
                                                    ?.admission_number ??
                                                "—"}
                                        </dd>
                                    </div>
                                    <div className="border-b border-border px-6 py-4 lg:border-r">
                                        <dt className="text-xs text-muted-foreground">
                                            Admission number
                                        </dt>
                                        <dd className="mt-1 font-mono text-sm font-medium text-foreground">
                                            {credit.student?.admission_number ??
                                                "—"}
                                        </dd>
                                    </div>
                                    <div className="border-b border-border px-6 py-4 sm:border-r lg:border-r-0">
                                        <dt className="text-xs text-muted-foreground">
                                            Status
                                        </dt>
                                        <dd className="mt-1.5">
                                            <StatusIndicator
                                                status={credit.status}
                                            />
                                        </dd>
                                    </div>
                                    <div className="border-b border-border px-6 py-4 sm:border-b-0 sm:border-r">
                                        <dt className="text-xs text-muted-foreground">
                                            Source
                                        </dt>
                                        <dd className="mt-1 text-sm font-medium capitalize text-foreground">
                                            {credit.source_type}
                                        </dd>
                                    </div>
                                    <div className="border-b border-border px-6 py-4 sm:border-b-0 lg:border-r">
                                        <dt className="text-xs text-muted-foreground">
                                            Source payment
                                        </dt>
                                        <dd className="mt-1">
                                            {credit.payment ? (
                                                <Link
                                                    href={`/payments/${credit.payment.id}`}
                                                    className="font-mono text-sm font-medium text-primary hover:underline"
                                                >
                                                    {
                                                        credit.payment
                                                            .receipt_number
                                                    }
                                                </Link>
                                            ) : (
                                                <span className="text-sm text-muted-foreground">
                                                    —
                                                </span>
                                            )}
                                        </dd>
                                    </div>
                                    <div className="px-6 py-4">
                                        <dt className="text-xs text-muted-foreground">
                                            Created
                                        </dt>
                                        <dd className="mt-1 text-sm font-medium tabular-nums text-foreground">
                                            {formatDate(credit.created_at)}
                                        </dd>
                                    </div>
                                </dl>
                            </div>

                            <div className="rounded-xl border border-border bg-card p-6">
                                <h2 className="text-sm font-semibold text-foreground">
                                    Notes
                                </h2>
                                <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">
                                    {credit.notes?.trim()
                                        ? credit.notes
                                        : "No notes were recorded for this student credit."}
                                </p>
                            </div>
                        </section>
                    )}
                </div>
            </div>

            <ApplyCreditDialog
                open={applyOpen}
                onOpenChange={setApplyOpen}
                credit={credit}
                openInvoices={open_invoices}
                onSuccess={() => setApplyOpen(false)}
            />

            {/* Cancel confirm */}
            <AlertDialog open={cancelOpen} onOpenChange={setCancelOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Cancel credit?</AlertDialogTitle>
                        <AlertDialogDescription>
                            You are about to cancel{" "}
                            <strong>{credit.credit_number}</strong>. Only
                            credits that have never been used or refunded can be
                            cancelled.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={cancelling}>
                            Keep Credit
                        </AlertDialogCancel>
                        <AlertDialogAction
                            onClick={(e) => {
                                e.preventDefault();
                                confirmCancel();
                            }}
                            disabled={cancelling}
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                        >
                            {cancelling ? "Cancelling..." : "Cancel Credit"}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>

            {/* Delete confirm */}
            <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Delete credit?</AlertDialogTitle>
                        <AlertDialogDescription>
                            You are about to delete{" "}
                            <strong>{credit.credit_number}</strong>. Only
                            credits that have never been used or refunded can be
                            deleted.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={deleting}>
                            Keep Credit
                        </AlertDialogCancel>
                        <AlertDialogAction
                            onClick={(e) => {
                                e.preventDefault();
                                confirmDelete();
                            }}
                            disabled={deleting}
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                        >
                            {deleting ? "Deleting..." : "Delete Credit"}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
}

StudentCreditShow.layout = {
    breadcrumbs: [
        { title: "Student Credits", href: "/student-credits" },
        { title: "Details", href: "#" },
    ],
};
