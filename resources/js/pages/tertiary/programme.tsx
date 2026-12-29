import { Head, Link, router, usePage } from "@inertiajs/react";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
    BookOpen,
    CheckCircle2,
    GraduationCap,
    Image as ImageIcon,
    Layers,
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
    index as programmesIndex,
    destroy as programmesDestroy,
} from "@/routes/programmes";
import { index as coursesIndex } from "@/routes/courses";
import { index as unitsIndex } from "@/routes/units";

import type { Programme } from "@/types/programme";
import type { PaginatedData } from "@/types";
import type { SchoolImage } from "@/types/school-image";

import ProgrammeDialog from "@/components/modals/tenant/programme-dialog";
import UnitDialog from "@/components/modals/tenant/unit-dialog";
import { SchoolImageDialog } from "@/components/modals/tenant/settings/school-image-dialog";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

interface DepartmentOption {
    id: number;
    name: string;
    code: string;
}

interface GradingSystemOption {
    id: number;
    name: string;
}

interface ProgrammeFilters extends DataTableFilters {
    department_id: string;
    award_type: string;
    is_active: "" | boolean;
    trashed: "" | "only" | "with";
}

interface Props {
    programmes: PaginatedData<Programme>;
    departments: DepartmentOption[];
    gradingSystems: GradingSystemOption[];
    filters?: Partial<ProgrammeFilters>;
    can: {
        create: boolean;
        update: boolean;
        delete: boolean;
        restore?: boolean;
        forceDelete?: boolean;
    };
    courses?: {
        id: number;
        programme_id: number;
        name: string;
        code: string;
    }[];
}

type QueryParams = Record<string, string | number | boolean>;

/* -------------------------------------------------------------------------- */
/* Constants                                                                  */
/* -------------------------------------------------------------------------- */

const AWARD_TYPE_LABELS: Record<string, string> = {
    certificate: "Certificate",
    diploma: "Diploma",
    higher_diploma: "Higher Diploma",
    bachelor: "Bachelor",
    postgraduate_diploma: "Postgraduate Diploma",
    masters: "Masters",
    phd: "PhD",
};

