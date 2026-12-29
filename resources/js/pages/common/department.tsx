import { Head, router, usePage } from "@inertiajs/react";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
    Building2,
    CheckCircle2,
    Layers,
    Loader2,
    Mail,
    Pencil,
    Phone,
    Plus,
    Trash2,
    XCircle,
    GraduationCap,
    BookOpen,
    UserRound,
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
    index as departmentsIndex,
    destroy as departmentsDestroy,
} from "@/routes/departments";

import type { Department } from "@/types/department";
import type { PaginatedData } from "@/types";

import DepartmentDialog from "@/components/modals/tenant/department-dialog";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

interface OptionItem {
    value: number;
    label: string;
}

interface SchoolOption extends OptionItem {
    faculty_id: number | null;
}

interface HeadOption extends OptionItem {
    email: string | null;
}

interface DepartmentFilters extends DataTableFilters {
    faculty_id: string;
    school_id: string;
    head_of_department_id: string;
    is_active: "" | boolean;
    trashed: "" | "only" | "with";
}

interface Meta {
    institution_level: string;
    is_school_level: boolean;
    is_tertiary_level: boolean;
    uses_faculties: boolean;
    uses_schools: boolean;
    uses_subjects: boolean;
}

interface Props {
    departments: PaginatedData<Department>;
    faculties: OptionItem[];
    schools: SchoolOption[];
    heads_of_department: HeadOption[];
    filters?: Partial<DepartmentFilters>;
    meta: Meta;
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

const DEFAULT_FILTERS: DepartmentFilters = {
    search: "",
    faculty_id: "",
    school_id: "",
    head_of_department_id: "",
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

function resolveFilters(
    filters?: Partial<DepartmentFilters>,
): DepartmentFilters {
    return {
        search: filters?.search ?? "",
        faculty_id: filters?.faculty_id ? String(filters.faculty_id) : "",
        school_id: filters?.school_id ? String(filters.school_id) : "",
        head_of_department_id: filters?.head_of_department_id
            ? String(filters.head_of_department_id)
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

function ActiveBadge({ isActive }: { isActive: boolean }) {
    return isActive ? (
        <Badge
            variant="outline"
            className="gap-1.5 border-emerald-500/20 bg-emerald-500/10 font-medium text-emerald-600 dark:text-emerald-400"
        >
            <CheckCircle2 className="h-3 w-3" />
            Active
        </Badge>
    ) : (
        <Badge
            variant="outline"
            className="gap-1.5 border-border bg-muted font-medium text-muted-foreground"
        >
            <XCircle className="h-3 w-3" />
            Inactive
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

export default function DepartmentIndex({
    departments,
    faculties,
    schools,
    heads_of_department,
    filters,
    meta,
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
    const [editing, setEditing] = useState<Department | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<Department | null>(null);
    const [deleting, setDeleting] = useState(false);

    /* ---------------------------------------------------------------------- */
    /* Notifications                                                          */
    /* ---------------------------------------------------------------------- */

    useEffect(() => {
        const notification = flash?.toast;
        if (!notification?.message) return;

        switch (notification.type) {
            case "success":
                toast.success(notification.message);
                break;
            case "warning":
                toast.warning(notification.message);
                break;
            case "info":
                toast.info(notification.message);
                break;
            default:
                toast.error(notification.message);
        }
    }, [flash?.toast?.message, flash?.toast?.type]);

    /* ---------------------------------------------------------------------- */
    /* Routes & Filter Handlers                                               */
    /* ---------------------------------------------------------------------- */

    const routeAction: RouteAction = useMemo(
        () => ({
            url: (params) =>
                departmentsIndex({
                    query: (params ?? {}) as QueryParams,
                }).url,
        }),
        [],
    );

    const applyFilter = useCallback(
        (patch: Partial<DepartmentFilters>) => {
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

    const filteredSchools = useMemo(() => {
        if (!resolvedFilters.faculty_id) return schools;
        const facultyId = Number(resolvedFilters.faculty_id);
        return schools.filter((s) => s.faculty_id === facultyId);
    }, [schools, resolvedFilters.faculty_id]);

    const setFaculty = useCallback(
        (value: string) => {
            const faculty_id = value === NONE ? "" : value;
            let school_id = resolvedFilters.school_id;

            if (faculty_id && school_id) {
                const school = schools.find(
                    (s) => String(s.value) === school_id,
                );
                if (school && String(school.faculty_id) !== faculty_id) {
                    school_id = "";
                }
            }

            applyFilter({ faculty_id, school_id });
        },
        [applyFilter, resolvedFilters.school_id, schools],
    );

    const toolbarFilters = useMemo(() => {
        const items = [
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
        ];

        if (meta.uses_faculties && faculties.length > 0) {
            items.push(
                <Select
                    key="faculty_id"
                    value={resolvedFilters.faculty_id || NONE}
                    onValueChange={setFaculty}
                >
                    <SelectTrigger
                        aria-label="Filter by faculty"
                        className="h-9 w-[170px] border-border bg-background text-sm"
                    >
                        <SelectValue placeholder="All faculties" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value={NONE}>All faculties</SelectItem>
                        {faculties.map((f) => (
                            <SelectItem key={f.value} value={String(f.value)}>
                                {f.label}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>,
            );
        }

        if (meta.uses_schools && schools.length > 0) {
            items.push(
                <Select
                    key="school_id"
                    value={resolvedFilters.school_id || NONE}
                    onValueChange={(value) =>
                        applyFilter({
                            school_id: value === NONE ? "" : value,
                        })
                    }
                >
                    <SelectTrigger
                        aria-label="Filter by school"
                        className="h-9 w-[170px] border-border bg-background text-sm"
                    >
                        <SelectValue placeholder="All schools" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value={NONE}>All schools</SelectItem>
                        {filteredSchools.map((s) => (
                            <SelectItem key={s.value} value={String(s.value)}>
                                {s.label}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>,
            );
        }

        if (heads_of_department.length > 0) {
            items.push(
                <Select
                    key="head_of_department_id"
                    value={resolvedFilters.head_of_department_id || NONE}
                    onValueChange={(value) =>
                        applyFilter({
                            head_of_department_id: value === NONE ? "" : value,
                        })
                    }
                >
                    <SelectTrigger
                        aria-label="Filter by head of department"
                        className="h-9 w-[180px] border-border bg-background text-sm"
                    >
                        <SelectValue placeholder="All heads" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value={NONE}>All heads</SelectItem>
                        {heads_of_department.map((h) => (
                            <SelectItem key={h.value} value={String(h.value)}>
                                {h.label}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>,
            );
        }

        items.push(
            <Select
                key="trashed"
                value={resolvedFilters.trashed || NONE}
                onValueChange={(value) =>
                    applyFilter({
                        trashed:
                            value === NONE
                                ? ""
                                : (value as DepartmentFilters["trashed"]),
                    })
                }
            >
                <SelectTrigger
                    aria-label="Filter by record state"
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
        );

        return items;
    }, [
        resolvedFilters.is_active,
        resolvedFilters.faculty_id,
        resolvedFilters.school_id,
        resolvedFilters.head_of_department_id,
        resolvedFilters.trashed,
        meta.uses_faculties,
        meta.uses_schools,
        faculties,
        schools.length,
        filteredSchools,
        heads_of_department,
        applyFilter,
        setFaculty,
    ]);

    /* ---------------------------------------------------------------------- */
    /* Modal                                                                  */
    /* ---------------------------------------------------------------------- */

    const openCreate = useCallback(() => {
        setEditing(null);
        setModalOpen(true);
    }, []);

    const openEdit = useCallback((department: Department) => {
        setEditing(department);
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

    const openDelete = useCallback((department: Department) => {
        setDeleteTarget(department);
    }, []);

    const closeDelete = useCallback(() => {
        if (!deleting) setDeleteTarget(null);
    }, [deleting]);

    const confirmDelete = useCallback(() => {
        if (!deleteTarget || deleting) return;

        setDeleting(true);

        router.delete(departmentsDestroy(deleteTarget.id).url, {
            preserveScroll: true,
            onSuccess: () => setDeleteTarget(null),
            onError: () => toast.error("Failed to delete department."),
            onFinish: () => setDeleting(false),
        });
    }, [deleteTarget, deleting]);

    /* ---------------------------------------------------------------------- */
    /* Columns                                                                */
    /* ---------------------------------------------------------------------- */

    const columns: DataTableColumn<Department>[] = useMemo(() => {
        const cols: DataTableColumn<Department>[] = [
            {
                key: "name",
                label: "Department",
                sortable: true,
                icon: Layers,
                headerClassName: "w-[32%]",
                cell: (department) => (
                    <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                            <Layers className="h-4 w-4" />
                        </div>

                        <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                                <span className="truncate font-medium text-foreground">
                                    {department.name}
                                </span>
                                {department.deleted_at && <DeletedBadge />}
                            </div>

                            <p className="truncate text-xs text-muted-foreground">
                                {department.code}
                            </p>
                        </div>
                    </div>
                ),
            },
        ];

        // Tertiary only: faculty column
        if (meta.uses_faculties) {
            cols.push({
                key: "faculty",
                label: "Faculty",
                sortable: false,
                icon: Building2,
                headerClassName: "hidden w-[18%] md:table-cell",
                className: "hidden md:table-cell",
                cell: (department) => (
                    <span className="text-sm text-muted-foreground">
                        {department.faculty?.name ?? "—"}
                    </span>
                ),
            });
        }

        // Tertiary only: school column
        if (meta.uses_schools) {
            cols.push({
                key: "school",
                label: "School",
                sortable: false,
                icon: GraduationCap,
                headerClassName: "hidden w-[18%] lg:table-cell",
                className: "hidden lg:table-cell",
                cell: (department) => (
                    <span className="text-sm text-muted-foreground">
                        {department.school?.name ?? "—"}
                    </span>
                ),
            });
        }

        // Head of department (both levels)
        cols.push({
            key: "head_of_department",
            label: "Head",
            sortable: false,
            icon: UserRound,
            headerClassName: "hidden w-[16%] xl:table-cell",
            className: "hidden xl:table-cell",
            cell: (department) => (
                <span className="truncate text-sm text-muted-foreground">
                    {department.head_of_department?.name ?? "—"}
                </span>
            ),
        });

        // Contact (both levels)
        cols.push({
            key: "email",
            label: "Contact",
            sortable: false,
            icon: Mail,
            headerClassName: "hidden w-[16%] xl:table-cell",
            className: "hidden xl:table-cell",
            cell: (department) => (
                <div className="space-y-1 text-sm text-muted-foreground">
                    {department.email && (
                        <div className="flex items-center gap-1.5">
                            <Mail className="h-3 w-3" />
                            <span className="truncate">{department.email}</span>
                        </div>
                    )}
                    {department.phone && (
                        <div className="flex items-center gap-1.5">
                            <Phone className="h-3 w-3" />
                            <span>{department.phone}</span>
                        </div>
                    )}
                    {!department.email && !department.phone && "—"}
                </div>
            ),
        });

        // Tertiary only: programmes count
        if (meta.is_tertiary_level) {
            cols.push({
                key: "programmes_count",
                label: "Programmes",
                sortable: false,
                icon: GraduationCap,
                headerClassName: "hidden w-[10%] md:table-cell",
                className: "hidden md:table-cell",
                cell: (department) => (
                    <span className="text-sm tabular-nums text-muted-foreground">
                        {department.programmes_count ?? 0}
                    </span>
                ),
            });
        }

        // School-level only: subjects count
        if (meta.uses_subjects) {
            cols.push({
                key: "subjects_count",
                label: "Subjects",
                sortable: false,
                icon: BookOpen,
                headerClassName: "hidden w-[10%] md:table-cell",
                className: "hidden md:table-cell",
                cell: (department) => (
                    <span className="text-sm tabular-nums text-muted-foreground">
                        {department.subjects_count ?? 0}
                    </span>
                ),
            });
        }

        // Status (both levels)
        cols.push({
            key: "is_active",
            label: "Status",
            sortable: true,
            icon: CheckCircle2,
            headerClassName: "w-[12%]",
            cell: (department) => (
                <ActiveBadge isActive={department.is_active} />
            ),
        });

        return cols;
    }, [meta]);

    /* ---------------------------------------------------------------------- */
    /* Active filters                                                         */
    /* ---------------------------------------------------------------------- */

    const hasActiveFilters = Boolean(
        resolvedFilters.search ||
        resolvedFilters.faculty_id ||
        resolvedFilters.school_id ||
        resolvedFilters.head_of_department_id ||
        resolvedFilters.is_active !== "" ||
        resolvedFilters.trashed,
    );

    /* ---------------------------------------------------------------------- */
    /* Render                                                                 */
    /* ---------------------------------------------------------------------- */

    return (
        <>
            <Head title="Departments" />

            <div className="mx-auto w-full max-w-7xl space-y-5 p-4 md:p-6">
                <PageHeader
                    title="Departments"
                    icon={
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground ring-1 ring-primary/20">
                            <Layers className="h-6 w-6" />
                        </div>
                    }
                    meta={
                        <p className="text-sm text-muted-foreground">
                            {meta.is_tertiary_level
                                ? "Manage departments within your faculties and schools."
                                : "Manage departments within your institution."}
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

                <DataTable<Department, DepartmentFilters>
                    paginator={departments}
                    filters={resolvedFilters}
                    columns={columns}
                    routeAction={routeAction}
                    defaultSort={DEFAULT_FILTERS.sort}
                    defaultDir={DEFAULT_FILTERS.dir}
                    rowKey={(department) => department.id}
                    searchPlaceholder="Search by department name or code..."
                    emptyIcon={Layers}
                    emptyTitle="No departments found"
                    emptyDescription={
                        hasActiveFilters
                            ? "No departments match your current filters. Try adjusting your search."
                            : "There are no departments yet. Create your first department to get started."
                    }
                    emptyAction={
                        !hasActiveFilters && can.create ? (
                            <Button size="sm" onClick={openCreate}>
                                <Plus className="mr-2 h-4 w-4" />
                                Add Department
                            </Button>
                        ) : undefined
                    }
                    toolbar={toolbarFilters}
                    actions={(department) => {
                        if (department.deleted_at) return null;

                        return (
                            <>
                                {can.update && (
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-8 w-8"
                                        onClick={() => openEdit(department)}
                                        aria-label={`Edit ${department.name}`}
                                    >
                                        <Pencil className="h-4 w-4" />
                                    </Button>
                                )}

                                {can.delete && (
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-8 w-8 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                                        onClick={() => openDelete(department)}
                                        aria-label={`Delete ${department.name}`}
                                    >
                                        <Trash2 className="h-4 w-4" />
                                    </Button>
                                )}
                            </>
                        );
                    }}
                />
            </div>

            <DepartmentDialog
                open={modalOpen}
                onOpenChange={handleModalChange}
                department={editing}
                faculties={faculties}
                schools={schools}
                headsOfDepartment={heads_of_department}
                meta={meta}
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
                        <AlertDialogTitle>Delete department?</AlertDialogTitle>

                        <AlertDialogDescription>
                            You are about to delete{" "}
                            <strong>{deleteTarget?.name}</strong>. This
                            department will be moved to the trash and can be
                            restored later.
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
                                    Deleting...
                                </>
                            ) : (
                                <>
                                    <Trash2 className="mr-2 h-4 w-4" />
                                    Delete Department
                                </>
                            )}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
}

DepartmentIndex.layout = {
    breadcrumbs: [
        {
            title: "Departments",
            href: "/departments",
        },
    ],
};
