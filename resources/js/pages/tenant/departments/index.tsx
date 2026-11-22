// resources/js/pages/tenant/departments/index.tsx
import { Head, router, usePage } from "@inertiajs/react";
import { useEffect, useMemo, useState } from "react";
import {
    Building2,
    CalendarCheck,
    Hash,
    Loader2,
    Pencil,
    Plus,
    Power,
    Trash2,
    UserCog,
    Users,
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
    index as departmentsIndex,
    destroy as departmentsDestroy,
} from "@/routes/departments";

import type { Department, PaginatedData } from "@/types";
import DepartmentFormModal from "@/components/modals/department-form-modal";

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

interface DepartmentFiltersFull extends DataTableFilters {
    status: "" | "1" | "0";
}

interface Props {
    departments: PaginatedData<Department>;
    filters: DepartmentFiltersFull;
    can: {
        create: boolean;
        update: boolean;
        delete: boolean;
    };
}

/* ------------------------------------------------------------------ */
/* Presentational helpers                                              */
/* ------------------------------------------------------------------ */

function DeptAvatar({ code }: { code: string }) {
    const initial = code.trim().charAt(0).toUpperCase() || "?";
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

export default function DepartmentIndex({ departments, filters, can }: Props) {
    const { flash } = usePage<{
        flash?: { success?: string; error?: string };
    }>().props;

    const [deleteTarget, setDeleteTarget] = useState<Department | null>(null);
    const [deleting, setDeleting] = useState(false);

    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState<Department | null>(null);

    useEffect(() => {
        if (flash?.success) toast.success(flash.success);
        if (flash?.error) toast.error(flash.error);
    }, [flash?.success, flash?.error]);

    const openCreate = () => {
        setEditing(null);
        setModalOpen(true);
    };

    const openEdit = (department: Department) => {
        setEditing(department);
        setModalOpen(true);
    };

    const confirmDelete = () => {
        if (!deleteTarget || deleting) return;
        const target = deleteTarget;
        setDeleting(true);

        router.delete(departmentsDestroy(target.id).url, {
            preserveScroll: true,
            onSuccess: () => setDeleteTarget(null),
            onError: () => toast.error("Failed to remove department."),
            onFinish: () => setDeleting(false),
        });
    };

    const columns: Column<Department>[] = useMemo(
        () => [
            {
                key: "name",
                label: "Department",
                sortable: true,
                icon: Building2,
                headerClassName: "w-[44%]",
                cell: (d) => (
                    <div className="flex min-w-0 items-center gap-3">
                        <DeptAvatar code={d.code} />
                        <div className="min-w-0">
                            <div className="flex items-center gap-2 truncate font-medium text-foreground">
                                <span className="truncate">{d.name}</span>
                                {d.deleted_at && (
                                    <Badge
                                        variant="outline"
                                        className="border-destructive/20 bg-destructive/10 text-[10px] uppercase text-destructive"
                                    >
                                        Deleted
                                    </Badge>
                                )}
                            </div>
                            {d.description && (
                                <div className="truncate text-xs text-muted-foreground">
                                    {d.description}
                                </div>
                            )}
                        </div>
                    </div>
                ),
            },
            {
                key: "code",
                label: "Code",
                sortable: true,
                icon: Hash,
                headerClassName: "hidden w-[12%] md:table-cell",
                className: "hidden md:table-cell",
                cell: (d) => (
                    <span className="rounded bg-muted px-2 py-1 font-mono text-xs">
                        {d.code}
                    </span>
                ),
            },
            {
                key: "head",
                label: "Head",
                sortable: false,
                icon: UserCog,
                headerClassName: "hidden w-[18%] md:table-cell",
                className: "hidden md:table-cell",
                cell: (d) => (
                    <span className="text-sm text-muted-foreground">
                        {d.head?.name ?? "—"}
                    </span>
                ),
            },
            {
                key: "teachers_count",
                label: "Staff",
                sortable: false,
                icon: Users,
                headerClassName: "hidden w-[10%] lg:table-cell",
                className: "hidden lg:table-cell",
                cell: (d) => (
                    <span className="text-sm text-muted-foreground">
                        {d.teachers_count ?? 0}
                    </span>
                ),
            },
            {
                key: "subjects_count",
                label: "Subjects",
                sortable: false,
                icon: CalendarCheck,
                headerClassName: "hidden w-[10%] lg:table-cell",
                className: "hidden lg:table-cell",
                cell: (d) => (
                    <span className="text-sm text-muted-foreground">
                        {d.subjects_count ?? 0}
                    </span>
                ),
            },
            {
                key: "is_active",
                label: "Status",
                sortable: false,
                icon: Power,
                headerClassName: "w-[10%]",
                cell: (d) => <StatusBadge active={d.is_active} />,
            },
        ],
        [],
    );

    return (
        <>
            <Head title="Departments" />

            <div className="mx-auto w-full max-w-7xl space-y-5 p-4 md:p-6">
                <PageHeader
                    title="Departments"
                    icon={
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground ring-1 ring-primary/20">
                            <Building2 className="h-6 w-6" />
                        </div>
                    }
                    meta={
                        <p className="text-sm text-muted-foreground">
                            Organize your academic departments, assign heads,
                            and track staff and subjects.
                        </p>
                    }
                    actions={
                        can.create && (
                            <Button onClick={openCreate}>
                                <Plus className="mr-2 h-4 w-4" />
                                Add Department
                            </Button>
                        )
                    }
                />

                <DataTable<Department, DepartmentFiltersFull>
                    paginator={departments}
                    filters={filters}
                    columns={columns}
                    routeAction={departmentsIndex}
                    rowKey={(d) => d.id}
                    searchPlaceholder="Search by name or code…"
                    emptyIcon={Building2}
                    emptyTitle="No departments found"
                    emptyDescription={
                        filters.search || filters.status
                            ? "Try adjusting your filters."
                            : "Get started by adding your first department."
                    }
                    emptyAction={
                        can.create && (
                            <Button size="sm" onClick={openCreate}>
                                <Plus className="mr-2 h-4 w-4" />
                                Add Department
                            </Button>
                        )
                    }
                    actions={(d) => {
                        const isTrashed = !!d.deleted_at;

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
                                        onClick={() => openEdit(d)}
                                        aria-label={`Edit ${d.name}`}
                                    >
                                        <Pencil className="h-4 w-4" />
                                    </Button>
                                )}
                                {can.delete && (
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-8 w-8 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                                        onClick={() => setDeleteTarget(d)}
                                        aria-label={`Delete ${d.name}`}
                                    >
                                        <Trash2 className="h-4 w-4" />
                                    </Button>
                                )}
                            </>
                        );
                    }}
                />
            </div>

            {/* Create / Edit modal */}
            <DepartmentFormModal
                open={modalOpen}
                onOpenChange={setModalOpen}
                department={editing}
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
                        <AlertDialogTitle>Remove department?</AlertDialogTitle>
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

DepartmentIndex.layout = {
    breadcrumbs: [{ title: "Departments", href: "/departments" }],
};
