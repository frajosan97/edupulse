import { Head, router, usePage } from "@inertiajs/react";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
    BadgeCheck,
    BookOpen,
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
    index as curriculaIndex,
    destroy as curriculaDestroy,
} from "@/routes/curricula";
import type { Curriculum } from "@/types/curriculum";
import type { GradingSystemRef } from "@/types/class-model";
import type { PaginatedData } from "@/types";
import CurriculumDialog from "@/components/modals/tenant/curriculum-dialog";

interface CurriculumFilters extends DataTableFilters {
    grading_system_id: number | "";
    is_active: "" | boolean;
    is_default: "" | boolean;
}

interface Props {
    curricula: PaginatedData<Curriculum>;
    gradingSystems: GradingSystemRef[];
    filters?: Partial<CurriculumFilters>;
    can: { create: boolean; update: boolean; delete: boolean };
}

type QueryParams = Record<string, string | number | boolean>;

const DEFAULT_FILTERS: CurriculumFilters = {
    search: "",
    grading_system_id: "",
    is_active: "",
    is_default: "",
    sort: "name",
    dir: "asc",
    per_page: 10,
};

function resolveFilters(
    filters?: Partial<CurriculumFilters>,
): CurriculumFilters {
    return {
        search: filters?.search ?? "",
        grading_system_id:
            typeof filters?.grading_system_id === "number"
                ? filters.grading_system_id
                : "",
        is_active:
            typeof filters?.is_active === "boolean" ? filters.is_active : "",
        is_default:
            typeof filters?.is_default === "boolean" ? filters.is_default : "",
        sort: filters?.sort || DEFAULT_FILTERS.sort,
        dir:
            filters?.dir === "asc" || filters?.dir === "desc"
                ? filters.dir
                : DEFAULT_FILTERS.dir,
        per_page: filters?.per_page ?? DEFAULT_FILTERS.per_page,
    };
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

export default function CurriculumIndex({
    curricula,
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

    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState<Curriculum | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<Curriculum | null>(null);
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
                curriculaIndex({ query: (params ?? {}) as QueryParams }).url,
        }),
        [],
    );

    const openCreate = useCallback(() => {
        setEditing(null);
        setModalOpen(true);
    }, []);
    const openEdit = useCallback((c: Curriculum) => {
        setEditing(c);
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

    const openDelete = useCallback((c: Curriculum) => setDeleteTarget(c), []);
    const closeDelete = useCallback(() => {
        if (!deleting) setDeleteTarget(null);
    }, [deleting]);
    const confirmDelete = useCallback(() => {
        if (!deleteTarget || deleting) return;
        setDeleting(true);
        router.delete(curriculaDestroy(deleteTarget.id).url, {
            preserveScroll: true,
            onSuccess: () => setDeleteTarget(null),
            onError: () => toast.error("Failed to delete curriculum."),
            onFinish: () => setDeleting(false),
        });
    }, [deleteTarget, deleting]);

    const columns: DataTableColumn<Curriculum>[] = useMemo(
        () => [
            {
                key: "name",
                label: "Curriculum",
                sortable: true,
                icon: BookOpen,
                headerClassName: "w-[36%]",
                cell: (c) => (
                    <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                            <BookOpen className="h-4 w-4" />
                        </div>
                        <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                                <span className="truncate font-medium text-foreground">
                                    {c.name}
                                </span>
                                {c.is_default && <DefaultBadge />}
                            </div>
                            <p className="truncate text-xs text-muted-foreground">
                                {c.code}
                            </p>
                        </div>
                    </div>
                ),
            },
            {
                key: "classes_count",
                label: "Classes",
                sortable: false,
                icon: Layers,
                headerClassName: "hidden w-[12%] lg:table-cell",
                className: "hidden lg:table-cell",
                cell: (c) => (
                    <span className="text-sm tabular-nums text-muted-foreground">
                        {c.classes_count ?? 0}
                    </span>
                ),
            },
            {
                key: "pathways_count",
                label: "Pathways",
                sortable: false,
                icon: Layers,
                headerClassName: "hidden w-[12%] lg:table-cell",
                className: "hidden lg:table-cell",
                cell: (c) => (
                    <span className="text-sm tabular-nums text-muted-foreground">
                        {c.pathways_count ?? 0}
                    </span>
                ),
            },
            {
                key: "is_active",
                label: "Status",
                sortable: true,
                icon: CheckCircle2,
                headerClassName: "w-[14%]",
                cell: (c) => <ActiveBadge active={c.is_active} />,
            },
        ],
        [],
    );

    const hasActiveFilters = Boolean(
        resolvedFilters.search ||
        resolvedFilters.grading_system_id !== "" ||
        resolvedFilters.is_active !== "" ||
        resolvedFilters.is_default !== "",
    );

    return (
        <>
            <Head title="Curricula" />
            <div className="mx-auto w-full max-w-7xl space-y-5 p-4 md:p-6">
                <PageHeader
                    title="Curricula"
                    icon={
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground ring-1 ring-primary/20">
                            <BookOpen className="h-6 w-6" />
                        </div>
                    }
                    meta={
                        <p className="text-sm text-muted-foreground">
                            Manage curricula, their pathways, and the subjects
                            they contain.
                        </p>
                    }
                    actions={
                        can.create && (
                            <Button onClick={openCreate}>
                                <Plus className="mr-2 h-4 w-4" /> Add Curriculum
                            </Button>
                        )
                    }
                />

                <DataTable<Curriculum, CurriculumFilters>
                    paginator={curricula}
                    filters={resolvedFilters}
                    columns={columns}
                    routeAction={routeAction}
                    rowKey={(c) => c.id}
                    searchPlaceholder="Search by name, code, or description..."
                    emptyIcon={BookOpen}
                    emptyTitle="No curricula found"
                    emptyDescription={
                        hasActiveFilters
                            ? "No curricula match your current filters."
                            : "There are no curricula yet. Create one to get started."
                    }
                    emptyAction={
                        can.create && (
                            <Button size="sm" onClick={openCreate}>
                                <Plus className="mr-2 h-4 w-4" /> Add Curriculum
                            </Button>
                        )
                    }
                    actions={(c) => (
                        <>
                            {can.update && (
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8"
                                    onClick={() => openEdit(c)}
                                    aria-label={`Edit ${c.name}`}
                                >
                                    <Pencil className="h-4 w-4" />
                                </Button>
                            )}
                            {can.delete && (
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                                    onClick={() => openDelete(c)}
                                    aria-label={`Delete ${c.name}`}
                                >
                                    <Trash2 className="h-4 w-4" />
                                </Button>
                            )}
                        </>
                    )}
                />
            </div>

            <CurriculumDialog
                open={modalOpen}
                onOpenChange={handleModalChange}
                curriculum={editing}
                gradingSystems={gradingSystems}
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
                        <AlertDialogTitle>Delete curriculum?</AlertDialogTitle>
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

CurriculumIndex.layout = {
    breadcrumbs: [{ title: "Curricula", href: "/curricula" }],
};
