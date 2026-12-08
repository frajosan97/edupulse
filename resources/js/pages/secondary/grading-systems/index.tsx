// resources/js/pages/tenant/grading-systems/index.tsx
import { Head, Link, router, usePage } from "@inertiajs/react";
import { useEffect, useMemo, useState } from "react";
import {
    BookOpen,
    ClipboardCheck,
    Eye,
    Hash,
    Layers,
    Loader2,
    Pencil,
    Plus,
    Power,
    Star,
    Trash2,
} from "lucide-react";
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
    index as gradingSystemsIndex,
    show as gradingSystemsShow,
    destroy as gradingSystemsDestroy,
} from "@/routes/grading-systems";

import type { GradingSystem, PaginatedData } from "@/types";
import GradingSystemFormModal from "@/components/modals/grading-system-form-modal";

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

interface GradingSystemFiltersFull extends DataTableFilters {
    status: "" | "1" | "0";
    type: string;
}

interface Props {
    gradingSystems: PaginatedData<GradingSystem>;
    filters: GradingSystemFiltersFull;
    can: {
        create: boolean;
        update: boolean;
        delete: boolean;
    };
}

/* ------------------------------------------------------------------ */
/* Presentational helpers                                              */
/* ------------------------------------------------------------------ */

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

export default function GradingSystemIndex({
    gradingSystems,
    filters,
    can,
}: Props) {
    const { flash } = usePage<{
        flash?: { success?: string; error?: string };
    }>().props;

    const [deleteTarget, setDeleteTarget] = useState<GradingSystem | null>(
        null,
    );
    const [deleting, setDeleting] = useState(false);

    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState<GradingSystem | null>(null);

    useEffect(() => {
        if (flash?.success) toast.success(flash.success);
        if (flash?.error) toast.error(flash.error);
    }, [flash?.success, flash?.error]);

    const openCreate = () => {
        setEditing(null);
        setModalOpen(true);
    };

    const openEdit = (s: GradingSystem) => {
        setEditing(s);
        setModalOpen(true);
    };

    const confirmDelete = () => {
        if (!deleteTarget || deleting) return;
        const target = deleteTarget;
        setDeleting(true);
        router.delete(gradingSystemsDestroy(target.id).url, {
            preserveScroll: true,
            onSuccess: () => setDeleteTarget(null),
            onError: () => toast.error("Failed to remove grading system."),
            onFinish: () => setDeleting(false),
        });
    };

    const columns: Column<GradingSystem>[] = useMemo(
        () => [
            {
                key: "name",
                label: "Grading System",
                sortable: true,
                icon: ClipboardCheck,
                headerClassName: "w-[34%]",
                cell: (s) => (
                    <Link
                        href={gradingSystemsShow(s.id)}
                        className="flex min-w-0 items-center gap-3 rounded-md -m-1 p-1 transition-colors hover:bg-muted/50"
                        title={`View ${s.name}`}
                    >
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 font-semibold text-primary">
                            <ClipboardCheck className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                            <div className="flex items-center gap-2 truncate font-medium text-foreground">
                                <span className="truncate">{s.name}</span>
                                {s.is_default && (
                                    <Badge
                                        variant="outline"
                                        className="border-amber-500/20 bg-amber-500/10 text-[10px] uppercase text-amber-600 dark:text-amber-400"
                                    >
                                        Default
                                    </Badge>
                                )}
                                {s.deleted_at && (
                                    <Badge
                                        variant="outline"
                                        className="border-destructive/20 bg-destructive/10 text-[10px] uppercase text-destructive"
                                    >
                                        Deleted
                                    </Badge>
                                )}
                            </div>
                            {s.description && (
                                <div className="truncate text-xs text-muted-foreground">
                                    {s.description}
                                </div>
                            )}
                        </div>
                    </Link>
                ),
            },
            {
                key: "code",
                label: "Code",
                sortable: true,
                icon: Hash,
                headerClassName: "hidden w-[12%] md:table-cell",
                className: "hidden md:table-cell",
                cell: (s) => (
                    <span className="rounded bg-muted px-2 py-1 font-mono text-xs">
                        {s.code}
                    </span>
                ),
            },
            {
                key: "type",
                label: "Type",
                sortable: false,
                icon: Star,
                headerClassName: "hidden w-[14%] md:table-cell",
                className: "hidden md:table-cell",
                cell: (s) => (
                    <span className="rounded bg-muted px-2 py-1 font-mono text-xs">
                        {s.type}
                    </span>
                ),
            },
            {
                key: "grade_scales_count",
                label: "Scales",
                sortable: false,
                icon: Layers,
                headerClassName: "hidden w-[10%] lg:table-cell",
                className: "hidden lg:table-cell",
                cell: (s) => (
                    <span className="text-sm text-muted-foreground">
                        {s.grade_scales_count ?? 0}
                    </span>
                ),
            },
            {
                key: "subjects_count",
                label: "Subjects",
                sortable: false,
                icon: BookOpen,
                headerClassName: "hidden w-[10%] lg:table-cell",
                className: "hidden lg:table-cell",
                cell: (s) => (
                    <span className="text-sm text-muted-foreground">
                        {s.subjects_count ?? 0}
                    </span>
                ),
            },
            {
                key: "is_active",
                label: "Status",
                sortable: false,
                icon: Power,
                headerClassName: "w-[10%]",
                cell: (s) => <StatusBadge active={s.is_active} />,
            },
        ],
        [],
    );

    return (
        <>
            <Head title="Grading Systems" />

            <div className="mx-auto w-full max-w-7xl space-y-5 p-4 md:p-6">
                <PageHeader
                    title="Grading Systems"
                    icon={
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground ring-1 ring-primary/20">
                            <ClipboardCheck className="h-6 w-6" />
                        </div>
                    }
                    meta={
                        <p className="text-sm text-muted-foreground">
                            Define grading systems and manage their grade scales
                            from each system's detail page.
                        </p>
                    }
                    actions={
                        can.create && (
                            <Button onClick={openCreate}>
                                <Plus className="mr-2 h-4 w-4" />
                                Add Grading System
                            </Button>
                        )
                    }
                />

                <DataTable<GradingSystem, GradingSystemFiltersFull>
                    paginator={gradingSystems}
                    filters={filters}
                    columns={columns}
                    routeAction={gradingSystemsIndex}
                    rowKey={(s) => s.id}
                    searchPlaceholder="Search by name or code…"
                    emptyIcon={ClipboardCheck}
                    emptyTitle="No grading systems found"
                    emptyDescription={
                        filters.search || filters.status || filters.type
                            ? "Try adjusting your filters."
                            : "Get started by adding your first grading system."
                    }
                    emptyAction={
                        can.create && (
                            <Button size="sm" onClick={openCreate}>
                                <Plus className="mr-2 h-4 w-4" />
                                Add Grading System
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
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8"
                                    asChild
                                    aria-label={`View ${s.name}`}
                                >
                                    <Link href={gradingSystemsShow(s.id)}>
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

            <GradingSystemFormModal
                open={modalOpen}
                onOpenChange={setModalOpen}
                gradingSystem={editing}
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
                        <AlertDialogTitle>
                            Remove grading system?
                        </AlertDialogTitle>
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

GradingSystemIndex.layout = {
    breadcrumbs: [{ title: "Grading Systems", href: "/grading-systems" }],
};
