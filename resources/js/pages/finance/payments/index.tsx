// resources/js/Pages/tenant/finance/payments/index.tsx
import { Head, Link, router, usePage } from "@inertiajs/react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
    Banknote,
    CheckCircle2,
    CircleDollarSign,
    CreditCard,
    Eye,
    Plus,
    Printer,
    ReceiptText,
    RotateCcw,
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
import {
    PaymentReceiptDialog,
    printPaymentReceipt,
    type ReceiptFormat,
    type ReceiptInstitution,
} from "./receipt";
import { Button } from "@/components/ui/button";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

import {
    index as paymentsIndex,
    create as paymentsCreate,
    show as paymentsShow,
} from "@/routes/payments";

import type { Payment, PaymentMethodOption } from "@/types/finance";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

interface PaymentFilters extends DataTableFilters {
    status?: string;
    payment_method_id?: string;
}

interface PaymentSummary {
    total_count?: number;
    total_amount?: number | string;
    allocated_amount?: number | string;
    unallocated_amount?: number | string;
    currency?: string;
}

interface PaymentFormOptions {
    payment_methods?: PaymentMethodOption[];
}

interface Props {
    payments: LengthAwarePaginator<Payment>;
    filters?: PaymentFilters;
    summary?: PaymentSummary | null;
    options?: PaymentFormOptions | null;
    can?: {
        create?: boolean;
    };
}

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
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

function getSavedReceiptFormat(): ReceiptFormat {
    try {
        const stored = window.localStorage.getItem("finance_receipt_format_v1");
        if (stored === "a4" || stored === "thermal") return stored;
    } catch {
        // Ignore storage errors (private mode / restricted frames)
    }
    return "a4";
}

