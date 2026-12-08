import { Head, Link, router, usePage } from "@inertiajs/react";
import {
    useCallback,
    useEffect,
    useMemo,
    useState,
    type ComponentType,
} from "react";
import {
    CheckCircle,
    CheckCircle2,
    CircleDollarSign,
    Clock,
    CreditCard,
    Eye,
    Loader2,
    Pencil,
    Plus,
    Receipt,
    RotateCcw,
    Trash2,
    Wallet,
    XCircle,
} from "lucide-react";
import { toast } from "sonner";

import { DataTable } from "@/components/data-table";
import type {
    DataTableColumn,
    DataTableFilters,
    RouteAction,
} from "@/types/data-table";

import { PageHeader } from "@/components/page-header";
import { StatsCards, type StatCardData } from "@/components/stats-cards";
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

import { cn, formatCurrency, formatDate, formatTime } from "@/lib/utils";

import {
    index as paymentsIndex,
    destroy as paymentsDestroy,
    show as paymentsShow,
} from "@/routes/payments";

import type {
    PaginatedData,
    InvoiceRef,
    Payment,
    PaymentDetails,
    PaymentMethodField,
    PaymentMethodRef,
    PaymentStatus,
} from "@/types";
import { PaymentFormDialog } from "@/components/modals/landlord/payment-form-dialog";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

interface PaymentFiltersFull extends DataTableFilters {
    status: "" | PaymentStatus;
    invoice_id: number | string | "";
    date_from: string;
    date_to: string;
}

interface Props {
    payments: PaginatedData<Payment>;
    filters?: Partial<PaymentFiltersFull>;
    invoices: InvoiceRef[];
    paymentMethods: PaymentMethodRef[];
}

interface PaymentStats {
    total_collected: number;
    total_pending: number;
    completed_count: number;
    failed_count: number;
    refunded_count: number;
    total_count: number;
}

interface StatusConfig {
    label: string;
    className: string;
    icon: ComponentType<{ className?: string }>;
}

type QueryParams = Record<string, string | number | boolean>;

/* -------------------------------------------------------------------------- */
/* Defaults                                                                   */
/* -------------------------------------------------------------------------- */

const PAYMENT_STATUSES: PaymentStatus[] = [
    "pending",
    "completed",
    "failed",
    "refunded",
];

const DEFAULT_FILTERS: PaymentFiltersFull = {
    search: "",
    status: "",
    invoice_id: "",
    date_from: "",
    date_to: "",
    sort: "",
    dir: "desc",
    per_page: 10,
};

/* -------------------------------------------------------------------------- */
/* Filter helpers                                                             */
/* -------------------------------------------------------------------------- */

function resolveFilters(
    filters?: Partial<PaymentFiltersFull>,
): PaymentFiltersFull {
    const status = filters?.status ?? "";

    return {
        search: filters?.search ?? "",
        status: PAYMENT_STATUSES.includes(status as PaymentStatus)
            ? (status as PaymentStatus)
            : "",
        invoice_id: filters?.invoice_id ?? "",
        date_from: filters?.date_from ?? "",
        date_to: filters?.date_to ?? "",
        sort: filters?.sort ?? "",
        dir:
            filters?.dir === "asc" || filters?.dir === "desc"
                ? filters.dir
                : DEFAULT_FILTERS.dir,
        per_page: filters?.per_page ?? DEFAULT_FILTERS.per_page,
    };
}

/* -------------------------------------------------------------------------- */
/* Invoice helpers                                                            */
/* -------------------------------------------------------------------------- */

function getInvoiceAmountDue(invoice: {
    total: number | string;
    amount_paid?: number | string | null;
    amount_due?: number | string | null;
}): number {
    if (invoice.amount_due !== undefined && invoice.amount_due !== null) {
        return Math.max(0, Number(invoice.amount_due));
    }

    const total = Number(invoice.total ?? 0);
    const amountPaid = Number(invoice.amount_paid ?? 0);

    return Math.max(0, total - amountPaid);
}

/* -------------------------------------------------------------------------- */
/* Stats                                                                      */
/* -------------------------------------------------------------------------- */

