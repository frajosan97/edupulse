import { Head, router, usePage } from "@inertiajs/react";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
    BookMarked,
    BookOpen,
    CheckCircle2,
    GraduationCap,
    Library,
    Loader2,
    Pencil,
    Plus,
    Trash2,
    Users,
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

import { index as unitsIndex, destroy as unitsDestroy } from "@/routes/units";

import type { Unit } from "@/types/unit";
import type { PaginatedData } from "@/types";

import UnitDialog from "@/components/modals/tenant/unit-dialog";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

interface ProgrammeOption {
    id: number;
    name: string;
    code: string;
}

interface CourseOption {
    id: number;
    programme_id: number;
    name: string;
    code: string;
}

interface UnitFilters extends DataTableFilters {
    programme_id: string;
    course_id: string;
    is_active: "" | boolean;
    trashed: "" | "only" | "with";
}

interface Props {
    units: PaginatedData<Unit>;
    programmes: ProgrammeOption[];
    courses: CourseOption[];
    filters?: Partial<UnitFilters>;
    can: {
        create: boolean;
        update: boolean;
        delete: boolean;
        restore?: boolean;
        forceDelete?: boolean;
    };
}

type QueryParams = Record<string, string | number | boolean>;

/* -------------------------------------------------------------------------- */
/* Constants                                                                  */
/* -------------------------------------------------------------------------- */

const DEFAULT_FILTERS: UnitFilters = {
    search: "",
    programme_id: "",
    course_id: "",
    is_active: "",
    trashed: "",
    sort: "name",
    dir: "asc",
    per_page: 10,
};

