import { Head, Link, router, usePage } from "@inertiajs/react";
import {
    useCallback,
    useEffect,
    useMemo,
    useState,
    type ComponentType,
} from "react";

import {
    AlertCircle,
    CalendarDays,
    CheckCircle2,
    Clock,
    Eye,
    FileText,
    Loader2,
    Pencil,
    Plus,
    Receipt,
    Trash2,
    Wallet,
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

import { cn, formatCurrency, todayISO } from "@/lib/utils";

import {
    index as invoicesIndex,
    create as invoicesCreate,
    show as invoicesShow,
    edit as invoicesEdit,
    destroy as invoicesDestroy,
} from "@/routes/invoices";

import type { Invoice, InvoicePaymentStatus } from "@/types/invoice";
import type { InvoiceStatus } from "@/types/enums";
import type { PaginatedData } from "@/types";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

type InvoiceDisplayStatus = InvoiceStatus | "overdue";

interface InvoiceFiltersFull extends DataTableFilters {
    status: "" | InvoiceStatus;
    tenant_id: number | string | "";
    date_from: string;
    date_to: string;
    overdue: boolean;
}

interface StatusConfig {
    label: string;
    className: string;
    icon: ComponentType<{ className?: string }>;
}

interface InvoiceStatistics {
    total_outstanding: number;
    total_paid: number;
    overdue_count: number;
    draft_count: number;
}

interface Props {
    invoices: PaginatedData<Invoice>;
    filters?: Partial<InvoiceFiltersFull>;
}

type QueryParams = Record<string, string | number | boolean>;

/* -------------------------------------------------------------------------- */
/* Constants                                                                  */
/* -------------------------------------------------------------------------- */

const INVOICE_STATUSES: InvoiceStatus[] = [
    "draft",
    "issued",
    "partially_paid",
    "paid",
    "cancelled",
];

const DEFAULT_FILTERS: InvoiceFiltersFull = {
    search: "",
    status: "",
    tenant_id: "",
    date_from: "",
    date_to: "",
    overdue: false,
    sort: "",
    dir: "desc",
    per_page: 10,
};

/* -------------------------------------------------------------------------- */
/* Filter helpers                                                             */
/* -------------------------------------------------------------------------- */

function resolveFilters(
    filters?: Partial<InvoiceFiltersFull>,
): InvoiceFiltersFull {
    const status = filters?.status ?? "";

    return {
        search: filters?.search ?? "",
        status: INVOICE_STATUSES.includes(status as InvoiceStatus)
            ? (status as InvoiceStatus)
            : "",

        tenant_id: filters?.tenant_id ?? "",
        date_from: filters?.date_from ?? "",
        date_to: filters?.date_to ?? "",

        overdue: Boolean(filters?.overdue),

        sort: filters?.sort ?? "",

        dir:
            filters?.dir === "asc" || filters?.dir === "desc"
                ? filters.dir
                : DEFAULT_FILTERS.dir,

        per_page: filters?.per_page ?? DEFAULT_FILTERS.per_page,
    };
}

function buildInvoiceQuery(
    filters: InvoiceFiltersFull,
    overdue = filters.overdue,
): QueryParams {
    const params: QueryParams = {
        per_page: filters.per_page ?? 10,
        dir: filters.dir,
        overdue,
    };

    if (filters.search) {
        params.search = filters.search;
    }

    if (filters.status) {
        params.status = filters.status;
    }

    if (filters.tenant_id !== "") {
        params.tenant_id = filters.tenant_id;
    }

    if (filters.date_from) {
        params.date_from = filters.date_from;
    }

    if (filters.date_to) {
        params.date_to = filters.date_to;
    }

    if (filters.sort) {
        params.sort = filters.sort;
    }

    return params;
}

/* -------------------------------------------------------------------------- */
/* Financial helpers                                                          */
/* -------------------------------------------------------------------------- */

function getInvoiceTotal(invoice: Invoice): number {
    return Math.max(0, Number(invoice.total ?? 0));
}

function getInvoicePaid(invoice: Invoice): number {
    if (invoice.amount_paid != null) {
        return Math.max(0, Number(invoice.amount_paid));
    }

    return Math.max(
        0,
        (invoice.payments ?? [])
            .filter((payment) => payment.status === "completed")
            .reduce((sum, payment) => sum + Number(payment.amount ?? 0), 0),
    );
}

function getInvoiceBalance(invoice: Invoice): number {
    if (invoice.amount_due != null) {
        return Math.max(0, Number(invoice.amount_due));
    }

    return Math.max(0, getInvoiceTotal(invoice) - getInvoicePaid(invoice));
}

function getInvoicePaymentStatus(invoice: Invoice): InvoicePaymentStatus {
    const total = getInvoiceTotal(invoice);
    const paid = getInvoicePaid(invoice);
    const balance = getInvoiceBalance(invoice);

    if (total > 0 && balance <= 0) {
        return "paid";
    }

    if (paid > 0) {
        return "partially_paid";
    }

    return "unpaid";
}

/* -------------------------------------------------------------------------- */
/* Outstanding and overdue                                                    */
/* -------------------------------------------------------------------------- */

function isInvoiceOutstanding(invoice: Invoice): boolean {
    return (
        invoice.status !== "draft" &&
        invoice.status !== "cancelled" &&
        getInvoiceBalance(invoice) > 0
    );
}

function isInvoiceOverdue(invoice: Invoice): boolean {
    if (!isInvoiceOutstanding(invoice) || !invoice.due_date) {
        return false;
    }

    return invoice.due_date.slice(0, 10) < todayISO();
}

/* -------------------------------------------------------------------------- */
/* Invoice display status                                                     */
/* -------------------------------------------------------------------------- */

function getInvoiceDisplayStatus(invoice: Invoice): InvoiceDisplayStatus {
    if (invoice.status === "draft" || invoice.status === "cancelled") {
        return invoice.status;
    }

    if (isInvoiceOverdue(invoice)) {
        return "overdue";
    }

    if (invoice.status === "paid") {
        return "paid";
    }

    if (invoice.status === "partially_paid") {
        return "partially_paid";
    }

    const paymentStatus = getInvoicePaymentStatus(invoice);

    if (paymentStatus === "paid") {
        return "paid";
    }

    if (paymentStatus === "partially_paid") {
        return "partially_paid";
    }

    return "issued";
}

/* -------------------------------------------------------------------------- */
/* Date formatting                                                            */
/* -------------------------------------------------------------------------- */

function formatInvoiceDate(date: string | null | undefined): string {
    if (!date) {
        return "—";
    }

    const datePart = date.slice(0, 10);
    const parsed = new Date(`${datePart}T00:00:00`);

    if (Number.isNaN(parsed.getTime())) {
        return "—";
    }

    return new Intl.DateTimeFormat("en-KE", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    }).format(parsed);
}