function computeStats(payments: Payment[]): PaymentStats {
    return payments.reduce<PaymentStats>(
        (totals, payment) => {
            const amount = Number(payment.amount ?? 0);

            switch (payment.status) {
                case "completed":
                    totals.total_collected += amount;
                    totals.completed_count += 1;
                    break;
                case "pending":
                    totals.total_pending += amount;
                    break;
                case "failed":
                    totals.failed_count += 1;
                    break;
                case "refunded":
                    totals.refunded_count += 1;
                    break;
            }

            totals.total_count += 1;
            return totals;
        },
        {
            total_collected: 0,
            total_pending: 0,
            completed_count: 0,
            failed_count: 0,
            refunded_count: 0,
            total_count: 0,
        },
    );
}

/* -------------------------------------------------------------------------- */
/* Payment details display helper                                             */
/* -------------------------------------------------------------------------- */

function getPaymentLabel(payment: Payment): {
    primary: string;
    secondary: string;
    primaryKey: string | null;
} {
    const details: PaymentDetails = payment.payment_details ?? {};
    const fields: PaymentMethodField[] =
        payment.payment_method?.config?.fields ?? [];

    const labelFor = (key: string, fallback: string): string => {
        const field = fields.find((f) => f.key === key);
        return field?.label ?? fallback;
    };

    const preferredKeys = ["transaction_id", "reference"];
    const preferredKey = preferredKeys.find(
        (key) =>
            details[key] !== null &&
            details[key] !== undefined &&
            details[key] !== "",
    );

    const primaryKey =
        preferredKey ??
        Object.keys(details).find(
            (key) =>
                details[key] !== null &&
                details[key] !== undefined &&
                details[key] !== "",
        ) ??
        null;

    const primary = primaryKey
        ? `${labelFor(primaryKey, primaryKey)}: ${String(details[primaryKey])}`
        : `#${payment.id}`;

    const secondary = payment.payment_method?.name ?? "—";

    return { primary, secondary, primaryKey };
}

/* -------------------------------------------------------------------------- */
/* Status                                                                     */
/* -------------------------------------------------------------------------- */

const STATUS_MAP: Record<PaymentStatus, StatusConfig> = {
    pending: {
        label: "Pending",
        className: "bg-yellow-100 text-yellow-800",
        icon: Clock,
    },
    completed: {
        label: "Completed",
        className: "bg-green-100 text-green-800",
        icon: CheckCircle,
    },
    failed: {
        label: "Failed",
        className: "bg-red-100 text-red-800",
        icon: XCircle,
    },
    refunded: {
        label: "Refunded",
        className: "bg-gray-100 text-gray-800",
        icon: RotateCcw,
    },
};

function StatusBadge({ status }: { status: PaymentStatus }) {
    const config = STATUS_MAP[status] ?? STATUS_MAP.pending;
    const Icon = config.icon;

    return (
        <span
            className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium",
                config.className,
            )}
        >
            <Icon className="h-3 w-3" />
            {config.label}
        </span>
    );
}

/* -------------------------------------------------------------------------- */
/* Page                                                                       */
/* -------------------------------------------------------------------------- */

