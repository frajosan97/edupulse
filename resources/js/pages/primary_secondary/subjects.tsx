import { Head, router, usePage } from "@inertiajs/react";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
    BookText,
    Building2,
    CheckCircle2,
    Download,
    FileSpreadsheet,
    FileText,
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
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
    exportPdf as subjectsExportPdf,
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
        export?: boolean;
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

    const applyFilter = useCallback(
        (patch: Partial<SubjectFilters>) => {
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
    /* Toolbar Filter Items (flat array so DataTable can overflow cleanly)    */
    /* ---------------------------------------------------------------------- */

    const toolbarFilters = useMemo(
        () => [
            <Select
                key="department_id"
                value={resolvedFilters.department_id || NONE}
                onValueChange={(value) =>
                    applyFilter({
                        department_id: value === NONE ? "" : value,
                    })
                }
            >
                <SelectTrigger
                    aria-label="Filter by department"
                    className="h-9 w-[170px] border-border bg-background text-sm"
                >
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
            </Select>,

            <Select
                key="curriculum_id"
                value={resolvedFilters.curriculum_id || NONE}
                onValueChange={(value) =>
                    applyFilter({
                        curriculum_id: value === NONE ? "" : value,
                    })
                }
            >
                <SelectTrigger
                    aria-label="Filter by curriculum"
                    className="h-9 w-[150px] border-border bg-background text-sm"
                >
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
            </Select>,

            <Select
                key="pathway_id"
                value={resolvedFilters.pathway_id || NONE}
                onValueChange={(value) =>
                    applyFilter({
                        pathway_id: value === NONE ? "" : value,
                    })
                }
            >
                <SelectTrigger
                    aria-label="Filter by pathway"
                    className="h-9 w-[150px] border-border bg-background text-sm"
                >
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
            </Select>,

            <Select
                key="type"
                value={resolvedFilters.type || NONE}
                onValueChange={(value) =>
                    applyFilter({
                        type:
                            value === NONE
                                ? ""
                                : (value as "core" | "elective"),
                    })
                }
            >
                <SelectTrigger
                    aria-label="Filter by type"
                    className="h-9 w-[125px] border-border bg-background text-sm"
                >
                    <SelectValue placeholder="Type" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value={NONE}>Any type</SelectItem>
                    <SelectItem value="core">Core</SelectItem>
                    <SelectItem value="elective">Elective</SelectItem>
                </SelectContent>
            </Select>,

            <Select
                key="is_active"
                value={
                    resolvedFilters.is_active === ""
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
                    className="h-9 w-[125px] border-border bg-background text-sm"
                >
                    <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value={NONE}>Any status</SelectItem>
                    <SelectItem value="true">Active</SelectItem>
                    <SelectItem value="false">Inactive</SelectItem>
                </SelectContent>
            </Select>,
        ],
        [
            resolvedFilters.department_id,
            resolvedFilters.curriculum_id,
            resolvedFilters.pathway_id,
            resolvedFilters.type,
            resolvedFilters.is_active,
            departments,
            curricula,
            pathways,
            applyFilter,
        ],
    );

    /* ---------------------------------------------------------------------- */
    /* Export                                                                 */
    /* ---------------------------------------------------------------------- */

    const exportQuery = useMemo(
        () =>
            compactParams({
                search: resolvedFilters.search,
                department_id: resolvedFilters.department_id,
                curriculum_id: resolvedFilters.curriculum_id,
                pathway_id: resolvedFilters.pathway_id,
                type: resolvedFilters.type,
                is_active:
                    resolvedFilters.is_active === ""
                        ? ""
                        : resolvedFilters.is_active
                          ? "1"
                          : "0",
                trashed: resolvedFilters.trashed,
                sort: resolvedFilters.sort,
                dir: resolvedFilters.dir,
            }),
        [resolvedFilters],
    );

    const handleExport = useCallback(
        (format: "pdf" | "excel") => {
            const url =
                format === "pdf"
                    ? subjectsExportPdf({ query: exportQuery }).url
                    : `/subjects/export-excel${
                          Object.keys(exportQuery).length
                              ? `?${new URLSearchParams(
                                    Object.entries(exportQuery).map(
                                        ([k, v]) => [k, String(v)],
                                    ),
                                ).toString()}`
                              : ""
                      }`;

            const a = document.createElement("a");
            a.href = url;
            a.rel = "noopener";
            document.body.appendChild(a);
            a.click();
            a.remove();
        },
        [exportQuery],
    );

    /* ---------------------------------------------------------------------- */
    /* Modal                                                                  */
    /* ---------------------------------------------------------------------- */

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

    /* ---------------------------------------------------------------------- */
    /* Delete                                                                 */
    /* ---------------------------------------------------------------------- */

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

    /* ---------------------------------------------------------------------- */
    /* Columns                                                                */
    /* ---------------------------------------------------------------------- */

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

    const canExport = can.export !== false;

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
                        <div className="flex flex-wrap items-center gap-2">
                            {canExport && (
                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                        <Button type="button" variant="outline">
                                            <Download className="mr-2 h-4 w-4" />
                                            Export
                                        </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="end">
                                        <DropdownMenuItem
                                            onSelect={() => handleExport("pdf")}
                                        >
                                            <FileText className="mr-2 h-4 w-4" />
                                            Download PDF
                                        </DropdownMenuItem>
                                        <DropdownMenuItem
                                            onSelect={() =>
                                                handleExport("excel")
                                            }
                                        >
                                            <FileSpreadsheet className="mr-2 h-4 w-4" />
                                            Download Excel
                                        </DropdownMenuItem>
                                    </DropdownMenuContent>
                                </DropdownMenu>
                            )}

                            {can.create && (
                                <Button onClick={openCreate}>
                                    <Plus className="mr-2 h-4 w-4" /> Add
                                    Subject
                                </Button>
                            )}
                        </div>
                    }
                />

                <DataTable<Subject, SubjectFilters>
                    paginator={subjects}
                    filters={resolvedFilters}
                    columns={columns}
                    routeAction={routeAction}
                    defaultSort={DEFAULT_FILTERS.sort}
                    defaultDir={DEFAULT_FILTERS.dir}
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
                        !hasActiveFilters && can.create ? (
                            <Button size="sm" onClick={openCreate}>
                                <Plus className="mr-2 h-4 w-4" /> Add Subject
                            </Button>
                        ) : undefined
                    }
                    toolbar={toolbarFilters}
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
