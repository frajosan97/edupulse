import { Head, Link, router, usePage } from "@inertiajs/react";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
    Calendar,
    CheckCircle2,
    ClipboardList,
    Eye,
    Layers,
    Loader2,
    Pencil,
    Plus,
    Trash2,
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

import {
    index as examsIndex,
    show as examsShow,
    destroy as examsDestroy,
} from "@/routes/exams";

import type { Exam, ExamStatus, ExamType } from "@/types/exam";
import type { PaginatedData } from "@/types";
import ExamDialog from "@/components/modals/tenant/exam-dialog";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

interface ExamFilters extends DataTableFilters {
    academic_year_id: string;
    academic_period_id: string;
    exam_type: "" | ExamType;
    status: "" | ExamStatus;
    trashed: "" | "only" | "with";
}

interface Props {
    exams: PaginatedData<Exam>;
    academicYears: { id: number; name: string; code: string | null }[];
    academicPeriods: { id: number; name: string }[];
    filters?: Partial<ExamFilters>;
    can: { create: boolean; update: boolean; delete: boolean };
}

type QueryParams = Record<string, string | number | boolean>;

/* -------------------------------------------------------------------------- */
/* Constants                                                                  */
/* -------------------------------------------------------------------------- */

const DEFAULT_FILTERS: ExamFilters = {
    search: "",
    academic_year_id: "",
    academic_period_id: "",
    exam_type: "",
    status: "",
    trashed: "",
    sort: "start_date",
    dir: "desc",
    per_page: 10,
};

/** Sentinel for shadcn Select's "empty" option. */
const NONE = "__none__";

const EXAM_TYPES: ExamType[] = [
    "opening",
    "mid_term",
    "end_term",
    "cat",
    "mock",
    "national",
    "final",
    "supplementary",
    "special",
    "continuous",
];

const STATUSES: ExamStatus[] = [
    "draft",
    "scheduled",
    "ongoing",
    "completed",
    "marked",
    "moderated",
    "published",
    "cancelled",
];

const STATUS_LABEL: Record<ExamStatus, string> = {
    draft: "Draft",
    scheduled: "Scheduled",
    ongoing: "Ongoing",
    completed: "Completed",
    marked: "Marked",
    moderated: "Moderated",
    published: "Published",
    cancelled: "Cancelled",
};

const STATUS_CLASS: Record<ExamStatus, string> = {
    draft: "border-muted-foreground/20 bg-muted text-muted-foreground",
    scheduled: "border-sky-500/20 bg-sky-500/10 text-sky-600 dark:text-sky-400",
    ongoing:
        "border-amber-500/20 bg-amber-500/10 text-amber-700 dark:text-amber-400",
    completed:
        "border-emerald-500/20 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
    marked: "border-indigo-500/20 bg-indigo-500/10 text-indigo-600 dark:text-indigo-400",
    moderated:
        "border-purple-500/20 bg-purple-500/10 text-purple-600 dark:text-purple-400",
    published: "border-primary/20 bg-primary/10 text-primary",
    cancelled: "border-destructive/20 bg-destructive/10 text-destructive",
};

