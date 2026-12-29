import { Head, router, usePage } from "@inertiajs/react";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
    Award,
    BadgeCheck,
    BarChart3,
    CheckCircle2,
    Hash,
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

import { index as gradingSystemsIndex } from "@/routes/grading-systems";
import {
    index as gradingScalesIndex,
    destroy as gradingScalesDestroy,
} from "@/routes/grading-scales";
import {
    index as gradingClassificationsIndex,
    destroy as gradingClassificationsDestroy,
} from "@/routes/grading-classifications";

import type { GradingSystem } from "@/types/grading-system";
import type { GradingScale } from "@/types/grading-scale";
import type { GradingClassification } from "@/types/grading-classification";
import type { PaginatedData } from "@/types";

import GradingScaleDialog from "@/components/modals/tenant/grading-scale-dialog";
import GradingClassificationDialog from "@/components/modals/tenant/grading-classification-dialog";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

interface ScaleFilters extends DataTableFilters {
    grading_system_id: string;
    trashed: "" | "only" | "with";
}

interface ClassificationFilters extends DataTableFilters {
    grading_system_id: string;
    trashed: "" | "only" | "with";
}

interface Props {
    gradingSystem: GradingSystem;
    scales: PaginatedData<GradingScale> | GradingScale[];
    classifications:
        | PaginatedData<GradingClassification>
        | GradingClassification[];
    filters?: {
        scales?: Partial<ScaleFilters>;
        classifications?: Partial<ClassificationFilters>;
    };
    can: {
        update: boolean;
        delete: boolean;
        createScale: boolean;
        updateScale: boolean;
        deleteScale: boolean;
        createClassification: boolean;
        updateClassification: boolean;
        deleteClassification: boolean;
    };
}

type DeleteTarget =
    | { kind: "scale"; item: GradingScale }
    | { kind: "classification"; item: GradingClassification }
    | null;

type QueryParams = Record<string, string | number | boolean>;

/* -------------------------------------------------------------------------- */
/* Constants                                                                  */
/* -------------------------------------------------------------------------- */

const DEFAULT_SCALE_FILTERS: ScaleFilters = {
    search: "",
    grading_system_id: "",
    trashed: "",
    sort: "display_order",
    dir: "asc",
    per_page: 15,
};

const DEFAULT_CLASSIFICATION_FILTERS: ClassificationFilters = {
    search: "",
    grading_system_id: "",
    trashed: "",
    sort: "display_order",
    dir: "asc",
    per_page: 15,
};

/** Sentinel for shadcn Select's "empty" option. */
const NONE = "__none__";

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function formatNumber(n: number): string {
    return Number.isInteger(n) ? n.toString() : n.toFixed(2);
}

function asPaginated<T>(input: PaginatedData<T> | T[]): PaginatedData<T> {
    if (Array.isArray(input)) {
        return {
            data: input,
            meta: {
                current_page: 1,
                last_page: 1,
                per_page: input.length || 15,
                total: input.length,
                from: input.length ? 1 : null,
                to: input.length || null,
            },
            links: {
                first: null,
                last: null,
                prev: null,
                next: null,
            },
        } as unknown as PaginatedData<T>;
    }

    return input;
}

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

function resolveScaleFilters(filters?: Partial<ScaleFilters>): ScaleFilters {
    return {
        search: filters?.search ?? "",
        grading_system_id: filters?.grading_system_id
            ? String(filters.grading_system_id)
            : "",
        trashed:
            filters?.trashed === "only" || filters?.trashed === "with"
                ? filters.trashed
                : "",
        sort: filters?.sort || DEFAULT_SCALE_FILTERS.sort,
        dir:
            filters?.dir === "asc" || filters?.dir === "desc"
                ? filters.dir
                : DEFAULT_SCALE_FILTERS.dir,
        per_page: filters?.per_page ?? DEFAULT_SCALE_FILTERS.per_page,
    };
}

