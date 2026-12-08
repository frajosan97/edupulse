// resources/js/pages/modules/index.tsx
import { Head, Link, router, usePage } from "@inertiajs/react";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
    BookOpen,
    Eye,
    GraduationCap,
    Layers,
    Loader2,
    Pencil,
    Plus,
    Sparkles,
    Star,
    Trash2,
    Users,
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
import { cn, formatCurrency, formatNumber } from "@/lib/utils";

// Wayfinder-generated route helpers
import {
    index as modulesIndex,
    create as modulesCreate,
    show as modulesShow,
    edit as modulesEdit,
    destroy as modulesDestroy,
} from "@/routes/modules";

import type { PaginatedData, Module } from "@/types";

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

interface ModuleFiltersFull extends DataTableFilters {
    status: "" | "active" | "inactive";
    featured: boolean;
}

interface Props {
    modules: PaginatedData<Module>;
    filters?: Partial<ModuleFiltersFull>;
}

/**
 * Defaults mirror the backend (`Module::DEFAULT_SORT_DIRECTION = 'asc'`)
 * so the first render matches what the server would produce with no query.
 */
const DEFAULT_FILTERS = {
    search: "",
    status: "",
    featured: false,
    sort: "",
    dir: "asc",
    per_page: 10,
} as const satisfies ModuleFiltersFull;

/* ------------------------------------------------------------------ */
/* Module icon                                                         */
/* ------------------------------------------------------------------ */

