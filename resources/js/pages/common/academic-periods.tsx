import { Head, router, usePage } from "@inertiajs/react";
import {
    useCallback,
    useEffect,
    useMemo,
    useState,
    type ComponentType,
} from "react";
import {
    BadgeCheck,
    CalendarDays,
    CalendarRange,
    CheckCircle2,
    Clock,
    Layers,
    Loader2,
    Pencil,
    Plus,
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
    index as academicPeriodsIndex,
    destroy as academicPeriodsDestroy,
} from "@/routes/academic-periods";

import type {
    AcademicPeriod,
    AcademicPeriodStatus,
    AcademicPeriodType,
} from "@/types/academic-period";
import type { PaginatedData } from "@/types";
import AcademicPeriodDialog from "@/components/modals/tenant/academic-period-dialog";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

interface AcademicYearOption {
    id: number;
    name: string;
    code: string;
}

interface AcademicPeriodFilters extends DataTableFilters {
    academic_year_id: string;
    period_type: "" | AcademicPeriodType;
    status: "" | AcademicPeriodStatus;
    is_current: "" | boolean;
    trashed: "" | "only" | "with";
}

interface Props {
    academicPeriods: PaginatedData<AcademicPeriod>;
    academicYears: AcademicYearOption[];
    filters?: Partial<AcademicPeriodFilters>;
    can: {
        create: boolean;
        update: boolean;
        delete: boolean;
        restore?: boolean;
        forceDelete?: boolean;
    };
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

const PERIOD_TYPES: AcademicPeriodType[] = [
    "term",
    "semester",
    "trimester",
    "quarter",
];

const STATUSES: AcademicPeriodStatus[] = ["active", "completed", "upcoming"];

const PERIOD_TYPE_LABELS: Record<AcademicPeriodType, string> = {
    term: "Term",
    semester: "Semester",
    trimester: "Trimester",
    quarter: "Quarter",
};

const STATUS_CONFIG: Record<AcademicPeriodStatus, StatusConfig> = {
    active: {
        label: "Active",
        className:
            "border-emerald-500/20 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
        icon: CheckCircle2,
    },
    completed: {
        label: "Completed",
        className:
            "border-sky-500/20 bg-sky-500/10 text-sky-600 dark:text-sky-400",
        icon: CheckCircle2,
    },
    upcoming: {
        label: "Upcoming",
        className:
            "border-amber-500/20 bg-amber-500/10 text-amber-700 dark:text-amber-400",
        icon: Clock,
    },
};

const DEFAULT_FILTERS: AcademicPeriodFilters = {
    search: "",
    academic_year_id: "",
    period_type: "",
    status: "",
    is_current: "",
    trashed: "",
    sort: "sequence",
    dir: "asc",
    per_page: 10,
};

/** Sentinel for shadcn Select's "empty" option. */
const NONE = "__none__";

/* -------------------------------------------------------------------------- */
/* Filters                                                                    */
/* -------------------------------------------------------------------------- */

function resolveFilters(
    filters?: Partial<AcademicPeriodFilters>,
): AcademicPeriodFilters {
    const periodType = filters?.period_type ?? "";
    const status = filters?.status ?? "";

    return {
        search: filters?.search ?? "",

        academic_year_id: filters?.academic_year_id
            ? String(filters.academic_year_id)
            : "",

        period_type: PERIOD_TYPES.includes(periodType as AcademicPeriodType)
            ? (periodType as AcademicPeriodType)
            : "",

        status: STATUSES.includes(status as AcademicPeriodStatus)
            ? (status as AcademicPeriodStatus)
            : "",

        is_current:
            filters?.is_current === true || filters?.is_current === false
                ? filters.is_current
                : "",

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
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function formatDate(value: string | null | undefined): string {
    if (!value) return "—";

    const dateOnly = value.slice(0, 10);
    const [year, month, day] = dateOnly.split("-").map(Number);

    const date =
        year && month && day ? new Date(year, month - 1, day) : new Date(value);

    if (Number.isNaN(date.getTime())) return "—";

    return date.toLocaleDateString(undefined, {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });
}

function StatusBadge({ status }: { status: AcademicPeriodStatus }) {
    const config = STATUS_CONFIG[status] ?? {
        label: "Unknown",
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

function CurrentBadge() {
    return (
        <Badge
            variant="outline"
            className="gap-1 border-primary/20 bg-primary/10 text-primary"
        >
            <BadgeCheck className="h-3 w-3" />
            Current
        </Badge>
    );
}

function DeletedBadge() {
    return (
        <Badge
            variant="outline"
            className="border-destructive/20 bg-destructive/10 text-[10px] uppercase text-destructive"
        >
            Deleted
        </Badge>
    );
}

/* -------------------------------------------------------------------------- */
/* Toolbar filters — rendered inside DataTable via `toolbar` prop            */
/* -------------------------------------------------------------------------- */

interface AcademicPeriodFilterBarProps {
    filters: AcademicPeriodFilters;
    academicYears: AcademicYearOption[];
    routeAction: RouteAction;
}

function AcademicPeriodFilterBar({
    filters,
    academicYears,
    routeAction,
}: AcademicPeriodFilterBarProps) {
    const apply = useCallback(
        (patch: Partial<AcademicPeriodFilters>) => {
            const next = compactParams({
                ...filters,
                ...patch,
                page: "",
            });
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
                value={filters.academic_year_id || NONE}
                onValueChange={(value) =>
                    apply({ academic_year_id: value === NONE ? "" : value })
                }
            >
                <SelectTrigger className="h-9 w-full border-border bg-muted/50 sm:w-56">
                    <CalendarRange className="mr-1.5 h-3.5 w-3.5 text-muted-foreground" />
                    <SelectValue placeholder="All academic years" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value={NONE}>All academic years</SelectItem>
                    {academicYears.map((year) => (
                        <SelectItem key={year.id} value={String(year.id)}>
                            {year.name} ({year.code})
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>

            <Select
                value={filters.period_type || NONE}
                onValueChange={(value) =>
                    apply({
                        period_type:
                            value === NONE ? "" : (value as AcademicPeriodType),
                    })
                }
            >
                <SelectTrigger className="h-9 w-full border-border bg-muted/50 sm:w-44">
                    <SelectValue placeholder="All types" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value={NONE}>All types</SelectItem>
                    {PERIOD_TYPES.map((type) => (
                        <SelectItem key={type} value={type}>
                            {PERIOD_TYPE_LABELS[type]}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>

            <Select
                value={filters.status || NONE}
                onValueChange={(value) =>
                    apply({
                        status:
                            value === NONE
                                ? ""
                                : (value as AcademicPeriodStatus),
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
        </div>
    );
}

/* -------------------------------------------------------------------------- */
/* Page                                                                       */
/* -------------------------------------------------------------------------- */

export default function AcademicPeriodIndex({
    academicPeriods,
    academicYears,
    filters,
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

    const resolvedFilters = useMemo(() => resolveFilters(filters), [filters]);

    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState<AcademicPeriod | null>(null);

    const [deleteTarget, setDeleteTarget] = useState<AcademicPeriod | null>(
        null,
    );
    const [deleting, setDeleting] = useState(false);

    /* ---------------------------------------------------------------------- */
    /* Notifications                                                           */
    /* ---------------------------------------------------------------------- */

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

    /* ---------------------------------------------------------------------- */
    /* Routes                                                                  */
    /* ---------------------------------------------------------------------- */

    const routeAction: RouteAction = useMemo(
        () => ({
            url: (params) =>
                academicPeriodsIndex({
                    query: (params ?? {}) as QueryParams,
                }).url,
        }),
        [],
    );

    /* ---------------------------------------------------------------------- */
    /* Modal                                                                   */
    /* ---------------------------------------------------------------------- */

    const openCreate = useCallback(() => {
        setEditing(null);
        setModalOpen(true);
    }, []);

    const openEdit = useCallback((academicPeriod: AcademicPeriod) => {
        setEditing(academicPeriod);
        setModalOpen(true);
    }, []);

    const handleModalChange = useCallback((open: boolean) => {
        setModalOpen(open);

        if (!open) {
            setEditing(null);
        }
    }, []);

    const handleModalSuccess = useCallback(() => {
        setModalOpen(false);
        setEditing(null);
    }, []);

    /* ---------------------------------------------------------------------- */
    /* Delete                                                                  */
    /* ---------------------------------------------------------------------- */

    const openDelete = useCallback((academicPeriod: AcademicPeriod) => {
        setDeleteTarget(academicPeriod);
    }, []);

    const closeDelete = useCallback(() => {
        if (!deleting) {
            setDeleteTarget(null);
        }
    }, [deleting]);

    const confirmDelete = useCallback(() => {
        if (!deleteTarget || deleting) return;

        setDeleting(true);

        router.delete(academicPeriodsDestroy(deleteTarget.id).url, {
            preserveScroll: true,

            onSuccess: () => {
                setDeleteTarget(null);
            },

            onError: () => {
                toast.error("Failed to delete academic period.");
            },

            onFinish: () => {
                setDeleting(false);
            },
        });
    }, [deleteTarget, deleting]);

    /* ---------------------------------------------------------------------- */
    /* Columns                                                                 */
    /* ---------------------------------------------------------------------- */

    const columns: DataTableColumn<AcademicPeriod>[] = useMemo(
        () => [
            {
                key: "name",
                label: "Academic Period",
                sortable: true,
                icon: CalendarDays,
                headerClassName: "w-[30%]",

                cell: (academicPeriod) => (
                    <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                            <CalendarDays className="h-4 w-4" />
                        </div>

                        <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                                <span className="truncate font-medium text-foreground">
                                    {academicPeriod.name}
                                </span>

                                {academicPeriod.is_current && <CurrentBadge />}

                                {academicPeriod.deleted_at && <DeletedBadge />}
                            </div>

                            <p className="truncate text-xs text-muted-foreground">
                                {academicPeriod.code}
                            </p>
                        </div>
                    </div>
                ),
            },

            {
                key: "academic_year_id",
                label: "Academic Year",
                sortable: false,
                icon: CalendarRange,
                headerClassName: "hidden w-[20%] md:table-cell",
                className: "hidden md:table-cell",

                cell: (academicPeriod) => (
                    <div className="min-w-0">
                        <p className="truncate text-sm font-medium">
                            {academicPeriod.academic_year?.name ?? "—"}
                        </p>

                        <p className="truncate text-xs text-muted-foreground">
                            {academicPeriod.academic_year?.code ?? ""}
                        </p>
                    </div>
                ),
            },

            {
                key: "period_type",
                label: "Type",
                sortable: true,
                icon: CalendarRange,
                headerClassName: "hidden w-[12%] lg:table-cell",
                className: "hidden lg:table-cell",

                cell: (academicPeriod) => (
                    <Badge variant="secondary">
                        {PERIOD_TYPE_LABELS[academicPeriod.period_type]}
                    </Badge>
                ),
            },

            {
                key: "sequence",
                label: "Sequence",
                sortable: true,
                icon: Layers,
                headerClassName: "hidden w-[15%] lg:table-cell",
                className: "hidden lg:table-cell",

                cell: (academicPeriod) => (
                    <span className="text-sm tabular-nums text-muted-foreground">
                        {academicPeriod.sequence}
                    </span>
                ),
            },

            {
                key: "start_date",
                label: "Start Date",
                sortable: true,
                icon: CalendarRange,
                headerClassName: "hidden w-[15%] xl:table-cell",
                className: "hidden xl:table-cell",

                cell: (academicPeriod) => (
                    <span className="text-sm text-muted-foreground">
                        {formatDate(academicPeriod.start_date)}
                    </span>
                ),
            },

            {
                key: "end_date",
                label: "End Date",
                sortable: true,
                icon: CalendarRange,
                headerClassName: "hidden w-[15%] xl:table-cell",
                className: "hidden xl:table-cell",

                cell: (academicPeriod) => (
                    <span className="text-sm text-muted-foreground">
                        {formatDate(academicPeriod.end_date)}
                    </span>
                ),
            },

            {
                key: "status",
                label: "Status",
                sortable: true,
                icon: Clock,
                headerClassName: "w-[15%]",

                cell: (academicPeriod) => (
                    <div className="flex flex-wrap items-center gap-2">
                        <StatusBadge status={academicPeriod.status} />

                        {academicPeriod.is_ongoing && (
                            <span className="text-xs text-muted-foreground">
                                Ongoing
                            </span>
                        )}
                    </div>
                ),
            },
        ],
        [],
    );

    /* ---------------------------------------------------------------------- */
    /* Active filters                                                          */
    /* ---------------------------------------------------------------------- */

    const hasActiveFilters = Boolean(
        resolvedFilters.search ||
        resolvedFilters.academic_year_id ||
        resolvedFilters.period_type ||
        resolvedFilters.status ||
        resolvedFilters.is_current !== "" ||
        resolvedFilters.trashed,
    );

    /* ---------------------------------------------------------------------- */
    /* Render                                                                  */
    /* ---------------------------------------------------------------------- */

    return (
        <>
            <Head title="Academic Periods" />

            <div className="mx-auto w-full max-w-7xl space-y-5 p-4 md:p-6">
                <PageHeader
                    title="Academic Periods"
                    icon={
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground ring-1 ring-primary/20">
                            <CalendarRange className="h-6 w-6" />
                        </div>
                    }
                    meta={
                        <p className="text-sm text-muted-foreground">
                            Manage terms, semesters, trimesters, and quarters
                            within academic years.
                        </p>
                    }
                    actions={
                        can.create && (
                            <Button
                                onClick={openCreate}
                                disabled={academicYears.length === 0}
                            >
                                <Plus className="mr-2 h-4 w-4" />
                                Add Academic Period
                            </Button>
                        )
                    }
                />

                {academicYears.length === 0 && can.create && (
                    <div className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
                        Create an academic year before adding academic periods.
                    </div>
                )}

                <DataTable<AcademicPeriod, AcademicPeriodFilters>
                    paginator={academicPeriods}
                    filters={resolvedFilters}
                    columns={columns}
                    routeAction={routeAction}
                    rowKey={(academicPeriod) => academicPeriod.id}
                    searchPlaceholder="Search by period name, code, or type..."
                    emptyIcon={CalendarRange}
                    emptyTitle="No academic periods found"
                    emptyDescription={
                        hasActiveFilters
                            ? "No academic periods match your current filters. Try adjusting your search."
                            : "There are no academic periods yet. Create your first period to get started."
                    }
                    emptyAction={
                        can.create &&
                        academicYears.length > 0 && (
                            <Button size="sm" onClick={openCreate}>
                                <Plus className="mr-2 h-4 w-4" />
                                Add Academic Period
                            </Button>
                        )
                    }
                    toolbar={
                        <AcademicPeriodFilterBar
                            filters={resolvedFilters}
                            academicYears={academicYears}
                            routeAction={routeAction}
                        />
                    }
                    actions={(academicPeriod) => {
                        if (academicPeriod.deleted_at) return null;

                        return (
                            <>
                                {can.update && (
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-8 w-8"
                                        onClick={() => openEdit(academicPeriod)}
                                        aria-label={`Edit ${academicPeriod.name}`}
                                    >
                                        <Pencil className="h-4 w-4" />
                                    </Button>
                                )}

                                {can.delete && (
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-8 w-8 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                                        onClick={() =>
                                            openDelete(academicPeriod)
                                        }
                                        aria-label={`Delete ${academicPeriod.name}`}
                                    >
                                        <Trash2 className="h-4 w-4" />
                                    </Button>
                                )}
                            </>
                        );
                    }}
                />
            </div>

            <AcademicPeriodDialog
                open={modalOpen}
                onOpenChange={handleModalChange}
                academicPeriod={editing}
                academicYears={academicYears}
                onSuccess={handleModalSuccess}
            />

            <AlertDialog
                open={!!deleteTarget}
                onOpenChange={(open) => {
                    if (!open) closeDelete();
                }}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>
                            Delete academic period?
                        </AlertDialogTitle>

                        <AlertDialogDescription>
                            You are about to delete{" "}
                            <strong>{deleteTarget?.name}</strong>. This academic
                            period will be moved to the trash and can be
                            restored later.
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
                                    Delete Academic Period
                                </>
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

AcademicPeriodIndex.layout = {
    breadcrumbs: [
        {
            title: "Academic Periods",
            href: "/academic-periods",
        },
    ],
};
