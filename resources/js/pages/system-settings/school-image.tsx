// resources/js/pages/school-image/index.tsx
import { Head, router, usePage } from "@inertiajs/react";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
    AlignLeft,
    FileImage,
    Image as ImageIcon,
    Images,
    Loader2,
    Pencil,
    Plus,
    Ruler,
    Tags,
    Trash2,
} from "lucide-react";
import { toast } from "sonner";

import { DataTable } from "@/components/data-table";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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

import type {
    DataTableColumn,
    DataTableFilters,
    RouteAction,
} from "@/types/data-table";
import type {
    ImageType,
    SchoolImage,
    SchoolImageFilters,
    SchoolImageIndexProps,
} from "@/types/school-image";
import { CONTACT_TYPE_OPTIONS as IMAGE_TYPE_OPTIONS } from "@/types/school-image";

import {
    index as schoolImageIndex,
    destroy as destroySchoolImage,
} from "@/routes/school-images";
import { SchoolImageDialog } from "@/components/modals/tenant/settings/school-image-dialog";

type SchoolImageTableFilters = SchoolImageFilters & DataTableFilters;

/** Sentinel for shadcn Select's "empty" option. */
const NONE = "__none__";

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

const typeLabel = (type: ImageType) =>
    IMAGE_TYPE_OPTIONS.find((o) => o.value === type)?.label ?? type;