const DEFAULT_FILTERS: ProgrammeFilters = {
    search: "",
    department_id: "",
    award_type: "",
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

function resolveFilters(filters?: Partial<ProgrammeFilters>): ProgrammeFilters {
    return {
        search: filters?.search ?? "",
        department_id: filters?.department_id
            ? String(filters.department_id)
            : "",
        award_type: filters?.award_type ?? "",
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

function coursesForProgrammeUrl(programmeId: number): string {
    return coursesIndex({
        query: { programme_id: String(programmeId) },
    }).url;
}

function unitsForProgrammeUrl(programmeId: number): string {
    return unitsIndex({
        query: { programme_id: String(programmeId) },
    }).url;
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

export default function ProgrammeIndex({
    programmes,
    departments,
    gradingSystems,
    filters,
    can,
    courses = [],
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
    const [editing, setEditing] = useState<Programme | null>(null);
    const [unitModalOpen, setUnitModalOpen] = useState(false);
    const [deleteTarget, setDeleteTarget] = useState<Programme | null>(null);
    const [deleting, setDeleting] = useState(false);
    const [imageModalOpen, setImageModalOpen] = useState(false);
    const [imageOwner, setImageOwner] = useState<Programme | null>(null);
    const [imageEditing, setImageEditing] = useState<SchoolImage | null>(null);

    /* ---------------------------------------------------------------------- */
    /* Flash toasts                                                           */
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
                programmesIndex({
                    query: (params ?? {}) as QueryParams,
                }).url,
        }),
        [],
    );

    const applyFilter = useCallback(
        (patch: Partial<ProgrammeFilters>) => {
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

        if (departments.length > 0) {
            items.push(
                <Select
                    key="department_id"
                    value={resolvedFilters.department_id || NONE}
                    onValueChange={(value) =>
                        applyFilter({
                            department_id: value === NONE ? "" : value,
                        })
                    }
                >
                    <SelectTrigger
                        aria-label="Filter by department"
                        className="h-9 w-[200px] border-border bg-background text-sm"
                    >
                        <Layers className="mr-1.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                        <SelectValue placeholder="All departments" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value={NONE}>All departments</SelectItem>
                        {departments.map((d) => (
                            <SelectItem key={d.id} value={String(d.id)}>
                                {d.name} ({d.code})
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>,
            );
        }

        items.push(
            <Select
                key="award_type"
                value={resolvedFilters.award_type || NONE}
                onValueChange={(value) =>
                    applyFilter({ award_type: value === NONE ? "" : value })
                }
            >
                <SelectTrigger
                    aria-label="Filter by award type"
                    className="h-9 w-[165px] border-border bg-background text-sm"
                >
                    <SelectValue placeholder="All awards" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value={NONE}>All awards</SelectItem>
                    {Object.entries(AWARD_TYPE_LABELS).map(([val, label]) => (
                        <SelectItem key={val} value={val}>
                            {label}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>,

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
                                : (value as ProgrammeFilters["trashed"]),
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
        resolvedFilters.department_id,
        resolvedFilters.award_type,
        resolvedFilters.is_active,
        resolvedFilters.trashed,
        departments,
        applyFilter,
    ]);

    /* ---------------------------------------------------------------------- */
    /* Programme modal                                                        */
    /* ---------------------------------------------------------------------- */

    const openCreate = useCallback(() => {
        setEditing(null);
        setModalOpen(true);
    }, []);

    const openEdit = useCallback((programme: Programme) => {
        setEditing(programme);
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
    /* Image modal (per-row)                                                  */
    /* ---------------------------------------------------------------------- */

    const openImageCreate = useCallback((programme: Programme) => {
        setImageOwner(programme);
        setImageEditing(null);
        setImageModalOpen(true);
    }, []);

    const handleImageModalChange = useCallback((open: boolean) => {
        setImageModalOpen(open);
        if (!open) {
            setImageOwner(null);
            setImageEditing(null);
        }
    }, []);

    /* ---------------------------------------------------------------------- */
    /* Delete                                                                 */
    /* ---------------------------------------------------------------------- */

    const openDelete = useCallback((programme: Programme) => {
        setDeleteTarget(programme);
    }, []);

    const closeDelete = useCallback(() => {
        if (!deleting) setDeleteTarget(null);
    }, [deleting]);

    const confirmDelete = useCallback(() => {
        if (!deleteTarget || deleting) return;

        setDeleting(true);

        router.delete(programmesDestroy(deleteTarget.id).url, {
            preserveScroll: true,
            onSuccess: () => setDeleteTarget(null),
            onError: () => toast.error("Failed to delete programme."),
            onFinish: () => setDeleting(false),
        });
    }, [deleteTarget, deleting]);

    /* ---------------------------------------------------------------------- */
    /* Columns                                                                */
    /* ---------------------------------------------------------------------- */

    const columns: DataTableColumn<Programme>[] = useMemo(
        () => [
            {
                key: "name",
                label: "Programme",
                sortable: true,
                icon: GraduationCap,
                headerClassName: "w-[30%]",
                cell: (programme) => (
                    <div className="flex min-w-0 items-center gap-3">
                        {programme.image_url ? (
                            <img
                                src={programme.image_url}
                                alt={programme.name}
                                className="h-9 w-9 shrink-0 rounded-full object-cover ring-1 ring-border"
                                loading="lazy"
                            />
                        ) : (
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                                <GraduationCap className="h-4 w-4" />
                            </div>
                        )}

                        <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                                {programme.deleted_at ? (
                                    <span className="truncate font-medium text-foreground">
                                        {programme.name ?? ""}
                                    </span>
                                ) : (
                                    <Link
                                        href={coursesForProgrammeUrl(
                                            programme.id,
                                        )}
                                        className="truncate font-medium text-foreground hover:text-primary hover:underline"
                                        preserveScroll
                                        aria-label={`View courses for ${programme.name}`}
                                    >
                                        {programme.name ?? ""}
                                    </Link>
                                )}
                                {programme.deleted_at && <DeletedBadge />}
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                                <span className="truncate text-xs text-muted-foreground">
                                    {programme.code}
                                </span>
                                <Badge
                                    variant="outline"
                                    className="font-normal"
                                >
                                    {AWARD_TYPE_LABELS[programme.award_type] ??
                                        programme.award_type}
                                </Badge>
                            </div>
                        </div>
                    </div>
                ),
            },
            {
                key: "department",
                label: "Department",
                sortable: false,
                icon: Layers,
                headerClassName: "hidden w-[16%] md:table-cell",
                className: "hidden md:table-cell",
                cell: (programme) => (
                    <span className="text-sm text-muted-foreground">
                        {programme.department?.name ?? "—"}
                    </span>
                ),
            },
            {
                key: "duration_label",
                label: "Duration",
                sortable: false,
                icon: Layers,
                headerClassName: "hidden w-[10%] lg:table-cell",
                className: "hidden lg:table-cell",
                cell: (programme) => (
                    <span className="text-sm text-muted-foreground">
                        {programme.duration_label ?? "—"}
                    </span>
                ),
            },
            {
                key: "enrolments_count",
                label: "Enrolments",
                sortable: false,
                icon: Users,
                headerClassName: "hidden w-[10%] lg:table-cell",
                className: "hidden lg:table-cell",
                cell: (programme) => (
                    <span className="text-sm tabular-nums text-muted-foreground">
                        {programme.enrolments_count ?? 0}
                    </span>
                ),
            },
            {
                key: "is_active",
                label: "Status",
                sortable: true,
                icon: CheckCircle2,
                headerClassName: "w-[10%]",
                cell: (programme) => (
                    <ActiveBadge isActive={programme.is_active} />
                ),
            },
        ],
        [],
    );

    /* ---------------------------------------------------------------------- */
    /* Active filters                                                         */
    /* ---------------------------------------------------------------------- */

    const hasActiveFilters = Boolean(
        resolvedFilters.search ||
        resolvedFilters.department_id ||
        resolvedFilters.award_type ||
        resolvedFilters.is_active !== "" ||
        resolvedFilters.trashed,
    );

    /* ---------------------------------------------------------------------- */
    /* Render                                                                 */
    /* ---------------------------------------------------------------------- */

    return (
        <>
            <Head title="Programmes" />

            <div className="mx-auto w-full max-w-7xl space-y-5 p-4 md:p-6">
                <PageHeader
                    title="Programmes"
                    icon={
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground ring-1 ring-primary/20">
                            <GraduationCap className="h-6 w-6" />
                        </div>
                    }
                    meta={
                        <p className="text-sm text-muted-foreground">
                            Manage academic programmes. A programme can be built
                            from courses, units, or a mix of both.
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
                                    Add Programme
                                </Button>
                            </div>
                        )
                    }
                />

                <DataTable<Programme, ProgrammeFilters>
                    paginator={programmes}
                    filters={resolvedFilters}
                    columns={columns}
                    routeAction={routeAction}
                    defaultSort={DEFAULT_FILTERS.sort}
                    defaultDir={DEFAULT_FILTERS.dir}
                    rowKey={(programme) => programme.id}
                    searchPlaceholder="Search by programme name or code..."
                    emptyIcon={GraduationCap}
                    emptyTitle="No programmes found"
                    emptyDescription={
                        hasActiveFilters
                            ? "No programmes match your current filters. Try adjusting your search."
                            : "There are no programmes yet. Create your first programme to get started."
                    }
                    emptyAction={
                        !hasActiveFilters && can.create ? (
                            <Button size="sm" onClick={openCreate}>
                                <Plus className="mr-2 h-4 w-4" />
                                Add Programme
                            </Button>
                        ) : undefined
                    }
                    toolbar={toolbarFilters}
                    actions={(programme) => {
                        if (programme.deleted_at) return null;

                        return (
                            <TooltipProvider delayDuration={200}>
                                <div className="flex items-center justify-end gap-1">
                                    {can.update && (
                                        <Tooltip>
                                            <TooltipTrigger asChild>
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="h-8 w-8"
                                                    onClick={() =>
                                                        openImageCreate(
                                                            programme,
                                                        )
                                                    }
                                                    aria-label={`Manage image for ${programme.name}`}
                                                >
                                                    <ImageIcon className="h-4 w-4" />
                                                </Button>
                                            </TooltipTrigger>
                                            <TooltipContent>
                                                Manage image
                                            </TooltipContent>
                                        </Tooltip>
                                    )}

                                    <Tooltip>
                                        <TooltipTrigger asChild>
                                            <Button
                                                asChild
                                                variant="ghost"
                                                size="icon"
                                                className="h-8 w-8"
                                            >
                                                <Link
                                                    href={coursesForProgrammeUrl(
                                                        programme.id,
                                                    )}
                                                    preserveScroll
                                                    aria-label={`View courses for ${programme.name}`}
                                                >
                                                    <BookOpen className="h-4 w-4" />
                                                </Link>
                                            </Button>
                                        </TooltipTrigger>
                                        <TooltipContent>
                                            View courses
                                        </TooltipContent>
                                    </Tooltip>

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
                                                        programme.id,
                                                    )}
                                                    preserveScroll
                                                    aria-label={`View units for ${programme.name}`}
                                                >
                                                    <Layers className="h-4 w-4" />
                                                </Link>
                                            </Button>
                                        </TooltipTrigger>
                                        <TooltipContent>
                                            View units
                                        </TooltipContent>
                                    </Tooltip>

                                    {can.update && (
                                        <Tooltip>
                                            <TooltipTrigger asChild>
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="h-8 w-8"
                                                    onClick={() =>
                                                        openEdit(programme)
                                                    }
                                                    aria-label={`Edit ${programme.name}`}
                                                >
                                                    <Pencil className="h-4 w-4" />
                                                </Button>
                                            </TooltipTrigger>
                                            <TooltipContent>
                                                Edit programme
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
                                                        openDelete(programme)
                                                    }
                                                    aria-label={`Delete ${programme.name}`}
                                                >
                                                    <Trash2 className="h-4 w-4" />
                                                </Button>
                                            </TooltipTrigger>
                                            <TooltipContent>
                                                Delete programme
                                            </TooltipContent>
                                        </Tooltip>
                                    )}
                                </div>
                            </TooltipProvider>
                        );
                    }}
                />
            </div>

            <ProgrammeDialog
                open={modalOpen}
                onOpenChange={handleModalChange}
                programme={editing}
                departments={departments}
                gradingSystems={gradingSystems}
                onSuccess={handleModalSuccess}
            />

            {can.create && unitModalOpen && (
                <UnitDialog
                    open={unitModalOpen}
                    onOpenChange={handleUnitModalChange}
                    unit={null}
                    programmes={programmes.data.map((p) => ({
                        id: p.id,
                        name: p.name,
                        code: p.code,
                    }))}
                    courses={courses}
                    onSuccess={handleUnitSuccess}
                />
            )}

            {can.update && imageOwner && (
                <SchoolImageDialog
                    open={imageModalOpen}
                    onOpenChange={handleImageModalChange}
                    image={imageEditing}
                    nextOrder={0}
                    owner={{ type: "programmes", id: imageOwner.id }}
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
                        <AlertDialogTitle>Delete programme?</AlertDialogTitle>

                        <AlertDialogDescription>
                            You are about to delete{" "}
                            <strong>
                                {deleteTarget?.display_name ??
                                    deleteTarget?.name}
                            </strong>
                            . This programme will be moved to the trash and can
                            be restored later.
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
                                    Delete Programme
                                </>
                            )}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
}

ProgrammeIndex.layout = {
    breadcrumbs: [
        {
            title: "Programmes",
            href: "/programmes",
        },
    ],
};