export default function PaymentIndex({
    payments,
    filters,
    invoices = [],
    paymentMethods = [],
}: Props) {
    const { flash } = usePage<{
        flash?: {
            success?: string | null;
            error?: string | null;
        } | null;
    }>().props;

    const resolvedFilters = useMemo(() => resolveFilters(filters), [filters]);

    const records = payments?.data ?? [];

    /* ---------------------------------------------------------------------- */
    /* Dialog and deletion state                                               */
    /* ---------------------------------------------------------------------- */

    const [paymentDialogOpen, setPaymentDialogOpen] = useState(false);
    const [editTarget, setEditTarget] = useState<Payment | null>(null);

    const [deleteTarget, setDeleteTarget] = useState<Payment | null>(null);
    const [deleting, setDeleting] = useState(false);

    /* ---------------------------------------------------------------------- */
    /* Notifications                                                           */
    /* ---------------------------------------------------------------------- */

    useEffect(() => {
        if (flash?.success) {
            toast.success(flash.success);
        }

        if (flash?.error) {
            toast.error(flash.error);
        }
    }, [flash?.success, flash?.error]);

    /* ---------------------------------------------------------------------- */
    /* Routes                                                                  */
    /* ---------------------------------------------------------------------- */

    const routeAction: RouteAction = useMemo(
        () => ({
            url: (params) =>
                paymentsIndex({
                    query: (params ?? {}) as QueryParams,
                }).url,
        }),
        [],
    );

    /* ---------------------------------------------------------------------- */
    /* Reload                                                                  */
    /* ---------------------------------------------------------------------- */

    const reloadAll = useCallback(() => {
        router.reload({
            only: ["payments", "invoices", "paymentMethods"],
        });
    }, []);

    /* ---------------------------------------------------------------------- */
    /* Payment dialog handlers                                                 */
    /* ---------------------------------------------------------------------- */

    const openCreateDialog = useCallback(() => {
        setEditTarget(null);
        setPaymentDialogOpen(true);
    }, []);

    const openEditDialog = useCallback((payment: Payment) => {
        setEditTarget(payment);
        setPaymentDialogOpen(true);
    }, []);

    const closePaymentDialog = useCallback(() => {
        setPaymentDialogOpen(false);
        setEditTarget(null);
    }, []);

    const handlePaymentDialogChange = useCallback((open: boolean) => {
        setPaymentDialogOpen(open);

        if (!open) {
            setEditTarget(null);
        }
    }, []);

    const handlePaymentSuccess = useCallback(() => {
        closePaymentDialog();
        reloadAll();
    }, [closePaymentDialog, reloadAll]);

    /* ---------------------------------------------------------------------- */
    /* Invoice options for editing                                             */
    /* ---------------------------------------------------------------------- */

    const invoicesForEdit = useMemo<InvoiceRef[]>(() => {
        const invoice = editTarget?.invoice;

        if (!invoice) {
            return invoices;
        }

        const exists = invoices.some((item) => item.id === invoice.id);

        if (exists) {
            return invoices;
        }

        const amountPaid = Number(invoice.amount_paid ?? 0);
        const total = Number(invoice.total ?? 0);

        return [
            {
                ...invoice,
                id: invoice.id,
                invoice_number: invoice.invoice_number,
                total,
                amount_paid: amountPaid,
                amount_due: getInvoiceAmountDue({
                    total,
                    amount_paid: amountPaid,
                    amount_due: invoice.amount_due,
                }),
            } as InvoiceRef,
            ...invoices,
        ];
    }, [invoices, editTarget]);

    /* ---------------------------------------------------------------------- */
    /* Delete                                                                  */
    /* ---------------------------------------------------------------------- */

    const confirmDelete = useCallback(() => {
        if (!deleteTarget || deleting) {
            return;
        }

        setDeleting(true);

        router.delete(paymentsDestroy(deleteTarget.id).url, {
            preserveScroll: true,

            onSuccess: () => {
                setDeleteTarget(null);
                toast.success("Payment deleted successfully.");
                reloadAll();
            },

            onError: () => {
                toast.error("Failed to delete payment.");
            },

            onFinish: () => {
                setDeleting(false);
            },
        });
    }, [deleteTarget, deleting, reloadAll]);

    /* ---------------------------------------------------------------------- */
    /* Statistics (computed client-side from the current page)                 */
    /* ---------------------------------------------------------------------- */

    const resolvedStats = useMemo<PaymentStats>(
        () => computeStats(records),
        [records],
    );

    const statCards: StatCardData[] = useMemo(
        () => [
            {
                id: "collected",
                label: "Collected (Page)",
                value: formatCurrency(resolvedStats.total_collected),
                icon: CheckCircle2,
                tone: "success",
                accent: true,
            },
            {
                id: "pending",
                label: "Pending (Page)",
                value: formatCurrency(resolvedStats.total_pending),
                icon: Clock,
                tone: "warning",
            },
            {
                id: "completed",
                label: "Completed (Page)",
                value: String(resolvedStats.completed_count),
                icon: Receipt,
            },
            {
                id: "failed",
                label: "Failed (Page)",
                value: String(resolvedStats.failed_count),
                icon: XCircle,
                tone: "danger",
            },
        ],
        [resolvedStats],
    );

    /* ---------------------------------------------------------------------- */
    /* Columns                                                                 */
    /* ---------------------------------------------------------------------- */

    const columns: DataTableColumn<Payment>[] = useMemo(
        () => [
            {
                key: "details",
                label: "Payment",
                icon: CreditCard,
                headerClassName: "w-[24%]",
                cell: (payment) => {
                    const { primary, secondary } = getPaymentLabel(payment);

                    return (
                        <div className="min-w-0">
                            <div className="truncate font-medium text-foreground">
                                {primary}
                            </div>

                            <div className="truncate text-xs text-muted-foreground">
                                {secondary}
                            </div>
                        </div>
                    );
                },
            },
            {
                key: "invoice",
                label: "Invoice",
                icon: Receipt,
                headerClassName: "hidden w-[18%] md:table-cell",
                className: "hidden md:table-cell",
                cell: (payment) => {
                    const invoice = payment.invoice;

                    if (!invoice) {
                        return (
                            <span className="text-sm text-muted-foreground">
                                —
                            </span>
                        );
                    }

                    const amountDue = getInvoiceAmountDue(invoice);

                    return (
                        <div className="min-w-0">
                            <div className="truncate font-mono text-xs text-foreground">
                                {invoice.invoice_number || "—"}
                            </div>

                            <div className="truncate text-xs text-muted-foreground">
                                {formatCurrency(
                                    amountDue,
                                    invoice.currency ?? "KES",
                                )}{" "}
                                due
                            </div>
                        </div>
                    );
                },
            },
            {
                key: "payment_date",
                label: "Date & Time",
                sortable: true,
                icon: Clock,
                headerClassName: "hidden w-[14%] sm:table-cell",
                className: "hidden sm:table-cell",
                cell: (payment) => (
                    <span className="text-sm text-foreground">
                        {formatDate(payment.payment_date) || "—"}
                        <br />
                        {formatTime(payment.payment_date) || "—"}
                    </span>
                ),
            },
            {
                key: "amount",
                label: "Amount",
                sortable: true,
                icon: CircleDollarSign,
                headerClassName: "w-[16%]",
                cell: (payment) => (
                    <div className="min-w-0">
                        <div className="font-medium text-foreground">
                            {formatCurrency(
                                payment.amount,
                                payment.invoice?.currency ?? "KES",
                            )}
                        </div>

                        <div className="truncate text-xs text-muted-foreground">
                            {payment.payment_method?.name || "—"}
                        </div>
                    </div>
                ),
            },
            {
                key: "status",
                label: "Status",
                sortable: true,
                icon: CheckCircle2,
                headerClassName: "w-[14%]",
                cell: (payment) => <StatusBadge status={payment.status} />,
            },
        ],
        [],
    );

    /* ---------------------------------------------------------------------- */
    /* Active filters                                                          */
    /* ---------------------------------------------------------------------- */

    const hasActiveFilters = Boolean(
        resolvedFilters.search ||
        resolvedFilters.status ||
        resolvedFilters.invoice_id !== "" ||
        resolvedFilters.date_from ||
        resolvedFilters.date_to,
    );

    /* ---------------------------------------------------------------------- */
    /* Delete dialog label                                                     */
    /* ---------------------------------------------------------------------- */

    const deleteLabel = deleteTarget ? getPaymentLabel(deleteTarget) : null;

    /* ---------------------------------------------------------------------- */
    /* Render                                                                  */
    /* ---------------------------------------------------------------------- */

    return (
        <>
            <Head title="Payments" />

            <div className="mx-auto w-full max-w-7xl space-y-5 p-4 md:p-6">
                <PageHeader
                    title="Payments"
                    icon={
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground ring-1 ring-primary/20">
                            <Wallet className="h-6 w-6" />
                        </div>
                    }
                    meta={
                        <p className="text-sm text-muted-foreground">
                            Record and reconcile invoice payments across
                            tenants.
                        </p>
                    }
                    actions={
                        <Button
                            onClick={openCreateDialog}
                            disabled={invoices.length === 0}
                        >
                            <Plus className="mr-2 h-4 w-4" />
                            Record Payment
                        </Button>
                    }
                />

                <StatsCards data={statCards} />

                <DataTable<Payment, PaymentFiltersFull>
                    paginator={payments}
                    filters={resolvedFilters}
                    columns={columns}
                    routeAction={routeAction}
                    rowKey={(payment) => payment.id}
                    searchPlaceholder="Search by transaction ID, invoice, or notes…"
                    emptyIcon={Wallet}
                    emptyTitle="No payments found"
                    emptyDescription={
                        hasActiveFilters
                            ? "Try adjusting your filters."
                            : "Record your first payment to get started."
                    }
                    emptyAction={
                        <Button
                            size="sm"
                            onClick={openCreateDialog}
                            disabled={invoices.length === 0}
                        >
                            <Plus className="mr-2 h-4 w-4" />
                            Record Payment
                        </Button>
                    }
                    actions={(payment) => (
                        <>
                            <Button
                                asChild
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8"
                            >
                                <Link
                                    href={paymentsShow(payment.id).url}
                                    aria-label={`View payment ${payment.id}`}
                                >
                                    <Eye className="h-4 w-4" />
                                </Link>
                            </Button>

                            <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8"
                                onClick={() => openEditDialog(payment)}
                                disabled={deleting}
                                aria-label={`Edit payment ${payment.id}`}
                            >
                                <Pencil className="h-4 w-4" />
                            </Button>

                            <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                                onClick={() => setDeleteTarget(payment)}
                                disabled={deleting}
                                aria-label={`Delete payment ${payment.id}`}
                            >
                                <Trash2 className="h-4 w-4" />
                            </Button>
                        </>
                    )}
                />

                {invoices.length === 0 && (
                    <p className="text-sm text-muted-foreground">
                        There are currently no outstanding invoices available
                        for payment.
                    </p>
                )}
            </div>

            {/* ---------------------------------------------------------------- */}
            {/* Shared create / edit payment dialog                              */}
            {/* ---------------------------------------------------------------- */}

            <PaymentFormDialog
                open={paymentDialogOpen}
                onOpenChange={handlePaymentDialogChange}
                mode={editTarget ? "edit" : "create"}
                payment={editTarget ?? undefined}
                invoices={editTarget ? invoicesForEdit : invoices}
                paymentMethods={paymentMethods}
                onSuccess={handlePaymentSuccess}
                onCancel={closePaymentDialog}
            />

            {/* ---------------------------------------------------------------- */}
            {/* Delete confirmation                                              */}
            {/* ---------------------------------------------------------------- */}

            <AlertDialog
                open={!!deleteTarget}
                onOpenChange={(open) => {
                    if (!open && !deleting) {
                        setDeleteTarget(null);
                    }
                }}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Delete payment?</AlertDialogTitle>

                        <AlertDialogDescription>
                            This will remove the payment record. If the payment
                            was completed, the invoice balance may increase.
                            {deleteLabel && (
                                <>
                                    {" "}
                                    Payment:{" "}
                                    <strong>{deleteLabel.primary}</strong>.
                                </>
                            )}
                        </AlertDialogDescription>
                    </AlertDialogHeader>

                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={deleting}>
                            Cancel
                        </AlertDialogCancel>

                        <AlertDialogAction
                            onClick={(event) => {
                                event.preventDefault();
                                confirmDelete();
                            }}
                            disabled={deleting}
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                        >
                            {deleting ? (
                                <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    Deleting…
                                </>
                            ) : (
                                "Delete"
                            )}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
}

/* -------------------------------------------------------------------------- */
/* Layout                                                                     */
/* -------------------------------------------------------------------------- */

PaymentIndex.layout = {
    breadcrumbs: [
        {
            title: "Payments",
            href: "/payments",
        },
    ],
};