const formatBytes = (bytes: number | null): string => {
    if (!bytes || bytes <= 0) return "—";
    const units = ["B", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return `${(bytes / Math.pow(1024, i)).toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
};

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
/* Page                                                                       */
/* -------------------------------------------------------------------------- */

export default function SchoolImageIndex({
    images,
    filters,
    nextOrder,
}: SchoolImageIndexProps) {
    const { flash } = usePage<{
        flash?: {
            success?: string | null;
            error?: string | null;
        } | null;
    }>().props;

    const [dialogOpen, setDialogOpen] = useState(false);
    const [editing, setEditing] = useState<SchoolImage | null>(null);

    const [deleteTarget, setDeleteTarget] = useState<SchoolImage | null>(null);
    const [deleting, setDeleting] = useState(false);

    /* ---------------------------------------------------------------------- */
    /* Flash messages                                                         */
    /* ---------------------------------------------------------------------- */

    useEffect(() => {
        if (flash?.success) toast.success(flash.success);
        if (flash?.error) toast.error(flash.error);
    }, [flash?.success, flash?.error]);

    /* ---------------------------------------------------------------------- */
    /* Create / Edit                                                          */
    /* ---------------------------------------------------------------------- */

    const openCreate = () => {
        setEditing(null);
        setDialogOpen(true);
    };

    const openEdit = (image: SchoolImage) => {
        setEditing(image);
        setDialogOpen(true);
    };

    /* ---------------------------------------------------------------------- */
    /* Delete                                                                 */
    /* ---------------------------------------------------------------------- */

    const confirmDelete = useCallback(() => {
        if (!deleteTarget || deleting) return;

        router.delete(destroySchoolImage(deleteTarget.id).url, {
            preserveScroll: true,
            onSuccess: () => setDeleteTarget(null),
            onError: () => toast.error("Failed to delete image."),
            onFinish: () => setDeleting(false),
            onStart: () => setDeleting(true),
        });
    }, [deleteTarget, deleting]);

    /* ---------------------------------------------------------------------- */
    /* DataTable route & filters                                              */
    /* ---------------------------------------------------------------------- */

    const routeAction: RouteAction = useMemo(
        () => ({
            url: (params) =>
                schoolImageIndex({
                    query: (params ?? {}) as Record<
                        string,
                        string | number | boolean
                    >,
                }).url,
        }),
        [],
    );

    const resolvedFilters = useMemo<SchoolImageTableFilters>(
        () => ({
            ...(filters ?? {}),
            sort: filters?.sort ?? "",
            dir: filters?.dir ?? "asc",
        }),
        [filters],
    );

    const applyFilter = useCallback(
        (patch: Partial<SchoolImageTableFilters>) => {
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
                key="image_type"
                value={resolvedFilters.image_type || NONE}
                onValueChange={(value) =>
                    applyFilter({
                        image_type: value === NONE ? "" : (value as ImageType),
                    })
                }
            >
                <SelectTrigger
                    aria-label="Filter by image type"
                    className="h-9 w-[160px] border-border bg-background text-sm"
                >
                    <SelectValue placeholder="All types" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value={NONE}>All types</SelectItem>
                    {IMAGE_TYPE_OPTIONS.map((opt) => (
                        <SelectItem key={opt.value} value={opt.value}>
                            {opt.label}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>,

            <Select
                key="is_active"
                value={
                    resolvedFilters.is_active === "" ||
                    resolvedFilters.is_active === undefined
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
                key="is_public"
                value={
                    resolvedFilters.is_public === "" ||
                    resolvedFilters.is_public === undefined
                        ? NONE
                        : resolvedFilters.is_public
                          ? "true"
                          : "false"
                }
                onValueChange={(value) =>
                    applyFilter({
                        is_public:
                            value === NONE
                                ? ""
                                : value === "true"
                                  ? true
                                  : false,
                    })
                }
            >
                <SelectTrigger
                    aria-label="Filter by visibility"
                    className="h-9 w-[145px] border-border bg-background text-sm"
                >
                    <SelectValue placeholder="Any visibility" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value={NONE}>Any visibility</SelectItem>
                    <SelectItem value="true">Public</SelectItem>
                    <SelectItem value="false">Private</SelectItem>
                </SelectContent>
            </Select>,
        ],
        [
            resolvedFilters.image_type,
            resolvedFilters.is_active,
            resolvedFilters.is_public,
            applyFilter,
        ],
    );

    const hasActiveFilters = Boolean(
        resolvedFilters.search ||
        resolvedFilters.image_type ||
        (resolvedFilters.is_active !== "" &&
            resolvedFilters.is_active !== undefined) ||
        (resolvedFilters.is_public !== "" &&
            resolvedFilters.is_public !== undefined),
    );

    /* ---------------------------------------------------------------------- */
    /* Columns                                                                */
    /* ---------------------------------------------------------------------- */

    const columns = useMemo<DataTableColumn<SchoolImage>[]>(
        () => [
            {
                key: "preview",
                label: "Preview",
                sortable: false,
                icon: ImageIcon,
                headerClassName: "w-[80px]",
                cell: (image) => (
                    <div className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-md border bg-muted">
                        {image.url ? (
                            <img
                                src={image.url}
                                alt={image.alt_text ?? ""}
                                className="h-full w-full object-cover"
                                loading="lazy"
                            />
                        ) : (
                            <ImageIcon className="h-5 w-5 text-muted-foreground" />
                        )}
                    </div>
                ),
            },
            {
                key: "image_type",
                label: "Type",
                sortable: false,
                icon: Tags,
                headerClassName: "w-[16%]",
                cell: (image) => (
                    <span className="font-medium">
                        {typeLabel(image.image_type)}
                    </span>
                ),
            },
            {
                key: "alt_text",
                label: "Alt / Caption",
                sortable: false,
                icon: AlignLeft,
                headerClassName: "hidden w-[26%] md:table-cell",
                className: "hidden md:table-cell",
                cell: (image) => (
                    <div className="flex flex-col">
                        <span className="text-sm text-foreground">
                            {image.alt_text || "—"}
                        </span>
                        {image.caption && (
                            <span className="line-clamp-1 text-xs text-muted-foreground">
                                {image.caption}
                            </span>
                        )}
                    </div>
                ),
            },
            {
                key: "dimensions",
                label: "Dimensions",
                sortable: false,
                icon: Ruler,
                headerClassName: "hidden w-[16%] lg:table-cell",
                className: "hidden lg:table-cell",
                cell: (image) => (
                    <div className="flex flex-col text-xs text-muted-foreground">
                        <span>
                            {image.image_width && image.image_height
                                ? `${image.image_width} × ${image.image_height}`
                                : "—"}
                        </span>
                        <span>{formatBytes(image.image_size)}</span>
                    </div>
                ),
            },
            {
                key: "status",
                label: "Status",
                sortable: false,
                icon: FileImage,
                headerClassName: "w-[18%]",
                cell: (image) => (
                    <div className="flex flex-wrap gap-1">
                        {image.is_active ? (
                            <Badge className="border-none bg-[#16a34a] text-white hover:bg-[#16a34a]/90">
                                Active
                            </Badge>
                        ) : (
                            <Badge variant="secondary" className="border-none">
                                Inactive
                            </Badge>
                        )}

                        {image.is_public && (
                            <Badge className="border-none bg-blue-600 text-white hover:bg-blue-600/90">
                                Public
                            </Badge>
                        )}
                    </div>
                ),
            },
        ],
        [],
    );

    /* ---------------------------------------------------------------------- */
    /* Render                                                                 */
    /* ---------------------------------------------------------------------- */

    return (
        <>
            <Head title="School Images" />

            <div className="mx-auto w-full max-w-6xl space-y-5 p-4 md:p-6">
                <PageHeader
                    title="School Images"
                    description="Logos, banners, gallery images and other media used across your school site."
                    actions={
                        <Button onClick={openCreate}>
                            <Plus className="mr-2 h-4 w-4" />
                            Add image
                        </Button>
                    }
                />

                <DataTable<SchoolImage, SchoolImageTableFilters>
                    paginator={images}
                    filters={resolvedFilters}
                    columns={columns}
                    routeAction={routeAction}
                    defaultSort=""
                    defaultDir="asc"
                    rowKey={(image) => image.id}
                    searchPlaceholder="Search by alt text, caption or path…"
                    emptyIcon={Images}
                    emptyTitle="No images yet"
                    emptyDescription={
                        hasActiveFilters
                            ? "No images match your current filters."
                            : "Upload your first image to get started."
                    }
                    emptyAction={
                        !hasActiveFilters ? (
                            <Button size="sm" onClick={openCreate}>
                                <Plus className="mr-2 h-4 w-4" />
                                Add image
                            </Button>
                        ) : undefined
                    }
                    toolbar={toolbarFilters}
                    actions={(image) => (
                        <>
                            <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8"
                                onClick={() => openEdit(image)}
                                aria-label={`Edit ${image.alt_text ?? image.image_path}`}
                            >
                                <Pencil className="h-4 w-4" />
                            </Button>

                            <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                                onClick={() => setDeleteTarget(image)}
                                disabled={deleting}
                                aria-label={`Delete ${image.alt_text ?? image.image_path}`}
                            >
                                <Trash2 className="h-4 w-4" />
                            </Button>
                        </>
                    )}
                />

                <SchoolImageDialog
                    open={dialogOpen}
                    onOpenChange={setDialogOpen}
                    image={editing}
                    nextOrder={nextOrder}
                />

                <AlertDialog
                    open={!!deleteTarget}
                    onOpenChange={(open) => {
                        if (!open && !deleting) setDeleteTarget(null);
                    }}
                >
                    <AlertDialogContent>
                        <AlertDialogHeader>
                            <AlertDialogTitle>Delete image?</AlertDialogTitle>

                            <AlertDialogDescription>
                                This will permanently remove{" "}
                                <strong>
                                    {deleteTarget
                                        ? typeLabel(deleteTarget.image_type)
                                        : ""}
                                    {deleteTarget?.alt_text
                                        ? ` — ${deleteTarget.alt_text}`
                                        : ""}
                                </strong>
                                . The stored file will also be deleted. This
                                action cannot be undone.
                            </AlertDialogDescription>
                        </AlertDialogHeader>

                        <AlertDialogFooter>
                            <AlertDialogCancel disabled={deleting}>
                                Cancel
                            </AlertDialogCancel>

                            <AlertDialogAction
                                onClick={(event) => {
                                    event.preventDefault();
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
            </div>
        </>
    );
}

SchoolImageIndex.layout = {
    breadcrumbs: [
        {
            title: "School Images",
            href: schoolImageIndex().url,
        },
    ],
};
