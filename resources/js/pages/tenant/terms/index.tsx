// resources/js/pages/tenant/terms/index.tsx
import { Head, router, usePage } from "@inertiajs/react";
import { useEffect, useMemo, useState } from "react";
import {
    CalendarRange,
    ClipboardList,
    Layers,
    Loader2,
    Pencil,
    Plus,
    Power,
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

import { index as termsIndex, destroy as termsDestroy } from "@/routes/terms";

import type { Term, PaginatedData } from "@/types";
import TermFormModal from "@/components/modals/term-form-modal";

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

interface TermFiltersFull extends DataTableFilters {
    academic_year_id: string;
}

interface Option {
    value: number;
    label: string;
}

interface Props {
    terms: PaginatedData<Term>;
    filters: TermFiltersFull;
    academicYears: Option[];
    can: {
        create: boolean;
        update: boolean;
        delete: boolean;
    };
}

/* ------------------------------------------------------------------ */
/* Presentational helpers                                              */
/* ------------------------------------------------------------------ */

function StatusBadge({ label, color }: { label: string; color: string }) {
    const map: Record<string, string> = {
        green: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20 dark:text-emerald-400",
        blue: "bg-sky-500/10 text-sky-600 border-sky-500/20 dark:text-sky-400",
        gray: "bg-muted text-muted-foreground border-border",
        red: "bg-destructive/10 text-destructive border-destructive/20",
    };
    return (
        <Badge
            variant="outline"
            className={cn("font-medium", map[color] ?? map.gray)}
        >
            {label}
        </Badge>
    );
}

function formatDate(value: string | null): string {
    if (!value) return "—";
    return new Date(value).toLocaleDateString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
    });
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export default function TermIndex({
    terms,
    filters,
    academicYears,
    can,
}: Props) {
    const { flash } = usePage<{
        flash?: { success?: string; error?: string };
    }>().props;

    const [deleteTarget, setDeleteTarget] = useState<Term | null>(null);
    const [deleting, setDeleting] = useState(false);
    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState<Term | null>(null);

    useEffect(() => {
        if (flash?.success) toast.success(flash.success);
        if (flash?.error) toast.error(flash.error);
    }, [flash?.success, flash?.error]);

    const openCreate = () => {
        setEditing(null);
        setModalOpen(true);
    };
    const openEdit = (t: Term) => {
        setEditing(t);
        setModalOpen(true);
    };

    const confirmDelete = () => {
        if (!deleteTarget || deleting) return;
        const target = deleteTarget;
        setDeleting(true);
        router.delete(termsDestroy(target.id).url, {
            preserveScroll: true,
            onSuccess: () => setDeleteTarget(null),
            onError: () => toast.error("Failed to remove term."),
            onFinish: () => setDeleting(false),
        });
    };

    const columns: Column<Term>[] = useMemo(
        () => [
            {
                key: "name",
                label: "Term",
                sortable: true,
                icon: Layers,
                headerClassName: "w-[30%]",
                cell: (t) => (
                    <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 font-semibold text-primary">
                            <Layers className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                            <div className="flex items-center gap-2 truncate font-medium text-foreground">
                                <span className="truncate">{t.name}</span>
                                {t.deleted_at && (
                                    <Badge
                                        variant="outline"
                                        className="border-destructive/20 bg-destructive/10 text-[10px] uppercase text-destructive"
                                    >
                                        Deleted
                                    </Badge>
                                )}
                            </div>
                            {t.academic_year && (
                                <div className="truncate text-xs text-muted-foreground">
                                    {t.academic_year.name}
                                </div>
                            )}
                        </div>
                    </div>
                ),
            },
            {
                key: "start_date",
                label: "Start",
                sortable: true,
                icon: CalendarRange,
                headerClassName: "hidden w-[16%] md:table-cell",
                className: "hidden md:table-cell",
                cell: (t) => (
                    <span className="text-sm text-muted-foreground">
                        {formatDate(t.start_date)}
                    </span>
                ),
            },
            {
                key: "end_date",
                label: "End",
                sortable: true,
                icon: CalendarRange,
                headerClassName: "hidden w-[16%] md:table-cell",
                className: "hidden md:table-cell",
                cell: (t) => (
                    <span className="text-sm text-muted-foreground">
                        {formatDate(t.end_date)}
                    </span>
                ),
            },
            {
                key: "exams_count",
                label: "Exams",
                sortable: false,
                icon: ClipboardList,
                headerClassName: "hidden w-[10%] lg:table-cell",
                className: "hidden lg:table-cell",
                cell: (t) => (
                    <span className="text-sm text-muted-foreground">
                        {t.exams_count ?? 0}
                    </span>
                ),
            },
            {
                key: "status",
                label: "Status",
                sortable: false,
                icon: Power,
                headerClassName: "w-[14%]",
                cell: (t) => (
                    <StatusBadge
                        label={t.status_label}
                        color={t.status_color}
                    />
                ),
            },
        ],
        [],
    );

    return (
        <>
            <Head title="Terms" />

            <div className="mx-auto w-full max-w-7xl space-y-5 p-4 md:p-6">
                <PageHeader
                    title="Terms"
                    icon={
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground ring-1 ring-primary/20">
                            <Layers className="h-6 w-6" />
                        </div>
                    }
                    meta={
                        <p className="text-sm text-muted-foreground">
                            Manage terms that belong to an academic year.
                        </p>
                    }
                    actions={
                        can.create && (
                            <Button onClick={openCreate}>
                                <Plus className="mr-2 h-4 w-4" />
                                Add Term
                            </Button>
                        )
                    }
                />

                <DataTable<Term, TermFiltersFull>
                    paginator={terms}
                    filters={filters}
                    columns={columns}
                    /* ✅ Wayfinder function — matches staff/index.tsx */
                    routeAction={termsIndex}
                    rowKey={(t) => t.id}
                    searchPlaceholder="Search by name…"
                    emptyIcon={Layers}
                    emptyTitle="No terms found"
                    emptyDescription={
                        filters.search || filters.academic_year_id
                            ? "Try adjusting your filters."
                            : "Get started by adding your first term."
                    }
                    emptyAction={
                        can.create && (
                            <Button size="sm" onClick={openCreate}>
                                <Plus className="mr-2 h-4 w-4" />
                                Add Term
                            </Button>
                        )
                    }
                    actions={(t) => {
                        const isTrashed = !!t.deleted_at;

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
                                        onClick={() => openEdit(t)}
                                        aria-label={`Edit ${t.name}`}
                                    >
                                        <Pencil className="h-4 w-4" />
                                    </Button>
                                )}
                                {can.delete && (
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-8 w-8 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                                        onClick={() => setDeleteTarget(t)}
                                        aria-label={`Delete ${t.name}`}
                                    >
                                        <Trash2 className="h-4 w-4" />
                                    </Button>
                                )}
                            </>
                        );
                    }}
                />
            </div>

            <TermFormModal
                open={modalOpen}
                onOpenChange={setModalOpen}
                term={editing}
                academicYears={academicYears}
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
                        <AlertDialogTitle>Remove term?</AlertDialogTitle>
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

TermIndex.layout = {
    breadcrumbs: [{ title: "Terms", href: "/terms" }],
};