function resolveClassificationFilters(
    filters?: Partial<ClassificationFilters>,
): ClassificationFilters {
    return {
        search: filters?.search ?? "",
        grading_system_id: filters?.grading_system_id
            ? String(filters.grading_system_id)
            : "",
        trashed:
            filters?.trashed === "only" || filters?.trashed === "with"
                ? filters.trashed
                : "",
        sort: filters?.sort || DEFAULT_CLASSIFICATION_FILTERS.sort,
        dir:
            filters?.dir === "asc" || filters?.dir === "desc"
                ? filters.dir
                : DEFAULT_CLASSIFICATION_FILTERS.dir,
        per_page: filters?.per_page ?? DEFAULT_CLASSIFICATION_FILTERS.per_page,
    };
}

/* -------------------------------------------------------------------------- */
/* Badges                                                                     */
/* -------------------------------------------------------------------------- */

function TypeBadge({ type }: { type: string }) {
    const label =
        type === "844"
            ? "8-4-4"
            : type === "cbc"
              ? "CBC"
              : type === "gpa"
                ? "GPA"
                : type;

    return (
        <Badge
            variant="outline"
            className="border-primary/20 bg-primary/10 text-primary"
        >
            {label}
        </Badge>
    );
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

function DeletedBadge() {
    return (
        <Badge
            variant="outline"
            className="border-destructive/20 bg-destructive/10 text-[10px] uppercase text-destructive"
        >
            Deleted
        </Badge>
    );
}

/* -------------------------------------------------------------------------- */
/* Page                                                                       */
/* -------------------------------------------------------------------------- */

export default function GradingSystemShow({
    gradingSystem,
    scales,
    classifications,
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

    /* --------------------------- Paginator wrappers ----------------------- */

    const scalesPaginator = useMemo(() => asPaginated(scales), [scales]);
    const classificationsPaginator = useMemo(
        () => asPaginated(classifications),
        [classifications],
    );

    const resolvedScaleFilters = useMemo(
        () => resolveScaleFilters(filters?.scales),
        [filters?.scales],
    );
    const resolvedClassificationFilters = useMemo(
        () => resolveClassificationFilters(filters?.classifications),
        [filters?.classifications],
    );

    /* ------------------------------- Refresh ------------------------------ */

    const [refreshing, setRefreshing] = useState(false);

    const handleRefresh = useCallback(() => {
        setRefreshing(true);

        router.reload({
            only: [
                "gradingSystem",
                "scales",
                "classifications",
                "filters",
                "can",
            ],
            onFinish: () => setRefreshing(false),
        });
    }, []);

    /* ------------------------------- Scale modal -------------------------- */

    const [scaleModalOpen, setScaleModalOpen] = useState(false);
    const [editingScale, setEditingScale] = useState<GradingScale | null>(null);

    const openCreateScale = useCallback(() => {
        setEditingScale(null);
        setScaleModalOpen(true);
    }, []);
    const openEditScale = useCallback((s: GradingScale) => {
        setEditingScale(s);
        setScaleModalOpen(true);
    }, []);
    const handleScaleModalChange = useCallback((open: boolean) => {
        setScaleModalOpen(open);
        if (!open) setEditingScale(null);
    }, []);
    const handleScaleModalSuccess = useCallback(() => {
        setScaleModalOpen(false);
        setEditingScale(null);
    }, []);

    /* --------------------------- Classification modal --------------------- */

    const [classModalOpen, setClassModalOpen] = useState(false);
    const [editingClass, setEditingClass] =
        useState<GradingClassification | null>(null);

    const openCreateClass = useCallback(() => {
        setEditingClass(null);
        setClassModalOpen(true);
    }, []);
    const openEditClass = useCallback((c: GradingClassification) => {
        setEditingClass(c);
        setClassModalOpen(true);
    }, []);
    const handleClassModalChange = useCallback((open: boolean) => {
        setClassModalOpen(open);
        if (!open) setEditingClass(null);
    }, []);
    const handleClassModalSuccess = useCallback(() => {
        setClassModalOpen(false);
        setEditingClass(null);
    }, []);

    /* ------------------------------- Delete ------------------------------- */

    const [deleteTarget, setDeleteTarget] = useState<DeleteTarget>(null);
    const [deleting, setDeleting] = useState(false);

    const closeDelete = useCallback(() => {
        if (!deleting) setDeleteTarget(null);
    }, [deleting]);

    const confirmDelete = useCallback(() => {
        if (!deleteTarget || deleting) return;
        setDeleting(true);

        const url =
            deleteTarget.kind === "scale"
                ? gradingScalesDestroy(deleteTarget.item.id).url
                : gradingClassificationsDestroy(deleteTarget.item.id).url;

        router.delete(url, {
            preserveScroll: true,
            onSuccess: () => setDeleteTarget(null),
            onError: () =>
                toast.error(`Failed to delete ${deleteTarget.kind}.`),
            onFinish: () => setDeleting(false),
        });
    }, [deleteTarget, deleting]);

    /* ---------------------------------------------------------------------- */
    /* Routes & Toolbar Filters for tab tables                                */
    /* ---------------------------------------------------------------------- */

    const scaleRouteAction: RouteAction = useMemo(
        () => ({
            url: (params) =>
                gradingScalesIndex({
                    query: (params ?? {}) as QueryParams,
                }).url,
        }),
        [],
    );

    const classificationRouteAction: RouteAction = useMemo(
        () => ({
            url: (params) =>
                gradingClassificationsIndex({
                    query: (params ?? {}) as QueryParams,
                }).url,
        }),
        [],
    );

    const applyTableFilter = useCallback(
        <T extends DataTableFilters>(
            currentFilters: T,
            routeAction: RouteAction,
            patch: Partial<T>,
        ) => {
            const next = compactParams({
                ...currentFilters,
                ...patch,
                page: "",
            });
            router.get(routeAction.url({} as never), next, {
                preserveState: true,
                preserveScroll: true,
                replace: true,
            });
        },
        [],
    );

    const scaleToolbarFilters = useMemo(
        () => [
            <Select
                key="trashed"
                value={resolvedScaleFilters.trashed || NONE}
                onValueChange={(value) =>
                    applyTableFilter(resolvedScaleFilters, scaleRouteAction, {
                        trashed:
                            value === NONE
                                ? ""
                                : (value as ScaleFilters["trashed"]),
                    })
                }
            >
                <SelectTrigger
                    aria-label="Filter scales by record state"
                    className="h-9 w-[150px] border-border bg-background text-sm"
                >
                    <SelectValue placeholder="Active only" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value={NONE}>Active only</SelectItem>
                    <SelectItem value="with">Include deleted</SelectItem>
                    <SelectItem value="only">Deleted only</SelectItem>
                </SelectContent>
            </Select>,
        ],
        [resolvedScaleFilters, scaleRouteAction, applyTableFilter],
    );

    const classificationToolbarFilters = useMemo(
        () => [
            <Select
                key="trashed"
                value={resolvedClassificationFilters.trashed || NONE}
                onValueChange={(value) =>
                    applyTableFilter(
                        resolvedClassificationFilters,
                        classificationRouteAction,
                        {
                            trashed:
                                value === NONE
                                    ? ""
                                    : (value as ClassificationFilters["trashed"]),
                        },
                    )
                }
            >
                <SelectTrigger
                    aria-label="Filter classifications by record state"
                    className="h-9 w-[150px] border-border bg-background text-sm"
                >
                    <SelectValue placeholder="Active only" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value={NONE}>Active only</SelectItem>
                    <SelectItem value="with">Include deleted</SelectItem>
                    <SelectItem value="only">Deleted only</SelectItem>
                </SelectContent>
            </Select>,
        ],
        [
            resolvedClassificationFilters,
            classificationRouteAction,
            applyTableFilter,
        ],
    );

    /* ---------------------------------------------------------------------- */
    /* Scale columns                                                          */
    /* ---------------------------------------------------------------------- */

    const scaleColumns: DataTableColumn<GradingScale>[] = useMemo(
        () => [
            {
                key: "grade",
                label: "Grade",
                sortable: true,
                icon: BarChart3,
                headerClassName: "w-[26%]",
                cell: (s) => (
                    <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 font-semibold text-primary">
                            {s.grade}
                        </div>
                        <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                                <span className="truncate font-medium text-foreground">
                                    {s.grade_label ?? s.grade}
                                </span>
                                {s.deleted_at && <DeletedBadge />}
                            </div>
                            {s.remark && (
                                <p className="truncate text-xs text-muted-foreground">
                                    {s.remark}
                                </p>
                            )}
                        </div>
                    </div>
                ),
            },
            {
                key: "minimum_score",
                label: "Score Range",
                sortable: true,
                icon: BarChart3,
                headerClassName: "w-[20%]",
                cell: (s) => (
                    <Badge
                        variant="outline"
                        className="gap-1 border-primary/20 bg-primary/10 font-mono text-primary"
                    >
                        {formatNumber(s.minimum_score)} –{" "}
                        {formatNumber(s.maximum_score)}
                    </Badge>
                ),
            },
            {
                key: "points",
                label: "Points",
                sortable: true,
                icon: Layers,
                headerClassName: "hidden w-[10%] md:table-cell",
                className: "hidden md:table-cell",
                cell: (s) => (
                    <span className="text-sm tabular-nums text-muted-foreground">
                        {s.points ?? "—"}
                    </span>
                ),
            },
            {
                key: "remark",
                label: "Remark",
                sortable: false,
                icon: Layers,
                headerClassName: "hidden w-[24%] lg:table-cell",
                className: "hidden lg:table-cell",
                cell: (s) => (
                    <span className="line-clamp-1 text-sm text-muted-foreground">
                        {s.remark ?? "—"}
                    </span>
                ),
            },
            {
                key: "display_order",
                label: "Order",
                sortable: true,
                icon: Hash,
                headerClassName: "hidden w-[10%] lg:table-cell",
                className: "hidden lg:table-cell",
                cell: (s) => (
                    <span className="text-sm tabular-nums text-muted-foreground">
                        {s.display_order}
                    </span>
                ),
            },
        ],
        [],
    );

    /* ---------------------------------------------------------------------- */
    /* Classification columns                                                 */
    /* ---------------------------------------------------------------------- */

    const classificationColumns: DataTableColumn<GradingClassification>[] =
        useMemo(
            () => [
                {
                    key: "name",
                    label: "Classification",
                    sortable: true,
                    icon: Award,
                    headerClassName: "w-[32%]",
                    cell: (c) => (
                        <div className="flex min-w-0 items-center gap-3">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                                <Award className="h-4 w-4" />
                            </div>
                            <div className="min-w-0 space-y-1">
                                <div className="flex flex-wrap items-center gap-2">
                                    <span className="truncate font-medium text-foreground">
                                        {c.name}
                                    </span>
                                    {c.deleted_at && <DeletedBadge />}
                                </div>
                                {c.description && (
                                    <p className="truncate text-xs text-muted-foreground">
                                        {c.description}
                                    </p>
                                )}
                            </div>
                        </div>
                    ),
                },
                {
                    key: "minimum_value",
                    label: "Value Range",
                    sortable: true,
                    icon: BarChart3,
                    headerClassName: "w-[22%]",
                    cell: (c) => (
                        <Badge
                            variant="outline"
                            className="gap-1 border-primary/20 bg-primary/10 font-mono text-primary"
                        >
                            <BarChart3 className="h-3 w-3" />
                            {formatNumber(c.minimum_value)} –{" "}
                            {formatNumber(c.maximum_value)}
                        </Badge>
                    ),
                },
                {
                    key: "description",
                    label: "Description",
                    sortable: false,
                    icon: Layers,
                    headerClassName: "hidden w-[30%] lg:table-cell",
                    className: "hidden lg:table-cell",
                    cell: (c) => (
                        <span className="line-clamp-2 text-sm text-muted-foreground">
                            {c.description || "—"}
                        </span>
                    ),
                },
                {
                    key: "display_order",
                    label: "Order",
                    sortable: true,
                    icon: Hash,
                    headerClassName: "hidden w-[10%] lg:table-cell",
                    className: "hidden lg:table-cell",
                    cell: (c) => (
                        <span className="text-sm tabular-nums text-muted-foreground">
                            {c.display_order}
                        </span>
                    ),
                },
            ],
            [],
        );

    /* ---------------------------------------------------------------------- */
    /* Active filters                                                         */
    /* ---------------------------------------------------------------------- */

    const hasActiveScaleFilters = Boolean(
        resolvedScaleFilters.search || resolvedScaleFilters.trashed,
    );

    const hasActiveClassificationFilters = Boolean(
        resolvedClassificationFilters.search ||
        resolvedClassificationFilters.trashed,
    );

    /* ---------------------------------------------------------------------- */
    /* Render                                                                 */
    /* ---------------------------------------------------------------------- */

    return (
        <>
            <Head title={`${gradingSystem.name} · Grading System`} />

            <div className="mx-auto w-full max-w-7xl space-y-5 p-4 md:p-6">
                <PageHeader
                    title={gradingSystem.name}
                    icon={
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground ring-1 ring-primary/20">
                            <Award className="h-6 w-6" />
                        </div>
                    }
                    meta={
                        <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                            <span className="font-mono">
                                {gradingSystem.code}
                            </span>
                            <TypeBadge type={gradingSystem.type} />
                            <ActiveBadge active={gradingSystem.is_active} />
                            {gradingSystem.is_default && <DefaultBadge />}
                            {gradingSystem.description && (
                                <span className="line-clamp-1">
                                    {gradingSystem.description}
                                </span>
                            )}
                        </div>
                    }
                    backHref={gradingSystemsIndex().url}
                    onRefresh={handleRefresh}
                    isRefreshing={refreshing}
                />

                <div className="rounded-lg border bg-background">
                    <Tabs defaultValue="scales" className="w-full">
                        <TabsList className="m-3 grid max-w-md grid-cols-2">
                            <TabsTrigger value="scales" className="gap-2">
                                <BarChart3 className="h-4 w-4" />
                                Scales
                                <Badge
                                    variant="secondary"
                                    className="ml-1 h-5 px-1.5 text-xs"
                                >
                                    {scalesPaginator?.total ?? 0}
                                </Badge>
                            </TabsTrigger>
                            <TabsTrigger
                                value="classifications"
                                className="gap-2"
                            >
                                <Layers className="h-4 w-4" />
                                Classifications
                                <Badge
                                    variant="secondary"
                                    className="ml-1 h-5 px-1.5 text-xs"
                                >
                                    {classificationsPaginator?.total ?? 0}
                                </Badge>
                            </TabsTrigger>
                        </TabsList>

                        {/* -------------------------- SCALES --------------------------- */}
                        <TabsContent
                            value="scales"
                            className="mt-0 space-y-3 border-t p-4"
                        >
                            <div className="flex items-center justify-between">
                                <p className="text-sm text-muted-foreground">
                                    Score bands that map numeric scores to
                                    grades.
                                </p>
                                {can.createScale && (
                                    <Button size="sm" onClick={openCreateScale}>
                                        <Plus className="mr-2 h-4 w-4" />
                                        Add grade scale
                                    </Button>
                                )}
                            </div>

                            <DataTable<GradingScale, ScaleFilters>
                                paginator={scalesPaginator}
                                filters={resolvedScaleFilters}
                                columns={scaleColumns}
                                routeAction={scaleRouteAction}
                                defaultSort={DEFAULT_SCALE_FILTERS.sort}
                                defaultDir={DEFAULT_SCALE_FILTERS.dir}
                                rowKey={(s) => s.id}
                                searchPlaceholder="Search by grade, label, or remark..."
                                emptyIcon={BarChart3}
                                emptyTitle="No scales yet"
                                emptyDescription={
                                    hasActiveScaleFilters
                                        ? "No scales match your current filters."
                                        : "Add a grade scale to start mapping scores."
                                }
                                emptyAction={
                                    !hasActiveScaleFilters &&
                                    can.createScale ? (
                                        <Button
                                            size="sm"
                                            onClick={openCreateScale}
                                        >
                                            <Plus className="mr-2 h-4 w-4" />
                                            Add grade scale
                                        </Button>
                                    ) : undefined
                                }
                                toolbar={scaleToolbarFilters}
                                actions={(s) => {
                                    if (s.deleted_at) return null;

                                    return (
                                        <>
                                            {can.updateScale && (
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="h-8 w-8"
                                                    onClick={() =>
                                                        openEditScale(s)
                                                    }
                                                    aria-label={`Edit ${s.grade}`}
                                                >
                                                    <Pencil className="h-4 w-4" />
                                                </Button>
                                            )}

                                            {can.deleteScale && (
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="h-8 w-8 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                                                    onClick={() =>
                                                        setDeleteTarget({
                                                            kind: "scale",
                                                            item: s,
                                                        })
                                                    }
                                                    aria-label={`Delete ${s.grade}`}
                                                >
                                                    <Trash2 className="h-4 w-4" />
                                                </Button>
                                            )}
                                        </>
                                    );
                                }}
                            />
                        </TabsContent>

                        {/* ---------------------- CLASSIFICATIONS ---------------------- */}
                        <TabsContent
                            value="classifications"
                            className="mt-0 space-y-3 border-t p-4"
                        >
                            <div className="flex items-center justify-between">
                                <p className="text-sm text-muted-foreground">
                                    Value ranges used to classify results (e.g.
                                    First Class).
                                </p>
                                {can.createClassification && (
                                    <Button size="sm" onClick={openCreateClass}>
                                        <Plus className="mr-2 h-4 w-4" />
                                        Add classification
                                    </Button>
                                )}
                            </div>

                            <DataTable<
                                GradingClassification,
                                ClassificationFilters
                            >
                                paginator={classificationsPaginator}
                                filters={resolvedClassificationFilters}
                                columns={classificationColumns}
                                routeAction={classificationRouteAction}
                                defaultSort={
                                    DEFAULT_CLASSIFICATION_FILTERS.sort
                                }
                                defaultDir={DEFAULT_CLASSIFICATION_FILTERS.dir}
                                rowKey={(c) => c.id}
                                searchPlaceholder="Search by name or description..."
                                emptyIcon={Layers}
                                emptyTitle="No classifications yet"
                                emptyDescription={
                                    hasActiveClassificationFilters
                                        ? "No classifications match your current filters."
                                        : "Add a classification to map values to result bands."
                                }
                                emptyAction={
                                    !hasActiveClassificationFilters &&
                                    can.createClassification ? (
                                        <Button
                                            size="sm"
                                            onClick={openCreateClass}
                                        >
                                            <Plus className="mr-2 h-4 w-4" />
                                            Add classification
                                        </Button>
                                    ) : undefined
                                }
                                toolbar={classificationToolbarFilters}
                                actions={(c) => {
                                    if (c.deleted_at) return null;

                                    return (
                                        <>
                                            {can.updateClassification && (
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="h-8 w-8"
                                                    onClick={() =>
                                                        openEditClass(c)
                                                    }
                                                    aria-label={`Edit ${c.name}`}
                                                >
                                                    <Pencil className="h-4 w-4" />
                                                </Button>
                                            )}

                                            {can.deleteClassification && (
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="h-8 w-8 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                                                    onClick={() =>
                                                        setDeleteTarget({
                                                            kind: "classification",
                                                            item: c,
                                                        })
                                                    }
                                                    aria-label={`Delete ${c.name}`}
                                                >
                                                    <Trash2 className="h-4 w-4" />
                                                </Button>
                                            )}
                                        </>
                                    );
                                }}
                            />
                        </TabsContent>
                    </Tabs>
                </div>
            </div>

            <GradingScaleDialog
                open={scaleModalOpen}
                onOpenChange={handleScaleModalChange}
                scale={editingScale}
                gradingSystems={[gradingSystem]}
                lockedGradingSystemId={gradingSystem.id}
                onSuccess={handleScaleModalSuccess}
            />

            <GradingClassificationDialog
                open={classModalOpen}
                onOpenChange={handleClassModalChange}
                classification={editingClass}
                gradingSystems={[gradingSystem]}
                lockedGradingSystemId={gradingSystem.id}
                onSuccess={handleClassModalSuccess}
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
                            Delete{" "}
                            {deleteTarget?.kind === "scale"
                                ? "grading scale"
                                : "grading classification"}
                            ?
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                            You are about to delete{" "}
                            <strong>
                                {deleteTarget?.kind === "scale"
                                    ? deleteTarget.item.grade
                                    : deleteTarget?.item.name}
                            </strong>
                            . It will be moved to the trash and can be restored
                            later.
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

GradingSystemShow.layout = {
    breadcrumbs: [
        { title: "Grading Systems", href: "/grading-systems" },
        { title: "Details", href: "#" },
    ],
};