/* -------------------------------------------------------------------------- */
/* Status styles                                                              */
/* -------------------------------------------------------------------------- */

const STATUS_STYLES: Record<InvoiceDisplayStatus, StatusConfig> = {
    draft: {
        label: "Draft",
        className: "bg-muted text-muted-foreground",
        icon: FileText,
    },

    issued: {
        label: "Issued",
        className:
            "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300",
        icon: Clock,
    },

    partially_paid: {
        label: "Partially Paid",
        className:
            "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300",
        icon: Wallet,
    },

    paid: {
        label: "Paid",
        className:
            "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300",
        icon: CheckCircle2,
    },

    overdue: {
        label: "Overdue",
        className: "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300",
        icon: AlertCircle,
    },

    cancelled: {
        label: "Cancelled",
        className: "bg-muted text-muted-foreground line-through",
        icon: AlertCircle,
    },
};

/* -------------------------------------------------------------------------- */
/* Status badge                                                               */
/* -------------------------------------------------------------------------- */

function StatusBadge({ status }: { status: InvoiceDisplayStatus }) {
    const config = STATUS_STYLES[status];
    const Icon = config.icon;

    return (
        <span
            className={cn(
                "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium",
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

export default function InvoiceIndex({ invoices, filters }: Props) {
    const { flash } = usePage<{
        flash?: {
            success?: string | null;
            error?: string | null;
        } | null;
    }>().props;

    const resolvedFilters = useMemo(() => resolveFilters(filters), [filters]);

    const [deleteTarget, setDeleteTarget] = useState<Invoice | null>(null);
    const [deleting, setDeleting] = useState(false);

    const records = invoices?.data ?? [];

    /* ---------------------------------------------------------------------- */
    /* Notifications                                                          */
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
    /* Statistics                                                             */
    /* ---------------------------------------------------------------------- */

    const resolvedStats = useMemo<InvoiceStatistics>(() => {
        return records.reduce<InvoiceStatistics>(
            (totals, invoice) => {
                const excluded =
                    invoice.status === "draft" ||
                    invoice.status === "cancelled";

                return {
                    total_outstanding:
                        totals.total_outstanding +
                        (isInvoiceOutstanding(invoice)
                            ? getInvoiceBalance(invoice)
                            : 0),

                    total_paid:
                        totals.total_paid +
                        (!excluded ? getInvoicePaid(invoice) : 0),

                    overdue_count:
                        totals.overdue_count +
                        (isInvoiceOverdue(invoice) ? 1 : 0),

                    draft_count:
                        totals.draft_count +
                        (invoice.status === "draft" ? 1 : 0),
                };
            },
            {
                total_outstanding: 0,
                total_paid: 0,
                overdue_count: 0,
                draft_count: 0,
            },
        );
    }, [records]);

    const statCards: StatCardData[] = useMemo(
        () => [
            {
                id: "outstanding",
                label: "Outstanding (Page)",
                value: formatCurrency(resolvedStats.total_outstanding, "KES"),
                icon: Clock,
                tone: "warning",
                accent: true,
            },

            {
                id: "collected",
                label: "Collected (Page)",
                value: formatCurrency(resolvedStats.total_paid, "KES"),
                icon: CheckCircle2,
                tone: "success",
            },

            {
                id: "overdue",
                label: "Overdue (Page)",
                value: String(resolvedStats.overdue_count),
                icon: AlertCircle,
                tone: "danger",
            },

            {
                id: "drafts",
                label: "Drafts (Page)",
                value: String(resolvedStats.draft_count),
                icon: FileText,
            },
        ],
        [resolvedStats],
    );

    /* ---------------------------------------------------------------------- */
    /* Routes                                                                 */
    /* ---------------------------------------------------------------------- */

    const routeAction: RouteAction = useMemo(
        () => ({
            url: (params) =>
                invoicesIndex({
                    query: (params ?? {}) as QueryParams,
                }).url,
        }),
        [],
    );

    /* ---------------------------------------------------------------------- */
    /* Delete                                                                 */
    /* ---------------------------------------------------------------------- */

    const confirmDelete = useCallback(() => {
        if (!deleteTarget || deleting) {
            return;
        }

        setDeleting(true);

        router.delete(invoicesDestroy(deleteTarget.id).url, {
            preserveScroll: true,

            onSuccess: () => {
                setDeleteTarget(null);
                toast.success("Invoice deleted successfully.");
            },

            onError: () => {
                toast.error("Failed to delete invoice.");
            },

            onFinish: () => {
                setDeleting(false);
            },
        });
    }, [deleteTarget, deleting]);

    /* ---------------------------------------------------------------------- */
    /* Overdue filter                                                         */
    /* ---------------------------------------------------------------------- */

    const toggleOverdue = useCallback(() => {
        const params = buildInvoiceQuery(
            resolvedFilters,
            !resolvedFilters.overdue,
        );

        router.get(invoicesIndex({ query: params }).url, undefined, {
            preserveScroll: true,
            preserveState: true,
            replace: true,
        });
    }, [resolvedFilters]);

    /* ---------------------------------------------------------------------- */
    /* Active filters                                                         */
    /* ---------------------------------------------------------------------- */

    const hasActiveFilters = Boolean(
        resolvedFilters.search ||
        resolvedFilters.status ||
        resolvedFilters.overdue ||
        resolvedFilters.tenant_id !== "" ||
        resolvedFilters.date_from ||
        resolvedFilters.date_to,
    );

    /* ---------------------------------------------------------------------- */
    /* Table columns                                                          */
    /* ---------------------------------------------------------------------- */

    const columns: DataTableColumn<Invoice>[] = useMemo(
        () => [
            {
                key: "invoice_number",
                label: "Invoice",
                sortable: true,
                icon: Receipt,
                headerClassName: "w-[20%]",

                cell: (invoice) => (
                    <div className="min-w-0 space-y-1">
                        <Link
                            href={invoicesShow(invoice.id).url}
                            className="truncate font-semibold text-foreground hover:underline"
                        >
                            {invoice.invoice_number}
                        </Link>

                        <div className="text-xs text-muted-foreground">
                            {invoice.currency || "KES"}
                        </div>
                    </div>
                ),
            },

            {
                key: "tenant",
                label: "Tenant",
                icon: FileText,
                headerClassName: "hidden w-[20%] md:table-cell",
                className: "hidden md:table-cell",

                cell: (invoice) => (
                    <div className="min-w-0 space-y-1">
                        <div className="truncate font-medium text-foreground">
                            {invoice.tenant?.name ?? "—"}
                        </div>

                        <div className="truncate text-xs text-muted-foreground">
                            {invoice.tenant?.email ?? "—"}
                        </div>
                    </div>
                ),
            },

            {
                key: "invoice_date",
                label: "Invoice Date",
                sortable: true,
                icon: CalendarDays,
                headerClassName: "hidden w-[15%] sm:table-cell",
                className: "hidden sm:table-cell",

                cell: (invoice) => (
                    <div className="space-y-1">
                        <div className="text-sm text-foreground">
                            {formatInvoiceDate(invoice.invoice_date)}
                        </div>

                        <div className="text-xs text-muted-foreground">
                            Due: {formatInvoiceDate(invoice.due_date)}
                        </div>
                    </div>
                ),
            },

            {
                key: "total",
                label: "Invoice Amount",
                sortable: true,
                icon: Wallet,
                headerClassName: "w-[27%]",

                cell: (invoice) => {
                    const total = getInvoiceTotal(invoice);
                    const paid = getInvoicePaid(invoice);
                    const balance = getInvoiceBalance(invoice);

                    return (
                        <div className="min-w-0 space-y-1.5">
                            <div className="font-semibold tabular-nums text-foreground">
                                {formatCurrency(total, invoice.currency)}
                            </div>

                            <div className="flex flex-wrap gap-x-2 gap-y-1 text-xs">
                                <span className="text-emerald-600 dark:text-emerald-400">
                                    Paid:{" "}
                                    {formatCurrency(paid, invoice.currency)}
                                </span>

                                <span className="text-muted-foreground">
                                    Balance:
                                </span>

                                <span
                                    className={cn(
                                        "font-medium tabular-nums",
                                        balance > 0
                                            ? "text-amber-600 dark:text-amber-400"
                                            : "text-emerald-600 dark:text-emerald-400",
                                    )}
                                >
                                    {formatCurrency(balance, invoice.currency)}
                                </span>
                            </div>
                        </div>
                    );
                },
            },

            {
                key: "status",
                label: "Status",
                sortable: true,
                icon: CheckCircle2,
                headerClassName: "w-[15%]",

                cell: (invoice) => (
                    <StatusBadge status={getInvoiceDisplayStatus(invoice)} />
                ),
            },
        ],
        [],
    );

    /* ---------------------------------------------------------------------- */
    /* Render                                                                 */
    /* ---------------------------------------------------------------------- */

    return (
        <>
            <Head title="Invoices" />

            <div className="mx-auto w-full max-w-7xl space-y-5 p-4 md:p-6">
                <PageHeader
                    title="Invoices"
                    icon={
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground ring-1 ring-primary/20">
                            <Receipt className="h-6 w-6" />
                        </div>
                    }
                    meta={
                        <p className="text-sm text-muted-foreground">
                            Track billing, payments, and outstanding balances
                            across tenants.
                        </p>
                    }
                    actions={
                        <Button asChild>
                            <Link href={invoicesCreate().url}>
                                <Plus className="mr-2 h-4 w-4" />
                                Create Invoice
                            </Link>
                        </Button>
                    }
                />

                <StatsCards data={statCards} />

                <DataTable<Invoice, InvoiceFiltersFull>
                    paginator={invoices}
                    filters={resolvedFilters}
                    columns={columns}
                    routeAction={routeAction}
                    rowKey={(invoice) => invoice.id}
                    searchPlaceholder="Search by invoice number or tenant…"
                    emptyIcon={Receipt}
                    emptyTitle="No invoices found"
                    emptyDescription={
                        hasActiveFilters
                            ? "Try adjusting your filters."
                            : "Get started by creating your first invoice."
                    }
                    emptyAction={
                        <Button asChild size="sm">
                            <Link href={invoicesCreate().url}>
                                <Plus className="mr-2 h-4 w-4" />
                                Create Invoice
                            </Link>
                        </Button>
                    }
                    toolbar={
                        <Button
                            variant={
                                resolvedFilters.overdue ? "default" : "outline"
                            }
                            size="sm"
                            onClick={toggleOverdue}
                            className="h-9"
                            aria-pressed={resolvedFilters.overdue}
                        >
                            <AlertCircle className="mr-1.5 h-3.5 w-3.5" />
                            Overdue
                        </Button>
                    }
                    actions={(invoice) => (
                        <>
                            <Button
                                asChild
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8"
                            >
                                <Link
                                    href={invoicesShow(invoice.id).url}
                                    aria-label={`View ${invoice.invoice_number}`}
                                >
                                    <Eye className="h-4 w-4" />
                                </Link>
                            </Button>

                            <Button
                                asChild
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8"
                            >
                                <Link
                                    href={invoicesEdit(invoice.id).url}
                                    aria-label={`Edit ${invoice.invoice_number}`}
                                >
                                    <Pencil className="h-4 w-4" />
                                </Link>
                            </Button>

                            <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                                onClick={() => setDeleteTarget(invoice)}
                                disabled={
                                    deleting || invoice.status !== "draft"
                                }
                                aria-label={`Delete ${invoice.invoice_number}`}
                                title={
                                    invoice.status !== "draft"
                                        ? "Only draft invoices can be deleted"
                                        : "Delete invoice"
                                }
                            >
                                <Trash2 className="h-4 w-4" />
                            </Button>
                        </>
                    )}
                />
            </div>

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
                        <AlertDialogTitle>Delete invoice?</AlertDialogTitle>

                        <AlertDialogDescription>
                            This will remove{" "}
                            <strong>{deleteTarget?.invoice_number}</strong>.
                            Only draft invoices can be deleted.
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

InvoiceIndex.layout = {
    breadcrumbs: [
        {
            title: "Invoices",
            href: "/invoices",
        },
    ],
};
