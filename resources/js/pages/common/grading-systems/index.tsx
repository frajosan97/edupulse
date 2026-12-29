import { Head, Link, router, usePage } from "@inertiajs/react";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
    Award,
    BadgeCheck,
    CheckCircle2,
    Eye,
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
    index as gradingSystemsIndex,
    show as gradingSystemsShow,
    destroy as gradingSystemsDestroy,
} from "@/routes/grading-systems";

import type { GradingSystem, GradingSystemType } from "@/types/grading-system";
import type { PaginatedData } from "@/types";

import GradingSystemDialog from "@/components/modals/tenant/grading-system-dialog";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

interface GradingSystemFilters extends DataTableFilters {
    type: "" | GradingSystemType;
    is_active: "" | boolean;
    is_default: "" | boolean;
    trashed: "" | "only" | "with";
}

interface Props {
    gradingSystems: PaginatedData<GradingSystem>;
    filters?: Partial<GradingSystemFilters>;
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

const DEFAULT_FILTERS: GradingSystemFilters = {
    search: "",
    type: "",
    is_active: "",
    is_default: "",
    trashed: "",
    sort: "name",
    dir: "asc",
    per_page: 15,
};

/** Sentinel for shadcn Select's "empty" option. */
const NONE = "__none__";

const TYPES: GradingSystemType[] = ["844", "cbc", "gpa"];

const TYPE_LABEL: Record<GradingSystemType, string> = {
    "844": "8-4-4",
    cbc: "CBC",
    gpa: "GPA",
};

/* -------------------------------------------------------------------------- */
/* Filters                                                                    */
/* -------------------------------------------------------------------------- */

function resolveFilters(
    filters?: Partial<GradingSystemFilters>,
): GradingSystemFilters {
    const type = filters?.type ?? "";

    return {
        search: filters?.search ?? "",
        type: TYPES.includes(type as GradingSystemType)
            ? (type as GradingSystemType)
            : "",
        is_active:
            filters?.is_active === true || filters?.is_active === false
                ? filters.is_active
                : "",
        is_default:
            filters?.is_default === true || filters?.is_default === false
                ? filters.is_default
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
/* Badges                                                                     */
/* -------------------------------------------------------------------------- */

function TypeBadge({ type }: { type: GradingSystemType }) {
    return (
        <Badge
            variant="outline"
            className="border-primary/20 bg-primary/10 text-primary"
        >
            {TYPE_LABEL[type] ?? type}
        </Badge>
    );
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

function DefaultBadge() {
    return (
        <Badge
            variant="outline"
            className="gap-1 border-primary/20 bg-primary/10 text-primary"
        >
            <BadgeCheck className="h-3 w-3" /> Default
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

export default function GradingSystemIndex({
    gradingSystems,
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
    const [editing, setEditing] = useState<GradingSystem | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<GradingSystem | null>(
        null,
    );
    const [deleting, setDeleting] = useState(false);

    /* ---------------------------------------------------------------------- */
    /* Notifications                                                          */
    /* ---------------------------------------------------------------------- */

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

    /* ---------------------------------------------------------------------- */
    /* Routes & Filter Handlers                                               */
    /* ---------------------------------------------------------------------- */

    const routeAction: RouteAction = useMemo(
        () => ({
            url: (params) =>
                gradingSystemsIndex({
                    query: (params ?? {}) as QueryParams,
                }).url,
        }),
        [],
    );

    const applyFilter = useCallback(
        (patch: Partial<GradingSystemFilters>) => {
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
                key="type"
                value={resolvedFilters.type || NONE}
                onValueChange={(value) =>
                    applyFilter({
                        type:
                            value === NONE ? "" : (value as GradingSystemType),
                    })
                }
            >
                <SelectTrigger
                    aria-label="Filter by type"
                    className="h-9 w-[135px] border-border bg-background text-sm"
                >
                    <SelectValue placeholder="All types" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value={NONE}>All types</SelectItem>
                    {TYPES.map((type) => (
                        <SelectItem key={type} value={type}>
                            {TYPE_LABEL[type]}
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
                key="is_default"
                value={
                    resolvedFilters.is_default === ""
                        ? NONE
                        : resolvedFilters.is_default
                          ? "true"
                          : "false"
                }
                onValueChange={(value) =>
                    applyFilter({
                        is_default:
                            value === NONE
                                ? ""
                                : value === "true"
                                  ? true
                                  : false,
                    })
                }
            >
                <SelectTrigger
                    aria-label="Filter by default status"
                    className="h-9 w-[140px] border-border bg-background text-sm"
                >
                    <SelectValue placeholder="Default?" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value={NONE}>Any</SelectItem>
                    <SelectItem value="true">Default only</SelectItem>
                    <SelectItem value="false">Non-default</SelectItem>
                </SelectContent>
            </Select>,
        ],
        [
            resolvedFilters.type,
            resolvedFilters.is_active,
            resolvedFilters.is_default,
            applyFilter,
        ],
    );

    /* ---------------------------------------------------------------------- */
    /* Modal handlers                                                         */
    /* ---------------------------------------------------------------------- */

    const openCreate = useCallback(() => {
        setEditing(null);
        setModalOpen(true);
    }, []);

    const openEdit = useCallback((s: GradingSystem) => {
        setEditing(s);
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

    const openDelete = useCallback((s: GradingSystem) => {
        setDeleteTarget(s);
    }, []);

    const closeDelete = useCallback(() => {
        if (!deleting) setDeleteTarget(null);
    }, [deleting]);

    const confirmDelete = useCallback(() => {
        if (!deleteTarget || deleting) return;
        setDeleting(true);

        router.delete(gradingSystemsDestroy(deleteTarget.id).url, {
            preserveScroll: true,
            onSuccess: () => setDeleteTarget(null),
            onError: () => toast.error("Failed to delete grading system."),
            onFinish: () => setDeleting(false),
        });
    }, [deleteTarget, deleting]);

    /* ---------------------------------------------------------------------- */
    /* Columns                                                                */
    /* ---------------------------------------------------------------------- */

    const columns: DataTableColumn<GradingSystem>[] = useMemo(
        () => [
            {
                key: "name",
                label: "Grading System",
                sortable: true,
                icon: Award,
                headerClassName: "w-[34%]",
                cell: (s) => (
                    <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                            <Award className="h-4 w-4" />
                        </div>
                        <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                                <span className="truncate font-medium text-foreground">
                                    {s.name}
                                </span>
                                {s.is_default && <DefaultBadge />}
                                {s.deleted_at && <DeletedBadge />}
                            </div>
                            <p className="truncate text-xs text-muted-foreground">
                                {s.code}
                            </p>
                        </div>
                    </div>
                ),
            },
            {
                key: "type",
                label: "Type",
                sortable: true,
                icon: Layers,
                headerClassName: "hidden w-[12%] md:table-cell",
                className: "hidden md:table-cell",
                cell: (s) => <TypeBadge type={s.type} />,
            },
            {
                key: "scales_count",
                label: "Scales",
                sortable: false,
                icon: Layers,
                headerClassName: "hidden w-[10%] lg:table-cell",
                className: "hidden lg:table-cell",
                cell: (s) => (
                    <span className="text-sm tabular-nums text-muted-foreground">
                        {s.scales_count ?? 0}
                    </span>
                ),
            },
            {
                key: "classifications_count",
                label: "Classifications",
                sortable: false,
                icon: Layers,
                headerClassName: "hidden w-[14%] lg:table-cell",
                className: "hidden lg:table-cell",
                cell: (s) => (
                    <span className="text-sm tabular-nums text-muted-foreground">
                        {s.classifications_count ?? 0}
                    </span>
                ),
            },
            {
                key: "is_active",
                label: "Status",
                sortable: true,
                icon: CheckCircle2,
                headerClassName: "w-[14%]",
                cell: (s) => <ActiveBadge active={s.is_active} />,
            },
        ],
        [],
    );

    /* ---------------------------------------------------------------------- */
    /* Active filters                                                         */
    /* ---------------------------------------------------------------------- */

    const hasActiveFilters = Boolean(
        resolvedFilters.search ||
        resolvedFilters.type ||
        resolvedFilters.is_active !== "" ||
        resolvedFilters.is_default !== "" ||
        resolvedFilters.trashed,
    );

    /* ---------------------------------------------------------------------- */
    /* Render                                                                 */
    /* ---------------------------------------------------------------------- */

    return (
        <>
            <Head title="Grading Systems" />

            <div className="mx-auto w-full max-w-7xl space-y-5 p-4 md:p-6">
                <PageHeader
                    title="Grading Systems"
                    icon={
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground ring-1 ring-primary/20">
                            <Award className="h-6 w-6" />
                        </div>
                    }
                    meta={
                        <p className="text-sm text-muted-foreground">
                            Manage grading systems and their scales and
                            classifications.
                        </p>
                    }
                    actions={
                        can.create && (
                            <Button onClick={openCreate}>
                                <Plus className="mr-2 h-4 w-4" /> Add Grading
                                System
                            </Button>
                        )
                    }
                />

                <DataTable<GradingSystem, GradingSystemFilters>
                    paginator={gradingSystems}
                    filters={resolvedFilters}
                    columns={columns}
                    routeAction={routeAction}
                    defaultSort={DEFAULT_FILTERS.sort}
                    defaultDir={DEFAULT_FILTERS.dir}
                    rowKey={(s) => s.id}
                    searchPlaceholder="Search by name, code, or description..."
                    emptyIcon={Award}
                    emptyTitle="No grading systems found"
                    emptyDescription={
                        hasActiveFilters
                            ? "No grading systems match your current filters."
                            : "There are no grading systems yet. Create one to get started."
                    }
                    emptyAction={
                        !hasActiveFilters && can.create ? (
                            <Button size="sm" onClick={openCreate}>
                                <Plus className="mr-2 h-4 w-4" /> Add Grading
                                System
                            </Button>
                        ) : undefined
                    }
                    toolbar={toolbarFilters}
                    actions={(s) => {
                        if (s.deleted_at) return null;

                        return (
                            <>
                                <Button
                                    asChild
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8"
                                    aria-label={`View ${s.name}`}
                                >
                                    <Link href={gradingSystemsShow(s.id).url}>
                                        <Eye className="h-4 w-4" />
                                    </Link>
                                </Button>

                                {can.update && (
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-8 w-8"
                                        onClick={() => openEdit(s)}
                                        aria-label={`Edit ${s.name}`}
                                    >
                                        <Pencil className="h-4 w-4" />
                                    </Button>
                                )}

                                {can.delete && (
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-8 w-8 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                                        onClick={() => openDelete(s)}
                                        aria-label={`Delete ${s.name}`}
                                    >
                                        <Trash2 className="h-4 w-4" />
                                    </Button>
                                )}
                            </>
                        );
                    }}
                />
            </div>

            <GradingSystemDialog
                open={modalOpen}
                onOpenChange={handleModalChange}
                gradingSystem={editing}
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
                            Delete grading system?
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                            You are about to delete{" "}
                            <strong>{deleteTarget?.name}</strong>. It will be
                            moved to the trash and can be restored later.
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
                                    Grading System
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

GradingSystemIndex.layout = {
    breadcrumbs: [{ title: "Grading Systems", href: "/grading-systems" }],
};
