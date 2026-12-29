import { Head, Link, router, usePage } from "@inertiajs/react";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
    BookMarked,
    BookOpen,
    CheckCircle2,
    GraduationCap,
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
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from "@/components/ui/tooltip";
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

import {
    index as coursesIndex,
    destroy as coursesDestroy,
} from "@/routes/courses";
import { index as unitsIndex } from "@/routes/units";

import type { Course } from "@/types/course";
import type { PaginatedData } from "@/types";

import CourseDialog from "@/components/modals/tenant/course-dialog";
import UnitDialog from "@/components/modals/tenant/unit-dialog";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

interface ProgrammeOption {
    id: number;
    name: string;
    code: string;
}

interface CourseFilters extends DataTableFilters {
    programme_id: string;
    is_active: "" | boolean;
    trashed: "" | "only" | "with";
}

interface Props {
    courses: PaginatedData<Course>;
    programmes: ProgrammeOption[];
    filters?: Partial<CourseFilters>;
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

const DEFAULT_FILTERS: CourseFilters = {
    search: "",
    programme_id: "",
    is_active: "",
    trashed: "",
    sort: "name",
    dir: "asc",
    per_page: 10,
};

/** Sentinel for shadcn Select's "empty" option. */
const NONE = "__none__";

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function resolveFilters(filters?: Partial<CourseFilters>): CourseFilters {
    return {
        search: filters?.search ?? "",
        programme_id: filters?.programme_id ? String(filters.programme_id) : "",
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

function unitsForProgrammeUrl(programmeId: number, courseId?: number): string {
    return unitsIndex({
        query: {
            programme_id: String(programmeId),
            ...(courseId ? { course_id: String(courseId) } : {}),
        },
    }).url;
}

/* -------------------------------------------------------------------------- */
/* Page                                                                       */
/* -------------------------------------------------------------------------- */

export default function CourseIndex({
    courses,
    programmes,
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
    const [editing, setEditing] = useState<Course | null>(null);
    const [unitModalOpen, setUnitModalOpen] = useState(false);
    const [deleteTarget, setDeleteTarget] = useState<Course | null>(null);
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
                coursesIndex({
                    query: (params ?? {}) as QueryParams,
                }).url,
        }),
        [],
    );

    const applyFilter = useCallback(
        (patch: Partial<CourseFilters>) => {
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

    const toolbarFilters = useMemo(() => {
        const items = [];

        if (programmes.length > 0) {
            items.push(
                <Select
                    key="programme_id"
                    value={resolvedFilters.programme_id || NONE}
                    onValueChange={(value) =>
                        applyFilter({
                            programme_id: value === NONE ? "" : value,
                        })
                    }
                >
                    <SelectTrigger
                        aria-label="Filter by programme"
                        className="h-9 w-[200px] border-border bg-background text-sm"
                    >
                        <GraduationCap className="mr-1.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                        <SelectValue placeholder="All programmes" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value={NONE}>All programmes</SelectItem>
                        {programmes.map((p) => (
                            <SelectItem key={p.id} value={String(p.id)}>
                                {p.name} ({p.code})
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
                                : (value as CourseFilters["trashed"]),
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
        resolvedFilters.is_active,
        resolvedFilters.trashed,
        programmes,
        applyFilter,
    ]);

    /* ---------------------------------------------------------------------- */
    /* Course modal                                                           */
    /* ---------------------------------------------------------------------- */

    const openCreate = useCallback(() => {
        setEditing(null);
        setModalOpen(true);
    }, []);

    const openEdit = useCallback((course: Course) => {
        setEditing(course);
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
    /* Unit modal (header action)                                             */
    /* ---------------------------------------------------------------------- */

    const openAddUnit = useCallback(() => {
        setUnitModalOpen(true);
    }, []);

    const handleUnitModalChange = useCallback((open: boolean) => {
        setUnitModalOpen(open);
    }, []);

    const handleUnitSuccess = useCallback(() => {
        setUnitModalOpen(false);
    }, []);

    /* ---------------------------------------------------------------------- */
    /* Delete                                                                 */
    /* ---------------------------------------------------------------------- */

    const openDelete = useCallback((course: Course) => {
        setDeleteTarget(course);
    }, []);

    const closeDelete = useCallback(() => {
        if (!deleting) setDeleteTarget(null);
    }, [deleting]);

    const confirmDelete = useCallback(() => {
        if (!deleteTarget || deleting) return;

        setDeleting(true);

        router.delete(coursesDestroy(deleteTarget.id).url, {
            preserveScroll: true,
            onSuccess: () => setDeleteTarget(null),
            onError: () => toast.error("Failed to delete course."),
            onFinish: () => setDeleting(false),
        });
    }, [deleteTarget, deleting]);

    /* ---------------------------------------------------------------------- */
    /* Columns                                                                */
    /* ---------------------------------------------------------------------- */

    const columns: DataTableColumn<Course>[] = useMemo(
        () => [
            {
                key: "name",
                label: "Course",
                sortable: true,
                icon: BookMarked,
                headerClassName: "w-[34%]",
                cell: (course) => (
                    <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                            <BookMarked className="h-4 w-4" />
                        </div>

                        <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                                <span className="truncate font-medium text-foreground">
                                    {course.name}
                                </span>
                                {course.deleted_at && <DeletedBadge />}
                            </div>

                            <p className="truncate text-xs text-muted-foreground">
                                {course.code}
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
                headerClassName: "hidden w-[24%] md:table-cell",
                className: "hidden md:table-cell",
                cell: (course) => {
                    if (!course.programme) {
                        return (
                            <span className="text-sm text-muted-foreground">
                                —
                            </span>
                        );
                    }

                    return (
                        <Link
                            href={
                                coursesIndex({
                                    query: {
                                        programme_id: String(
                                            course.programme.id,
                                        ),
                                    },
                                }).url
                            }
                            className="text-sm text-muted-foreground hover:text-primary hover:underline"
                            preserveScroll
                        >
                            {course.programme.name}
                        </Link>
                    );
                },
            },
            {
                key: "units_count",
                label: "Units",
                sortable: false,
                icon: Layers,
                headerClassName: "hidden w-[10%] md:table-cell",
                className: "hidden md:table-cell",
                cell: (course) => (
                    <span className="text-sm tabular-nums text-muted-foreground">
                        {course.units_count ?? 0}
                    </span>
                ),
            },
            {
                key: "enrolments_count",
                label: "Enrolments",
                sortable: false,
                icon: BookOpen,
                headerClassName: "hidden w-[10%] lg:table-cell",
                className: "hidden lg:table-cell",
                cell: (course) => (
                    <span className="text-sm tabular-nums text-muted-foreground">
                        {course.enrolments_count ?? 0}
                    </span>
                ),
            },
            {
                key: "is_active",
                label: "Status",
                sortable: true,
                icon: CheckCircle2,
                headerClassName: "w-[12%]",
                cell: (course) => <ActiveBadge isActive={course.is_active} />,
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
        resolvedFilters.is_active !== "" ||
        resolvedFilters.trashed,
    );

    /* ---------------------------------------------------------------------- */
    /* Render                                                                 */
    /* ---------------------------------------------------------------------- */

    return (
        <>
            <Head title="Courses" />

            <div className="mx-auto w-full max-w-7xl space-y-5 p-4 md:p-6">
                <PageHeader
                    title="Courses"
                    icon={
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground ring-1 ring-primary/20">
                            <BookMarked className="h-6 w-6" />
                        </div>
                    }
                    meta={
                        <p className="text-sm text-muted-foreground">
                            Manage courses belonging to your programmes.
                        </p>
                    }
                    actions={
                        can.create && (
                            <div className="flex flex-wrap items-center gap-2">
                                <Button variant="outline" onClick={openAddUnit}>
                                    <Plus className="mr-2 h-4 w-4" />
                                    Add Unit
                                </Button>

                                <Button onClick={openCreate}>
                                    <Plus className="mr-2 h-4 w-4" />
                                    Add Course
                                </Button>
                            </div>
                        )
                    }
                />

                <DataTable<Course, CourseFilters>
                    paginator={courses}
                    filters={resolvedFilters}
                    columns={columns}
                    routeAction={routeAction}
                    defaultSort={DEFAULT_FILTERS.sort}
                    defaultDir={DEFAULT_FILTERS.dir}
                    rowKey={(course) => course.id}
                    searchPlaceholder="Search by course name or code..."
                    emptyIcon={BookMarked}
                    emptyTitle="No courses found"
                    emptyDescription={
                        hasActiveFilters
                            ? "No courses match your current filters. Try adjusting your search."
                            : "There are no courses yet. Create your first course to get started."
                    }
                    emptyAction={
                        !hasActiveFilters && can.create ? (
                            <Button size="sm" onClick={openCreate}>
                                <Plus className="mr-2 h-4 w-4" />
                                Add Course
                            </Button>
                        ) : undefined
                    }
                    toolbar={toolbarFilters}
                    actions={(course) => {
                        if (course.deleted_at) return null;

                        return (
                            <TooltipProvider delayDuration={200}>
                                <div className="flex items-center justify-end gap-1">
                                    {course.programme && (
                                        <Tooltip>
                                            <TooltipTrigger asChild>
                                                <Button
                                                    asChild
                                                    variant="ghost"
                                                    size="icon"
                                                    className="h-8 w-8"
                                                >
                                                    <Link
                                                        href={unitsForProgrammeUrl(
                                                            course.programme.id,
                                                            course.id,
                                                        )}
                                                        preserveScroll
                                                        aria-label={`View units for ${course.name}`}
                                                    >
                                                        <Layers className="h-4 w-4" />
                                                    </Link>
                                                </Button>
                                            </TooltipTrigger>
                                            <TooltipContent>
                                                View units
                                            </TooltipContent>
                                        </Tooltip>
                                    )}

                                    {can.update && (
                                        <Tooltip>
                                            <TooltipTrigger asChild>
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="h-8 w-8"
                                                    onClick={() =>
                                                        openEdit(course)
                                                    }
                                                    aria-label={`Edit ${course.name}`}
                                                >
                                                    <Pencil className="h-4 w-4" />
                                                </Button>
                                            </TooltipTrigger>
                                            <TooltipContent>
                                                Edit course
                                            </TooltipContent>
                                        </Tooltip>
                                    )}

                                    {can.delete && (
                                        <Tooltip>
                                            <TooltipTrigger asChild>
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="h-8 w-8 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                                                    onClick={() =>
                                                        openDelete(course)
                                                    }
                                                    aria-label={`Delete ${course.name}`}
                                                >
                                                    <Trash2 className="h-4 w-4" />
                                                </Button>
                                            </TooltipTrigger>
                                            <TooltipContent>
                                                Delete course
                                            </TooltipContent>
                                        </Tooltip>
                                    )}
                                </div>
                            </TooltipProvider>
                        );
                    }}
                />
            </div>

            <CourseDialog
                open={modalOpen}
                onOpenChange={handleModalChange}
                course={editing}
                programmes={programmes}
                onSuccess={handleModalSuccess}
            />

            {can.create && unitModalOpen && (
                <UnitDialog
                    open={unitModalOpen}
                    onOpenChange={handleUnitModalChange}
                    unit={null}
                    programmes={programmes}
                    courses={courses.data.map((c) => ({
                        id: c.id,
                        programme_id: c.programme_id,
                        name: c.name,
                        code: c.code,
                    }))}
                    onSuccess={handleUnitSuccess}
                />
            )}

            <AlertDialog
                open={!!deleteTarget}
                onOpenChange={(open) => {
                    if (!open) closeDelete();
                }}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Delete course?</AlertDialogTitle>

                        <AlertDialogDescription>
                            You are about to delete{" "}
                            <strong>{deleteTarget?.name}</strong>. This course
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
                                    Delete Course
                                </>
                            )}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
}

CourseIndex.layout = {
    breadcrumbs: [
        {
            title: "Courses",
            href: "/courses",
        },
    ],
};
