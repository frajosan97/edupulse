// resources/js/Pages/tenant/finance/fee-invoices/index.tsx
import { Head, Link, router, usePage } from "@inertiajs/react";
import {
    useCallback,
    useEffect,
    useMemo,
    useState,
    type ComponentType,
} from "react";
import {
    Ban,
    CheckCircle2,
    CircleDollarSign,
    Clock,
    Eye,
    FileText,
    Loader2,
    Pencil,
    Plus,
    Send,
    Trash2,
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
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

import {
    index as invoicesIndex,
    show as invoicesShow,
    generatePage as invoicesGenerateForm,
    issue as invoicesIssue,
    cancel as invoicesCancel,
    destroy as invoicesDestroy,
    bulkIssue as invoicesBulkIssue,
    bulkCancel as invoicesBulkCancel,
    bulkDestroy as invoicesBulkDestroy,
} from "@/routes/fee-invoices";

import type {
    FeeInvoice,
    FeeInvoiceFormOptions,
    FeeInvoiceStatus,
} from "@/types/finance";
import type { PaginatedData } from "@/types";

import FeeInvoiceDialog from "@/components/modals/tenant/finance/fee-invoice-dialog";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

type InvoiceStatusFilter = FeeInvoiceStatus | "overdue" | "";

interface FeeInvoiceLocalFilters extends DataTableFilters {
    status: InvoiceStatusFilter;
    student_id: number | "";
    academic_year_id: number | "";
    academic_period_id: number | "";
    trashed: "" | "only" | "with";
}

interface RowAbilities {
    update: boolean;
    delete: boolean;
    issue: boolean;
    cancel: boolean;
}

interface GenerationResult {
    created: Array<{
        student_id: number;
        student: string;
        invoice_id: number;
        invoice_number: string;
        structure: string;
        total: number;
    }>;
    skipped: Array<{
        student_id: number;
        student: string;
        reason: string;
    }>;
}

interface Props {
    invoices: PaginatedData<FeeInvoice>;
    filters?: Partial<FeeInvoiceLocalFilters>;
    options?: FeeInvoiceFormOptions;
    can: { create: boolean };
    abilities?: Record<number, RowAbilities>;
    generation_result?: GenerationResult | null;
}

interface StatusConfig {
    label: string;
    className: string;
    icon: ComponentType<{ className?: string }>;
}

type QueryParams = Record<string, string | number | boolean>;

/* -------------------------------------------------------------------------- */
/* Constants                                                                  */
/* -------------------------------------------------------------------------- */

const STATUSES: FeeInvoiceStatus[] = [
    "draft",
    "issued",
    "partially_paid",
    "paid",
    "cancelled",
];

const DEFAULT_FILTERS: FeeInvoiceLocalFilters = {
    search: "",
    status: "",
    student_id: "",
    academic_year_id: "",
    academic_period_id: "",
    trashed: "",
    sort: "invoice_date",
    dir: "desc",
    per_page: 25,
};

const NONE = "__none__";

const STATUS_CONFIG: Record<string, StatusConfig> = {
    draft: {
        label: "Draft",
        className:
            "border-amber-500/20 bg-amber-500/10 text-amber-700 dark:text-amber-400",
        icon: FileText,
    },
    issued: {
        label: "Issued",
        className:
            "border-sky-500/20 bg-sky-500/10 text-sky-600 dark:text-sky-400",
        icon: Send,
    },
    partially_paid: {
        label: "Partially paid",
        className:
            "border-orange-500/20 bg-orange-500/10 text-orange-700 dark:text-orange-400",
        icon: Clock,
    },
    paid: {
        label: "Paid",
        className:
            "border-emerald-500/20 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
        icon: CheckCircle2,
    },
    cancelled: {
        label: "Cancelled",
        className: "border-border bg-muted text-muted-foreground",
        icon: XCircle,
    },
    overdue: {
        label: "Overdue",
        className:
            "border-rose-500/20 bg-rose-500/10 text-rose-600 dark:text-rose-400",
        icon: Clock,
    },
};

/* -------------------------------------------------------------------------- */
/* Filters                                                                    */
/* -------------------------------------------------------------------------- */

function resolveFilters(
    filters?: Partial<FeeInvoiceLocalFilters>,
): FeeInvoiceLocalFilters {
    const status = filters?.status ?? "";
    const validStatuses: string[] = [...STATUSES, "overdue"];
    return {
        search: filters?.search ?? "",
        status: validStatuses.includes(status as string)
            ? (status as InvoiceStatusFilter)
            : "",
        student_id: filters?.student_id ?? "",
        academic_year_id: filters?.academic_year_id ?? "",
        academic_period_id: filters?.academic_period_id ?? "",
        trashed:
            filters?.trashed === "only" || filters?.trashed === "with"
                ? filters.trashed
                : "",
        sort: filters?.sort || DEFAULT_FILTERS.sort,
        dir:
            filters?.dir === "asc" || filters?.dir === "desc"
                ? filters.dir
                : DEFAULT_FILTERS.dir,
        per_page: filters?.per_page ?? DEFAULT_FILTERS.per_page,
    };
}

function compactParams(
    obj: Record<string, unknown>,
): Record<string, string | number | boolean> {
    const out: Record<string, string | number | boolean> = {};
    for (const [k, v] of Object.entries(obj)) {
        if (v === undefined || v === null || v === "") continue;
        out[k] = v as string | number | boolean;
    }
    return out;
}

/* -------------------------------------------------------------------------- */
/* Badges / formatters                                                        */
/* -------------------------------------------------------------------------- */

function StatusBadge({ status }: { status: string }) {
    const config = STATUS_CONFIG[status] ?? {
        label: status,
        className: "border-border bg-muted text-muted-foreground",
        icon: XCircle,
    };
    const Icon = config.icon;
    return (
        <Badge
            variant="outline"
            className={cn("gap-1.5 font-medium", config.className)}
        >
            <Icon className="h-3 w-3" />
            {config.label}
        </Badge>
    );
}

function formatMoney(value: number | string | null | undefined): string {
    if (value === null || value === undefined) return "0.00";
    const n = typeof value === "string" ? Number(value) : value;
    if (Number.isNaN(n)) return "0.00";
    return n.toLocaleString(undefined, {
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

/* -------------------------------------------------------------------------- */
/* Filter bar + bulk toolbar                                                  */
/* -------------------------------------------------------------------------- */

interface FilterBarProps {
    filters: FeeInvoiceLocalFilters;
    routeAction: RouteAction;
    options?: FeeInvoiceFormOptions;
}

function InvoiceFilterBar({ filters, routeAction, options }: FilterBarProps) {
    const apply = useCallback(
        (patch: Partial<FeeInvoiceLocalFilters>) => {
            const next = compactParams({ ...filters, ...patch, page: "" });
            router.get(routeAction.url({} as never), next, {
                preserveState: true,
                preserveScroll: true,
                replace: true,
            });
        },
        [filters, routeAction],
    );

    const academicYears = options?.academic_years ?? [];

    return (
        <div className="flex flex-wrap items-center gap-2">
            <Select
                value={filters.status || NONE}
                onValueChange={(value) =>
                    apply({
                        status:
                            value === NONE
                                ? ""
                                : (value as InvoiceStatusFilter),
                    })
                }
            >
                <SelectTrigger className="h-9 w-full border-border bg-muted/50 sm:w-44">
                    <SelectValue placeholder="All statuses" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value={NONE}>All statuses</SelectItem>
                    {STATUSES.map((s) => (
                        <SelectItem key={s} value={s}>
                            {STATUS_CONFIG[s].label}
                        </SelectItem>
                    ))}
                    <SelectItem value="overdue">Overdue</SelectItem>
                </SelectContent>
            </Select>

            {academicYears.length > 0 && (
                <Select
                    value={
                        filters.academic_year_id === ""
                            ? NONE
                            : String(filters.academic_year_id)
                    }
                    onValueChange={(value) =>
                        apply({
                            academic_year_id:
                                value === NONE ? "" : Number(value),
                        })
                    }
                >
                    <SelectTrigger className="h-9 w-full border-border bg-muted/50 sm:w-52">
                        <SelectValue placeholder="All years" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value={NONE}>All years</SelectItem>
                        {academicYears.map((y) => (
                            <SelectItem key={y.value} value={String(y.value)}>
                                {y.label}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            )}
        </div>
    );
}

interface BulkBarProps {
    count: number;
    onClear: () => void;
    onBulkIssue: () => void;
    onBulkCancel: () => void;
    onBulkDelete: () => void;
    busy: boolean;
}

function BulkActionsBar({
    count,
    onClear,
    onBulkIssue,
    onBulkCancel,
    onBulkDelete,
    busy,
}: BulkBarProps) {
    if (count === 0) return null;

    return (
        <div className="flex flex-wrap items-center gap-2 rounded-lg border bg-muted/50 px-3 py-2">
            <Badge variant="outline" className="gap-1.5">
                {count} selected
            </Badge>

            <div className="flex-1" />

            <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onBulkIssue}
                disabled={busy}
                className="text-sky-600 hover:bg-sky-500/10 hover:text-sky-600"
            >
                {busy ? (
                    <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                ) : (
                    <Send className="mr-1.5 h-3.5 w-3.5" />
                )}
                Issue
            </Button>

            <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onBulkCancel}
                disabled={busy}
                className="text-amber-700 hover:bg-amber-500/10 hover:text-amber-700"
            >
                {busy ? (
                    <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                ) : (
                    <Ban className="mr-1.5 h-3.5 w-3.5" />
                )}
                Cancel
            </Button>

            <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onBulkDelete}
                disabled={busy}
                className="text-destructive hover:bg-destructive/10 hover:text-destructive"
            >
                {busy ? (
                    <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                ) : (
                    <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                )}
                Delete
            </Button>

            <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={onClear}
                disabled={busy}
            >
                Clear
            </Button>
        </div>
    );
}

/* -------------------------------------------------------------------------- */
/* Page                                                                       */
/* -------------------------------------------------------------------------- */

export default function FeeInvoiceIndex({
    invoices,
    filters,
    options,
    can,
    abilities = {},
    generation_result,
}: Props) {
    const { flash } = usePage<{
        flash?: {
            toast?: {
                type?: "success" | "error" | "warning" | "info";
                message?: string;
            } | null;
        } | null;
    }>().props;

    const resolvedFilters = useMemo(() => resolveFilters(filters), [filters]);

    const [editOpen, setEditOpen] = useState(false);
    const [editing, setEditing] = useState<FeeInvoice | null>(null);

    const [deleteTarget, setDeleteTarget] = useState<FeeInvoice | null>(null);
    const [deleting, setDeleting] = useState(false);

    const [issueTarget, setIssueTarget] = useState<FeeInvoice | null>(null);
    const [issuing, setIssuing] = useState(false);

    const [cancelTarget, setCancelTarget] = useState<FeeInvoice | null>(null);
    const [cancelling, setCancelling] = useState(false);

    /* ---------- Bulk selection + bulk action state ---------- */

    const [selectedIds, setSelectedIds] = useState<Array<string | number>>([]);
    const [bulkAction, setBulkAction] = useState<
        "issue" | "cancel" | "delete" | null
    >(null);
    const [bulkConfirmOpen, setBulkConfirmOpen] = useState(false);
    const [bulkBusy, setBulkBusy] = useState(false);

    /* ---------- Flash toasts ---------- */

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
    }, [flash?.toast?.message, flash?.toast?.type]);

    const routeAction: RouteAction = useMemo(
        () => ({
            url: (params) =>
                invoicesIndex({
                    query: (params ?? {}) as QueryParams,
                }).url,
        }),
        [],
    );

    /* ---------- Clear selection on page change ---------- */

    useEffect(() => {
        setSelectedIds([]);
    }, [invoices.current_page]);

    /* ---------- Row selectability ---------- */

    // Only drafts can be bulk-issued, bulk-cancelled, or bulk-deleted —
    // any other status has at least one blocked bulk action, so we only
    // allow selecting drafts to keep the UX unambiguous.
    const isRowSelectable = useCallback(
        (invoice: FeeInvoice) => invoice.status === "draft",
        [],
    );

    /* ---------- Single-row actions ---------- */

    const openEdit = useCallback((invoice: FeeInvoice) => {
        setEditing(invoice);
        setEditOpen(true);
    }, []);

    const handleEditChange = useCallback((open: boolean) => {
        setEditOpen(open);
        if (!open) setEditing(null);
    }, []);

    const handleEditSuccess = useCallback(() => {
        setEditOpen(false);
        setEditing(null);
    }, []);

    const openDelete = useCallback((i: FeeInvoice) => setDeleteTarget(i), []);
    const closeDelete = useCallback(() => {
        if (!deleting) setDeleteTarget(null);
    }, [deleting]);
    const confirmDelete = useCallback(() => {
        if (!deleteTarget || deleting) return;
        setDeleting(true);
        router.delete(invoicesDestroy.url(deleteTarget.id), {
            preserveScroll: true,
            onSuccess: () => {
                setDeleteTarget(null);
                setSelectedIds((cur) =>
                    cur.filter((id) => String(id) !== String(deleteTarget.id)),
                );
            },
            onFinish: () => setDeleting(false),
        });
    }, [deleteTarget, deleting]);

    const openIssue = useCallback((i: FeeInvoice) => setIssueTarget(i), []);
    const closeIssue = useCallback(() => {
        if (!issuing) setIssueTarget(null);
    }, [issuing]);
    const confirmIssue = useCallback(() => {
        if (!issueTarget || issuing) return;
        setIssuing(true);
        router.post(
            invoicesIssue.url(issueTarget.id),
            {},
            {
                preserveScroll: true,
                onSuccess: () => setIssueTarget(null),
                onFinish: () => setIssuing(false),
            },
        );
    }, [issueTarget, issuing]);

    const openCancel = useCallback((i: FeeInvoice) => setCancelTarget(i), []);
    const closeCancel = useCallback(() => {
        if (!cancelling) setCancelTarget(null);
    }, [cancelling]);
    const confirmCancel = useCallback(() => {
        if (!cancelTarget || cancelling) return;
        setCancelling(true);
        router.post(
            invoicesCancel.url(cancelTarget.id),
            {},
            {
                preserveScroll: true,
                onSuccess: () => setCancelTarget(null),
                onFinish: () => setCancelling(false),
            },
        );
    }, [cancelTarget, cancelling]);

    /* ---------- Bulk actions ---------- */

    const openBulk = useCallback(
        (action: "issue" | "cancel" | "delete") => {
            if (selectedIds.length === 0) return;
            setBulkAction(action);
            setBulkConfirmOpen(true);
        },
        [selectedIds],
    );

    const closeBulkConfirm = useCallback(() => {
        if (!bulkBusy) {
            setBulkConfirmOpen(false);
            setBulkAction(null);
        }
    }, [bulkBusy]);

    const confirmBulk = useCallback(() => {
        if (!bulkAction || bulkBusy || selectedIds.length === 0) return;

        setBulkBusy(true);

        const url =
            bulkAction === "issue"
                ? invoicesBulkIssue.url()
                : bulkAction === "cancel"
                  ? invoicesBulkCancel.url()
                  : invoicesBulkDestroy.url();

        router.post(
            url,
            { ids: selectedIds },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setBulkConfirmOpen(false);
                    setBulkAction(null);
                    setSelectedIds([]);
                },
                onError: () => {
                    toast.error("Bulk action failed.");
                },
                onFinish: () => setBulkBusy(false),
            },
        );
    }, [bulkAction, bulkBusy, selectedIds]);

    /* ---------- Columns ---------- */

    const columns: DataTableColumn<FeeInvoice>[] = useMemo(
        () => [
            {
                key: "invoice_number",
                label: "Invoice",
                sortable: true,
                icon: FileText,
                headerClassName: "w-[26%]",
                cell: (i) => (
                    <div>
                        <Link
                            href={invoicesShow(i.id).url}
                            className="font-mono text-xs font-medium hover:underline"
                        >
                            {i.invoice_number}
                        </Link>
                        <div className="text-xs text-muted-foreground">
                            {i.student?.full_name ??
                                i.student?.admission_number ??
                                "—"}
                        </div>
                    </div>
                ),
            },
            {
                key: "invoice_date",
                label: "Date",
                sortable: true,
                headerClassName: "hidden w-[12%] md:table-cell",
                className: "hidden md:table-cell",
                cell: (i) => (
                    <span className="text-sm text-muted-foreground">
                        {formatDate(i.invoice_date)}
                    </span>
                ),
            },
            {
                key: "due_date",
                label: "Due",
                sortable: true,
                headerClassName: "hidden w-[12%] lg:table-cell",
                className: "hidden lg:table-cell",
                cell: (i) => (
                    <span className="text-sm text-muted-foreground">
                        {formatDate(i.due_date)}
                    </span>
                ),
            },
            {
                key: "total",
                label: "Total",
                sortable: true,
                icon: CircleDollarSign,
                headerClassName: "hidden w-[12%] lg:table-cell text-right",
                className: "hidden lg:table-cell text-right",
                cell: (i) => (
                    <span className="tabular-nums text-sm">
                        {i.currency} {formatMoney(i.total)}
                    </span>
                ),
            },
            {
                key: "balance",
                label: "Balance",
                sortable: true,
                headerClassName: "hidden w-[12%] lg:table-cell text-right",
                className: "hidden lg:table-cell text-right",
                cell: (i) => (
                    <span
                        className={cn(
                            "tabular-nums text-sm font-medium",
                            Number(i.balance) > 0
                                ? "text-foreground"
                                : "text-emerald-600",
                        )}
                    >
                        {formatMoney(i.balance)}
                    </span>
                ),
            },
            {
                key: "status",
                label: "Status",
                sortable: true,
                headerClassName: "w-[14%]",
                cell: (i) => (
                    <div className="flex flex-wrap items-center gap-2">
                        <StatusBadge status={i.status} />
                        {i.is_overdue &&
                            i.status !== "paid" &&
                            i.status !== "cancelled" && (
                                <StatusBadge status="overdue" />
                            )}
                    </div>
                ),
            },
        ],
        [],
    );

    const hasActiveFilters = Boolean(
        resolvedFilters.search ||
        resolvedFilters.status ||
        resolvedFilters.student_id !== "" ||
        resolvedFilters.academic_year_id !== "" ||
        resolvedFilters.academic_period_id !== "",
    );

    /* ---------- Bulk confirm dialog text ---------- */

    const bulkDialogCopy = useMemo(() => {
        const n = selectedIds.length;

        switch (bulkAction) {
            case "issue":
                return {
                    title: `Issue ${n} invoice${n === 1 ? "" : "s"}?`,
                    description:
                        "Once issued, these invoices become the authoritative bills for their students and cannot be edited — only reversed.",
                    actionLabel: bulkBusy ? "Issuing..." : "Issue Invoices",
                    className: "bg-sky-600 text-white hover:bg-sky-600/90",
                };
            case "cancel":
                return {
                    title: `Cancel ${n} invoice${n === 1 ? "" : "s"}?`,
                    description:
                        "Only invoices with no payments applied can be cancelled. This cannot be undone.",
                    actionLabel: bulkBusy ? "Cancelling..." : "Cancel Invoices",
                    className:
                        "bg-destructive text-destructive-foreground hover:bg-destructive/90",
                };
            case "delete":
                return {
                    title: `Delete ${n} draft invoice${n === 1 ? "" : "s"}?`,
                    description:
                        "Only draft invoices can be deleted. This cannot be undone.",
                    actionLabel: bulkBusy ? "Deleting..." : "Delete Invoices",
                    className:
                        "bg-destructive text-destructive-foreground hover:bg-destructive/90",
                };
            default:
                return {
                    title: "",
                    description: "",
                    actionLabel: "",
                    className: "",
                };
        }
    }, [bulkAction, bulkBusy, selectedIds.length]);

    return (
        <>
            <Head title="Fee Invoices" />
            <div className="mx-auto w-full max-w-7xl space-y-5 p-4 md:p-6">
                <PageHeader
                    title="Fee Invoices"
                    icon={
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground ring-1 ring-primary/20">
                            <FileText className="h-6 w-6" />
                        </div>
                    }
                    meta={
                        <p className="text-sm text-muted-foreground">
                            Generate and manage fee invoices for students.
                        </p>
                    }
                    actions={
                        can.create && (
                            <Button asChild>
                                <Link href={invoicesGenerateForm().url}>
                                    <Plus className="mr-2 h-4 w-4" />
                                    Generate Invoices
                                </Link>
                            </Button>
                        )
                    }
                />

                {generation_result && (
                    <Card>
                        <CardContent className="pt-6">
                            <div className="space-y-1">
                                <div className="text-sm font-medium">
                                    {generation_result.created.length}{" "}
                                    invoice(s) generated
                                </div>
                                {generation_result.skipped.length > 0 && (
                                    <div className="text-xs text-muted-foreground">
                                        {generation_result.skipped.length}{" "}
                                        student(s) skipped
                                    </div>
                                )}
                            </div>
                            {generation_result.skipped.length > 0 && (
                                <details className="mt-2">
                                    <summary className="cursor-pointer text-xs text-muted-foreground">
                                        Show skipped (
                                        {generation_result.skipped.length})
                                    </summary>
                                    <ul className="mt-2 space-y-1 text-xs">
                                        {generation_result.skipped.map((s) => (
                                            <li key={s.student_id}>
                                                <strong>{s.student}</strong>:{" "}
                                                {s.reason}
                                            </li>
                                        ))}
                                    </ul>
                                </details>
                            )}
                        </CardContent>
                    </Card>
                )}

                <BulkActionsBar
                    count={selectedIds.length}
                    onClear={() => setSelectedIds([])}
                    onBulkIssue={() => openBulk("issue")}
                    onBulkCancel={() => openBulk("cancel")}
                    onBulkDelete={() => openBulk("delete")}
                    busy={bulkBusy}
                />

                <DataTable<FeeInvoice, FeeInvoiceLocalFilters>
                    paginator={invoices}
                    filters={resolvedFilters}
                    columns={columns}
                    routeAction={routeAction}
                    rowKey={(i) => i.id}
                    searchPlaceholder="Search invoice number or student…"
                    emptyIcon={FileText}
                    emptyTitle="No invoices"
                    emptyDescription={
                        hasActiveFilters
                            ? "No invoices match your current filters."
                            : "Generate your first set of invoices to start billing students."
                    }
                    emptyAction={
                        can.create && (
                            <Button size="sm" asChild>
                                <Link href={invoicesGenerateForm().url}>
                                    <Plus className="mr-2 h-4 w-4" />
                                    Generate Invoices
                                </Link>
                            </Button>
                        )
                    }
                    toolbar={
                        <InvoiceFilterBar
                            filters={resolvedFilters}
                            routeAction={routeAction}
                            options={options}
                        />
                    }
                    selection={{
                        selectedRowKeys: selectedIds,
                        onChange: setSelectedIds,
                        isRowSelectable,
                    }}
                    actions={(invoice) => {
                        const ability = abilities[invoice.id];

                        return (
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

                                {ability?.issue && (
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-8 w-8 text-muted-foreground hover:bg-sky-500/10 hover:text-sky-600"
                                        onClick={() => openIssue(invoice)}
                                        aria-label={`Issue ${invoice.invoice_number}`}
                                    >
                                        <Send className="h-4 w-4" />
                                    </Button>
                                )}

                                {ability?.cancel && (
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-8 w-8 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                                        onClick={() => openCancel(invoice)}
                                        aria-label={`Cancel ${invoice.invoice_number}`}
                                    >
                                        <Ban className="h-4 w-4" />
                                    </Button>
                                )}

                                {ability?.update && (
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-8 w-8"
                                        onClick={() => openEdit(invoice)}
                                        aria-label={`Edit ${invoice.invoice_number}`}
                                    >
                                        <Pencil className="h-4 w-4" />
                                    </Button>
                                )}

                                {ability?.delete && (
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-8 w-8 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                                        onClick={() => openDelete(invoice)}
                                        aria-label={`Delete ${invoice.invoice_number}`}
                                    >
                                        <Trash2 className="h-4 w-4" />
                                    </Button>
                                )}
                            </>
                        );
                    }}
                />
            </div>

            <FeeInvoiceDialog
                open={editOpen}
                onOpenChange={handleEditChange}
                invoice={editing}
                options={options}
                onSuccess={handleEditSuccess}
            />

            {/* Single delete */}
            <AlertDialog
                open={!!deleteTarget}
                onOpenChange={(open) => {
                    if (!open) closeDelete();
                }}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Delete invoice?</AlertDialogTitle>
                        <AlertDialogDescription>
                            You are about to delete{" "}
                            <strong>{deleteTarget?.invoice_number}</strong>.
                            Only draft invoices can be deleted.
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

            {/* Single issue */}
            <AlertDialog
                open={!!issueTarget}
                onOpenChange={(open) => {
                    if (!open) closeIssue();
                }}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Issue invoice?</AlertDialogTitle>
                        <AlertDialogDescription>
                            You are about to issue{" "}
                            <strong>{issueTarget?.invoice_number}</strong> to{" "}
                            {issueTarget?.student?.full_name ?? "the student"}.
                            Once issued, the invoice becomes the authoritative
                            bill for the student.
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

            {/* Single cancel */}
            <AlertDialog
                open={!!cancelTarget}
                onOpenChange={(open) => {
                    if (!open) closeCancel();
                }}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Cancel invoice?</AlertDialogTitle>
                        <AlertDialogDescription>
                            You are about to cancel{" "}
                            <strong>{cancelTarget?.invoice_number}</strong>.
                            Only invoices with no payments applied can be
                            cancelled. This cannot be undone.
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

            {/* Bulk confirm */}
            <AlertDialog
                open={bulkConfirmOpen}
                onOpenChange={(open) => {
                    if (!open) closeBulkConfirm();
                }}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>
                            {bulkDialogCopy.title}
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                            {bulkDialogCopy.description}
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={bulkBusy}>
                            Cancel
                        </AlertDialogCancel>
                        <AlertDialogAction
                            onClick={(e) => {
                                e.preventDefault();
                                confirmBulk();
                            }}
                            disabled={bulkBusy}
                            className={bulkDialogCopy.className}
                        >
                            {bulkBusy && (
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            )}
                            {bulkDialogCopy.actionLabel}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
}

FeeInvoiceIndex.layout = {
    breadcrumbs: [{ title: "Fee Invoices", href: "/fee-invoices" }],
};