/** Unboxed status dot indicator (zero-pill hairline convention) */
function StatusIndicator({ status }: { status: string }) {
    const key = String(status ?? "").toLowerCase();
    const meta = STATUS_META[key] ?? {
        label: key
            ? key
                  .replace(/[_-]+/g, " ")
                  .replace(/\b\w/g, (c) => c.toUpperCase())
            : "Unknown",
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

/* -------------------------------------------------------------------------- */
/* Page Component                                                             */
/* -------------------------------------------------------------------------- */

export default function PaymentsIndex({
    payments,
    filters = {},
    summary = null,
    options = null,
    can = { create: true },
}: Props) {
    const { flash, institution, user, auth } = usePage<{
        flash?: {
            toast?: {
                type?: "success" | "error" | "warning" | "info";
                message?: string;
            } | null;
            print_payment_id?: number | string | null;
        } | null;
        institution?: ReceiptInstitution | null;
        user?: { name?: string | null } | null;
        auth?: { user?: { name?: string | null } | null } | null;
    }>().props;
    const printedBy = user?.name ?? auth?.user?.name ?? null;

    const paymentMethods = useMemo<PaymentMethodOption[]>(
        () => options?.payment_methods ?? [],
        [options?.payment_methods],
    );

    // Single shared receipt dialog for the entire table (avoids mounting N dialogs)
    const [receiptPayment, setReceiptPayment] = useState<Payment | null>(null);
    const [receiptAutoPrint, setReceiptAutoPrint] = useState(false);
    const autoHandledRef = useRef(false);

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

    // Auto-launch print dialog if redirected here with ?print_id={id} or flash.print_payment_id
    useEffect(() => {
        if (autoHandledRef.current || typeof window === "undefined") return;

        const params = new URLSearchParams(window.location.search);
        const queryPrintId = params.get("print_id");
        const targetId = flash?.print_payment_id ?? queryPrintId;
        if (!targetId) return;

        const match = (payments.data ?? []).find(
            (p) => String(p.id) === String(targetId),
        );
        if (!match) return;

        autoHandledRef.current = true;
        setReceiptPayment(match);
        setReceiptAutoPrint(true);

        if (queryPrintId) {
            const url = new URL(window.location.href);
            url.searchParams.delete("print_id");
            window.history.replaceState(
                {},
                "",
                url.pathname + url.search + url.hash,
            );
        }
    }, [flash?.print_payment_id, payments.data]);

    const rows = useMemo(() => payments.data ?? [], [payments.data]);

    /* ---------- KPI Summary (server summary or honest visible-page rollup) ---------- */

    const stats = useMemo(() => {
        const fallbackCurrency = rows[0]?.currency ?? "";
        const currency = summary?.currency ?? fallbackCurrency;

        if (summary) {
            return [
                {
                    id: "count",
                    title: "Payments",
                    icon: ReceiptText,
                    value: summary.total_count ?? payments.total ?? rows.length,
                    hint: "Total matching records",
                    accent: true,
                },
                {
                    id: "total",
                    title: "Collected",
                    icon: CircleDollarSign,
                    value: `${currency ? `${currency} ` : ""}${formatMoney(summary.total_amount)}`,
                    hint: "Gross receipts",
                },
                {
                    id: "allocated",
                    title: "Allocated",
                    icon: CheckCircle2,
                    value: `${currency ? `${currency} ` : ""}${formatMoney(summary.allocated_amount)}`,
                    hint: "Applied to invoices",
                    tone: "success" as const,
                },
                {
                    id: "unallocated",
                    title: "Unallocated",
                    icon: CreditCard,
                    value: `${currency ? `${currency} ` : ""}${formatMoney(summary.unallocated_amount)}`,
                    hint: "Held as student credit",
                    tone:
                        toNumber(summary.unallocated_amount) > 0
                            ? ("warning" as const)
                            : undefined,
                },
            ];
        }

        let pageTotal = 0;
        let pageAllocated = 0;
        let pageUnallocated = 0;
        for (const p of rows) {
            pageTotal += toNumber(p.amount);
            pageAllocated += toNumber(p.allocated_amount);
            pageUnallocated += toNumber(p.unallocated_amount);
        }

        return [
            {
                id: "count",
                title: "Payments",
                icon: ReceiptText,
                value: payments.total ?? rows.length,
                hint: `Showing ${rows.length} on this page`,
                accent: true,
            },
            {
                id: "total",
                title: "Page total",
                icon: Banknote,
                value: `${currency ? `${currency} ` : ""}${formatMoney(pageTotal)}`,
                hint: "Visible rows total",
            },
            {
                id: "allocated",
                title: "Allocated",
                icon: CheckCircle2,
                value: `${currency ? `${currency} ` : ""}${formatMoney(pageAllocated)}`,
                hint: "On this page",
                tone: pageAllocated > 0 ? ("success" as const) : undefined,
            },
            {
                id: "unallocated",
                title: "Unallocated",
                icon: CreditCard,
                value: `${currency ? `${currency} ` : ""}${formatMoney(pageUnallocated)}`,
                hint: "Credit on this page",
                tone: pageUnallocated > 0 ? ("warning" as const) : undefined,
            },
        ];
    }, [rows, summary, payments.total]);

    /* ---------- Server-side Filter Helpers ---------- */

    const applyFilter = useCallback(
        (patch: Partial<PaymentFilters>) => {
            const merged: Record<string, string | number> = {};
            const next = { ...filters, ...patch, page: 1 };

            Object.entries(next).forEach(([k, v]) => {
                if (v !== undefined && v !== null && v !== "" && v !== "all") {
                    merged[k] = typeof v === "number" ? v : String(v);
                }
            });

            router.get(paymentsIndex().url, merged, {
                preserveState: true,
                preserveScroll: true,
                replace: true,
            });
        },
        [filters],
    );

    const hasExtraFilters = Boolean(
        filters.status || filters.payment_method_id,
    );

    const routeAction: RouteAction = useMemo(
        () => ({
            url: () => paymentsIndex().url,
            method: "get",
        }),
        [],
    );

    /* ---------- DataTable Columns ---------- */

    const columns: DataTableColumn<Payment>[] = useMemo(
        () => [
            {
                key: "receipt_number",
                label: "Receipt",
                sortable: true,
                minWidth: "150px",
                cell: (p) => (
                    <Link
                        href={paymentsShow(p.id).url}
                        className="font-mono text-xs font-semibold text-primary hover:underline"
                        onClick={(e) => e.stopPropagation()}
                    >
                        {p.receipt_number}
                    </Link>
                ),
            },
            {
                key: "student",
                label: "Student",
                minWidth: "190px",
                cell: (p) => (
                    <div className="min-w-0">
                        <div className="truncate text-sm font-medium text-foreground">
                            {p.student?.full_name ??
                                p.student?.admission_number ??
                                "—"}
                        </div>
                        {p.student?.admission_number && (
                            <div className="font-mono text-[11px] text-muted-foreground">
                                {p.student.admission_number}
                            </div>
                        )}
                    </div>
                ),
            },
            {
                key: "payment_method",
                label: "Method",
                cell: (p) => (
                    <div className="text-xs">
                        <div className="font-medium text-foreground">
                            {p.payment_method?.name ?? "—"}
                        </div>
                        {p.reference_number && (
                            <div className="font-mono text-[11px] text-muted-foreground">
                                {p.reference_number}
                            </div>
                        )}
                    </div>
                ),
            },
            {
                key: "paid_at",
                label: "Paid date",
                sortable: true,
                cell: (p) => (
                    <span className="whitespace-nowrap text-xs tabular-nums text-muted-foreground">
                        {formatDate(p.paid_at)}
                    </span>
                ),
            },
            {
                key: "status",
                label: "Status",
                sortable: true,
                cell: (p) => <StatusIndicator status={p.status} />,
            },
            {
                key: "amount",
                label: "Amount",
                align: "right",
                sortable: true,
                className: "whitespace-nowrap",
                cell: (p) => (
                    <span className="font-mono text-xs font-semibold tabular-nums text-foreground">
                        {p.currency} {formatMoney(p.amount)}
                    </span>
                ),
            },
        ],
        [],
    );

    const openReceiptPreview = (payment: Payment) => {
        setReceiptAutoPrint(false);
        setReceiptPayment(payment);
    };

    return (
        <>
            <Head title="Payments" />

            <div className="mx-auto w-full max-w-6xl space-y-5 p-4 md:p-6">
                <PageHeader
                    title="Payments"
                    icon={
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                            <Banknote className="h-5 w-5" />
                        </div>
                    }
                    meta={
                        <p className="text-xs text-muted-foreground">
                            Track recorded student receipts, inspect invoice
                            allocations, and print A4 or 80mm thermal receipts.
                        </p>
                    }
                    actions={
                        can.create !== false ? (
                            <Button size="sm" asChild>
                                <Link href={paymentsCreate().url}>
                                    <Plus className="mr-1.5 h-3.5 w-3.5" />
                                    Record Payment
                                </Link>
                            </Button>
                        ) : undefined
                    }
                />

                {/* Row 1: 4 Aligned KPI Summary Cards */}
                <StatsCards data={stats} cols={4} />

                {/* Row 2: Searchable Payments DataTable */}
                <DataTable<Payment, PaymentFilters>
                    paginator={payments}
                    filters={filters}
                    columns={columns}
                    routeAction={routeAction}
                    rowKey={(p) => p.id}
                    showSearch={true}
                    searchPlaceholder="Search receipt, student, or reference…"
                    density="compact"
                    verticalAlign="middle"
                    stickyActions={true}
                    actionsHeader="Actions"
                    emptyIcon={ReceiptText}
                    emptyTitle="No payments found"
                    emptyDescription="Try adjusting your search or filter criteria, or record a new payment."
                    toolbar={
                        <div className="flex flex-wrap items-center gap-2">
                            <Select
                                value={filters.status || "all"}
                                onValueChange={(v) =>
                                    applyFilter({
                                        status: v === "all" ? "" : v,
                                    })
                                }
                            >
                                <SelectTrigger className="h-9 w-[140px] text-xs">
                                    <SelectValue placeholder="All statuses" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">
                                        All statuses
                                    </SelectItem>
                                    <SelectItem value="completed">
                                        Completed
                                    </SelectItem>
                                    <SelectItem value="pending">
                                        Pending
                                    </SelectItem>
                                    <SelectItem value="failed">
                                        Failed
                                    </SelectItem>
                                    <SelectItem value="reversed">
                                        Reversed
                                    </SelectItem>
                                </SelectContent>
                            </Select>

                            <Select
                                value={filters.payment_method_id || "all"}
                                onValueChange={(v) =>
                                    applyFilter({
                                        payment_method_id: v === "all" ? "" : v,
                                    })
                                }
                            >
                                <SelectTrigger className="h-9 w-[180px] text-xs">
                                    <SelectValue placeholder="All methods" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">
                                        All methods
                                    </SelectItem>
                                    {paymentMethods.length === 0 ? (
                                        <div className="px-3 py-2 text-xs text-muted-foreground">
                                            No methods configured
                                        </div>
                                    ) : (
                                        paymentMethods.map((m) => (
                                            <SelectItem
                                                key={String(m.value)}
                                                value={String(m.value)}
                                            >
                                                {m.label}
                                            </SelectItem>
                                        ))
                                    )}
                                </SelectContent>
                            </Select>

                            {hasExtraFilters && (
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={() =>
                                        applyFilter({
                                            status: "",
                                            payment_method_id: "",
                                        })
                                    }
                                >
                                    <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
                                    Reset
                                </Button>
                            )}
                        </div>
                    }
                    actions={(p) => (
                        <div className="inline-flex items-center justify-end gap-0.5">
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-muted-foreground hover:text-foreground"
                                title="Preview & print receipt"
                                aria-label={`Preview receipt ${p.receipt_number}`}
                                onClick={(e) => {
                                    e.stopPropagation();
                                    openReceiptPreview(p);
                                }}
                            >
                                <Printer className="h-4 w-4" />
                            </Button>

                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-muted-foreground hover:text-primary"
                                title="Direct print receipt"
                                aria-label={`Quick print receipt ${p.receipt_number}`}
                                onClick={(e) => {
                                    e.stopPropagation();
                                    printPaymentReceipt(p, {
                                        format: getSavedReceiptFormat(),
                                        institution,
                                        printedBy,
                                    });
                                }}
                            >
                                <ReceiptText className="h-4 w-4" />
                            </Button>

                            <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-muted-foreground hover:text-foreground"
                                asChild
                            >
                                <Link
                                    href={paymentsShow(p.id).url}
                                    title="View payment details"
                                    aria-label={`View ${p.receipt_number}`}
                                    onClick={(e) => e.stopPropagation()}
                                >
                                    <Eye className="h-4 w-4" />
                                </Link>
                            </Button>
                        </div>
                    )}
                />
            </div>

            {/* Single shared Receipt Preview & Print Dialog */}
            {receiptPayment && (
                <PaymentReceiptDialog
                    open={Boolean(receiptPayment)}
                    onOpenChange={(open) => {
                        if (!open) {
                            setReceiptPayment(null);
                            setReceiptAutoPrint(false);
                        }
                    }}
                    payment={receiptPayment}
                    autoPrint={receiptAutoPrint}
                    institution={institution}
                    printedBy={printedBy}
                />
            )}
        </>
    );
}

PaymentsIndex.layout = {
    breadcrumbs: [
        { title: "Finance", href: "/finance" },
        { title: "Payments", href: "#" },
    ],
};
