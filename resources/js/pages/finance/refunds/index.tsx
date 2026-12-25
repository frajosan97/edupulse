// resources/js/Pages/tenant/finance/refunds/index.tsx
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
    Clock,
    Eye,
    FileText,
    Loader2,
    Plus,
    Send,
    Undo2,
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
    index as refundsIndex,
    show as refundsShow,
    approve as refundsApprove,
    reject as refundsReject,
    process as refundsProcess,
    cancel as refundsCancel,
} from "@/routes/refunds";

import type {
    Refund,
    RefundFilters,
    RefundFormOptions,
    RefundStatus,
} from "@/types/finance";
import type { PaginatedData } from "@/types";

import RefundDialog from "@/components/modals/tenant/finance/refund-dialog";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

interface RefundLocalFilters extends DataTableFilters {
    status: RefundStatus | "";
    refund_method: string;
    student_id: number | "";
}

interface RowAbilities {
    approve: boolean;
    reject: boolean;
    process: boolean;
    cancel: boolean;
}

interface Props {
    refunds: PaginatedData<Refund>;
    filters?: Partial<RefundLocalFilters>;
    options?: RefundFormOptions;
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

const STATUSES: RefundStatus[] = [
    "pending",
    "approved",
    "rejected",
    "processed",
    "cancelled",
];

const DEFAULT_FILTERS: RefundLocalFilters = {
    search: "",
    status: "",
    refund_method: "",
    student_id: "",
    sort: "created_at",
    dir: "desc",
    per_page: 25,
};

const NONE = "__none__";

const STATUS_CONFIG: Record<string, StatusConfig> = {
    pending: {
        label: "Pending",
        className:
            "border-amber-500/20 bg-amber-500/10 text-amber-700 dark:text-amber-400",
        icon: Clock,
    },
    approved: {
        label: "Approved",
        className:
            "border-sky-500/20 bg-sky-500/10 text-sky-600 dark:text-sky-400",
        icon: CheckCircle2,
    },
    rejected: {
        label: "Rejected",
        className:
            "border-rose-500/20 bg-rose-500/10 text-rose-600 dark:text-rose-400",
        icon: XCircle,
    },
    processed: {
        label: "Processed",
        className:
            "border-emerald-500/20 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
        icon: CheckCircle2,
    },
    cancelled: {
        label: "Cancelled",
        className: "border-border bg-muted text-muted-foreground",
        icon: Ban,
    },
};

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function resolveFilters(
    filters?: Partial<RefundLocalFilters>,
): RefundLocalFilters {
    const status = filters?.status ?? "";
    return {
        search: filters?.search ?? "",
        status: STATUSES.includes(status as RefundStatus)
            ? (status as RefundStatus)
            : "",
        refund_method: filters?.refund_method ?? "",
        student_id: filters?.student_id ?? "",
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

function methodLabel(code: string): string {
    const labels: Record<string, string> = {
        cash: "Cash",
        mpesa: "M-Pesa",
        kcb: "KCB Bank",
        equity: "Equity Bank",
        bank_transfer: "Bank Transfer",
        cheque: "Cheque",
        card: "Card",
        other: "Other",
    };
    return labels[code] ?? code;
}

/* -------------------------------------------------------------------------- */
/* Filter bar                                                                 */
/* -------------------------------------------------------------------------- */

interface FilterBarProps {
    filters: RefundLocalFilters;
    routeAction: RouteAction;
    options?: RefundFormOptions;
}

function RefundFilterBar({ filters, routeAction, options }: FilterBarProps) {
    const apply = useCallback(
        (patch: Partial<RefundLocalFilters>) => {
            const next = compactParams({ ...filters, ...patch, page: "" });
            router.get(routeAction.url({} as never), next, {
                preserveState: true,
                preserveScroll: true,
                replace: true,
            });
        },
        [filters, routeAction],
    );

    const methods = options?.refund_methods ?? [];

    return (
        <div className="flex flex-wrap items-center gap-2">
            <Select
                value={filters.status || NONE}
                onValueChange={(value) =>
                    apply({
                        status: value === NONE ? "" : (value as RefundStatus),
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
                value={filters.refund_method || NONE}
                onValueChange={(value) =>
                    apply({
                        refund_method: value === NONE ? "" : value,
                    })
                }
            >
                <SelectTrigger className="h-9 w-full border-border bg-muted/50 sm:w-48">
                    <SelectValue placeholder="All methods" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value={NONE}>All methods</SelectItem>
                    {methods.map((m) => (
                        <SelectItem
                            key={String(m.value)}
                            value={String(m.value)}
                        >
                            {m.label}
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

export default function RefundIndex({
    refunds,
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
    const [editing, setEditing] = useState<Refund | null>(null);

    const [approveTarget, setApproveTarget] = useState<Refund | null>(null);
    const [approving, setApproving] = useState(false);

    const [processTarget, setProcessTarget] = useState<Refund | null>(null);
    const [processingId, setProcessingId] = useState(false);

    const [cancelTarget, setCancelTarget] = useState<Refund | null>(null);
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
                refundsIndex({
                    query: (params ?? {}) as QueryParams,
                }).url,
        }),
        [],
    );

    const openCreate = useCallback(() => {
        setEditing(null);
        setDialogOpen(true);
    }, []);

    const openEdit = useCallback((r: Refund) => {
        setEditing(r);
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

    const openApprove = useCallback((r: Refund) => setApproveTarget(r), []);
    const closeApprove = useCallback(() => {
        if (!approving) setApproveTarget(null);
    }, [approving]);
    const confirmApprove = useCallback(() => {
        if (!approveTarget || approving) return;
        setApproving(true);
        router.post(
            refundsApprove.url(approveTarget.id),
            {},
            {
                preserveScroll: true,
                onSuccess: () => setApproveTarget(null),
                onFinish: () => setApproving(false),
            },
        );
    }, [approveTarget, approving]);

    const handleReject = useCallback((r: Refund) => {
        if (!window.confirm(`Reject refund ${r.refund_number}?`)) return;
        router.post(refundsReject.url(r.id), {}, { preserveScroll: true });
    }, []);

    const openProcess = useCallback((r: Refund) => setProcessTarget(r), []);
    const closeProcess = useCallback(() => {
        if (!processingId) setProcessTarget(null);
    }, [processingId]);
    const confirmProcess = useCallback(() => {
        if (!processTarget || processingId) return;
        setProcessingId(true);
        router.post(
            refundsProcess.url(processTarget.id),
            {},
            {
                preserveScroll: true,
                onSuccess: () => setProcessTarget(null),
                onFinish: () => setProcessingId(false),
            },
        );
    }, [processTarget, processingId]);

    const openCancel = useCallback((r: Refund) => setCancelTarget(r), []);
    const closeCancel = useCallback(() => {
        if (!cancelling) setCancelTarget(null);
    }, [cancelling]);
    const confirmCancel = useCallback(() => {
        if (!cancelTarget || cancelling) return;
        setCancelling(true);
        router.post(
            refundsCancel.url(cancelTarget.id),
            {},
            {
                preserveScroll: true,
                onSuccess: () => setCancelTarget(null),
                onFinish: () => setCancelling(false),
            },
        );
    }, [cancelTarget, cancelling]);

    const columns: DataTableColumn<Refund>[] = useMemo(
        () => [
            {
                key: "refund_number",
                label: "Refund",
                sortable: true,
                icon: Undo2,
                headerClassName: "w-[24%]",
                cell: (r) => (
                    <div>
                        <Link
                            href={refundsShow(r.id).url}
                            className="font-mono text-xs font-medium hover:underline"
                        >
                            {r.refund_number}
                        </Link>
                        <div className="text-xs text-muted-foreground">
                            {r.student?.full_name ??
                                r.student?.admission_number ??
                                "—"}
                        </div>
                    </div>
                ),
            },
            {
                key: "refund_method",
                label: "Method",
                sortable: false,
                headerClassName: "hidden w-[16%] md:table-cell",
                className: "hidden md:table-cell",
                cell: (r) => (
                    <div className="min-w-0">
                        <div className="text-sm">
                            {methodLabel(r.refund_method)}
                        </div>
                        {r.reference_number && (
                            <div className="truncate text-xs text-muted-foreground">
                                {r.reference_number}
                            </div>
                        )}
                    </div>
                ),
            },
            {
                key: "amount",
                label: "Amount",
                sortable: true,
                headerClassName: "hidden w-[14%] lg:table-cell text-right",
                className: "hidden lg:table-cell text-right",
                cell: (r) => (
                    <span className="tabular-nums text-sm font-medium">
                        {r.currency} {formatMoney(r.amount)}
                    </span>
                ),
            },
            {
                key: "reason",
                label: "Reason",
                sortable: false,
                headerClassName: "hidden w-[20%] xl:table-cell",
                className: "hidden xl:table-cell",
                cell: (r) => (
                    <span className="truncate text-xs text-muted-foreground">
                        {r.reason}
                    </span>
                ),
            },
            {
                key: "created_at",
                label: "Created",
                sortable: true,
                headerClassName: "hidden w-[14%] xl:table-cell",
                className: "hidden xl:table-cell",
                cell: (r) => (
                    <span className="text-sm text-muted-foreground">
                        {formatDate(r.created_at)}
                    </span>
                ),
            },
            {
                key: "status",
                label: "Status",
                sortable: true,
                headerClassName: "w-[12%]",
                cell: (r) => <StatusBadge status={r.status} />,
            },
        ],
        [],
    );

    const hasActiveFilters = Boolean(
        resolvedFilters.search ||
        resolvedFilters.status ||
        resolvedFilters.refund_method ||
        resolvedFilters.student_id !== "",
    );

    return (
        <>
            <Head title="Refunds" />
            <div className="mx-auto w-full max-w-7xl space-y-5 p-4 md:p-6">
                <PageHeader
                    title="Refunds"
                    icon={
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground ring-1 ring-primary/20">
                            <Undo2 className="h-6 w-6" />
                        </div>
                    }
                    meta={
                        <p className="text-sm text-muted-foreground">
                            Refunds return money from a student's credit
                            balance. They need approval and processing.
                        </p>
                    }
                    actions={
                        can.create && (
                            <Button onClick={openCreate}>
                                <Plus className="mr-2 h-4 w-4" />
                                New Refund
                            </Button>
                        )
                    }
                />

                <DataTable<Refund, RefundLocalFilters>
                    paginator={refunds}
                    filters={resolvedFilters}
                    columns={columns}
                    routeAction={routeAction}
                    rowKey={(r) => r.id}
                    searchPlaceholder="Search refund number, reference or reason…"
                    emptyIcon={Undo2}
                    emptyTitle="No refunds"
                    emptyDescription={
                        hasActiveFilters
                            ? "No refunds match your current filters."
                            : "Refunds are created from a student's credit balance."
                    }
                    emptyAction={
                        can.create && (
                            <Button size="sm" onClick={openCreate}>
                                <Plus className="mr-2 h-4 w-4" />
                                New Refund
                            </Button>
                        )
                    }
                    toolbar={
                        <RefundFilterBar
                            filters={resolvedFilters}
                            routeAction={routeAction}
                            options={options}
                        />
                    }
                    actions={(refund) => {
                        const ability = abilities[refund.id];

                        return (
                            <>
                                <Button
                                    asChild
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8"
                                >
                                    <Link
                                        href={refundsShow(refund.id).url}
                                        aria-label={`View ${refund.refund_number}`}
                                    >
                                        <Eye className="h-4 w-4" />
                                    </Link>
                                </Button>

                                {ability?.approve && (
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-8 w-8 text-muted-foreground hover:bg-sky-500/10 hover:text-sky-600"
                                        onClick={() => openApprove(refund)}
                                        aria-label={`Approve ${refund.refund_number}`}
                                    >
                                        <CheckCircle2 className="h-4 w-4" />
                                    </Button>
                                )}

                                {ability?.reject && (
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-8 w-8 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                                        onClick={() => handleReject(refund)}
                                        aria-label={`Reject ${refund.refund_number}`}
                                    >
                                        <XCircle className="h-4 w-4" />
                                    </Button>
                                )}

                                {ability?.process && (
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-8 w-8 text-muted-foreground hover:bg-emerald-500/10 hover:text-emerald-600"
                                        onClick={() => openProcess(refund)}
                                        aria-label={`Process ${refund.refund_number}`}
                                    >
                                        <Send className="h-4 w-4" />
                                    </Button>
                                )}

                                {ability?.cancel && (
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-8 w-8 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                                        onClick={() => openCancel(refund)}
                                        aria-label={`Cancel ${refund.refund_number}`}
                                    >
                                        <Ban className="h-4 w-4" />
                                    </Button>
                                )}
                            </>
                        );
                    }}
                />
            </div>

            <RefundDialog
                open={dialogOpen}
                onOpenChange={handleDialogChange}
                refund={editing}
                options={options}
                onSuccess={handleDialogSuccess}
            />

            {/* Approve confirm */}
            <AlertDialog
                open={!!approveTarget}
                onOpenChange={(open) => {
                    if (!open) closeApprove();
                }}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Approve refund?</AlertDialogTitle>
                        <AlertDialogDescription>
                            You are about to approve refund{" "}
                            <strong>{approveTarget?.refund_number}</strong> for{" "}
                            <strong>
                                {approveTarget?.currency}{" "}
                                {formatMoney(approveTarget?.amount)}
                            </strong>
                            . It will still need to be processed to actually
                            return the money.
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
                            className="bg-sky-600 text-white hover:bg-sky-600/90"
                        >
                            {approving ? "Approving..." : "Approve Refund"}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>

            {/* Process confirm */}
            <AlertDialog
                open={!!processTarget}
                onOpenChange={(open) => {
                    if (!open) closeProcess();
                }}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Process refund?</AlertDialogTitle>
                        <AlertDialogDescription>
                            You are about to process refund{" "}
                            <strong>{processTarget?.refund_number}</strong>. The
                            student's credit balance will be reduced by{" "}
                            <strong>
                                {processTarget?.currency}{" "}
                                {formatMoney(processTarget?.amount)}
                            </strong>
                            . This cannot be undone.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={processingId}>
                            Cancel
                        </AlertDialogCancel>
                        <AlertDialogAction
                            onClick={(e) => {
                                e.preventDefault();
                                confirmProcess();
                            }}
                            disabled={processingId}
                            className="bg-emerald-600 text-white hover:bg-emerald-600/90"
                        >
                            {processingId ? (
                                <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    Processing...
                                </>
                            ) : (
                                <>
                                    <Send className="mr-2 h-4 w-4" />
                                    Process Refund
                                </>
                            )}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>

            {/* Cancel confirm */}
            <AlertDialog
                open={!!cancelTarget}
                onOpenChange={(open) => {
                    if (!open) closeCancel();
                }}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Cancel refund?</AlertDialogTitle>
                        <AlertDialogDescription>
                            You are about to cancel refund{" "}
                            <strong>{cancelTarget?.refund_number}</strong>. This
                            cannot be undone. The credit balance will not be
                            affected.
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
                            {cancelling ? "Cancelling..." : "Cancel Refund"}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
}

RefundIndex.layout = {
    breadcrumbs: [{ title: "Refunds", href: "/refunds" }],
};
