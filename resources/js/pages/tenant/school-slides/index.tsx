// resources/js/pages/tenant/school-slides/index.tsx
import { Head, router, usePage } from "@inertiajs/react";
import { useEffect, useMemo, useState } from "react";
import {
    ImageIcon,
    Link as LinkIcon,
    Loader2,
    Pencil,
    Plus,
    Power,
    SortAsc,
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
    index as schoolSlidesIndex,
    destroy as schoolSlidesDestroy,
} from "@/routes/school-slides";

import type { SchoolSlide, PaginatedData } from "@/types";
import SchoolSlideFormModal from "@/components/modals/school-slide-form-modal";

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

interface SchoolSlideFiltersFull extends DataTableFilters {
    status: "" | "1" | "0";
}

interface Props {
    slides: PaginatedData<SchoolSlide>;
    filters: SchoolSlideFiltersFull;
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

export default function SchoolSlideIndex({ slides, filters, can }: Props) {
    const { flash } = usePage<{
        flash?: { success?: string; error?: string };
    }>().props;

    const [deleteTarget, setDeleteTarget] = useState<SchoolSlide | null>(null);
    const [deleting, setDeleting] = useState(false);
    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState<SchoolSlide | null>(null);

    useEffect(() => {
        if (flash?.success) toast.success(flash.success);
        if (flash?.error) toast.error(flash.error);
    }, [flash?.success, flash?.error]);

    const openCreate = () => {
        setEditing(null);
        setModalOpen(true);
    };
    const openEdit = (s: SchoolSlide) => {
        setEditing(s);
        setModalOpen(true);
    };

    const confirmDelete = () => {
        if (!deleteTarget || deleting) return;
        const target = deleteTarget;
        setDeleting(true);
        router.delete(schoolSlidesDestroy(target.id).url, {
            preserveScroll: true,
            onSuccess: () => setDeleteTarget(null),
            onError: () => toast.error("Failed to remove slide."),
            onFinish: () => setDeleting(false),
        });
    };

    const columns: Column<SchoolSlide>[] = useMemo(
        () => [
            {
                key: "title",
                label: "Slide",
                sortable: true,
                icon: ImageIcon,
                headerClassName: "w-[46%]",
                cell: (s) => (
                    <div className="flex min-w-0 items-center gap-3">
                        {s.image_url ? (
                            <img
                                src={s.image_url}
                                alt={s.title}
                                className="h-12 w-16 shrink-0 rounded-md object-cover ring-1 ring-border"
                            />
                        ) : (
                            <div className="flex h-12 w-16 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
                                <ImageIcon className="h-4 w-4" />
                            </div>
                        )}
                        <div className="min-w-0">
                            <div className="flex items-center gap-2 truncate font-medium text-foreground">
                                <span className="truncate">{s.title}</span>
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
                    </div>
                ),
            },
            {
                key: "link_url",
                label: "Link",
                sortable: false,
                icon: LinkIcon,
                headerClassName: "hidden w-[22%] md:table-cell",
                className: "hidden md:table-cell",
                cell: (s) =>
                    s.link_url ? (
                        <a
                            href={s.link_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="truncate text-sm text-primary underline-offset-4 hover:underline"
                        >
                            {s.link_text || s.link_url}
                        </a>
                    ) : (
                        <span className="text-sm text-muted-foreground">—</span>
                    ),
            },
            {
                key: "display_order",
                label: "Order",
                sortable: true,
                icon: SortAsc,
                headerClassName: "hidden w-[10%] lg:table-cell",
                className: "hidden lg:table-cell",
                cell: (s) => (
                    <span className="rounded bg-muted px-2 py-1 font-mono text-xs">
                        {s.display_order ?? 0}
                    </span>
                ),
            },
            {
                key: "is_active",
                label: "Status",
                sortable: false,
                icon: Power,
                headerClassName: "w-[12%]",
                cell: (s) => <StatusBadge active={s.is_active} />,
            },
        ],
        [],
    );

    return (
        <>
            <Head title="School Slides" />

            <div className="mx-auto w-full max-w-7xl space-y-5 p-4 md:p-6">
                <PageHeader
                    title="School Slides"
                    icon={
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground ring-1 ring-primary/20">
                            <ImageIcon className="h-6 w-6" />
                        </div>
                    }
                    meta={
                        <p className="text-sm text-muted-foreground">
                            Manage the promotional slides shown on the school
                            landing page.
                        </p>
                    }
                    actions={
                        can.create && (
                            <Button onClick={openCreate}>
                                <Plus className="mr-2 h-4 w-4" />
                                Add Slide
                            </Button>
                        )
                    }
                />

                <DataTable<SchoolSlide, SchoolSlideFiltersFull>
                    paginator={slides}
                    filters={filters}
                    columns={columns}
                    routeAction={schoolSlidesIndex}
                    rowKey={(s) => s.id}
                    searchPlaceholder="Search by title…"
                    emptyIcon={ImageIcon}
                    emptyTitle="No slides found"
                    emptyDescription={
                        filters.search || filters.status
                            ? "Try adjusting your filters."
                            : "Get started by adding your first slide."
                    }
                    emptyAction={
                        can.create && (
                            <Button size="sm" onClick={openCreate}>
                                <Plus className="mr-2 h-4 w-4" />
                                Add Slide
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
                                        aria-label={`Edit ${s.title}`}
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
                                        aria-label={`Delete ${s.title}`}
                                    >
                                        <Trash2 className="h-4 w-4" />
                                    </Button>
                                )}
                            </>
                        );
                    }}
                />
            </div>

            <SchoolSlideFormModal
                open={modalOpen}
                onOpenChange={setModalOpen}
                slide={editing}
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
                        <AlertDialogTitle>Remove slide?</AlertDialogTitle>
                        <AlertDialogDescription>
                            This will remove{" "}
                            <strong>{deleteTarget?.title}</strong>. It will be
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

SchoolSlideIndex.layout = {
    breadcrumbs: [{ title: "School Slides", href: "/school-slides" }],
};
