// resources/js/pages/tenant/streams/index.tsx
import { Head, router, usePage } from "@inertiajs/react";
import { useEffect, useMemo, useState } from "react";
import { Layers, Loader2, Pencil, Plus, Power, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { DataTable } from "@/components/data-table";
import type { Column, DataTableFilters } from "@/types/data-table";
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
import { cn } from "@/lib/utils";

import {
    index as streamsIndex,
    destroy as streamsDestroy,
} from "@/routes/streams";

import type { PaginatedData, Stream } from "@/types";
import StreamFormModal from "@/components/modals/stream-form-modal";

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

interface StreamFiltersFull extends DataTableFilters {
    status: "" | "1" | "0";
}

interface Props {
    streams: PaginatedData<Stream>;
    filters: StreamFiltersFull;
    can: {
        create: boolean;
        update: boolean;
        delete: boolean;
    };
}

/* ------------------------------------------------------------------ */
/* Presentational helpers                                              */
/* ------------------------------------------------------------------ */

function StreamAvatar({ name }: { name: string }) {
    const initial = name.trim().charAt(0).toUpperCase() || "?";
    return (
        <div
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 font-semibold text-primary"
            aria-hidden="true"
        >
            {initial}
        </div>
    );
}

function StatusBadge({ active }: { active: boolean }) {
    return (
        <Badge
            variant="outline"
            className={cn(
                "font-medium",
                active
                    ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20 dark:text-emerald-400"
                    : "bg-muted text-muted-foreground border-border",
            )}
        >
            {active ? "Active" : "Inactive"}
        </Badge>
    );
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export default function StreamsIndex({ streams, filters, can }: Props) {
    const { flash } = usePage<{
        flash?: { success?: string; error?: string };
    }>().props;

    const [deleteTarget, setDeleteTarget] = useState<Stream | null>(null);
    const [deleting, setDeleting] = useState(false);

    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState<Stream | null>(null);

    useEffect(() => {
        if (flash?.success) toast.success(flash.success);
        if (flash?.error) toast.error(flash.error);
    }, [flash?.success, flash?.error]);

    const openCreate = () => {
        setEditing(null);
        setModalOpen(true);
    };

    const openEdit = (s: Stream) => {
        setEditing(s);
        setModalOpen(true);
    };

    const confirmDelete = () => {
        if (!deleteTarget || deleting) return;
        const target = deleteTarget;
        setDeleting(true);

        router.delete(streamsDestroy(target.id).url, {
            preserveScroll: true,
            onSuccess: () => setDeleteTarget(null),
            onError: () => toast.error("Failed to remove stream."),
            onFinish: () => setDeleting(false),
        });
    };

    const columns: Column<Stream>[] = useMemo(
        () => [
            {
                key: "name",
                label: "Stream",
                sortable: true,
                icon: Layers,
                headerClassName: "w-[70%] whitespace-nowrap",
                className: "min-w-0",
                cell: (s) => (
                    <div className="flex min-w-0 items-center gap-3">
                        <StreamAvatar name={s.name} />
                        <div className="min-w-0">
                            <div className="flex items-center gap-2 truncate font-medium text-foreground">
                                <span className="truncate">{s.name}</span>
                                {s.deleted_at && (
                                    <Badge
                                        variant="outline"
                                        className="border-destructive/20 bg-destructive/10 text-[10px] uppercase text-destructive"
                                    >
                                        Deleted
                                    </Badge>
                                )}
                            </div>
                            <div className="truncate text-xs text-muted-foreground">
                                Used in {s.class_streams_count ?? 0} class
                                {(s.class_streams_count ?? 0) === 1 ? "" : "es"}
                            </div>
                        </div>
                    </div>
                ),
            },
            {
                key: "is_active",
                label: "Status",
                sortable: true,
                icon: Power,
                headerClassName: "w-[15%] whitespace-nowrap",
                cell: (s) => <StatusBadge active={s.is_active} />,
            },
        ],
        [],
    );

    return (
        <>
            <Head title="Streams" />

            <div className="mx-auto w-full max-w-7xl space-y-5 p-4 md:p-6">
                <PageHeader
                    title="Streams"
                    icon={
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground ring-1 ring-primary/20">
                            <Layers className="h-6 w-6" />
                        </div>
                    }
                    meta={
                        <p className="text-sm text-muted-foreground">
                            Manage the streams in your school (e.g. North,
                            South, Blue, Red) and pair them with classes.
                        </p>
                    }
                    actions={
                        can.create && (
                            <Button onClick={openCreate}>
                                <Plus className="mr-2 h-4 w-4" />
                                Add Stream
                            </Button>
                        )
                    }
                />

                <DataTable<Stream, StreamFiltersFull>
                    paginator={streams}
                    filters={filters}
                    columns={columns}
                    routeAction={streamsIndex}
                    rowKey={(s) => s.id}
                    searchPlaceholder="Search by stream name…"
                    emptyIcon={Layers}
                    emptyTitle="No streams found"
                    emptyDescription={
                        filters.search || filters.status
                            ? "Try adjusting your filters."
                            : "Get started by adding your first stream."
                    }
                    emptyAction={
                        can.create && (
                            <Button size="sm" onClick={openCreate}>
                                <Plus className="mr-2 h-4 w-4" />
                                Add Stream
                            </Button>
                        )
                    }
                    actions={(s) => {
                        const isTrashed = !!s.deleted_at;

                        if (isTrashed) {
                            return null;
                        }

                        return (
                            <>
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
                                        onClick={() => setDeleteTarget(s)}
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

            <StreamFormModal
                open={modalOpen}
                onOpenChange={setModalOpen}
                stream={editing}
            />

            {/* Soft delete */}
            <AlertDialog
                open={!!deleteTarget}
                onOpenChange={(open) => {
                    if (!open && !deleting) setDeleteTarget(null);
                }}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Remove stream?</AlertDialogTitle>
                        <AlertDialogDescription>
                            This will remove{" "}
                            <strong>{deleteTarget?.name}</strong>. It will be
                            soft-deleted and can be restored later.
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
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    Removing…
                                </>
                            ) : (
                                "Remove"
                            )}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
}

StreamsIndex.layout = {
    breadcrumbs: [{ title: "Streams", href: "/streams" }],
};