const EXAM_TYPE_LABEL: Record<ExamType, string> = {
    opening: "Opening",
    mid_term: "Mid Term",
    end_term: "End Term",
    cat: "CAT",
    mock: "Mock",
    national: "National",
    final: "Final",
    supplementary: "Supplementary",
    special: "Special",
    continuous: "Continuous",
};

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function resolveFilters(filters?: Partial<ExamFilters>): ExamFilters {
    return {
        search: filters?.search ?? "",
        academic_year_id: filters?.academic_year_id
            ? String(filters.academic_year_id)
            : "",
        academic_period_id: filters?.academic_period_id
            ? String(filters.academic_period_id)
            : "",
        exam_type: EXAM_TYPES.includes(filters?.exam_type as ExamType)
            ? (filters!.exam_type as ExamType)
            : "",
        status: STATUSES.includes(filters?.status as ExamStatus)
            ? (filters!.status as ExamStatus)
            : "",
        trashed:
            filters?.trashed === "only" || filters?.trashed === "with"
                ? filters.trashed
                : "",
        sort: filters?.sort || DEFAULT_FILTERS.sort,
        dir:
            filters?.dir === "asc" || filters?.dir === "desc"
                ? filters.dir
                : DEFAULT_FILTERS.dir,
        per_page: filters?.per_page ?? DEFAULT_FILTERS.per_page,
    };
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

function formatDate(value: string | null | undefined): string {
    if (!value) return "—";
    const d = value.slice(0, 10);
    const [y, m, day] = d.split("-").map(Number);
    if (!y || !m || !day) return value;
    return new Date(y, m - 1, day).toLocaleDateString(undefined, {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });
}

function StatusBadge({ status }: { status: ExamStatus }) {
    return (
        <Badge
            variant="outline"
            className={`gap-1 font-medium ${STATUS_CLASS[status]}`}
        >
            {STATUS_LABEL[status]}
        </Badge>
    );
}

/* -------------------------------------------------------------------------- */
/* Page                                                                       */
/* -------------------------------------------------------------------------- */

export default function ExamIndex({
    exams,
    academicYears,
    academicPeriods,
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
    const [editing, setEditing] = useState<Exam | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<Exam | null>(null);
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
                examsIndex({ query: (params ?? {}) as QueryParams }).url,
        }),
        [],
    );

    const applyFilter = useCallback(
        (patch: Partial<ExamFilters>) => {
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

    /* ---------------------------------------------------------------------- */
    /* Toolbar Filter Items (flat array so DataTable handles overflow)        */
    /* ---------------------------------------------------------------------- */

    const toolbarFilters = useMemo(
        () => [
            <Select
                key="academic_year_id"
                value={resolvedFilters.academic_year_id || NONE}
                onValueChange={(value) =>
                    applyFilter({
                        academic_year_id: value === NONE ? "" : value,
                    })
                }
            >
                <SelectTrigger
                    aria-label="Filter by academic year"
                    className="h-9 w-[150px] border-border bg-background text-sm"
                >
                    <SelectValue placeholder="Academic year" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value={NONE}>All years</SelectItem>
                    {academicYears.map((y) => (
                        <SelectItem key={y.id} value={String(y.id)}>
                            {y.name}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>,

            <Select
                key="academic_period_id"
                value={resolvedFilters.academic_period_id || NONE}
                onValueChange={(value) =>
                    applyFilter({
                        academic_period_id: value === NONE ? "" : value,
                    })
                }
            >
                <SelectTrigger
                    aria-label="Filter by academic period"
                    className="h-9 w-[150px] border-border bg-background text-sm"
                >
                    <SelectValue placeholder="Academic period" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value={NONE}>All periods</SelectItem>
                    {academicPeriods.map((p) => (
                        <SelectItem key={p.id} value={String(p.id)}>
                            {p.name}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>,

            <Select
                key="exam_type"
                value={resolvedFilters.exam_type || NONE}
                onValueChange={(value) =>
                    applyFilter({
                        exam_type: value === NONE ? "" : (value as ExamType),
                    })
                }
            >
                <SelectTrigger
                    aria-label="Filter by exam type"
                    className="h-9 w-[135px] border-border bg-background text-sm"
                >
                    <SelectValue placeholder="Type" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value={NONE}>Any type</SelectItem>
                    {EXAM_TYPES.map((type) => (
                        <SelectItem key={type} value={type}>
                            {EXAM_TYPE_LABEL[type]}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>,

            <Select
                key="status"
                value={resolvedFilters.status || NONE}
                onValueChange={(value) =>
                    applyFilter({
                        status: value === NONE ? "" : (value as ExamStatus),
                    })
                }
            >
                <SelectTrigger
                    aria-label="Filter by status"
                    className="h-9 w-[135px] border-border bg-background text-sm"
                >
                    <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value={NONE}>Any status</SelectItem>
                    {STATUSES.map((status) => (
                        <SelectItem key={status} value={status}>
                            {STATUS_LABEL[status]}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>,
        ],
        [
            resolvedFilters.academic_year_id,
            resolvedFilters.academic_period_id,
            resolvedFilters.exam_type,
            resolvedFilters.status,
            academicYears,
            academicPeriods,
            applyFilter,
        ],
    );

    const openCreate = useCallback(() => {
        setEditing(null);
        setModalOpen(true);
    }, []);
    const openEdit = useCallback((e: Exam) => {
        setEditing(e);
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

    const openDelete = useCallback((e: Exam) => setDeleteTarget(e), []);
    const closeDelete = useCallback(() => {
        if (!deleting) setDeleteTarget(null);
    }, [deleting]);
    const confirmDelete = useCallback(() => {
        if (!deleteTarget || deleting) return;
        setDeleting(true);
        router.delete(examsDestroy(deleteTarget.id).url, {
            preserveScroll: true,
            onSuccess: () => setDeleteTarget(null),
            onError: () => toast.error("Failed to delete exam."),
            onFinish: () => setDeleting(false),
        });
    }, [deleteTarget, deleting]);

    const columns: DataTableColumn<Exam>[] = useMemo(
        () => [
            {
                key: "name",
                label: "Exam",
                sortable: true,
                icon: ClipboardList,
                headerClassName: "w-[34%]",
                cell: (e) => (
                    <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                            <ClipboardList className="h-4 w-4" />
                        </div>
                        <div className="min-w-0 space-y-1">
                            <span className="truncate font-medium text-foreground">
                                {e.name}
                            </span>
                            <p className="truncate text-xs text-muted-foreground">
                                {e.academic_year?.name ?? "—"} · {e.code}
                            </p>
                        </div>
                    </div>
                ),
            },
            {
                key: "exam_type",
                label: "Type",
                sortable: true,
                icon: Layers,
                headerClassName: "hidden w-[12%] md:table-cell",
                className: "hidden md:table-cell",
                cell: (e) => (
                    <Badge variant="outline" className="capitalize">
                        {e.exam_type.replace(/_/g, " ")}
                    </Badge>
                ),
            },
            {
                key: "start_date",
                label: "Dates",
                sortable: true,
                icon: Calendar,
                headerClassName: "hidden w-[20%] lg:table-cell",
                className: "hidden lg:table-cell",
                cell: (e) => (
                    <span className="text-sm text-muted-foreground">
                        {formatDate(e.start_date)} → {formatDate(e.end_date)}
                    </span>
                ),
            },
            {
                key: "status",
                label: "Status",
                sortable: true,
                icon: CheckCircle2,
                headerClassName: "w-[12%]",
                cell: (e) => <StatusBadge status={e.status} />,
            },
        ],
        [],
    );

    const hasActiveFilters = Boolean(
        resolvedFilters.search ||
        resolvedFilters.academic_year_id ||
        resolvedFilters.academic_period_id ||
        resolvedFilters.exam_type ||
        resolvedFilters.status ||
        resolvedFilters.trashed,
    );

    return (
        <>
            <Head title="Exams" />

            <div className="mx-auto w-full max-w-7xl space-y-5 p-4 md:p-6">
                <PageHeader
                    title="Exams"
                    icon={
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground ring-1 ring-primary/20">
                            <ClipboardList className="h-6 w-6" />
                        </div>
                    }
                    meta={
                        <p className="text-sm text-muted-foreground">
                            Create exams, attach classes/programmes, and enter
                            marks.
                        </p>
                    }
                    actions={
                        can.create && (
                            <Button onClick={openCreate}>
                                <Plus className="mr-2 h-4 w-4" /> Add Exam
                            </Button>
                        )
                    }
                />

                <DataTable<Exam, ExamFilters>
                    paginator={exams}
                    filters={resolvedFilters}
                    columns={columns}
                    routeAction={routeAction}
                    defaultSort={DEFAULT_FILTERS.sort}
                    defaultDir={DEFAULT_FILTERS.dir}
                    rowKey={(e) => e.id}
                    searchPlaceholder="Search by name or code..."
                    emptyIcon={ClipboardList}
                    emptyTitle="No exams found"
                    emptyDescription={
                        hasActiveFilters
                            ? "No exams match your current filters."
                            : "There are no exams yet. Create one to get started."
                    }
                    emptyAction={
                        !hasActiveFilters && can.create ? (
                            <Button size="sm" onClick={openCreate}>
                                <Plus className="mr-2 h-4 w-4" /> Add Exam
                            </Button>
                        ) : undefined
                    }
                    toolbar={toolbarFilters}
                    actions={(e) => {
                        if (e.deleted_at) return null;
                        return (
                            <>
                                <Button
                                    asChild
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8"
                                    aria-label={`View ${e.name}`}
                                >
                                    <Link href={examsShow(e.id).url}>
                                        <Eye className="h-4 w-4" />
                                    </Link>
                                </Button>
                                {can.update && (
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-8 w-8"
                                        onClick={() => openEdit(e)}
                                        aria-label={`Edit ${e.name}`}
                                    >
                                        <Pencil className="h-4 w-4" />
                                    </Button>
                                )}
                                {can.delete && (
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-8 w-8 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                                        onClick={() => openDelete(e)}
                                        aria-label={`Delete ${e.name}`}
                                    >
                                        <Trash2 className="h-4 w-4" />
                                    </Button>
                                )}
                            </>
                        );
                    }}
                />
            </div>

            <ExamDialog
                open={modalOpen}
                onOpenChange={handleModalChange}
                exam={editing}
                academicYears={academicYears}
                academicPeriods={academicPeriods}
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
                        <AlertDialogTitle>Delete exam?</AlertDialogTitle>
                        <AlertDialogDescription>
                            You are about to delete{" "}
                            <strong>{deleteTarget?.name}</strong>. It will be
                            moved to the trash and can be restored later.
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

ExamIndex.layout = { breadcrumbs: [{ title: "Exams", href: "/exams" }] };
