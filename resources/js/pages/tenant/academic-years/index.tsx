// resources/js/pages/tenant/academic-years/index.tsx
import { Head, router, usePage } from "@inertiajs/react";
import { useEffect, useMemo, useState } from "react";
import {
    CalendarDays,
    CalendarRange,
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

import {
    index as academicYearsIndex,
    destroy as academicYearsDestroy,
} from "@/routes/academic-years";

import type { AcademicYear, PaginatedData } from "@/types";
import AcademicYearFormModal from "@/components/modals/academic-year-form-modal";

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

interface AcademicYearFiltersFull extends DataTableFilters {
    status: "" | "1" | "0";
}

interface Props {
    academicYears: PaginatedData<AcademicYear>;
    filters: AcademicYearFiltersFull;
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

export default function AcademicYearIndex({
    academicYears,
    filters,
    can,
}: Props) {
    const { flash } = usePage<{
        flash?: { success?: string; error?: string };
    }>().props;

    const [deleteTarget, setDeleteTarget] = useState<AcademicYear | null>(null);
    const [deleting, setDeleting] = useState(false);
    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState<AcademicYear | null>(null);

    useEffect(() => {
        if (flash?.success) toast.success(flash.success);
        if (flash?.error) toast.error(flash.error);
    }, [flash?.success, flash?.error]);

    const openCreate = () => {
        setEditing(null);
        setModalOpen(true);
    };
    const openEdit = (y: AcademicYear) => {
        setEditing(y);
        setModalOpen(true);
    };

    const confirmDelete = () => {
        if (!deleteTarget || deleting) return;
        const target = deleteTarget;
        setDeleting(true);
        router.delete(academicYearsDestroy(target.id).url, {
            preserveScroll: true,
            onSuccess: () => setDeleteTarget(null),
            onError: () => toast.error("Failed to remove academic year."),
            onFinish: () => setDeleting(false),
        });
    };

    const columns: Column<AcademicYear>[] = useMemo(
        () => [
            {
                key: "name",
                label: "Academic Year",
                sortable: true,
                icon: CalendarDays,
                headerClassName: "w-[36%]",
                cell: (y) => (
                    <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 font-semibold text-primary">
                            <CalendarDays className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                            <div className="flex items-center gap-2 truncate font-medium text-foreground">
                                <span className="truncate">{y.name}</span>
                                {y.deleted_at && (
                                    <Badge
                                        variant="outline"
                                        className="border-destructive/20 bg-destructive/10 text-[10px] uppercase text-destructive"
                                    >
                                        Deleted
                                    </Badge>
                                )}
                            </div>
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
                cell: (y) => (
                    <span className="text-sm text-muted-foreground">
                        {formatDate(y.start_date)}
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
                cell: (y) => (
                    <span className="text-sm text-muted-foreground">
                        {formatDate(y.end_date)}
                    </span>
                ),
            },
            {
                key: "terms_count",
                label: "Terms",
                sortable: false,
                icon: Layers,
                headerClassName: "hidden w-[10%] lg:table-cell",
                className: "hidden lg:table-cell",
                cell: (y) => (
                    <span className="text-sm text-muted-foreground">
                        {y.terms_count ?? 0}
                    </span>
                ),
            },
            {
                key: "status",
                label: "Status",
                sortable: false,
                icon: Power,
                headerClassName: "w-[14%]",
                cell: (y) => (
                    <StatusBadge
                        label={y.status_label}
                        color={y.status_color}
                    />
                ),
            },
        ],
        [],
    );

    return (
        <>
            <Head title="Academic Years" />

            <div className="mx-auto w-full max-w-7xl space-y-5 p-4 md:p-6">
                <PageHeader
                    title="Academic Years"
                    icon={
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground ring-1 ring-primary/20">
                            <CalendarDays className="h-6 w-6" />
                        </div>
                    }
                    meta={
                        <p className="text-sm text-muted-foreground">
                            Manage academic years and the terms contained within
                            them.
                        </p>
                    }
                    actions={
                        can.create && (
                            <Button onClick={openCreate}>
                                <Plus className="mr-2 h-4 w-4" />
                                Add Academic Year
                            </Button>
                        )
                    }
                />

                <DataTable<AcademicYear, AcademicYearFiltersFull>
                    paginator={academicYears}
                    filters={filters}
                    columns={columns}
                    /* ✅ Wayfinder function — matches staff/index.tsx */
                    routeAction={academicYearsIndex}
                    rowKey={(y) => y.id}
                    searchPlaceholder="Search by name…"
                    emptyIcon={CalendarDays}
                    emptyTitle="No academic years found"
                    emptyDescription={
                        filters.search || filters.status
                            ? "Try adjusting your filters."
                            : "Get started by adding your first academic year."
                    }
                    emptyAction={
                        can.create && (
                            <Button size="sm" onClick={openCreate}>
                                <Plus className="mr-2 h-4 w-4" />
                                Add Academic Year
                            </Button>
                        )
                    }
                    actions={(y) => {
                        const isTrashed = !!y.deleted_at;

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
                                        onClick={() => openEdit(y)}
                                        aria-label={`Edit ${y.name}`}
                                    >
                                        <Pencil className="h-4 w-4" />
                                    </Button>
                                )}
                                {can.delete && (
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-8 w-8 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                                        onClick={() => setDeleteTarget(y)}
                                        aria-label={`Delete ${y.name}`}
                                    >
                                        <Trash2 className="h-4 w-4" />
                                    </Button>
                                )}
                            </>
                        );
                    }}
                />
            </div>

            <AcademicYearFormModal
                open={modalOpen}
                onOpenChange={setModalOpen}
                academicYear={editing}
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
                            Remove academic year?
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

AcademicYearIndex.layout = {
    breadcrumbs: [{ title: "Academic Years", href: "/academic-years" }],
};
