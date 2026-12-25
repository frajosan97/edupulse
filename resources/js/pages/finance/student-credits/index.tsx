// resources/js/Pages/tenant/finance/student-credits/index.tsx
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
    Eye,
    FileText,
    Loader2,
    PiggyBank,
    Plus,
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
    index as creditsIndex,
    show as creditsShow,
    cancel as creditsCancel,
    destroy as creditsDestroy,
} from "@/routes/student-credits";

import type {
    StudentCredit,
    StudentCreditFilters,
    StudentCreditFormOptions,
} from "@/types/finance";
import type { PaginatedData } from "@/types";

import StudentCreditDialog from "@/components/modals/tenant/finance/student-credit-dialog";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

interface StudentCreditLocalFilters extends DataTableFilters {
    status: StudentCreditFilters["status"];
    student_id: number | "";
    currency: string;
}

interface RowAbilities {
    apply: boolean;
    cancel: boolean;
    delete: boolean;
}

interface Props {
    credits: PaginatedData<StudentCredit>;
    filters?: Partial<StudentCreditLocalFilters>;
    options?: StudentCreditFormOptions;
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

const STATUSES = [
    "available",
    "partially_used",
    "used",
    "partially_refunded",
    "refunded",
    "cancelled",
];

const DEFAULT_FILTERS: StudentCreditLocalFilters = {
    search: "",
    status: "",
    student_id: "",
    currency: "",
    sort: "created_at",
    dir: "desc",
    per_page: 25,
};

const NONE = "__none__";

const STATUS_CONFIG: Record<string, StatusConfig> = {
    available: {
        label: "Available",
        className:
            "border-emerald-500/20 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
        icon: CheckCircle2,
    },
    partially_used: {
        label: "Partially used",
        className:
            "border-sky-500/20 bg-sky-500/10 text-sky-600 dark:text-sky-400",
        icon: Wallet,
    },
    used: {
        label: "Used",
        className: "border-border bg-muted text-muted-foreground",
        icon: CheckCircle2,
    },
    partially_refunded: {
        label: "Partially refunded",
        className:
            "border-amber-500/20 bg-amber-500/10 text-amber-700 dark:text-amber-400",
        icon: FileText,
    },
    refunded: {
        label: "Refunded",
        className: "border-border bg-muted text-muted-foreground",
        icon: FileText,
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
    filters?: Partial<StudentCreditLocalFilters>,
): StudentCreditLocalFilters {
    const status = filters?.status ?? "";
    return {
        search: filters?.search ?? "",
        status: STATUSES.includes(status as string)
            ? (status as StudentCreditLocalFilters["status"])
            : "",
        student_id: filters?.student_id ?? "",
        currency: filters?.currency ?? "",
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
    filters: StudentCreditLocalFilters;
    routeAction: RouteAction;
    options?: StudentCreditFormOptions;
}

function StudentCreditFilterBar({
    filters,
    routeAction,
    options,
}: FilterBarProps) {
    const apply = useCallback(
        (patch: Partial<StudentCreditLocalFilters>) => {
            const next = compactParams({ ...filters, ...patch, page: "" });
            router.get(routeAction.url({} as never), next, {
                preserveState: true,
                preserveScroll: true,
                replace: true,
            });
        },
        [filters, routeAction],
    );

    const statuses = options?.statuses ?? [];

    return (
        <div className="flex flex-wrap items-center gap-2">
            <Select
                value={filters.status || NONE}
                onValueChange={(value) =>
                    apply({
                        status:
                            value === NONE
                                ? ""
                                : (value as StudentCreditLocalFilters["status"]),
                    })
                }
            >
                <SelectTrigger className="h-9 w-full border-border bg-muted/50 sm:w-44">
                    <SelectValue placeholder="All statuses" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value={NONE}>All statuses</SelectItem>
                    {statuses.map((s) => (
                        <SelectItem
                            key={String(s.value)}
                            value={String(s.value)}
                        >
                            {s.label}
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

export default function StudentCreditIndex({
    credits,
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

    const [dialogOpen, setDialogOpen] = useState(false);
    const [editing, setEditing] = useState<StudentCredit | null>(null);

    const [cancelTarget, setCancelTarget] = useState<StudentCredit | null>(
        null,
    );
    const [cancelling, setCancelling] = useState(false);

    const [deleteTarget, setDeleteTarget] = useState<StudentCredit | null>(
        null,
    );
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
    }, [flash?.toast?.message, flash?.toast?.type]);

    const routeAction: RouteAction = useMemo(
        () => ({
            url: (params) =>
                creditsIndex({
                    query: (params ?? {}) as QueryParams,
                }).url,
        }),
        [],
    );

    const openCreate = useCallback(() => {
        setEditing(null);
        setDialogOpen(true);
    }, []);

    const openEdit = useCallback((credit: StudentCredit) => {
        setEditing(credit);
        setDialogOpen(true);
    }, []);

    const handleDialogChange = useCallback((open: boolean) => {
        setDialogOpen(open);
        if (!open) setEditing(null);
    }, []);

    const handleDialogSuccess = useCallback(() => {
        setDialogOpen(false);
        setEditing(null);
    }, []);

    const openCancel = useCallback(
        (c: StudentCredit) => setCancelTarget(c),
        [],
    );
    const closeCancel = useCallback(() => {
        if (!cancelling) setCancelTarget(null);
    }, [cancelling]);
    const confirmCancel = useCallback(() => {
        if (!cancelTarget || cancelling) return;
        setCancelling(true);
        router.post(
            creditsCancel.url(cancelTarget.id),
            {},
            {
                preserveScroll: true,
                onSuccess: () => setCancelTarget(null),
                onFinish: () => setCancelling(false),
            },
        );
    }, [cancelTarget, cancelling]);

    const openDelete = useCallback(
        (c: StudentCredit) => setDeleteTarget(c),
        [],
    );
    const closeDelete = useCallback(() => {
        if (!deleting) setDeleteTarget(null);
    }, [deleting]);
    const confirmDelete = useCallback(() => {
        if (!deleteTarget || deleting) return;
        setDeleting(true);
        router.delete(creditsDestroy.url(deleteTarget.id), {
            preserveScroll: true,
            onSuccess: () => setDeleteTarget(null),
            onFinish: () => setDeleting(false),
        });
    }, [deleteTarget, deleting]);

    const columns: DataTableColumn<StudentCredit>[] = useMemo(
        () => [
            {
                key: "credit_number",
                label: "Credit",
                sortable: true,
                icon: PiggyBank,
                headerClassName: "w-[24%]",
                cell: (c) => (
                    <div>
                        <Link
                            href={creditsShow(c.id).url}
                            className="font-mono text-xs font-medium hover:underline"
                        >
                            {c.credit_number}
                        </Link>
                        <div className="text-xs text-muted-foreground">
                            {c.student?.full_name ??
                                c.student?.admission_number ??
                                "—"}
                        </div>
                    </div>
                ),
            },
            {
                key: "amount",
                label: "Amount",
                sortable: true,
                headerClassName: "hidden w-[12%] lg:table-cell text-right",
                className: "hidden lg:table-cell text-right",
                cell: (c) => (
                    <span className="tabular-nums text-sm font-medium">
                        {c.currency} {formatMoney(c.amount)}
                    </span>
                ),
            },
            {
                key: "used",
                label: "Used",
                sortable: false,
                headerClassName: "hidden w-[12%] lg:table-cell text-right",
                className: "hidden lg:table-cell text-right",
                cell: (c) => (
                    <span className="tabular-nums text-sm text-muted-foreground">
                        {formatMoney(c.amount_used)}
                    </span>
                ),
            },
            {
                key: "balance",
                label: "Balance",
                sortable: true,
                icon: CircleDollarSign,
                headerClassName: "hidden w-[12%] lg:table-cell text-right",
                className: "hidden lg:table-cell text-right",
                cell: (c) => (
                    <span
                        className={cn(
                            "tabular-nums text-sm font-medium",
                            Number(c.balance) > 0
                                ? "text-foreground"
                                : "text-muted-foreground",
                        )}
                    >
                        {formatMoney(c.balance)}
                    </span>
                ),
            },
            {
                key: "created_at",
                label: "Created",
                sortable: true,
                headerClassName: "hidden w-[14%] xl:table-cell",
                className: "hidden xl:table-cell",
                cell: (c) => (
                    <span className="text-sm text-muted-foreground">
                        {formatDate(c.created_at)}
                    </span>
                ),
            },
            {
                key: "status",
                label: "Status",
                sortable: true,
                headerClassName: "w-[16%]",
                cell: (c) => <StatusBadge status={c.status} />,
            },
        ],
        [],
    );

    const hasActiveFilters = Boolean(
        resolvedFilters.search ||
        resolvedFilters.status ||
        resolvedFilters.student_id !== "" ||
        resolvedFilters.currency,
    );

    return (
        <>
            <Head title="Student Credits" />
            <div className="mx-auto w-full max-w-7xl space-y-5 p-4 md:p-6">
                <PageHeader
                    title="Student Credits"
                    icon={
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground ring-1 ring-primary/20">
                            <PiggyBank className="h-6 w-6" />
                        </div>
                    }
                    meta={
                        <p className="text-sm text-muted-foreground">
                            Credits are unallocated payment balances — they can
                            be applied to future invoices or refunded.
                        </p>
                    }
                    actions={
                        can.create && (
                            <Button onClick={openCreate}>
                                <Plus className="mr-2 h-4 w-4" />
                                Add Credit
                            </Button>
                        )
                    }
                />

                <DataTable<StudentCredit, StudentCreditLocalFilters>
                    paginator={credits}
                    filters={resolvedFilters}
                    columns={columns}
                    routeAction={routeAction}
                    rowKey={(c) => c.id}
                    searchPlaceholder="Search credit number, student or notes…"
                    emptyIcon={PiggyBank}
                    emptyTitle="No student credits"
                    emptyDescription={
                        hasActiveFilters
                            ? "No credits match your current filters."
                            : "Credits are created automatically when a payment exceeds the student's open invoices."
                    }
                    emptyAction={
                        can.create && (
                            <Button size="sm" onClick={openCreate}>
                                <Plus className="mr-2 h-4 w-4" />
                                Add Credit
                            </Button>
                        )
                    }
                    toolbar={
                        <StudentCreditFilterBar
                            filters={resolvedFilters}
                            routeAction={routeAction}
                            options={options}
                        />
                    }
                    actions={(credit) => {
                        const ability = abilities[credit.id];

                        return (
                            <>
                                <Button
                                    asChild
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8"
                                >
                                    <Link
                                        href={creditsShow(credit.id).url}
                                        aria-label={`View ${credit.credit_number}`}
                                    >
                                        <Eye className="h-4 w-4" />
                                    </Link>
                                </Button>

                                {ability?.cancel && (
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-8 w-8 text-muted-foreground hover:bg-amber-500/10 hover:text-amber-600"
                                        onClick={() => openCancel(credit)}
                                        aria-label={`Cancel ${credit.credit_number}`}
                                    >
                                        <Ban className="h-4 w-4" />
                                    </Button>
                                )}

                                {ability?.delete && (
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-8 w-8 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                                        onClick={() => openDelete(credit)}
                                        aria-label={`Delete ${credit.credit_number}`}
                                    >
                                        <Trash2 className="h-4 w-4" />
                                    </Button>
                                )}
                            </>
                        );
                    }}
                />
            </div>

            <StudentCreditDialog
                open={dialogOpen}
                onOpenChange={handleDialogChange}
                credit={editing}
                options={options}
                onSuccess={handleDialogSuccess}
            />

            {/* Cancel confirm */}
            <AlertDialog
                open={!!cancelTarget}
                onOpenChange={(open) => {
                    if (!open) closeCancel();
                }}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Cancel credit?</AlertDialogTitle>
                        <AlertDialogDescription>
                            You are about to cancel{" "}
                            <strong>{cancelTarget?.credit_number}</strong>.
                            Cancelled credits cannot be applied or refunded.
                            Only credits that have never been used can be
                            cancelled.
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
                            {cancelling ? "Cancelling..." : "Cancel Credit"}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>

            {/* Delete confirm */}
            <AlertDialog
                open={!!deleteTarget}
                onOpenChange={(open) => {
                    if (!open) closeDelete();
                }}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Delete credit?</AlertDialogTitle>
                        <AlertDialogDescription>
                            You are about to delete{" "}
                            <strong>{deleteTarget?.credit_number}</strong>. Only
                            credits that have never been used or refunded can be
                            deleted. This cannot be undone.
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
                            {deleting ? "Deleting..." : "Delete Credit"}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
}

StudentCreditIndex.layout = {
    breadcrumbs: [{ title: "Student Credits", href: "/student-credits" }],
};
