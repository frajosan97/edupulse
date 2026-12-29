import { Head, router, usePage } from "@inertiajs/react";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
    BookOpen,
    Building2,
    CheckCircle2,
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

import {
    index as schoolsIndex,
    destroy as schoolsDestroy,
} from "@/routes/schools";

import type { School } from "@/types/school";
import type { PaginatedData } from "@/types";

import SchoolDialog from "@/components/modals/tenant/school-dialog";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

interface FacultyOption {
    id: number;
    name: string;
    code: string;
    display_name: string;
}

interface SchoolFilters extends DataTableFilters {
    faculty_id: string;
    is_active: "" | boolean;
    trashed: "" | "only" | "with";
}

interface Props {
    schools: PaginatedData<School>;
    faculties: FacultyOption[];
    filters?: Partial<SchoolFilters>;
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

const DEFAULT_FILTERS: SchoolFilters = {
    search: "",
    faculty_id: "",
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

function resolveFilters(filters?: Partial<SchoolFilters>): SchoolFilters {
    return {
        search: filters?.search ?? "",
        faculty_id: filters?.faculty_id ? String(filters.faculty_id) : "",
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

export default function SchoolIndex({
    schools,
    faculties,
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
    const [editing, setEditing] = useState<School | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<School | null>(null);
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
                schoolsIndex({
                    query: (params ?? {}) as QueryParams,
                }).url,
        }),
        [],
    );

    const applyFilter = useCallback(
        (patch: Partial<SchoolFilters>) => {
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

        if (faculties.length > 0) {
            items.push(
                <Select
                    key="faculty_id"
                    value={resolvedFilters.faculty_id || NONE}
                    onValueChange={(value) =>
                        applyFilter({
                            faculty_id: value === NONE ? "" : value,
                        })
                    }
                >
                    <SelectTrigger
                        aria-label="Filter by faculty"
                        className="h-9 w-[190px] border-border bg-background text-sm"
                    >
                        <Layers className="mr-1.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                        <SelectValue placeholder="All faculties" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value={NONE}>All faculties</SelectItem>
                        {faculties.map((f) => (
                            <SelectItem key={f.id} value={String(f.id)}>
                                {f.display_name || f.name}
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
                                : (value as SchoolFilters["trashed"]),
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
        resolvedFilters.faculty_id,
        resolvedFilters.is_active,
        resolvedFilters.trashed,
        faculties,
        applyFilter,
    ]);

    /* ---------------------------------------------------------------------- */
    /* Modal                                                                  */
    /* ---------------------------------------------------------------------- */

    const openCreate = useCallback(() => {
        setEditing(null);
        setModalOpen(true);
    }, []);

    const openEdit = useCallback((school: School) => {
        setEditing(school);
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

    const openDelete = useCallback((school: School) => {
        setDeleteTarget(school);
    }, []);

    const closeDelete = useCallback(() => {
        if (!deleting) setDeleteTarget(null);
    }, [deleting]);

    const confirmDelete = useCallback(() => {
        if (!deleteTarget || deleting) return;

        setDeleting(true);

        router.delete(schoolsDestroy(deleteTarget.id).url, {
            preserveScroll: true,
            onSuccess: () => setDeleteTarget(null),
            onError: () => toast.error("Failed to delete school."),
            onFinish: () => setDeleting(false),
        });
    }, [deleteTarget, deleting]);

    /* ---------------------------------------------------------------------- */
    /* Columns                                                                */
    /* ---------------------------------------------------------------------- */

    const columns: DataTableColumn<School>[] = useMemo(
        () => [
            {
                key: "name",
                label: "School",
                sortable: true,
                icon: Building2,
                headerClassName: "w-[32%]",
                cell: (school) => (
                    <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                            <Building2 className="h-4 w-4" />
                        </div>

                        <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                                <span className="truncate font-medium text-foreground">
                                    {school.name}
                                </span>

                                {school.deleted_at && <DeletedBadge />}
                            </div>

                            <p className="truncate text-xs text-muted-foreground">
                                {school.code}
                            </p>
                        </div>
                    </div>
                ),
            },
            {
                key: "faculty",
                label: "Faculty",
                sortable: false,
                icon: Layers,
                headerClassName: "hidden w-[20%] md:table-cell",
                className: "hidden md:table-cell",
                cell: (school) => (
                    <span className="text-sm text-muted-foreground">
                        {school.faculty?.name ?? "—"}
                    </span>
                ),
            },
            {
                key: "departments_count",
                label: "Departments",
                sortable: false,
                icon: BookOpen,
                headerClassName: "hidden w-[12%] lg:table-cell",
                className: "hidden lg:table-cell",
                cell: (school) => (
                    <span className="text-sm tabular-nums text-muted-foreground">
                        {school.departments_count ?? 0}
                    </span>
                ),
            },
            {
                key: "is_active",
                label: "Status",
                sortable: true,
                icon: CheckCircle2,
                headerClassName: "w-[12%]",
                cell: (school) => <ActiveBadge isActive={school.is_active} />,
            },
        ],
        [],
    );

    /* ---------------------------------------------------------------------- */
    /* Active filters                                                         */
    /* ---------------------------------------------------------------------- */

    const hasActiveFilters = Boolean(
        resolvedFilters.search ||
        resolvedFilters.faculty_id ||
        resolvedFilters.is_active !== "" ||
        resolvedFilters.trashed,
    );

    /* ---------------------------------------------------------------------- */
    /* Render                                                                 */
    /* ---------------------------------------------------------------------- */

    return (
        <>
            <Head title="Schools" />

            <div className="mx-auto w-full max-w-7xl space-y-5 p-4 md:p-6">
                <PageHeader
                    title="Schools"
                    icon={
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground ring-1 ring-primary/20">
                            <Building2 className="h-6 w-6" />
                        </div>
                    }
                    meta={
                        <p className="text-sm text-muted-foreground">
                            Manage schools within faculties and their
                            departments.
                        </p>
                    }
                    actions={
                        can.create && (
                            <Button onClick={openCreate}>
                                <Plus className="mr-2 h-4 w-4" />
                                Add School
                            </Button>
                        )
                    }
                />

                <DataTable<School, SchoolFilters>
                    paginator={schools}
                    filters={resolvedFilters}
                    columns={columns}
                    routeAction={routeAction}
                    defaultSort={DEFAULT_FILTERS.sort}
                    defaultDir={DEFAULT_FILTERS.dir}
                    rowKey={(school) => school.id}
                    searchPlaceholder="Search by school name or code..."
                    emptyIcon={Building2}
                    emptyTitle="No schools found"
                    emptyDescription={
                        hasActiveFilters
                            ? "No schools match your current filters. Try adjusting your search."
                            : "There are no schools yet. Create your first school to get started."
                    }
                    emptyAction={
                        !hasActiveFilters && can.create ? (
                            <Button size="sm" onClick={openCreate}>
                                <Plus className="mr-2 h-4 w-4" />
                                Add School
                            </Button>
                        ) : undefined
                    }
                    toolbar={toolbarFilters}
                    actions={(school) => {
                        if (school.deleted_at) return null;

                        return (
                            <>
                                {can.update && (
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-8 w-8"
                                        onClick={() => openEdit(school)}
                                        aria-label={`Edit ${school.name}`}
                                    >
                                        <Pencil className="h-4 w-4" />
                                    </Button>
                                )}

                                {can.delete && (
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-8 w-8 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                                        onClick={() => openDelete(school)}
                                        aria-label={`Delete ${school.name}`}
                                    >
                                        <Trash2 className="h-4 w-4" />
                                    </Button>
                                )}
                            </>
                        );
                    }}
                />
            </div>

            <SchoolDialog
                open={modalOpen}
                onOpenChange={handleModalChange}
                school={editing}
                faculties={faculties}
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
                        <AlertDialogTitle>Delete school?</AlertDialogTitle>

                        <AlertDialogDescription>
                            You are about to delete{" "}
                            <strong>{deleteTarget?.name}</strong>. This school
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
                                    Delete School
                                </>
                            )}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
}

SchoolIndex.layout = {
    breadcrumbs: [
        {
            title: "Schools",
            href: "/schools",
        },
    ],
};
