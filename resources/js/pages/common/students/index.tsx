import { Head, Link, router, usePage } from "@inertiajs/react";
import {
    Download,
    Eye,
    FileSpreadsheet,
    FileText,
    GraduationCap,
    Pencil,
    Phone,
    Plus,
    Trash2,
    UserRound,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { DataTable } from "@/components/data-table";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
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
import BulkAssignClassDialog from "@/components/modals/tenant/bulk-assign-class-dialog";

import { cn } from "@/lib/utils";
import type {
    DataTableColumn,
    DataTableFilters,
    RouteAction,
} from "@/types/data-table";
import type { PaginatedData } from "@/types";
import {
    create as studentsCreate,
    destroy as studentsDestroy,
    edit as studentsEdit,
    exportPdf as studentsExportPdf,
    index as studentsIndex,
    show as studentsShow,
} from "@/routes/students";
import type {
    ClassOptionWithCurriculum,
    CurriculumOption,
    PathwayOption,
    StatusOption,
    StreamOption,
    Student,
    StudentFilters,
} from "@/types/student";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

type InstitutionLevel = "primary" | "secondary" | "college" | "university";

interface FilterOption {
    value: number | string;
    label: string;
    curriculum_id?: number | null;
    class_id?: number | null;
    requires_pathway?: boolean;
}

interface AcademicYearOption {
    id: number;
    name: string;
}

interface ClassStreamOption {
    id: number;
    name: string;
    capacity?: number | null;
    available_slots?: number | null;
    is_full?: boolean;
}

interface ClassOption {
    id: number;
    name: string;
    class_streams?: ClassStreamOption[];
}

interface BulkAssignOptions {
    academicYears: AcademicYearOption[];
    classes: ClassOption[];
}

interface Props {
    students: PaginatedData<Student>;
    filters?: Partial<StudentFilters>;

    options: {
        statuses: StatusOption[];
        genders?: FilterOption[];
        classes?: ClassOptionWithCurriculum[];
        streams?: StreamOption[];
        curricula?: CurriculumOption[];
        pathways?: PathwayOption[];
        academicYears?: FilterOption[];
    };

    institutionLevel: InstitutionLevel;
    bulkAssignOptions?: BulkAssignOptions | null;

    can: {
        create: boolean;
        update: boolean;
        delete: boolean;
        restore: boolean;
        forceDelete: boolean;
        bulkAssignClass: boolean;
        export?: boolean;
    };
}

interface FlashData {
    toast?: {
        type?: "success" | "error";
        message?: string;
    } | null;
    success?: string | null;
    error?: string | null;
}

type QueryParams = Record<string, string | number | boolean>;

/* -------------------------------------------------------------------------- */
/* Constants                                                                  */
/* -------------------------------------------------------------------------- */

const DEFAULT_SORT = "created_at";
const DEFAULT_DIR: "asc" | "desc" = "desc";
const DEFAULT_PER_PAGE = 15;

/** Sentinel for shadcn Select's "empty" option. */
const NONE = "__none__";

/* -------------------------------------------------------------------------- */
/* Filter resolution & query compaction                                       */
/* -------------------------------------------------------------------------- */

function resolveFilters(
    filters?: Partial<StudentFilters>,
): StudentFilters & DataTableFilters {
    const dir = filters?.dir === "asc" ? "asc" : "desc";

    return {
        search: filters?.search ?? "",
        status: filters?.status ?? "",
        gender: filters?.gender ?? "",
        enrolment_status: filters?.enrolment_status ?? "",
        trashed: filters?.trashed ?? "",

        county_id: filters?.county_id ?? null,
        constituency_id: filters?.constituency_id ?? null,
        ward_id: filters?.ward_id ?? null,
        location_id: filters?.location_id ?? null,

        academic_year_id: filters?.academic_year_id ?? null,
        class_id: filters?.class_id ?? null,
        class_stream_id: filters?.class_stream_id ?? null,
        curriculum_id: filters?.curriculum_id ?? null,
        pathway_id: filters?.pathway_id ?? null,

        sort: filters?.sort ?? DEFAULT_SORT,
        dir,
        per_page: filters?.per_page ?? DEFAULT_PER_PAGE,
    } as StudentFilters & DataTableFilters;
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

/* -------------------------------------------------------------------------- */
/* Student Avatar                                                             */
/* -------------------------------------------------------------------------- */

function StudentAvatar({
    name,
    initials,
    src,
}: {
    name?: string | null;
    initials?: string | null;
    src?: string | null;
}) {
    const safeName = name?.trim() ?? "";
    const safeInitials = initials?.trim() ?? "";
    const safeSrc = src?.trim() ?? "";

    const fallback =
        safeInitials.slice(0, 2).toUpperCase() ||
        safeName.charAt(0).toUpperCase() ||
        "?";

    return (
        <Avatar className="h-9 w-9 shrink-0 ring-1 ring-border">
            {safeSrc && (
                <AvatarImage src={safeSrc} alt={safeName || "Student"} />
            )}

            <AvatarFallback className="text-xs font-semibold text-foreground">
                {fallback}
            </AvatarFallback>
        </Avatar>
    );
}

/* -------------------------------------------------------------------------- */
/* Status Badge                                                               */
/* -------------------------------------------------------------------------- */

function StatusBadge({ status }: { status?: string | null }) {
    const safeStatus = status?.trim() || "unknown";

    const config: Record<string, string> = {
        active: "bg-emerald-600 text-white",
        inactive: "bg-slate-500 text-white",
        graduated: "bg-sky-600 text-white",
        transferred: "bg-amber-500 text-white",
        withdrawn: "bg-rose-600 text-white",
    };

    return (
        <Badge
            className={cn(
                "rounded-full border-none px-2.5 py-0.5 capitalize",
                config[safeStatus] ?? "bg-slate-500 text-white",
            )}
        >
            {safeStatus}
        </Badge>
    );
}

/* -------------------------------------------------------------------------- */
/* Student Index                                                              */
/* -------------------------------------------------------------------------- */

export default function StudentIndex({
    students,
    filters,
    options,
    institutionLevel,
    bulkAssignOptions,
    can,
}: Props) {
    const { flash } = usePage<{
        flash?: FlashData | null;
    }>().props;

    const isSchoolLevel =
        institutionLevel === "primary" || institutionLevel === "secondary";

    const canBulkAssign =
        isSchoolLevel && can.bulkAssignClass && Boolean(bulkAssignOptions);

    const canExport = can.export !== false;

    /* ---------------------------------------------------------------------- */
    /* Resolved Filters                                                       */
    /* ---------------------------------------------------------------------- */

    const resolvedFilters = useMemo(() => resolveFilters(filters), [filters]);

    /* ---------------------------------------------------------------------- */
    /* Local State                                                            */
    /* ---------------------------------------------------------------------- */

    const [deleteTarget, setDeleteTarget] = useState<Student | null>(null);
    const [deleting, setDeleting] = useState(false);
    const [selectedStudentIds, setSelectedStudentIds] = useState<
        Array<string | number>
    >([]);
    const [bulkDialogOpen, setBulkDialogOpen] = useState(false);

    /* ---------------------------------------------------------------------- */
    /* Flash Messages                                                         */
    /* ---------------------------------------------------------------------- */

    useEffect(() => {
        const message = flash?.toast;

        if (message?.message) {
            if (message.type === "error") {
                toast.error(message.message);
            } else {
                toast.success(message.message);
            }
            return;
        }

        if (flash?.success) {
            toast.success(flash.success);
        }

        if (flash?.error) {
            toast.error(flash.error);
        }
    }, [flash?.toast, flash?.success, flash?.error]);

    /* ---------------------------------------------------------------------- */
    /* Student Selection                                                      */
    /* ---------------------------------------------------------------------- */

    const selectableStudent = useCallback(
        (student: Student) => student.student_status === "active",
        [],
    );

    const clearSelection = useCallback(() => {
        setSelectedStudentIds([]);
    }, []);

    useEffect(() => {
        clearSelection();
    }, [students.current_page, clearSelection]);

    /* ---------------------------------------------------------------------- */
    /* Delete Student                                                         */
    /* ---------------------------------------------------------------------- */

    const confirmDelete = useCallback(() => {
        if (!deleteTarget || deleting) return;

        setDeleting(true);

        router.delete(studentsDestroy(deleteTarget.id).url, {
            preserveScroll: true,
            onSuccess: () => {
                setDeleteTarget(null);
                setSelectedStudentIds((current) =>
                    current.filter(
                        (id) => String(id) !== String(deleteTarget.id),
                    ),
                );
            },
            onError: () => {
                toast.error("Failed to delete student.");
            },
            onFinish: () => {
                setDeleting(false);
            },
        });
    }, [deleteTarget, deleting]);

    /* ---------------------------------------------------------------------- */
    /* DataTable Route & Filter Helpers                                       */
    /* ---------------------------------------------------------------------- */

    const routeAction: RouteAction = useMemo(
        () => ({
            url: (params) =>
                studentsIndex({
                    query: (params ?? {}) as QueryParams,
                }).url,
        }),
        [],
    );

    const applyFilter = useCallback(
        (patch: Partial<StudentFilters>) => {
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
    /* Cascading Filter Options & Handlers                                    */
    /* ---------------------------------------------------------------------- */

    const selectedCurriculumId = resolvedFilters.curriculum_id
        ? Number(resolvedFilters.curriculum_id)
        : null;

    const selectedClassId = resolvedFilters.class_id
        ? Number(resolvedFilters.class_id)
        : null;

    const selectedClass = useMemo(
        () =>
            selectedClassId !== null
                ? ((options.classes ?? []).find(
                      (c) => Number(c.value) === selectedClassId,
                  ) ?? null)
                : null,
        [options.classes, selectedClassId],
    );

    const classRequiresPathway = Boolean(selectedClass?.requires_pathway);

    const filteredClasses = useMemo(() => {
        const all = options.classes ?? [];
        if (selectedCurriculumId === null) return all;
        return all.filter((c) => c.curriculum_id === selectedCurriculumId);
    }, [options.classes, selectedCurriculumId]);

    const filteredStreams = useMemo(() => {
        const all = options.streams ?? [];
        if (selectedClassId === null) return all;
        return all.filter((s) => Number(s.class_id) === selectedClassId);
    }, [options.streams, selectedClassId]);

    const filteredPathways = useMemo(() => {
        const all = options.pathways ?? [];
        if (selectedCurriculumId === null) return all;
        return all.filter((p) => p.curriculum_id === selectedCurriculumId);
    }, [options.pathways, selectedCurriculumId]);

    const setClass = useCallback(
        (value: string) => {
            const class_id = value === NONE ? null : Number(value);

            const cls =
                class_id !== null
                    ? ((options.classes ?? []).find(
                          (c) => Number(c.value) === class_id,
                      ) ?? null)
                    : null;

            const curriculum_id = cls?.curriculum_id ?? null;
            const requiresPathway = Boolean(cls?.requires_pathway);

            const pathway_id =
                requiresPathway &&
                (curriculum_id === null ||
                    Number(resolvedFilters.curriculum_id) === curriculum_id)
                    ? resolvedFilters.pathway_id
                    : null;

            applyFilter({
                class_id,
                curriculum_id,
                class_stream_id: null,
                pathway_id,
            });
        },
        [applyFilter, options.classes, resolvedFilters],
    );

    const setCurriculum = useCallback(
        (value: string) => {
            const curriculum_id = value === NONE ? null : Number(value);
            let class_id = resolvedFilters.class_id;
            let class_stream_id = resolvedFilters.class_stream_id;
            let pathway_id = resolvedFilters.pathway_id;

            if (curriculum_id !== null && class_id !== null) {
                const cls = (options.classes ?? []).find(
                    (c) => Number(c.value) === Number(class_id),
                );
                if (cls && cls.curriculum_id !== curriculum_id) {
                    class_id = null;
                    class_stream_id = null;
                }
            }

            if (curriculum_id !== null && pathway_id !== null) {
                const pathway = (options.pathways ?? []).find(
                    (p) => Number(p.value) === Number(pathway_id),
                );
                if (pathway && pathway.curriculum_id !== curriculum_id) {
                    pathway_id = null;
                }
            }

            applyFilter({
                curriculum_id,
                class_id,
                class_stream_id,
                pathway_id,
            });
        },
        [applyFilter, options.classes, options.pathways, resolvedFilters],
    );

    /* ---------------------------------------------------------------------- */
    /* Toolbar Filter Items (ordered by priority; DataTable handles overflow) */
    /* ---------------------------------------------------------------------- */

    const toolbarFilters = useMemo(() => {
        const items = [
            <Select
                key="status"
                value={resolvedFilters.status || NONE}
                onValueChange={(value) =>
                    applyFilter({
                        status:
                            value === NONE
                                ? ""
                                : (value as StudentFilters["status"]),
                    })
                }
            >
                <SelectTrigger
                    aria-label="Filter by status"
                    className="h-9 w-[150px] border-border bg-background text-sm"
                >
                    <SelectValue placeholder="All statuses" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value={NONE}>All statuses</SelectItem>
                    {(options.statuses ?? []).map((status) => (
                        <SelectItem key={status.value} value={status.value}>
                            {status.label}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>,
        ];

        if (isSchoolLevel) {
            items.push(
                <Select
                    key="class_id"
                    value={
                        resolvedFilters.class_id
                            ? String(resolvedFilters.class_id)
                            : NONE
                    }
                    onValueChange={setClass}
                >
                    <SelectTrigger
                        aria-label="Filter by class"
                        className="h-9 w-[165px] border-border bg-background text-sm"
                    >
                        <SelectValue placeholder="All classes" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value={NONE}>All classes</SelectItem>
                        {filteredClasses.map((c) => (
                            <SelectItem key={c.value} value={String(c.value)}>
                                {c.label}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>,

                <Select
                    key="curriculum_id"
                    value={
                        resolvedFilters.curriculum_id
                            ? String(resolvedFilters.curriculum_id)
                            : NONE
                    }
                    onValueChange={setCurriculum}
                >
                    <SelectTrigger
                        aria-label="Filter by curriculum"
                        className="h-9 w-[155px] border-border bg-background text-sm"
                    >
                        <SelectValue placeholder="All curricula" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value={NONE}>All curricula</SelectItem>
                        {(options.curricula ?? []).map((c) => (
                            <SelectItem key={c.value} value={String(c.value)}>
                                {c.label}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>,
            );

            if (selectedClassId !== null) {
                items.push(
                    <Select
                        key="class_stream_id"
                        value={
                            resolvedFilters.class_stream_id
                                ? String(resolvedFilters.class_stream_id)
                                : NONE
                        }
                        onValueChange={(value) =>
                            applyFilter({
                                class_stream_id:
                                    value === NONE ? null : Number(value),
                            })
                        }
                    >
                        <SelectTrigger
                            aria-label="Filter by stream"
                            className="h-9 w-[145px] border-border bg-background text-sm"
                        >
                            <SelectValue placeholder="All streams" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value={NONE}>All streams</SelectItem>
                            {filteredStreams.map((s) => (
                                <SelectItem
                                    key={s.value}
                                    value={String(s.value)}
                                >
                                    {s.label}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>,
                );
            }

            if (classRequiresPathway) {
                items.push(
                    <Select
                        key="pathway_id"
                        value={
                            resolvedFilters.pathway_id
                                ? String(resolvedFilters.pathway_id)
                                : NONE
                        }
                        onValueChange={(value) =>
                            applyFilter({
                                pathway_id:
                                    value === NONE ? null : Number(value),
                            })
                        }
                    >
                        <SelectTrigger
                            aria-label="Filter by pathway"
                            className="h-9 w-[155px] border-border bg-background text-sm"
                        >
                            <SelectValue placeholder="All pathways" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value={NONE}>All pathways</SelectItem>
                            {filteredPathways.map((p) => (
                                <SelectItem
                                    key={p.value}
                                    value={String(p.value)}
                                >
                                    {p.label}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>,
                );
            }

            items.push(
                <Select
                    key="academic_year_id"
                    value={
                        resolvedFilters.academic_year_id
                            ? String(resolvedFilters.academic_year_id)
                            : NONE
                    }
                    onValueChange={(value) =>
                        applyFilter({
                            academic_year_id:
                                value === NONE ? null : Number(value),
                        })
                    }
                >
                    <SelectTrigger
                        aria-label="Filter by academic year"
                        className="h-9 w-[155px] border-border bg-background text-sm"
                    >
                        <SelectValue placeholder="All years" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value={NONE}>All years</SelectItem>
                        {(options.academicYears ?? []).map((year) => (
                            <SelectItem
                                key={year.value}
                                value={String(year.value)}
                            >
                                {year.label}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>,
            );
        }

        items.push(
            <Select
                key="gender"
                value={resolvedFilters.gender || NONE}
                onValueChange={(value) =>
                    applyFilter({
                        gender:
                            value === NONE
                                ? ""
                                : (value as StudentFilters["gender"]),
                    })
                }
            >
                <SelectTrigger
                    aria-label="Filter by gender"
                    className="h-9 w-[135px] border-border bg-background text-sm"
                >
                    <SelectValue placeholder="Any gender" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value={NONE}>Any gender</SelectItem>
                    <SelectItem value="male">Male</SelectItem>
                    <SelectItem value="female">Female</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                </SelectContent>
            </Select>,

            <Select
                key="enrolment_status"
                value={resolvedFilters.enrolment_status || NONE}
                onValueChange={(value) =>
                    applyFilter({
                        enrolment_status: value === NONE ? "" : value,
                    })
                }
            >
                <SelectTrigger
                    aria-label="Filter by enrolment status"
                    className="h-9 w-[160px] border-border bg-background text-sm"
                >
                    <SelectValue placeholder="Any enrolment" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value={NONE}>Any enrolment</SelectItem>
                    <SelectItem value="enrolled">Enrolled</SelectItem>
                    <SelectItem value="repeated">Repeated</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                    <SelectItem value="deferred">Deferred</SelectItem>
                    <SelectItem value="transferred">Transferred</SelectItem>
                    <SelectItem value="withdrawn">Withdrawn</SelectItem>
                </SelectContent>
            </Select>,

            <Select
                key="trashed"
                value={resolvedFilters.trashed || NONE}
                onValueChange={(value) =>
                    applyFilter({
                        trashed:
                            value === NONE
                                ? ""
                                : (value as StudentFilters["trashed"]),
                    })
                }
            >
                <SelectTrigger
                    aria-label="Filter by record state"
                    className="h-9 w-[145px] border-border bg-background text-sm"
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
        resolvedFilters.status,
        resolvedFilters.class_id,
        resolvedFilters.curriculum_id,
        resolvedFilters.class_stream_id,
        resolvedFilters.pathway_id,
        resolvedFilters.academic_year_id,
        resolvedFilters.gender,
        resolvedFilters.enrolment_status,
        resolvedFilters.trashed,
        options.statuses,
        options.curricula,
        options.academicYears,
        isSchoolLevel,
        selectedClassId,
        classRequiresPathway,
        filteredClasses,
        filteredStreams,
        filteredPathways,
        applyFilter,
        setClass,
        setCurriculum,
    ]);

    /* ---------------------------------------------------------------------- */
    /* Export Handlers                                                        */
    /* ---------------------------------------------------------------------- */

    const exportQuery = useMemo(
        () =>
            compactParams({
                search: resolvedFilters.search,
                status: resolvedFilters.status,
                gender: resolvedFilters.gender,
                enrolment_status: resolvedFilters.enrolment_status,
                constituency_id: resolvedFilters.constituency_id,
                ward_id: resolvedFilters.ward_id,
                location_id: resolvedFilters.location_id,
                trashed: resolvedFilters.trashed,
                sort: resolvedFilters.sort,
                dir: resolvedFilters.dir,
                academic_year_id: resolvedFilters.academic_year_id,
                class_id: resolvedFilters.class_id,
                class_stream_id: resolvedFilters.class_stream_id,
                curriculum_id: resolvedFilters.curriculum_id,
                pathway_id: resolvedFilters.pathway_id,
            }),
        [resolvedFilters],
    );

    const handleExport = useCallback(
        (format: "pdf" | "excel") => {
            const url =
                format === "pdf"
                    ? studentsExportPdf({ query: exportQuery }).url
                    : `/students/export-excel${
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
    /* Table Columns                                                          */
    /* ---------------------------------------------------------------------- */

    const columns = useMemo<DataTableColumn<Student>[]>(
        () => [
            {
                key: "name",
                label: "Student",
                sortable: true,
                icon: UserRound,
                headerClassName: "w-[34%]",
                cell: (student) => {
                    const studentName =
                        student.name?.trim() || "Unnamed student";

                    return (
                        <div className="flex min-w-0 items-center gap-3">
                            <StudentAvatar
                                name={student.name}
                                initials={student.initials}
                                src={student.avatar_url}
                            />

                            <div className="min-w-0">
                                <div className="truncate font-medium text-foreground">
                                    {studentName}
                                </div>

                                <div className="truncate text-xs text-muted-foreground">
                                    {student.email || "No email address"}
                                </div>
                            </div>
                        </div>
                    );
                },
            },
            {
                key: "admission_number",
                label: "Admission",
                sortable: true,
                icon: GraduationCap,
                headerClassName: "hidden w-[16%] md:table-cell",
                className: "hidden md:table-cell",
                cell: (student) => (
                    <span className="font-mono text-xs">
                        {student.admission_number || "—"}
                    </span>
                ),
            },
            {
                key: "enrolment",
                label: "Enrolment",
                sortable: false,
                icon: GraduationCap,
                headerClassName: "hidden w-[22%] lg:table-cell",
                className: "hidden lg:table-cell",
                cell: (student) => (
                    <span className="text-xs text-muted-foreground">
                        {isSchoolLevel
                            ? (student.class_enrolment?.display_label ?? "—")
                            : (student.programme_enrolment?.display_label ??
                              "—")}
                    </span>
                ),
            },
            {
                key: "phone",
                label: "Contact",
                sortable: false,
                icon: Phone,
                headerClassName: "hidden w-[14%] xl:table-cell",
                className: "hidden xl:table-cell",
                cell: (student) =>
                    student.phone ? (
                        <span className="flex items-center gap-1 text-xs text-muted-foreground">
                            <Phone className="h-3 w-3" />
                            {student.phone}
                        </span>
                    ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                    ),
            },
            {
                key: "student_status",
                label: "Status",
                sortable: true,
                icon: GraduationCap,
                headerClassName: "w-[14%]",
                cell: (student) => (
                    <StatusBadge status={student.student_status} />
                ),
            },
        ],
        [isSchoolLevel],
    );

    /* ---------------------------------------------------------------------- */
    /* Active filters                                                         */
    /* ---------------------------------------------------------------------- */

    const hasActiveFilters = Boolean(
        resolvedFilters.search ||
        resolvedFilters.status ||
        resolvedFilters.gender ||
        resolvedFilters.enrolment_status ||
        resolvedFilters.academic_year_id ||
        resolvedFilters.class_id ||
        resolvedFilters.class_stream_id ||
        resolvedFilters.curriculum_id ||
        resolvedFilters.pathway_id ||
        resolvedFilters.trashed,
    );

    /* ---------------------------------------------------------------------- */
    /* Render                                                                 */
    /* ---------------------------------------------------------------------- */

    return (
        <>
            <Head title="Students" />

            <div className="mx-auto w-full max-w-7xl space-y-5 p-4 md:p-6">
                <PageHeader
                    title="Students"
                    icon={
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground ring-1 ring-primary/20">
                            <GraduationCap className="h-6 w-6" />
                        </div>
                    }
                    meta={
                        <p className="text-sm text-muted-foreground">
                            Manage students, enrolments and student records.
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

                            {canBulkAssign && (
                                <Button
                                    type="button"
                                    variant="outline"
                                    disabled={selectedStudentIds.length === 0}
                                    onClick={() => setBulkDialogOpen(true)}
                                >
                                    <GraduationCap className="mr-2 h-4 w-4" />
                                    Assign to class
                                    {selectedStudentIds.length > 0 && (
                                        <Badge className="ml-2">
                                            {selectedStudentIds.length}
                                        </Badge>
                                    )}
                                </Button>
                            )}

                            {can.create && (
                                <Button asChild>
                                    <Link href={studentsCreate().url}>
                                        <Plus className="mr-2 h-4 w-4" />
                                        Add student
                                    </Link>
                                </Button>
                            )}
                        </div>
                    }
                />

                <DataTable<Student, StudentFilters & DataTableFilters>
                    paginator={students}
                    filters={
                        resolvedFilters as StudentFilters & DataTableFilters
                    }
                    columns={columns}
                    routeAction={routeAction}
                    defaultSort={DEFAULT_SORT}
                    defaultDir={DEFAULT_DIR}
                    rowKey={(student) => student.id}
                    searchPlaceholder="Search by name, email, admission no.…"
                    emptyIcon={GraduationCap}
                    emptyTitle="No students found"
                    emptyDescription={
                        hasActiveFilters
                            ? "No students match your current filters. Try adjusting your search."
                            : "There are no students yet. Add your first student to get started."
                    }
                    emptyAction={
                        !hasActiveFilters && can.create ? (
                            <Button asChild size="sm">
                                <Link href={studentsCreate().url}>
                                    <Plus className="mr-2 h-4 w-4" />
                                    Add student
                                </Link>
                            </Button>
                        ) : undefined
                    }
                    selection={
                        canBulkAssign
                            ? {
                                  selectedRowKeys: selectedStudentIds,
                                  onChange: setSelectedStudentIds,
                                  isRowSelectable: selectableStudent,
                              }
                            : undefined
                    }
                    toolbar={toolbarFilters}
                    actions={(student) => {
                        const studentName =
                            student.name?.trim() || "this student";

                        return (
                            <>
                                <Button
                                    asChild
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8"
                                >
                                    <Link
                                        href={studentsShow(student.id).url}
                                        aria-label={`View ${studentName}`}
                                    >
                                        <Eye className="h-4 w-4" />
                                    </Link>
                                </Button>

                                {can.update && (
                                    <Button
                                        asChild
                                        variant="ghost"
                                        size="icon"
                                        className="h-8 w-8"
                                    >
                                        <Link
                                            href={studentsEdit(student.id).url}
                                            aria-label={`Edit ${studentName}`}
                                        >
                                            <Pencil className="h-4 w-4" />
                                        </Link>
                                    </Button>
                                )}

                                {can.delete && (
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon"
                                        className="h-8 w-8 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                                        onClick={() => setDeleteTarget(student)}
                                        disabled={deleting}
                                        aria-label={`Delete ${studentName}`}
                                    >
                                        <Trash2 className="h-4 w-4" />
                                    </Button>
                                )}
                            </>
                        );
                    }}
                />

                {canBulkAssign && (
                    <BulkAssignClassDialog
                        open={bulkDialogOpen}
                        onOpenChange={setBulkDialogOpen}
                        studentIds={selectedStudentIds}
                        options={bulkAssignOptions}
                        onSuccess={() => {
                            setSelectedStudentIds([]);
                        }}
                    />
                )}

                <AlertDialog
                    open={!!deleteTarget}
                    onOpenChange={(open) => {
                        if (!open && !deleting) {
                            setDeleteTarget(null);
                        }
                    }}
                >
                    <AlertDialogContent>
                        <AlertDialogHeader>
                            <AlertDialogTitle>Delete student?</AlertDialogTitle>

                            <AlertDialogDescription>
                                This will soft-delete{" "}
                                <strong>
                                    {deleteTarget?.name?.trim() ||
                                        "this student"}
                                </strong>
                                . The account can be restored, but they will be
                                signed out.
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
                                Delete
                            </AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            </div>
        </>
    );
}

StudentIndex.layout = {
    breadcrumbs: [
        {
            title: "Students",
            href: "/students",
        },
    ],
};
