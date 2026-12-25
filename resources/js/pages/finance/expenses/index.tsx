// resources/js/Pages/tenant/finance/expenses/index.tsx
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
import { cn } from "@/lib/utils";

import {
    index as expensesIndex,
    show as expensesShow,
    approve as expensesApprove,
    cancel as expensesCancel,
    destroy as expensesDestroy,
} from "@/routes/expenses";

import type {
    Expense,
    ExpenseFilters,
    ExpenseFormOptions,
    ExpenseStatus,
} from "@/types/finance";
import type { PaginatedData } from "@/types";

import ExpenseDialog from "@/components/modals/tenant/finance/expense-dialog";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

interface ExpenseLocalFilters extends DataTableFilters {
    status: "" | ExpenseStatus;
    expense_category_id: number | "";
    vendor_id: number | "";
}

interface RowAbilities {
    update: boolean;
    delete: boolean;
    approve: boolean;
    pay: boolean;
    cancel: boolean;
}

interface Props {
    expenses: PaginatedData<Expense>;
    filters?: Partial<ExpenseLocalFilters>;
    options?: ExpenseFormOptions;
    can: { create: boolean };
    abilities?: Record<number, RowAbilities>;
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

const STATUSES: ExpenseStatus[] = [
    "draft",
    "pending",
    "approved",
    "partially_paid",
    "paid",
    "cancelled",
];

const DEFAULT_FILTERS: ExpenseLocalFilters = {
    search: "",
    status: "",
    expense_category_id: "",
    vendor_id: "",
    sort: "expense_date",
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
    pending: {
        label: "Pending",
        className:
            "border-sky-500/20 bg-sky-500/10 text-sky-600 dark:text-sky-400",
        icon: Clock,
    },
    approved: {
        label: "Approved",
        className:
            "border-emerald-500/20 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
        icon: CheckCircle2,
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
};

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function resolveFilters(
    filters?: Partial<ExpenseLocalFilters>,
): ExpenseLocalFilters {
    const status = filters?.status ?? "";
    return {
        search: filters?.search ?? "",
        status: STATUSES.includes(status as ExpenseStatus)
            ? (status as ExpenseStatus)
            : "",
        expense_category_id: filters?.expense_category_id ?? "",
        vendor_id: filters?.vendor_id ?? "",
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
/* Filter bar                                                                 */
/* -------------------------------------------------------------------------- */

interface FilterBarProps {
    filters: ExpenseLocalFilters;
    routeAction: RouteAction;
    options?: ExpenseFormOptions;
}

function ExpenseFilterBar({ filters, routeAction, options }: FilterBarProps) {
    const apply = useCallback(
        (patch: Partial<ExpenseLocalFilters>) => {
            const next = compactParams({ ...filters, ...patch, page: "" });
            router.get(routeAction.url({} as never), next, {
                preserveState: true,
                preserveScroll: true,
                replace: true,
            });
        },
        [filters, routeAction],
    );

    const categories = options?.expense_categories ?? [];

    return (
        <div className="flex flex-wrap items-center gap-2">
            <Select
                value={filters.status || NONE}
                onValueChange={(value) =>
                    apply({
                        status: value === NONE ? "" : (value as ExpenseStatus),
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
                </SelectContent>
            </Select>

            <Select
                value={
                    filters.expense_category_id === ""
                        ? NONE
                        : String(filters.expense_category_id)
                }
                onValueChange={(value) =>
                    apply({
                        expense_category_id:
                            value === NONE ? "" : Number(value),
                    })
                }
            >
                <SelectTrigger className="h-9 w-full border-border bg-muted/50 sm:w-52">
                    <SelectValue placeholder="All categories" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value={NONE}>All categories</SelectItem>
                    {categories.map((c) => (
                        <SelectItem key={c.value} value={String(c.value)}>
                            {c.label}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
        </div>
    );
}

/* -------------------------------------------------------------------------- */
/* Page                                                                       */
/* -------------------------------------------------------------------------- */

export default function ExpenseIndex({
    expenses,
    filters,
    options,
    can,
    abilities = {},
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

    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState<Expense | null>(null);

    const [deleteTarget, setDeleteTarget] = useState<Expense | null>(null);
    const [deleting, setDeleting] = useState(false);

    const [approveTarget, setApproveTarget] = useState<Expense | null>(null);
    const [approving, setApproving] = useState(false);

    const [cancelTarget, setCancelTarget] = useState<Expense | null>(null);
    const [cancelling, setCancelling] = useState(false);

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
                expensesIndex({
                    query: (params ?? {}) as QueryParams,
                }).url,
        }),
        [],
    );

    const openCreate = useCallback(() => {
        setEditing(null);
        setModalOpen(true);
    }, []);

    const openEdit = useCallback((expense: Expense) => {
        setEditing(expense);
        setModalOpen(true);
    }, []);

    const handleModalChange = useCallback((open: boolean) => {
        setModalOpen(open);
        if (!open) setEditing(null);
    }, []);

    const handleModalSuccess = useCallback(() => {
        setModalOpen(false);
        setEditing(null);
    }, []);

    const openDelete = useCallback((e: Expense) => setDeleteTarget(e), []);
    const closeDelete = useCallback(() => {
        if (!deleting) setDeleteTarget(null);
    }, [deleting]);
    const confirmDelete = useCallback(() => {
        if (!deleteTarget || deleting) return;
        setDeleting(true);
        router.delete(expensesDestroy.url(deleteTarget.id), {
            preserveScroll: true,
            onSuccess: () => setDeleteTarget(null),
            onFinish: () => setDeleting(false),
        });
    }, [deleteTarget, deleting]);

    const openApprove = useCallback((e: Expense) => setApproveTarget(e), []);
    const closeApprove = useCallback(() => {
        if (!approving) setApproveTarget(null);
    }, [approving]);
    const confirmApprove = useCallback(() => {
        if (!approveTarget || approving) return;
        setApproving(true);
        router.post(
            expensesApprove.url(approveTarget.id),
            {},
            {
                preserveScroll: true,
                onSuccess: () => setApproveTarget(null),
                onFinish: () => setApproving(false),
            },
        );
    }, [approveTarget, approving]);

    const openCancel = useCallback((e: Expense) => setCancelTarget(e), []);
    const closeCancel = useCallback(() => {
        if (!cancelling) setCancelTarget(null);
    }, [cancelling]);
    const confirmCancel = useCallback(() => {
        if (!cancelTarget || cancelling) return;
        setCancelling(true);
        router.post(
            expensesCancel.url(cancelTarget.id),
            {},
            {
                preserveScroll: true,
                onSuccess: () => setCancelTarget(null),
                onFinish: () => setCancelling(false),
            },
        );
    }, [cancelTarget, cancelling]);

    const columns: DataTableColumn<Expense>[] = useMemo(
        () => [
            {
                key: "expense_number",
                label: "Expense",
                sortable: true,
                icon: FileText,
                headerClassName: "w-[28%]",
                cell: (e) => (
                    <div>
                        <Link
                            href={expensesShow(e.id).url}
                            className="font-mono text-xs font-medium hover:underline"
                        >
                            {e.expense_number}
                        </Link>
                        <div className="text-xs text-muted-foreground">
                            {e.description}
                        </div>
                    </div>
                ),
            },
            {
                key: "category",
                label: "Category",
                sortable: false,
                headerClassName: "hidden w-[16%] md:table-cell",
                className: "hidden md:table-cell",
                cell: (e) =>
                    e.category ? (
                        <Badge variant="outline" className="font-normal">
                            {e.category.name}
                        </Badge>
                    ) : (
                        <span className="text-muted-foreground">—</span>
                    ),
            },
            {
                key: "vendor",
                label: "Vendor",
                sortable: false,
                headerClassName: "hidden w-[16%] lg:table-cell",
                className: "hidden lg:table-cell",
                cell: (e) => (
                    <span className="text-sm text-muted-foreground">
                        {e.vendor?.name ?? "—"}
                    </span>
                ),
            },
            {
                key: "expense_date",
                label: "Date",
                sortable: true,
                headerClassName: "hidden w-[12%] lg:table-cell",
                className: "hidden lg:table-cell",
                cell: (e) => (
                    <span className="text-sm text-muted-foreground">
                        {formatDate(e.expense_date)}
                    </span>
                ),
            },
            {
                key: "total",
                label: "Total",
                sortable: true,
                icon: CircleDollarSign,
                headerClassName: "hidden w-[14%] lg:table-cell text-right",
                className: "hidden lg:table-cell text-right",
                cell: (e) => (
                    <span className="tabular-nums text-sm font-medium">
                        {e.currency} {formatMoney(e.total)}
                    </span>
                ),
            },
            {
                key: "status",
                label: "Status",
                sortable: true,
                headerClassName: "w-[14%]",
                cell: (e) => <StatusBadge status={e.status} />,
            },
        ],
        [],
    );

    const hasActiveFilters = Boolean(
        resolvedFilters.search ||
        resolvedFilters.status ||
        resolvedFilters.expense_category_id !== "" ||
        resolvedFilters.vendor_id !== "",
    );

    return (
        <>
            <Head title="Expenses" />
            <div className="mx-auto w-full max-w-7xl space-y-5 p-4 md:p-6">
                <PageHeader
                    title="Expenses"
                    icon={
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground ring-1 ring-primary/20">
                            <FileText className="h-6 w-6" />
                        </div>
                    }
                    meta={
                        <p className="text-sm text-muted-foreground">
                            Record and manage institutional expenses.
                        </p>
                    }
                    actions={
                        can.create && (
                            <Button onClick={openCreate}>
                                <Plus className="mr-2 h-4 w-4" />
                                New expense
                            </Button>
                        )
                    }
                />

                <DataTable<Expense, ExpenseLocalFilters>
                    paginator={expenses}
                    filters={resolvedFilters}
                    columns={columns}
                    routeAction={routeAction}
                    rowKey={(e) => e.id}
                    searchPlaceholder="Search expense number, description or reference…"
                    emptyIcon={FileText}
                    emptyTitle="No expenses"
                    emptyDescription={
                        hasActiveFilters
                            ? "No expenses match your current filters."
                            : "Record your first expense to start tracking."
                    }
                    emptyAction={
                        can.create && (
                            <Button size="sm" onClick={openCreate}>
                                <Plus className="mr-2 h-4 w-4" />
                                New expense
                            </Button>
                        )
                    }
                    toolbar={
                        <ExpenseFilterBar
                            filters={resolvedFilters}
                            routeAction={routeAction}
                            options={options}
                        />
                    }
                    actions={(expense) => {
                        const ability = abilities[expense.id];
                        if (!ability) return null;

                        return (
                            <>
                                <Button
                                    asChild
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8"
                                >
                                    <Link
                                        href={expensesShow(expense.id).url}
                                        aria-label={`View ${expense.expense_number}`}
                                    >
                                        <Eye className="h-4 w-4" />
                                    </Link>
                                </Button>

                                {ability.approve && (
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-8 w-8 text-muted-foreground hover:bg-emerald-500/10 hover:text-emerald-600"
                                        onClick={() => openApprove(expense)}
                                        aria-label={`Approve ${expense.expense_number}`}
                                    >
                                        <CheckCircle2 className="h-4 w-4" />
                                    </Button>
                                )}

                                {ability.cancel && (
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-8 w-8 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                                        onClick={() => openCancel(expense)}
                                        aria-label={`Cancel ${expense.expense_number}`}
                                    >
                                        <Ban className="h-4 w-4" />
                                    </Button>
                                )}

                                {ability.update && (
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-8 w-8"
                                        onClick={() => openEdit(expense)}
                                        aria-label={`Edit ${expense.expense_number}`}
                                    >
                                        <Pencil className="h-4 w-4" />
                                    </Button>
                                )}

                                {ability.delete && (
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-8 w-8 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                                        onClick={() => openDelete(expense)}
                                        aria-label={`Delete ${expense.expense_number}`}
                                    >
                                        <Trash2 className="h-4 w-4" />
                                    </Button>
                                )}
                            </>
                        );
                    }}
                />
            </div>

            <ExpenseDialog
                open={modalOpen}
                onOpenChange={handleModalChange}
                expense={editing}
                options={options}
                onSuccess={handleModalSuccess}
            />

            {/* Delete */}
            <AlertDialog
                open={!!deleteTarget}
                onOpenChange={(open) => {
                    if (!open) closeDelete();
                }}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Delete expense?</AlertDialogTitle>
                        <AlertDialogDescription>
                            You are about to delete{" "}
                            <strong>{deleteTarget?.expense_number}</strong>.
                            Only draft/pending expenses can be deleted.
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
                            {deleting ? "Deleting..." : "Delete Expense"}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>

            {/* Approve */}
            <AlertDialog
                open={!!approveTarget}
                onOpenChange={(open) => {
                    if (!open) closeApprove();
                }}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Approve expense?</AlertDialogTitle>
                        <AlertDialogDescription>
                            You are about to approve{" "}
                            <strong>{approveTarget?.expense_number}</strong>.
                            Once approved, the expense can be paid.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={approving}>
                            Cancel
                        </AlertDialogCancel>
                        <AlertDialogAction
                            onClick={(e) => {
                                e.preventDefault();
                                confirmApprove();
                            }}
                            disabled={approving}
                            className="bg-emerald-600 text-white hover:bg-emerald-600/90"
                        >
                            {approving ? "Approving..." : "Approve Expense"}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>

            {/* Cancel */}
            <AlertDialog
                open={!!cancelTarget}
                onOpenChange={(open) => {
                    if (!open) closeCancel();
                }}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Cancel expense?</AlertDialogTitle>
                        <AlertDialogDescription>
                            You are about to cancel{" "}
                            <strong>{cancelTarget?.expense_number}</strong>.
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
                            {cancelling ? "Cancelling..." : "Cancel Expense"}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
}

ExpenseIndex.layout = {
    breadcrumbs: [{ title: "Expenses", href: "/expenses" }],
};
