import { Head, router, usePage } from "@inertiajs/react";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
    CheckCircle2,
    Layers,
    Loader2,
    Pencil,
    Plus,
    Trash2,
    Waypoints,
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
    index as pathwaysIndex,
    destroy as pathwaysDestroy,
} from "@/routes/pathways";
import type { Pathway } from "@/types/pathway";
import type { CurriculumRef } from "@/types/curriculum";
import type { PaginatedData } from "@/types";
import PathwayDialog from "@/components/modals/tenant/pathway-dialog";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

interface PathwayFilters extends DataTableFilters {
    curriculum_id: string;
    is_active: "" | boolean;
}

interface Props {
    pathways: PaginatedData<Pathway>;
    curricula: CurriculumRef[];
    filters?: Partial<PathwayFilters>;
    can: { create: boolean; update: boolean; delete: boolean };
}

type QueryParams = Record<string, string | number | boolean>;

/* -------------------------------------------------------------------------- */
/* Constants                                                                  */
/* -------------------------------------------------------------------------- */

const DEFAULT_FILTERS: PathwayFilters = {
    search: "",
    curriculum_id: "",
    is_active: "",
    sort: "name",
    dir: "asc",
    per_page: 10,
};

/** Sentinel for shadcn Select's "empty" option. */
const NONE = "__none__";

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function resolveFilters(filters?: Partial<PathwayFilters>): PathwayFilters {
    return {
        search: filters?.search ?? "",
        curriculum_id: filters?.curriculum_id
            ? String(filters.curriculum_id)
            : "",
        is_active:
            filters?.is_active === true || filters?.is_active === false
                ? filters.is_active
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

function ActiveBadge({ active }: { active: boolean }) {
    return active ? (
        <Badge
            variant="outline"
            className="gap-1 border-emerald-500/20 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
        >
            <CheckCircle2 className="h-3 w-3" /> Active
        </Badge>
    ) : (
        <Badge
            variant="outline"
            className="gap-1 border-muted-foreground/20 bg-muted text-muted-foreground"
        >
            <XCircle className="h-3 w-3" /> Inactive
        </Badge>
    );
}

/* -------------------------------------------------------------------------- */
/* Page                                                                       */
/* -------------------------------------------------------------------------- */

export default function PathwayIndex({
    pathways,
    curricula,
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
    const [editing, setEditing] = useState<Pathway | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<Pathway | null>(null);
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
                pathwaysIndex({ query: (params ?? {}) as QueryParams }).url,
        }),
        [],
    );

    const applyFilter = useCallback(
        (patch: Partial<PathwayFilters>) => {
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

    const toolbarFilters = useMemo(
        () => [
            <Select
                key="curriculum_id"
                value={resolvedFilters.curriculum_id || NONE}
                onValueChange={(value) =>
                    applyFilter({ curriculum_id: value === NONE ? "" : value })
                }
            >
                <SelectTrigger
                    aria-label="Filter by curriculum"
                    className="h-9 w-[190px] border-border bg-background text-sm"
                >
                    <Layers className="mr-1.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                    <SelectValue placeholder="All curricula" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value={NONE}>All curricula</SelectItem>
                    {curricula.map((c) => (
                        <SelectItem key={c.id} value={String(c.id)}>
                            {c.name}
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
                    className="h-9 w-[140px] border-border bg-background text-sm"
                >
                    <SelectValue placeholder="Any status" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value={NONE}>Any status</SelectItem>
                    <SelectItem value="true">Active</SelectItem>
                    <SelectItem value="false">Inactive</SelectItem>
                </SelectContent>
            </Select>,
        ],
        [
            resolvedFilters.curriculum_id,
            resolvedFilters.is_active,
            curricula,
            applyFilter,
        ],
    );

    const openCreate = useCallback(() => {
        setEditing(null);
        setModalOpen(true);
    }, []);
    const openEdit = useCallback((p: Pathway) => {
        setEditing(p);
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

    const openDelete = useCallback((p: Pathway) => setDeleteTarget(p), []);
    const closeDelete = useCallback(() => {
        if (!deleting) setDeleteTarget(null);
    }, [deleting]);
    const confirmDelete = useCallback(() => {
        if (!deleteTarget || deleting) return;
        setDeleting(true);
        router.delete(pathwaysDestroy(deleteTarget.id).url, {
            preserveScroll: true,
            onSuccess: () => setDeleteTarget(null),
            onError: () => toast.error("Failed to delete pathway."),
            onFinish: () => setDeleting(false),
        });
    }, [deleteTarget, deleting]);

    const columns: DataTableColumn<Pathway>[] = useMemo(
        () => [
            {
                key: "name",
                label: "Pathway",
                sortable: true,
                icon: Waypoints,
                headerClassName: "w-[36%]",
                cell: (p) => (
                    <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                            <Waypoints className="h-4 w-4" />
                        </div>
                        <div className="min-w-0 space-y-1">
                            <span className="truncate font-medium text-foreground">
                                {p.name}
                            </span>
                            <p className="truncate text-xs text-muted-foreground">
                                {p.curriculum?.name ?? "—"} · {p.code}
                            </p>
                        </div>
                    </div>
                ),
            },
            {
                key: "subjects_count",
                label: "Subjects",
                sortable: false,
                icon: Layers,
                headerClassName: "hidden w-[14%] lg:table-cell",
                className: "hidden lg:table-cell",
                cell: (p) => (
                    <span className="text-sm tabular-nums text-muted-foreground">
                        {p.subjects_count ?? 0}
                    </span>
                ),
            },
            {
                key: "is_active",
                label: "Status",
                sortable: true,
                icon: CheckCircle2,
                headerClassName: "w-[14%]",
                cell: (p) => <ActiveBadge active={p.is_active} />,
            },
        ],
        [],
    );

    const hasActiveFilters = Boolean(
        resolvedFilters.search ||
        resolvedFilters.curriculum_id ||
        resolvedFilters.is_active !== "",
    );

    return (
        <>
            <Head title="Pathways" />
            <div className="mx-auto w-full max-w-7xl space-y-5 p-4 md:p-6">
                <PageHeader
                    title="Pathways"
                    icon={
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground ring-1 ring-primary/20">
                            <Waypoints className="h-6 w-6" />
                        </div>
                    }
                    meta={
                        <p className="text-sm text-muted-foreground">
                            Manage pathways within each curriculum.
                        </p>
                    }
                    actions={
                        can.create && (
                            <Button onClick={openCreate}>
                                <Plus className="mr-2 h-4 w-4" /> Add Pathway
                            </Button>
                        )
                    }
                />

                <DataTable<Pathway, PathwayFilters>
                    paginator={pathways}
                    filters={resolvedFilters}
                    columns={columns}
                    routeAction={routeAction}
                    defaultSort={DEFAULT_FILTERS.sort}
                    defaultDir={DEFAULT_FILTERS.dir}
                    rowKey={(p) => p.id}
                    searchPlaceholder="Search by name, code, or description..."
                    emptyIcon={Waypoints}
                    emptyTitle="No pathways found"
                    emptyDescription={
                        hasActiveFilters
                            ? "No pathways match your current filters."
                            : "There are no pathways yet. Create one to get started."
                    }
                    emptyAction={
                        !hasActiveFilters && can.create ? (
                            <Button size="sm" onClick={openCreate}>
                                <Plus className="mr-2 h-4 w-4" /> Add Pathway
                            </Button>
                        ) : undefined
                    }
                    toolbar={toolbarFilters}
                    actions={(p) => (
                        <>
                            {can.update && (
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8"
                                    onClick={() => openEdit(p)}
                                    aria-label={`Edit ${p.name}`}
                                >
                                    <Pencil className="h-4 w-4" />
                                </Button>
                            )}
                            {can.delete && (
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                                    onClick={() => openDelete(p)}
                                    aria-label={`Delete ${p.name}`}
                                >
                                    <Trash2 className="h-4 w-4" />
                                </Button>
                            )}
                        </>
                    )}
                />
            </div>

            <PathwayDialog
                open={modalOpen}
                onOpenChange={handleModalChange}
                pathway={editing}
                curricula={curricula}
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
                        <AlertDialogTitle>Delete pathway?</AlertDialogTitle>
                        <AlertDialogDescription>
                            You are about to delete{" "}
                            <strong>{deleteTarget?.name}</strong>. This cannot
                            be undone.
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
                            {deleting ? (
                                <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />{" "}
                                    Deleting...
                                </>
                            ) : (
                                <>
                                    <Trash2 className="mr-2 h-4 w-4" /> Delete
                                </>
                            )}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
}

PathwayIndex.layout = {
    breadcrumbs: [{ title: "Pathways", href: "/pathways" }],
};
