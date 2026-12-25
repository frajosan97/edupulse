// resources/js/Pages/tenant/finance/fee-structures/index.tsx
import { Head, Link, router, usePage } from "@inertiajs/react";
import {
    useCallback,
    useEffect,
    useMemo,
    useState,
    type ComponentType,
} from "react";
import {
    CalendarDays,
    CheckCircle2,
    CircleDollarSign,
    Eye,
    FileText,
    Layers,
    Loader2,
    Pencil,
    Plus,
    Power,
    PowerOff,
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
    index as structuresIndex,
    create as structuresCreate,
    show as structuresShow,
    edit as structuresEdit,
    activate as structuresActivate,
    deactivate as structuresDeactivate,
    destroy as structuresDestroy,
} from "@/routes/fee-structures";

import type {
    FeeStructure,
    FeeStructureStatus,
    FeeStructureFormOptions,
} from "@/types/finance";
import type { PaginatedData } from "@/types";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

interface FeeStructureLocalFilters extends DataTableFilters {
    status: "" | FeeStructureStatus;
    academic_year_id: number | "";
}

interface RowAbilities {
    update: boolean;
    delete: boolean;
}

interface Props {
    structures: PaginatedData<FeeStructure>;
    filters?: Partial<FeeStructureLocalFilters>;
    options?: FeeStructureFormOptions;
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

const STATUSES: FeeStructureStatus[] = ["draft", "active", "inactive"];

const DEFAULT_FILTERS: FeeStructureLocalFilters = {
    search: "",
    status: "",
    academic_year_id: "",
    sort: "name",
    dir: "asc",
    per_page: 10,
};

const NONE = "__none__";

const STATUS_CONFIG: Record<FeeStructureStatus, StatusConfig> = {
    draft: {
        label: "Draft",
        className:
            "border-amber-500/20 bg-amber-500/10 text-amber-700 dark:text-amber-400",
        icon: FileText,
    },
    active: {
        label: "Active",
        className:
            "border-emerald-500/20 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
        icon: CheckCircle2,
    },
    inactive: {
        label: "Inactive",
        className: "border-border bg-muted text-muted-foreground",
        icon: XCircle,
    },
};

/* -------------------------------------------------------------------------- */
/* Filters                                                                    */
/* -------------------------------------------------------------------------- */

function resolveFilters(
    filters?: Partial<FeeStructureLocalFilters>,
): FeeStructureLocalFilters {
    const status = filters?.status ?? "";
    return {
        search: filters?.search ?? "",
        status: STATUSES.includes(status as FeeStructureStatus)
            ? (status as FeeStructureStatus)
            : "",
        academic_year_id: filters?.academic_year_id ?? "",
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
/* Badges                                                                     */
/* -------------------------------------------------------------------------- */

function StatusBadge({ status }: { status: FeeStructureStatus }) {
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
    const num = typeof value === "string" ? Number(value) : value;
    if (Number.isNaN(num)) return "0.00";
    return num.toLocaleString(undefined, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });
}

/* -------------------------------------------------------------------------- */
/* Filter bar                                                                 */
/* -------------------------------------------------------------------------- */

interface FilterBarProps {
    filters: FeeStructureLocalFilters;
    routeAction: RouteAction;
    academicYears?: Array<{ value: number; label: string }>;
}

function FeeStructureFilterBar({
    filters,
    routeAction,
    academicYears = [],
}: FilterBarProps) {
    const apply = useCallback(
        (patch: Partial<FeeStructureLocalFilters>) => {
            const next = compactParams({ ...filters, ...patch, page: "" });
            router.get(routeAction.url({} as never), next, {
                preserveState: true,
                preserveScroll: true,
                replace: true,
            });
        },
        [filters, routeAction],
    );

    return (
        <div className="flex flex-wrap items-center gap-2">
            <Select
                value={filters.status || NONE}
                onValueChange={(value) =>
                    apply({
                        status:
                            value === NONE ? "" : (value as FeeStructureStatus),
                    })
                }
            >
                <SelectTrigger className="h-9 w-full border-border bg-muted/50 sm:w-44">
                    <SelectValue placeholder="All statuses" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value={NONE}>All statuses</SelectItem>
                    {STATUSES.map((status) => (
                        <SelectItem key={status} value={status}>
                            {STATUS_CONFIG[status].label}
                        </SelectItem>
                    ))}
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

/* -------------------------------------------------------------------------- */
/* Page                                                                       */
/* -------------------------------------------------------------------------- */

export default function FeeStructureIndex({
    structures,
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

    const [deleteTarget, setDeleteTarget] = useState<FeeStructure | null>(null);
    const [deleting, setDeleting] = useState(false);

    const [togglingId, setTogglingId] = useState<number | null>(null);

    useEffect(() => {
        const notification = flash?.toast;
        if (!notification?.message) return;

        switch (notification.type) {
            case "success":
                toast.success(notification.message);
                break;
            case "warning":
                toast.warning(notification.message);
                break;
            case "info":
                toast.info(notification.message);
                break;
            default:
                toast.error(notification.message);
        }
    }, [flash?.toast?.message, flash?.toast?.type]);

    const routeAction: RouteAction = useMemo(
        () => ({
            url: (params) =>
                structuresIndex({
                    query: (params ?? {}) as QueryParams,
                }).url,
        }),
        [],
    );

    const openDelete = useCallback((structure: FeeStructure) => {
        setDeleteTarget(structure);
    }, []);

    const closeDelete = useCallback(() => {
        if (!deleting) setDeleteTarget(null);
    }, [deleting]);

    const confirmDelete = useCallback(() => {
        if (!deleteTarget || deleting) return;
        setDeleting(true);
        router.delete(structuresDestroy.url(deleteTarget.id), {
            preserveScroll: true,
            onSuccess: () => setDeleteTarget(null),
            onError: () => toast.error("Failed to delete fee structure."),
            onFinish: () => setDeleting(false),
        });
    }, [deleteTarget, deleting]);

    const handleActivate = useCallback((structure: FeeStructure) => {
        setTogglingId(structure.id);
        router.post(
            structuresActivate.url(structure.id),
            {},
            {
                preserveScroll: true,
                onError: () => toast.error("Failed to activate fee structure."),
                onFinish: () => setTogglingId(null),
            },
        );
    }, []);

    const handleDeactivate = useCallback((structure: FeeStructure) => {
        setTogglingId(structure.id);
        router.post(
            structuresDeactivate.url(structure.id),
            {},
            {
                preserveScroll: true,
                onError: () =>
                    toast.error("Failed to deactivate fee structure."),
                onFinish: () => setTogglingId(null),
            },
        );
    }, []);

    const columns: DataTableColumn<FeeStructure>[] = useMemo(
        () => [
            {
                key: "name",
                label: "Fee Structure",
                sortable: true,
                icon: Layers,
                headerClassName: "w-[30%]",
                cell: (s) => (
                    <div>
                        <Link
                            href={structuresShow(s.id).url}
                            className="font-medium hover:underline"
                        >
                            {s.name}
                        </Link>
                        <div className="text-xs text-muted-foreground">
                            {s.code}
                        </div>
                    </div>
                ),
            },
            {
                key: "academic_year",
                label: "Year",
                sortable: false,
                icon: CalendarDays,
                headerClassName: "hidden w-[14%] md:table-cell",
                className: "hidden md:table-cell",
                cell: (s) => (
                    <span className="text-sm text-muted-foreground">
                        {s.academic_year?.name ?? "—"}
                    </span>
                ),
            },
            {
                key: "context",
                label: "Applies To",
                sortable: false,
                headerClassName: "hidden w-[22%] lg:table-cell",
                className: "hidden lg:table-cell",
                cell: (s) => (
                    <div className="text-xs text-muted-foreground">
                        {s.programme && <div>{s.programme.name}</div>}
                        {s.class && <div>{s.class.name}</div>}
                        {s.academic_period && (
                            <div>{s.academic_period.name}</div>
                        )}
                        {!s.programme && !s.class && !s.academic_period && (
                            <span>All students</span>
                        )}
                    </div>
                ),
            },
            {
                key: "total_amount",
                label: "Total",
                sortable: false,
                icon: CircleDollarSign,
                headerClassName: "hidden w-[14%] lg:table-cell text-right",
                className: "hidden lg:table-cell text-right",
                cell: (s) => (
                    <span className="tabular-nums text-sm">
                        {s.currency} {formatMoney(s.total_amount)}
                    </span>
                ),
            },
            {
                key: "status",
                label: "Status",
                sortable: true,
                headerClassName: "w-[14%]",
                cell: (s) => <StatusBadge status={s.status} />,
            },
        ],
        [],
    );

    const hasActiveFilters = Boolean(
        resolvedFilters.search ||
        resolvedFilters.status ||
        resolvedFilters.academic_year_id !== "",
    );

    return (
        <>
            <Head title="Fee Structures" />
            <div className="mx-auto w-full max-w-7xl space-y-5 p-4 md:p-6">
                <PageHeader
                    title="Fee Structures"
                    icon={
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground ring-1 ring-primary/20">
                            <Layers className="h-6 w-6" />
                        </div>
                    }
                    meta={
                        <p className="text-sm text-muted-foreground">
                            Templates that bundle fee items and can be assigned
                            to students to generate invoices.
                        </p>
                    }
                    actions={
                        can.create && (
                            <Button asChild>
                                <Link href={structuresCreate().url}>
                                    <Plus className="mr-2 h-4 w-4" />
                                    New structure
                                </Link>
                            </Button>
                        )
                    }
                />

                <DataTable<FeeStructure, FeeStructureLocalFilters>
                    paginator={structures}
                    filters={resolvedFilters}
                    columns={columns}
                    routeAction={routeAction}
                    rowKey={(s) => s.id}
                    searchPlaceholder="Search fee structures…"
                    emptyIcon={Layers}
                    emptyTitle="No fee structures found"
                    emptyDescription={
                        hasActiveFilters
                            ? "No structures match your current filters. Try adjusting your search."
                            : "Create a fee structure to start billing students."
                    }
                    emptyAction={
                        can.create && (
                            <Button size="sm" asChild>
                                <Link href={structuresCreate().url}>
                                    <Plus className="mr-2 h-4 w-4" />
                                    New structure
                                </Link>
                            </Button>
                        )
                    }
                    toolbar={
                        <FeeStructureFilterBar
                            filters={resolvedFilters}
                            routeAction={routeAction}
                            academicYears={options?.academic_years}
                        />
                    }
                    actions={(structure) => {
                        const ability = abilities[structure.id];
                        const isToggling = togglingId === structure.id;

                        return (
                            <>
                                {/* View — always available */}
                                <Button
                                    asChild
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8"
                                >
                                    <Link
                                        href={structuresShow(structure.id).url}
                                        aria-label={`View ${structure.name}`}
                                    >
                                        <Eye className="h-4 w-4" />
                                    </Link>
                                </Button>

                                {/* Activate / Deactivate — only with update ability */}
                                {ability?.update &&
                                    (structure.status === "active" ? (
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            className="h-8 w-8 text-muted-foreground hover:bg-amber-500/10 hover:text-amber-600"
                                            onClick={() =>
                                                handleDeactivate(structure)
                                            }
                                            disabled={isToggling}
                                            aria-label={`Deactivate ${structure.name}`}
                                        >
                                            {isToggling ? (
                                                <Loader2 className="h-4 w-4 animate-spin" />
                                            ) : (
                                                <PowerOff className="h-4 w-4" />
                                            )}
                                        </Button>
                                    ) : (
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            className="h-8 w-8 text-muted-foreground hover:bg-emerald-500/10 hover:text-emerald-600"
                                            onClick={() =>
                                                handleActivate(structure)
                                            }
                                            disabled={isToggling}
                                            aria-label={`Activate ${structure.name}`}
                                        >
                                            {isToggling ? (
                                                <Loader2 className="h-4 w-4 animate-spin" />
                                            ) : (
                                                <Power className="h-4 w-4" />
                                            )}
                                        </Button>
                                    ))}

                                {/* Edit — now links to a static edit page */}
                                {ability?.update && (
                                    <Button
                                        asChild
                                        variant="ghost"
                                        size="icon"
                                        className="h-8 w-8"
                                    >
                                        <Link
                                            href={
                                                structuresEdit(structure.id).url
                                            }
                                            aria-label={`Edit ${structure.name}`}
                                        >
                                            <Pencil className="h-4 w-4" />
                                        </Link>
                                    </Button>
                                )}

                                {ability?.delete && (
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-8 w-8 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                                        onClick={() => openDelete(structure)}
                                        aria-label={`Delete ${structure.name}`}
                                    >
                                        <Trash2 className="h-4 w-4" />
                                    </Button>
                                )}
                            </>
                        );
                    }}
                />
            </div>

            <AlertDialog
                open={!!deleteTarget}
                onOpenChange={(open) => {
                    if (!open) closeDelete();
                }}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>
                            Delete fee structure?
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                            You are about to delete{" "}
                            <strong>{deleteTarget?.name}</strong>. Only
                            draft/inactive structures that have not been
                            assigned to students can be deleted.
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
                                    Deleting...
                                </>
                            ) : (
                                <>
                                    <Trash2 className="mr-2 h-4 w-4" />
                                    Delete Structure
                                </>
                            )}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
}

FeeStructureIndex.layout = {
    breadcrumbs: [{ title: "Fee Structures", href: "/fee-structures" }],
};
