import { Head, router, usePage } from "@inertiajs/react";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
    BookText,
    Building2,
    CheckCircle2,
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

import {
    index as subjectsIndex,
    destroy as subjectsDestroy,
} from "@/routes/subjects";
import type { Subject } from "@/types/subject";
import type { CurriculumRef } from "@/types/curriculum";
import type { Pathway } from "@/types/pathway";
import type { GradingSystemRef } from "@/types/class-model";
import type { PaginatedData } from "@/types";
import SubjectDialog from "@/components/modals/tenant/subject-dialog";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

interface DepartmentOption {
    value: number;
    label: string;
}

interface SubjectFilters extends DataTableFilters {
    department_id: string;
    curriculum_id: string;
    pathway_id: string;
    type: "" | "core" | "elective";
    is_active: "" | boolean;
    trashed: "" | "only" | "with";
}

interface Props {
    subjects: PaginatedData<Subject>;
    departments: DepartmentOption[];
    curricula: CurriculumRef[];
    pathways: Pathway[];
    gradingSystems: GradingSystemRef[];
    filters?: Partial<SubjectFilters>;
    can: {
        create: boolean;
        update: boolean;
        delete: boolean;
        restore?: boolean;
        forceDelete?: boolean;
    };
}

type QueryParams = Record<string, string | number | boolean>;

/* -------------------------------------------------------------------------- */
/* Constants                                                                  */
/* -------------------------------------------------------------------------- */

const DEFAULT_FILTERS: SubjectFilters = {
    search: "",
    department_id: "",
    curriculum_id: "",
    pathway_id: "",
    type: "",
    is_active: "",
    trashed: "",
    sort: "name",
    dir: "asc",
    per_page: 10,
};