const NONE = "__none__";

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function resolveFilters(filters?: Partial<UnitFilters>): UnitFilters {
    return {
        search: filters?.search ?? "",
        programme_id: filters?.programme_id ? String(filters.programme_id) : "",
        course_id: filters?.course_id ? String(filters.course_id) : "",
        is_active:
            filters?.is_active === true || filters?.is_active === false
                ? filters.is_active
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

function ActiveBadge({ isActive }: { isActive: boolean }) {
    return isActive ? (
        <Badge
            variant="outline"
            className="gap-1.5 border-emerald-500/20 bg-emerald-500/10 font-medium text-emerald-600 dark:text-emerald-400"
        >
            <CheckCircle2 className="h-3 w-3" />
            Active
        </Badge>
    ) : (
        <Badge
            variant="outline"
            className="gap-1.5 border-border bg-muted font-medium text-muted-foreground"
        >
            <XCircle className="h-3 w-3" />
            Inactive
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
/* Page                                                                       */
/* -------------------------------------------------------------------------- */

export default function UnitIndex({
    units,
    programmes,
    courses,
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
    const [editing, setEditing] = useState<Unit | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<Unit | null>(null);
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
    /* Routes & Filter Handlers                                               */
    /* ---------------------------------------------------------------------- */

    const routeAction: RouteAction = useMemo(
        () => ({
            url: (params) =>
                unitsIndex({
                    query: (params ?? {}) as QueryParams,
                }).url,
        }),
        [],
    );

    const applyFilter = useCallback(
        (patch: Partial<UnitFilters>) => {
            const next = compactParams({
                ...resolvedFilters,
                ...patch,
                page: "",
            });
            router.get(routeAction.url({} as never), next, {
                preserveState: true,
                preserveScroll: true,
                replace: true,
            });
        },
        [resolvedFilters, routeAction],
    );

    const handleProgrammeChange = useCallback(
        (value: string) => {
            const programmeId = value === NONE ? "" : value;

            const keepCourse =
                resolvedFilters.course_id &&
                courses.some(
                    (c) =>
                        String(c.id) === resolvedFilters.course_id &&
                        String(c.programme_id) === programmeId,
                );

            applyFilter({
                programme_id: programmeId,
                course_id: keepCourse ? resolvedFilters.course_id : "",
            });
        },
        [applyFilter, resolvedFilters.course_id, courses],
    );

    const visibleCourses = useMemo(
        () =>
            resolvedFilters.programme_id
                ? courses.filter(
                      (c) =>
                          String(c.programme_id) ===
                          resolvedFilters.programme_id,
                  )
                : courses,
        [courses, resolvedFilters.programme_id],
    );

    const toolbarFilters = useMemo(() => {
        const items = [];

        if (programmes.length > 0) {
            items.push(
                <Select
                    key="programme_id"
                    value={resolvedFilters.programme_id || NONE}
                    onValueChange={handleProgrammeChange}
                >
                    <SelectTrigger
                        aria-label="Filter by programme"
                        className="h-9 w-[190px] border-border bg-background text-sm"
                    >
                        <GraduationCap className="mr-1.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                        <SelectValue placeholder="All programmes" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value={NONE}>All programmes</SelectItem>
                        {programmes.map((p) => (
                            <SelectItem key={p.id} value={String(p.id)}>
                                {p.name}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>,
            );
        }

        if (courses.length > 0) {
            items.push(
                <Select
                    key="course_id"
                    value={resolvedFilters.course_id || NONE}
                    onValueChange={(value) =>
                        applyFilter({
                            course_id: value === NONE ? "" : value,
                        })
                    }
                    disabled={
                        !resolvedFilters.programme_id ||
                        visibleCourses.length === 0
                    }
                >
                    <SelectTrigger
                        aria-label="Filter by course"
                        className="h-9 w-[210px] border-border bg-background text-sm"
                    >
                        <BookMarked className="mr-1.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                        <SelectValue
                            placeholder={
                                !resolvedFilters.programme_id
                                    ? "Select programme first"
                                    : visibleCourses.length === 0
                                      ? "No courses"
                                      : "All courses"
                            }
                        />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value={NONE}>All courses</SelectItem>
                        {visibleCourses.map((c) => (
                            <SelectItem key={c.id} value={String(c.id)}>
                                {c.name} ({c.code})
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>,
            );
        }

        items.push(
            <Select
                key="is_active"
                value={
                    resolvedFilters.is_active === ""
                        ? NONE
                        : resolvedFilters.is_active
                          ? "true"
                          : "false"
                }
                onValueChange={(value) =>
                    applyFilter({
                        is_active:
                            value === NONE
                                ? ""
                                : value === "true"
                                  ? true
                                  : false,
                    })
                }
            >
                <SelectTrigger
                    aria-label="Filter by status"
                    className="h-9 w-[135px] border-border bg-background text-sm"
                >
                    <SelectValue placeholder="Any status" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value={NONE}>Any status</SelectItem>
                    <SelectItem value="true">Active</SelectItem>
                    <SelectItem value="false">Inactive</SelectItem>
                </SelectContent>
            </Select>,

            <Select
                key="trashed"
                value={resolvedFilters.trashed || NONE}
                onValueChange={(value) =>
                    applyFilter({
                        trashed:
                            value === NONE
                                ? ""
                                : (value as UnitFilters["trashed"]),
                    })
                }
            >
                <SelectTrigger
                    aria-label="Filter by record state"
                    className="h-9 w-[150px] border-border bg-background text-sm"
                >
                    <SelectValue placeholder="Active only" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value={NONE}>Active only</SelectItem>
                    <SelectItem value="with">Include deleted</SelectItem>
                    <SelectItem value="only">Deleted only</SelectItem>
                </SelectContent>
            </Select>,
        );

        return items;
    }, [
        resolvedFilters.programme_id,
        resolvedFilters.course_id,
        resolvedFilters.is_active,
        resolvedFilters.trashed,
        programmes,
        courses.length,
        visibleCourses,
        handleProgrammeChange,
        applyFilter,
    ]);

    /* ---------------------------------------------------------------------- */
    /* Modal                                                                  */
    /* ---------------------------------------------------------------------- */

    const openCreate = useCallback(() => {
        setEditing(null);
        setModalOpen(true);
    }, []);

    const openEdit = useCallback((unit: Unit) => {
        setEditing(unit);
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

    /* ---------------------------------------------------------------------- */
    /* Delete                                                                 */
    /* ---------------------------------------------------------------------- */

    const openDelete = useCallback((unit: Unit) => {
        setDeleteTarget(unit);
    }, []);

    const closeDelete = useCallback(() => {
        if (!deleting) setDeleteTarget(null);
    }, [deleting]);

    const confirmDelete = useCallback(() => {
        if (!deleteTarget || deleting) return;

        setDeleting(true);

        router.delete(unitsDestroy(deleteTarget.id).url, {
            preserveScroll: true,
            onSuccess: () => setDeleteTarget(null),
            onError: () => toast.error("Failed to delete unit."),
            onFinish: () => setDeleting(false),
        });
    }, [deleteTarget, deleting]);

    /* ---------------------------------------------------------------------- */
    /* Columns                                                                */
    /* ---------------------------------------------------------------------- */

    const columns: DataTableColumn<Unit>[] = useMemo(
        () => [
            {
                key: "name",
                label: "Unit",
                sortable: true,
                icon: Library,
                headerClassName: "w-[30%]",
                cell: (unit) => (
                    <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                            <Library className="h-4 w-4" />
                        </div>
                        <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                                <span className="truncate font-medium text-foreground">
                                    {unit.name}
                                </span>
                                {unit.deleted_at && <DeletedBadge />}
                            </div>
                            <p className="truncate text-xs text-muted-foreground">
                                {unit.code}
                            </p>
                        </div>
                    </div>
                ),
            },
            {
                key: "programme",
                label: "Programme",
                sortable: false,
                icon: GraduationCap,
                headerClassName: "hidden w-[18%] md:table-cell",
                className: "hidden md:table-cell",
                cell: (unit) => (
                    <span className="text-sm text-muted-foreground">
                        {unit.programme?.name ?? "—"}
                    </span>
                ),
            },
            {
                key: "course",
                label: "Course",
                sortable: false,
                icon: BookMarked,
                headerClassName: "hidden w-[16%] lg:table-cell",
                className: "hidden lg:table-cell",
                cell: (unit) => (
                    <span className="text-sm text-muted-foreground">
                        {unit.course?.name ?? "—"}
                    </span>
                ),
            },
            {
                key: "credit_hours",
                label: "Credits",
                sortable: false,
                icon: BookOpen,
                headerClassName: "hidden w-[8%] md:table-cell",
                className: "hidden md:table-cell",
                cell: (unit) => (
                    <span className="text-sm tabular-nums text-muted-foreground">
                        {unit.credit_hours ?? "—"}
                    </span>
                ),
            },
            {
                key: "active_registrations_count",
                label: "Registrations",
                sortable: false,
                icon: Users,
                headerClassName: "hidden w-[12%] lg:table-cell",
                className: "hidden lg:table-cell",
                cell: (unit) => (
                    <span className="text-sm tabular-nums text-muted-foreground">
                        {unit.active_registrations_count ?? 0}
                    </span>
                ),
            },
            {
                key: "is_active",
                label: "Status",
                sortable: true,
                icon: CheckCircle2,
                headerClassName: "w-[12%]",
                cell: (unit) => <ActiveBadge isActive={unit.is_active} />,
            },
        ],
        [],
    );

    /* ---------------------------------------------------------------------- */
    /* Active filters                                                         */
    /* ---------------------------------------------------------------------- */

    const hasActiveFilters = Boolean(
        resolvedFilters.search ||
        resolvedFilters.programme_id ||
        resolvedFilters.course_id ||
        resolvedFilters.is_active !== "" ||
        resolvedFilters.trashed,
    );

    /* ---------------------------------------------------------------------- */
    /* Render                                                                 */
    /* ---------------------------------------------------------------------- */

    return (
        <>
            <Head title="Units" />

            <div className="mx-auto w-full max-w-7xl space-y-5 p-4 md:p-6">
                <PageHeader
                    title="Units"
                    icon={
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground ring-1 ring-primary/20">
                            <Library className="h-6 w-6" />
                        </div>
                    }
                    meta={
                        <p className="text-sm text-muted-foreground">
                            Manage units offered within your programmes and
                            courses.
                        </p>
                    }
                    actions={
                        can.create && (
                            <Button onClick={openCreate}>
                                <Plus className="mr-2 h-4 w-4" />
                                Add Unit
                            </Button>
                        )
                    }
                />

                <DataTable<Unit, UnitFilters>
                    paginator={units}
                    filters={resolvedFilters}
                    columns={columns}
                    routeAction={routeAction}
                    defaultSort={DEFAULT_FILTERS.sort}
                    defaultDir={DEFAULT_FILTERS.dir}
                    rowKey={(unit) => unit.id}
                    searchPlaceholder="Search by unit name or code..."
                    emptyIcon={Library}
                    emptyTitle="No units found"
                    emptyDescription={
                        hasActiveFilters
                            ? "No units match your current filters. Try adjusting your search."
                            : "There are no units yet. Create your first unit to get started."
                    }
                    emptyAction={
                        !hasActiveFilters && can.create ? (
                            <Button size="sm" onClick={openCreate}>
                                <Plus className="mr-2 h-4 w-4" />
                                Add Unit
                            </Button>
                        ) : undefined
                    }
                    toolbar={toolbarFilters}
                    actions={(unit) => {
                        if (unit.deleted_at) return null;

                        return (
                            <>
                                {can.update && (
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-8 w-8"
                                        onClick={() => openEdit(unit)}
                                        aria-label={`Edit ${unit.name}`}
                                    >
                                        <Pencil className="h-4 w-4" />
                                    </Button>
                                )}
                                {can.delete && (
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-8 w-8 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                                        onClick={() => openDelete(unit)}
                                        aria-label={`Delete ${unit.name}`}
                                    >
                                        <Trash2 className="h-4 w-4" />
                                    </Button>
                                )}
                            </>
                        );
                    }}
                />
            </div>

            <UnitDialog
                open={modalOpen}
                onOpenChange={handleModalChange}
                unit={editing}
                programmes={programmes}
                courses={courses}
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
                        <AlertDialogTitle>Delete unit?</AlertDialogTitle>
                        <AlertDialogDescription>
                            You are about to delete{" "}
                            <strong>{deleteTarget?.name}</strong>. This unit
                            will be moved to the trash and can be restored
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
                                    Delete Unit
                                </>
                            )}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
}

UnitIndex.layout = {
    breadcrumbs: [
        {
            title: "Units",
            href: "/units",
        },
    ],
};
