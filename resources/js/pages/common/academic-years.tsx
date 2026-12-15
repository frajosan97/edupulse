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
    index as academicYearsIndex,
    destroy as academicYearsDestroy,
} from "@/routes/academic-years";

import type { AcademicYear, AcademicYearStatus } from "@/types/academic-year";
import type { PaginatedData } from "@/types";

import AcademicYearDialog from "@/components/modals/tenant/academic-year-dialog";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

interface AcademicYearFilters extends DataTableFilters {
    status: "" | AcademicYearStatus;
    is_current: "" | boolean;
    trashed: "" | "only" | "with";
}

interface Props {
    academicYears: PaginatedData<AcademicYear>;
    filters?: Partial<AcademicYearFilters>;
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

const STATUSES: AcademicYearStatus[] = ["active", "completed", "upcoming"];

const DEFAULT_FILTERS: AcademicYearFilters = {
    search: "",
    status: "",
    is_current: "",
    trashed: "",
    sort: "start_date",
    dir: "desc",
    per_page: 10,
};

/** Sentinel for shadcn Select's "empty" option. */
const NONE = "__none__";

const STATUS_CONFIG: Record<AcademicYearStatus, StatusConfig> = {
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

/* -------------------------------------------------------------------------- */
/* Filters                                                                    */
/* -------------------------------------------------------------------------- */

function resolveFilters(
    filters?: Partial<AcademicYearFilters>,
): AcademicYearFilters {
    const status = filters?.status ?? "";

    return {
        search: filters?.search ?? "",

        status: STATUSES.includes(status as AcademicYearStatus)
            ? (status as AcademicYearStatus)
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

function StatusBadge({ status }: { status: AcademicYearStatus }) {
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

interface AcademicYearFilterBarProps {
    filters: AcademicYearFilters;
    routeAction: RouteAction;
}

function AcademicYearFilterBar({
    filters,
    routeAction,
}: AcademicYearFilterBarProps) {
    const apply = useCallback(
        (patch: Partial<AcademicYearFilters>) => {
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
                value={filters.status || NONE}
                onValueChange={(value) =>
                    apply({
                        status:
                            value === NONE ? "" : (value as AcademicYearStatus),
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

export default function AcademicYearIndex({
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

    /* ------------------------------- Modals ------------------------------- */

    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState<AcademicYear | null>(null);

    const [deleteTarget, setDeleteTarget] = useState<AcademicYear | null>(null);
    const [deleting, setDeleting] = useState(false);

    /* ---------------------------------------------------------------------- */
    /* Notifications                                                          */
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
    /* Routes                                                                 */
    /* ---------------------------------------------------------------------- */

    const routeAction: RouteAction = useMemo(
        () => ({
            url: (params) =>
                academicYearsIndex({
                    query: (params ?? {}) as QueryParams,
                }).url,
        }),
        [],
    );

    /* ---------------------------------------------------------------------- */
    /* Year modal                                                             */
    /* ---------------------------------------------------------------------- */

    const openCreate = useCallback(() => {
        setEditing(null);
        setModalOpen(true);
    }, []);

    const openEdit = useCallback((academicYear: AcademicYear) => {
        setEditing(academicYear);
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
    /* Delete                                                                 */
    /* ---------------------------------------------------------------------- */

    const openDelete = useCallback((academicYear: AcademicYear) => {
        setDeleteTarget(academicYear);
    }, []);

    const closeDelete = useCallback(() => {
        if (!deleting) {
            setDeleteTarget(null);
        }
    }, [deleting]);

    const confirmDelete = useCallback(() => {
        if (!deleteTarget || deleting) return;

        setDeleting(true);

        router.delete(academicYearsDestroy(deleteTarget.id).url, {
            preserveScroll: true,

            onSuccess: () => {
                setDeleteTarget(null);
            },

            onError: () => {
                toast.error("Failed to delete academic year.");
            },

            onFinish: () => {
                setDeleting(false);
            },
        });
    }, [deleteTarget, deleting]);

    /* ---------------------------------------------------------------------- */
    /* Columns                                                                */
    /* ---------------------------------------------------------------------- */

    const columns: DataTableColumn<AcademicYear>[] = useMemo(
        () => [
            {
                key: "name",
                label: "Academic Year",
                sortable: true,
                icon: CalendarDays,
                headerClassName: "w-[36%]",

                cell: (academicYear) => (
                    <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                            <CalendarDays className="h-4 w-4" />
                        </div>

                        <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                                <span className="truncate font-medium text-foreground">
                                    {academicYear.name}
                                </span>

                                {academicYear.is_current && <CurrentBadge />}

                                {academicYear.deleted_at && <DeletedBadge />}
                            </div>

                            <p className="truncate text-xs text-muted-foreground">
                                {academicYear.code}
                            </p>
                        </div>
                    </div>
                ),
            },

            {
                key: "start_date",
                label: "Start Date",
                sortable: true,
                icon: CalendarRange,
                headerClassName: "hidden w-[16%] md:table-cell",
                className: "hidden md:table-cell",

                cell: (academicYear) => (
                    <span className="text-sm text-muted-foreground">
                        {formatDate(academicYear.start_date)}
                    </span>
                ),
            },

            {
                key: "end_date",
                label: "End Date",
                sortable: true,
                icon: CalendarRange,
                headerClassName: "hidden w-[16%] md:table-cell",
                className: "hidden md:table-cell",

                cell: (academicYear) => (
                    <span className="text-sm text-muted-foreground">
                        {formatDate(academicYear.end_date)}
                    </span>
                ),
            },

            {
                key: "periods_count",
                label: "Periods",
                sortable: false,
                icon: Layers,
                headerClassName: "hidden w-[10%] lg:table-cell",
                className: "hidden lg:table-cell",

                cell: (academicYear) => (
                    <span className="text-sm tabular-nums text-muted-foreground">
                        {academicYear.periods_count ?? 0}
                    </span>
                ),
            },

            {
                key: "status",
                label: "Status",
                sortable: true,
                icon: Clock,
                headerClassName: "w-[14%]",

                cell: (academicYear) => (
                    <div className="flex flex-wrap items-center gap-2">
                        <StatusBadge status={academicYear.status} />

                        {academicYear.is_ongoing && (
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
        resolvedFilters.status ||
        resolvedFilters.is_current !== "" ||
        resolvedFilters.trashed,
    );

    /* ---------------------------------------------------------------------- */
    /* Render                                                                  */
    /* ---------------------------------------------------------------------- */

    return (
        <>
            <Head title="Academic Years" />

            <div className="mx-auto w-full max-w-7xl space-y-5 p-4 md:p-6">
                <PageHeader
                    title="Academic Years"
                    icon={
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground ring-1 ring-primary/20">
                            <CalendarDays className="h-6 w-6" />
                        </div>
                    }
                    meta={
                        <p className="text-sm text-muted-foreground">
                            Manage academic years and the academic periods
                            within each year.
                        </p>
                    }
                    actions={
                        can.create && (
                            <Button onClick={openCreate}>
                                <Plus className="mr-2 h-4 w-4" />
                                Add Academic Year
                            </Button>
                        )
                    }
                />

                <DataTable<AcademicYear, AcademicYearFilters>
                    paginator={academicYears}
                    filters={resolvedFilters}
                    columns={columns}
                    routeAction={routeAction}
                    rowKey={(academicYear) => academicYear.id}
                    searchPlaceholder="Search by academic year name or code..."
                    emptyIcon={CalendarDays}
                    emptyTitle="No academic years found"
                    emptyDescription={
                        hasActiveFilters
                            ? "No academic years match your current filters. Try adjusting your search."
                            : "There are no academic years yet. Create your first academic year to get started."
                    }
                    emptyAction={
                        can.create && (
                            <Button size="sm" onClick={openCreate}>
                                <Plus className="mr-2 h-4 w-4" />
                                Add Academic Year
                            </Button>
                        )
                    }
                    toolbar={
                        <AcademicYearFilterBar
                            filters={resolvedFilters}
                            routeAction={routeAction}
                        />
                    }
                    actions={(academicYear) => {
                        if (academicYear.deleted_at) return null;

                        return (
                            <>
                                {can.update && (
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-8 w-8"
                                        onClick={() => openEdit(academicYear)}
                                        aria-label={`Edit ${academicYear.name}`}
                                    >
                                        <Pencil className="h-4 w-4" />
                                    </Button>
                                )}

                                {can.delete && (
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-8 w-8 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                                        onClick={() => openDelete(academicYear)}
                                        aria-label={`Delete ${academicYear.name}`}
                                    >
                                        <Trash2 className="h-4 w-4" />
                                    </Button>
                                )}
                            </>
                        );
                    }}
                />
            </div>

            {/* ---------------------------- Year dialog --------------------------- */}
            <AcademicYearDialog
                open={modalOpen}
                onOpenChange={handleModalChange}
                academicYear={editing}
                onSuccess={handleModalSuccess}
            />

            {/* ----------------------------- Delete ------------------------------ */}
            <AlertDialog
                open={!!deleteTarget}
                onOpenChange={(open) => {
                    if (!open) closeDelete();
                }}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>
                            Delete academic year?
                        </AlertDialogTitle>

                        <AlertDialogDescription>
                            You are about to delete{" "}
                            <strong>{deleteTarget?.name}</strong>. This academic
                            year will be moved to the trash and can be restored
                            later.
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
                                    Delete Academic Year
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

AcademicYearIndex.layout = {
    breadcrumbs: [
        {
            title: "Academic Years",
            href: "/academic-years",
        },
    ],
};