const NONE = "__none__";

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function resolveFilters(filters?: Partial<SubjectFilters>): SubjectFilters {
    return {
        search: filters?.search ?? "",
        department_id: filters?.department_id
            ? String(filters.department_id)
            : "",
        curriculum_id: filters?.curriculum_id
            ? String(filters.curriculum_id)
            : "",
        pathway_id: filters?.pathway_id ? String(filters.pathway_id) : "",
        type:
            filters?.type === "core" || filters?.type === "elective"
                ? filters.type
                : "",
        is_active:
            filters?.is_active === true || filters?.is_active === false
                ? filters.is_active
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

function TypeBadge({ type }: { type: "core" | "elective" }) {
    return (
        <Badge
            variant="outline"
            className={
                type === "core"
                    ? "border-primary/20 bg-primary/10 text-primary"
                    : "border-amber-500/20 bg-amber-500/10 text-amber-700 dark:text-amber-400"
            }
        >
            {type === "core" ? "Core" : "Elective"}
        </Badge>
    );
}

/* -------------------------------------------------------------------------- */
/* Toolbar filters                                                            */
/* -------------------------------------------------------------------------- */

interface SubjectFilterBarProps {
    filters: SubjectFilters;
    departments: DepartmentOption[];
    curricula: CurriculumRef[];
    pathways: Pathway[];
    routeAction: RouteAction;
}

function SubjectFilterBar({
    filters,
    departments,
    curricula,
    pathways,
    routeAction,
}: SubjectFilterBarProps) {
    const apply = useCallback(
        (patch: Partial<SubjectFilters>) => {
            const next = compactParams({
                ...filters,
                ...patch,
                page: "",
            });
            router.get(routeAction.url({} as never), next, {
                preserveState: true,
                preserveScroll: true,
                replace: true,
            });
        },
        [filters, routeAction],
    );

    return (
        <div className="flex flex-wrap items-center gap-2">
            <Select
                value={filters.department_id || NONE}
                onValueChange={(value) =>
                    apply({ department_id: value === NONE ? "" : value })
                }
            >
                <SelectTrigger className="h-9 w-[170px] border-border bg-muted/50">
                    <SelectValue placeholder="Department" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value={NONE}>All departments</SelectItem>
                    {departments.map((d) => (
                        <SelectItem key={d.value} value={String(d.value)}>
                            {d.label}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>

            <Select
                value={filters.curriculum_id || NONE}
                onValueChange={(value) =>
                    apply({ curriculum_id: value === NONE ? "" : value })
                }
            >
                <SelectTrigger className="h-9 w-[150px] border-border bg-muted/50">
                    <SelectValue placeholder="Curriculum" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value={NONE}>All curricula</SelectItem>
                    {curricula.map((c) => (
                        <SelectItem key={c.id} value={String(c.id)}>
                            {c.name}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>

            <Select
                value={filters.pathway_id || NONE}
                onValueChange={(value) =>
                    apply({ pathway_id: value === NONE ? "" : value })
                }
            >
                <SelectTrigger className="h-9 w-[150px] border-border bg-muted/50">
                    <SelectValue placeholder="Pathway" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value={NONE}>All pathways</SelectItem>
                    {pathways.map((p) => (
                        <SelectItem key={p.id} value={String(p.id)}>
                            {p.name}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>

            <Select
                value={filters.type || NONE}
                onValueChange={(value) =>
                    apply({
                        type:
                            value === NONE
                                ? ""
                                : (value as "core" | "elective"),
                    })
                }
            >
                <SelectTrigger className="h-9 w-[120px] border-border bg-muted/50">
                    <SelectValue placeholder="Type" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value={NONE}>Any type</SelectItem>
                    <SelectItem value="core">Core</SelectItem>
                    <SelectItem value="elective">Elective</SelectItem>
                </SelectContent>
            </Select>

            <Select
                value={
                    filters.is_active === ""
                        ? NONE
                        : filters.is_active
                          ? "true"
                          : "false"
                }
                onValueChange={(value) =>
                    apply({
                        is_active:
                            value === NONE
                                ? ""
                                : value === "true"
                                  ? true
                                  : false,
                    })
                }
            >
                <SelectTrigger className="h-9 w-[120px] border-border bg-muted/50">
                    <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value={NONE}>Any status</SelectItem>
                    <SelectItem value="true">Active</SelectItem>
                    <SelectItem value="false">Inactive</SelectItem>
                </SelectContent>
            </Select>
        </div>
    );
}

/* -------------------------------------------------------------------------- */
/* Page                                                                       */
/* -------------------------------------------------------------------------- */

export default function SubjectIndex({
    subjects,
    departments,
    curricula,
    pathways,
    gradingSystems,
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
    const [editing, setEditing] = useState<Subject | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<Subject | null>(null);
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
                subjectsIndex({ query: (params ?? {}) as QueryParams }).url,
        }),
        [],
    );

    const openCreate = useCallback(() => {
        setEditing(null);
        setModalOpen(true);
    }, []);
    const openEdit = useCallback((s: Subject) => {
        setEditing(s);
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

    const openDelete = useCallback((s: Subject) => setDeleteTarget(s), []);
    const closeDelete = useCallback(() => {
        if (!deleting) setDeleteTarget(null);
    }, [deleting]);
    const confirmDelete = useCallback(() => {
        if (!deleteTarget || deleting) return;
        setDeleting(true);
        router.delete(subjectsDestroy(deleteTarget.id).url, {
            preserveScroll: true,
            onSuccess: () => setDeleteTarget(null),
            onError: () => toast.error("Failed to delete subject."),
            onFinish: () => setDeleting(false),
        });
    }, [deleteTarget, deleting]);

    const columns: DataTableColumn<Subject>[] = useMemo(
        () => [
            {
                key: "name",
                label: "Subject",
                sortable: true,
                icon: BookText,
                headerClassName: "w-[30%]",
                cell: (s) => (
                    <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                            <BookText className="h-4 w-4" />
                        </div>
                        <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                                <span className="truncate font-medium text-foreground">
                                    {s.name}
                                </span>
                                {s.short_name && (
                                    <span className="text-xs text-muted-foreground">
                                        ({s.short_name})
                                    </span>
                                )}
                            </div>
                            <p className="truncate text-xs text-muted-foreground">
                                {s.curriculum?.name ?? "—"} · {s.code}
                            </p>
                        </div>
                    </div>
                ),
            },
            {
                key: "department",
                label: "Department",
                sortable: false,
                icon: Building2,
                headerClassName: "hidden w-[18%] md:table-cell",
                className: "hidden md:table-cell",
                cell: (s) => (
                    <span className="text-sm text-muted-foreground">
                        {s.department?.name ?? "—"}
                    </span>
                ),
            },
            {
                key: "type",
                label: "Type",
                sortable: true,
                icon: Layers,
                headerClassName: "hidden w-[10%] md:table-cell",
                className: "hidden md:table-cell",
                cell: (s) => <TypeBadge type={s.type} />,
            },
            {
                key: "total_hours",
                label: "Hours",
                sortable: false,
                icon: Layers,
                headerClassName: "hidden w-[10%] lg:table-cell",
                className: "hidden lg:table-cell",
                cell: (s) => (
                    <span className="text-sm tabular-nums text-muted-foreground">
                        {s.total_hours}
                    </span>
                ),
            },
            {
                key: "is_active",
                label: "Status",
                sortable: true,
                icon: CheckCircle2,
                headerClassName: "w-[14%]",
                cell: (s) => <ActiveBadge active={s.is_active} />,
            },
        ],
        [],
    );

    const hasActiveFilters = Boolean(
        resolvedFilters.search ||
        resolvedFilters.department_id ||
        resolvedFilters.curriculum_id ||
        resolvedFilters.pathway_id ||
        resolvedFilters.type ||
        resolvedFilters.is_active !== "" ||
        resolvedFilters.trashed,
    );

    return (
        <>
            <Head title="Subjects" />
            <div className="mx-auto w-full max-w-7xl space-y-5 p-4 md:p-6">
                <PageHeader
                    title="Subjects"
                    icon={
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground ring-1 ring-primary/20">
                            <BookText className="h-6 w-6" />
                        </div>
                    }
                    meta={
                        <p className="text-sm text-muted-foreground">
                            Manage subjects across departments, curricula and
                            pathways.
                        </p>
                    }
                    actions={
                        can.create && (
                            <Button onClick={openCreate}>
                                <Plus className="mr-2 h-4 w-4" /> Add Subject
                            </Button>
                        )
                    }
                />

                <DataTable<Subject, SubjectFilters>
                    paginator={subjects}
                    filters={resolvedFilters}
                    columns={columns}
                    routeAction={routeAction}
                    rowKey={(s) => s.id}
                    searchPlaceholder="Search by name, code, or short name..."
                    emptyIcon={BookText}
                    emptyTitle="No subjects found"
                    emptyDescription={
                        hasActiveFilters
                            ? "No subjects match your current filters."
                            : "There are no subjects yet. Create one to get started."
                    }
                    emptyAction={
                        can.create && (
                            <Button size="sm" onClick={openCreate}>
                                <Plus className="mr-2 h-4 w-4" /> Add Subject
                            </Button>
                        )
                    }
                    toolbar={
                        <SubjectFilterBar
                            filters={resolvedFilters}
                            departments={departments}
                            curricula={curricula}
                            pathways={pathways}
                            routeAction={routeAction}
                        />
                    }
                    actions={(s) => {
                        if (s.deleted_at) return null;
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
                                        onClick={() => openDelete(s)}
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

            <SubjectDialog
                open={modalOpen}
                onOpenChange={handleModalChange}
                subject={editing}
                departments={departments}
                curricula={curricula}
                pathways={pathways}
                gradingSystems={gradingSystems}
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
                        <AlertDialogTitle>Delete subject?</AlertDialogTitle>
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

SubjectIndex.layout = {
    breadcrumbs: [{ title: "Subjects", href: "/subjects" }],
};