function ModuleIcon({ icon }: { icon: string | null }) {
    if (!icon) {
        return (
            <div
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground"
                aria-hidden="true"
            >
                <Layers className="h-4 w-4" />
            </div>
        );
    }

    const biClass = icon.startsWith("bi-") ? icon : `bi-${icon}`;

    return (
        <div
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-muted text-foreground"
            aria-hidden="true"
        >
            <i className={`bi ${biClass} text-base leading-none`} />
        </div>
    );
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export default function ModuleIndex({ modules, filters }: Props) {
    const { flash } = usePage<{
        flash?: { success?: string | null; error?: string | null } | null;
    }>().props;

    const resolvedFilters: ModuleFiltersFull = useMemo(() => {
        const status =
            filters?.status === "active" || filters?.status === "inactive"
                ? filters.status
                : DEFAULT_FILTERS.status;

        const dir =
            filters?.dir === "asc" || filters?.dir === "desc"
                ? filters.dir
                : DEFAULT_FILTERS.dir;

        return {
            search: filters?.search ?? DEFAULT_FILTERS.search,
            status,
            featured: Boolean(filters?.featured ?? DEFAULT_FILTERS.featured),
            sort: filters?.sort ?? DEFAULT_FILTERS.sort,
            dir,
            per_page: filters?.per_page ?? DEFAULT_FILTERS.per_page,
        };
    }, [filters]);

    const [deleteTarget, setDeleteTarget] = useState<Module | null>(null);
    const [deleting, setDeleting] = useState(false);

    useEffect(() => {
        if (flash?.success) toast.success(flash.success);
        if (flash?.error) toast.error(flash.error);
    }, [flash?.success, flash?.error]);

    const confirmDelete = useCallback(() => {
        if (!deleteTarget || deleting) return;

        const target = deleteTarget;
        setDeleting(true);

        router.delete(modulesDestroy(target.id).url, {
            preserveScroll: true,
            onSuccess: () => setDeleteTarget(null),
            onError: () => {
                toast.error("Failed to delete module.");
                setDeleteTarget(null);
            },
            onFinish: () => setDeleting(false),
        });
    }, [deleteTarget, deleting]);

    const toggleFeatured = useCallback(() => {
        const params: Record<string, string | number | boolean> = {
            featured: !resolvedFilters.featured,
            per_page: resolvedFilters.per_page ?? DEFAULT_FILTERS.per_page,
        };

        if (resolvedFilters.search) params.search = resolvedFilters.search;
        if (resolvedFilters.status) params.status = resolvedFilters.status;
        if (resolvedFilters.sort) params.sort = resolvedFilters.sort;
        // Only forward a real direction; never send dir="".
        if (resolvedFilters.dir === "asc" || resolvedFilters.dir === "desc") {
            params.dir = resolvedFilters.dir;
        }

        router.get(modulesIndex({ query: params }).url, undefined, {
            preserveScroll: true,
            preserveState: true,
            replace: true,
        });
    }, [resolvedFilters]);

    /**
     * DataTable expects `routeAction.url(params?) => string`, while the
     * Wayfinder helper is `modulesIndex({ query }) => { url }`. Wrap once.
     */
    const routeAction: RouteAction = useMemo(
        () => ({
            url: (params) =>
                modulesIndex({
                    query: (params ?? {}) as Record<
                        string,
                        string | number | boolean
                    >,
                }).url,
        }),
        [],
    );

    const columns: DataTableColumn<Module>[] = useMemo(
        () => [
            {
                key: "name",
                label: "Module",
                sortable: true,
                icon: Layers,
                headerClassName: "w-[30%]",
                cell: (m) => (
                    <div className="flex min-w-0 items-center gap-3">
                        <ModuleIcon icon={m.icon} />
                        <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                                <span className="truncate font-medium text-foreground">
                                    {m.name}
                                </span>
                                {m.featured && (
                                    <Star
                                        className="h-3 w-3 shrink-0 fill-primary text-primary"
                                        aria-label="Featured"
                                    />
                                )}
                            </div>
                            {m.description && (
                                <div className="max-w-xs truncate text-xs text-muted-foreground">
                                    {m.description}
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
                icon: BookOpen,
                headerClassName: "hidden w-[13%] sm:table-cell",
                className: "hidden sm:table-cell",
                cell: (m) => (
                    <code className="inline-block max-w-full truncate rounded-md bg-muted px-2 py-1 font-mono text-[11px] font-medium text-foreground">
                        {m.code}
                    </code>
                ),
            },
            {
                key: "base_price",
                label: "Price",
                sortable: true,
                icon: Sparkles,
                headerClassName: "w-[16%]",
                cell: (m) => (
                    <div>
                        <div className="font-medium text-foreground">
                            {formatCurrency(m.base_price)}
                        </div>
                        <div className="truncate text-xs text-muted-foreground">
                            +{formatCurrency(m.per_student_price)}/student
                        </div>
                    </div>
                ),
            },
            {
                key: "included_students",
                label: "Students",
                sortable: true,
                icon: Users,
                headerClassName: "hidden w-[12%] md:table-cell",
                className: "hidden md:table-cell",
                cell: (m) => (
                    <span className="font-medium text-foreground">
                        {formatNumber(m.included_students)}
                    </span>
                ),
            },
            {
                key: "is_active",
                label: "Status",
                sortable: true,
                icon: GraduationCap,
                headerClassName: "w-[14%]",
                cell: (m) => (
                    <Badge
                        variant={m.is_active ? "default" : "secondary"}
                        className="gap-1.5 font-medium"
                    >
                        <span
                            className={cn(
                                "h-1.5 w-1.5 rounded-full",
                                m.is_active
                                    ? "bg-primary-foreground"
                                    : "bg-muted-foreground",
                            )}
                        />
                        {m.is_active ? "Active" : "Inactive"}
                    </Badge>
                ),
            },
        ],
        [],
    );

    return (
        <>
            <Head title="Modules" />

            <div className="mx-auto w-full max-w-7xl space-y-5 p-4 md:p-6">
                <PageHeader
                    title="Modules"
                    icon={
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground ring-1 ring-primary/20">
                            <Layers className="h-6 w-6" />
                        </div>
                    }
                    meta={
                        <p className="text-sm text-muted-foreground">
                            Manage the modules available to your tenants.
                        </p>
                    }
                    actions={
                        <Button asChild>
                            <Link href={modulesCreate().url}>
                                <Plus className="mr-2 h-4 w-4" />
                                Create Module
                            </Link>
                        </Button>
                    }
                />

                <DataTable<Module, ModuleFiltersFull>
                    paginator={modules}
                    filters={resolvedFilters}
                    columns={columns}
                    routeAction={routeAction}
                    rowKey={(m) => m.id}
                    searchPlaceholder="Search by name or code…"
                    emptyIcon={Layers}
                    emptyTitle="No modules found"
                    emptyDescription={
                        resolvedFilters.search ||
                        resolvedFilters.status ||
                        resolvedFilters.featured
                            ? "Try adjusting your filters."
                            : "Get started by creating your first module."
                    }
                    emptyAction={
                        <Button asChild size="sm">
                            <Link href={modulesCreate().url}>
                                <Plus className="mr-2 h-4 w-4" />
                                Create Module
                            </Link>
                        </Button>
                    }
                    toolbar={
                        <Button
                            variant={
                                resolvedFilters.featured ? "default" : "outline"
                            }
                            size="sm"
                            onClick={toggleFeatured}
                            className="h-9"
                            aria-pressed={resolvedFilters.featured}
                        >
                            <Star
                                className={cn(
                                    "mr-1.5 h-3.5 w-3.5",
                                    resolvedFilters.featured && "fill-current",
                                )}
                            />
                            Featured
                        </Button>
                    }
                    actions={(m) => (
                        <>
                            <Button
                                asChild
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8"
                            >
                                <Link
                                    href={modulesShow(m.id).url}
                                    aria-label={`View ${m.name}`}
                                >
                                    <Eye className="h-4 w-4" />
                                </Link>
                            </Button>
                            <Button
                                asChild
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8"
                            >
                                <Link
                                    href={modulesEdit(m.id).url}
                                    aria-label={`Edit ${m.name}`}
                                >
                                    <Pencil className="h-4 w-4" />
                                </Link>
                            </Button>
                            <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                                onClick={() => setDeleteTarget(m)}
                                disabled={deleting}
                                aria-label={`Delete ${m.name}`}
                            >
                                <Trash2 className="h-4 w-4" />
                            </Button>
                        </>
                    )}
                />
            </div>

            <AlertDialog
                open={!!deleteTarget}
                onOpenChange={(open) => {
                    if (!open && !deleting) setDeleteTarget(null);
                }}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Delete module?</AlertDialogTitle>
                        <AlertDialogDescription>
                            This will remove{" "}
                            <strong>{deleteTarget?.name}</strong> from the
                            platform. Existing tenant subscriptions are
                            unaffected, but the module will no longer be
                            assignable.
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
                                    Deleting…
                                </>
                            ) : (
                                "Delete"
                            )}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
}

ModuleIndex.layout = {
    breadcrumbs: [{ title: "Modules", href: "/modules" }],
};
