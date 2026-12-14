import { Head, router, usePage } from "@inertiajs/react";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
    BookOpen,
    CheckCircle2,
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
    index as classStreamsIndex,
    destroy as classStreamsDestroy,
} from "@/routes/class-streams";

import type { ClassStream } from "@/types/class-stream";
import type { ClassModelRef } from "@/types/class-model";
import type { Stream } from "@/types/stream";
import type { PaginatedData } from "@/types";
import ClassStreamDialog from "@/components/modals/tenant/class-stream-dialog";

interface ClassStreamFilters extends DataTableFilters {
    class_id: number | "";
    stream_id: number | "";
    is_active: "" | boolean;
}

interface Props {
    classStreams: PaginatedData<ClassStream>;
    classes: ClassModelRef[];
    streams: Stream[];
    filters?: Partial<ClassStreamFilters>;
    can: { create: boolean; update: boolean; delete: boolean };
}

type QueryParams = Record<string, string | number | boolean>;

const DEFAULT_FILTERS: ClassStreamFilters = {
    search: "",
    class_id: "",
    stream_id: "",
    is_active: "",
    sort: "class_id",
    dir: "asc",
    per_page: 10,
};

function resolveFilters(
    filters?: Partial<ClassStreamFilters>,
): ClassStreamFilters {
    return {
        search: filters?.search ?? "",
        class_id: typeof filters?.class_id === "number" ? filters.class_id : "",
        stream_id:
            typeof filters?.stream_id === "number" ? filters.stream_id : "",
        is_active:
            typeof filters?.is_active === "boolean" ? filters.is_active : "",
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

export default function ClassStreamIndex({
    classStreams,
    classes,
    streams,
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
    const [editing, setEditing] = useState<ClassStream | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<ClassStream | null>(null);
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
                classStreamsIndex({ query: (params ?? {}) as QueryParams }).url,
        }),
        [],
    );

    const openCreate = useCallback(() => {
        setEditing(null);
        setModalOpen(true);
    }, []);
    const openEdit = useCallback((cs: ClassStream) => {
        setEditing(cs);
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

    const openDelete = useCallback(
        (cs: ClassStream) => setDeleteTarget(cs),
        [],
    );
    const closeDelete = useCallback(() => {
        if (!deleting) setDeleteTarget(null);
    }, [deleting]);
    const confirmDelete = useCallback(() => {
        if (!deleteTarget || deleting) return;
        setDeleting(true);
        router.delete(classStreamsDestroy(deleteTarget.id).url, {
            preserveScroll: true,
            onSuccess: () => setDeleteTarget(null),
            onError: () => toast.error("Failed to delete class stream."),
            onFinish: () => setDeleting(false),
        });
    }, [deleteTarget, deleting]);

    const columns: DataTableColumn<ClassStream>[] = useMemo(
        () => [
            {
                key: "class_id",
                label: "Class",
                sortable: true,
                icon: BookOpen,
                headerClassName: "w-[28%]",
                cell: (cs) => (
                    <div className="flex items-center gap-2">
                        <BookOpen className="h-4 w-4 text-primary" />
                        <span className="font-medium">
                            {cs.class?.name ?? "—"}
                        </span>
                    </div>
                ),
            },
            {
                key: "stream_id",
                label: "Stream",
                sortable: true,
                icon: Users,
                headerClassName: "w-[24%]",
                cell: (cs) => (
                    <div className="flex items-center gap-2">
                        <Users className="h-4 w-4 text-primary" />
                        <span>{cs.stream?.name ?? "—"}</span>
                    </div>
                ),
            },
            {
                key: "capacity",
                label: "Capacity",
                sortable: true,
                icon: Layers,
                headerClassName: "hidden w-[14%] md:table-cell",
                className: "hidden md:table-cell",
                cell: (cs) => (
                    <span className="text-sm tabular-nums text-muted-foreground">
                        {cs.capacity ?? "Unlimited"}
                    </span>
                ),
            },
            {
                key: "enrolled_count",
                label: "Enrolled",
                sortable: false,
                icon: Layers,
                headerClassName: "hidden w-[14%] lg:table-cell",
                className: "hidden lg:table-cell",
                cell: (cs) => (
                    <span className="text-sm tabular-nums text-muted-foreground">
                        {cs.enrolled_count}
                    </span>
                ),
            },
            {
                key: "is_active",
                label: "Status",
                sortable: true,
                icon: CheckCircle2,
                headerClassName: "w-[14%]",
                cell: (cs) => <ActiveBadge active={cs.is_active} />,
            },
        ],
        [],
    );

    const hasActiveFilters = Boolean(
        resolvedFilters.search ||
        resolvedFilters.class_id !== "" ||
        resolvedFilters.stream_id !== "" ||
        resolvedFilters.is_active !== "",
    );

    return (
        <>
            <Head title="Class Streams" />
            <div className="mx-auto w-full max-w-7xl space-y-5 p-4 md:p-6">
                <PageHeader
                    title="Class Streams"
                    icon={
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground ring-1 ring-primary/20">
                            <Layers className="h-6 w-6" />
                        </div>
                    }
                    meta={
                        <p className="text-sm text-muted-foreground">
                            Manage which streams are available in each class.
                        </p>
                    }
                    actions={
                        can.create && (
                            <Button onClick={openCreate}>
                                <Plus className="mr-2 h-4 w-4" /> Add Class
                                Stream
                            </Button>
                        )
                    }
                />

                <DataTable<ClassStream, ClassStreamFilters>
                    paginator={classStreams}
                    filters={resolvedFilters}
                    columns={columns}
                    routeAction={routeAction}
                    rowKey={(cs) => cs.id}
                    searchPlaceholder="Search class streams..."
                    emptyIcon={Layers}
                    emptyTitle="No class streams found"
                    emptyDescription={
                        hasActiveFilters
                            ? "No class streams match your current filters."
                            : "There are no class streams yet. Link a class to a stream to get started."
                    }
                    emptyAction={
                        can.create && (
                            <Button size="sm" onClick={openCreate}>
                                <Plus className="mr-2 h-4 w-4" /> Add Class
                                Stream
                            </Button>
                        )
                    }
                    actions={(cs) => (
                        <>
                            {can.update && (
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8"
                                    onClick={() => openEdit(cs)}
                                    aria-label="Edit class stream"
                                >
                                    <Pencil className="h-4 w-4" />
                                </Button>
                            )}
                            {can.delete && (
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                                    onClick={() => openDelete(cs)}
                                    aria-label="Delete class stream"
                                >
                                    <Trash2 className="h-4 w-4" />
                                </Button>
                            )}
                        </>
                    )}
                />
            </div>

            <ClassStreamDialog
                open={modalOpen}
                onOpenChange={handleModalChange}
                classStream={editing}
                classes={classes}
                streams={streams}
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
                            Delete class stream?
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                            You are about to remove{" "}
                            <strong>
                                {deleteTarget?.class?.name} —{" "}
                                {deleteTarget?.stream?.name}
                            </strong>
                            . This cannot be undone.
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

ClassStreamIndex.layout = {
    breadcrumbs: [{ title: "Class Streams", href: "/class-streams" }],
};
