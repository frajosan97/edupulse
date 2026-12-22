import { Head, Link, router, usePage } from "@inertiajs/react";
import {
    Eye,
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
    index as studentsIndex,
    show as studentsShow,
} from "@/routes/students";

import type { StatusOption, Student, StudentFilters } from "@/types/student";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

type InstitutionLevel = "primary" | "secondary" | "college" | "university";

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

/* -------------------------------------------------------------------------- */
/* Constants                                                                  */
/* -------------------------------------------------------------------------- */

const DEFAULT_FILTERS: Partial<StudentFilters> = {
    search: "",
    status: "",
    gender: "",
    enrolment_status: "",
    sort: "created_at",
    dir: "desc",
    per_page: 15,
};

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

    /* ---------------------------------------------------------------------- */
    /* Resolved Filters                                                       */
    /* ---------------------------------------------------------------------- */

    const resolvedFilters = useMemo(
        () => ({
            ...DEFAULT_FILTERS,
            ...filters,
            search: filters?.search ?? "",
            status: filters?.status ?? "",
            gender: filters?.gender ?? "",
            enrolment_status: filters?.enrolment_status ?? "",
            sort: filters?.sort ?? "created_at",
            dir: filters?.dir === "asc" ? ("asc" as const) : ("desc" as const),
            per_page: filters?.per_page ?? 15,
            constituency_id: filters?.constituency_id ?? null,
            ward_id: filters?.ward_id ?? null,
            location_id: filters?.location_id ?? null,
            trashed: filters?.trashed ?? "",
        }),
        [filters],
    );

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
        if (!deleteTarget || deleting) {
            return;
        }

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
    /* Filter Helpers                                                         */
    /* ---------------------------------------------------------------------- */

    const buildParams = useCallback(
        (overrides: Partial<StudentFilters> = {}) => {
            const merged = {
                ...resolvedFilters,
                ...overrides,
            };

            const params: Record<string, string | number | boolean> = {
                per_page: merged.per_page ?? 15,
                sort: merged.sort ?? "created_at",
                dir: merged.dir ?? "desc",
                page: 1,
            };

            if (merged.search) {
                params.search = merged.search;
            }

            if (merged.status) {
                params.status = merged.status;
            }

            if (merged.gender) {
                params.gender = merged.gender;
            }

            if (merged.enrolment_status) {
                params.enrolment_status = merged.enrolment_status;
            }

            if (merged.constituency_id) {
                params.constituency_id = merged.constituency_id;
            }

            if (merged.ward_id) {
                params.ward_id = merged.ward_id;
            }

            if (merged.location_id) {
                params.location_id = merged.location_id;
            }

            if (merged.trashed) {
                params.trashed = merged.trashed;
            }

            return params;
        },
        [resolvedFilters],
    );

    const applyFilter = useCallback(
        (overrides: Partial<StudentFilters>) => {
            router.get(
                studentsIndex({
                    query: buildParams(overrides),
                }).url,
                {},
                {
                    preserveScroll: true,
                    preserveState: true,
                    replace: true,
                },
            );
        },
        [buildParams],
    );

    /* ---------------------------------------------------------------------- */
    /* Filter Select Handlers                                                 */
    /* ---------------------------------------------------------------------- */

    /* -------------------------------------------------------------------------- */
    /* Filter Select Handlers                                                     */
    /* -------------------------------------------------------------------------- */

    const setStatus = useCallback(
        (value: string) => {
            const status: StudentFilters["status"] =
                value === "all"
                    ? ""
                    : (value as NonNullable<StudentFilters["status"]>);

            applyFilter({ status });
        },
        [applyFilter],
    );

    const setGender = useCallback(
        (value: string) => {
            const gender: StudentFilters["gender"] =
                value === "all"
                    ? ""
                    : (value as NonNullable<StudentFilters["gender"]>);

            applyFilter({ gender });
        },
        [applyFilter],
    );

    const setEnrolmentStatus = useCallback(
        (value: string) => {
            const enrolment_status: StudentFilters["enrolment_status"] =
                value === "all"
                    ? ""
                    : (value as NonNullable<
                          StudentFilters["enrolment_status"]
                      >);

            applyFilter({ enrolment_status });
        },
        [applyFilter],
    );

    /* ---------------------------------------------------------------------- */
    /* DataTable Route                                                        */
    /* ---------------------------------------------------------------------- */

    const routeAction: RouteAction = useMemo(
        () => ({
            url: (params) =>
                studentsIndex({
                    query: (params ?? {}) as Record<
                        string,
                        string | number | boolean
                    >,
                }).url,
        }),
        [],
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
                    rowKey={(student) => student.id}
                    searchPlaceholder="Search by name, email, admission no.…"
                    emptyIcon={GraduationCap}
                    emptyTitle="No students found"
                    emptyDescription="Try adjusting your filters or add a new student."
                    emptyAction={
                        can.create ? (
                            <Button asChild size="sm">
                                <Link href={studentsCreate().url}>
                                    <Plus className="mr-2 h-4 w-4" />
                                    Add student
                                </Link>
                            </Button>
                        ) : null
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
                    toolbar={
                        <div className="flex flex-wrap items-center gap-2">
                            {/* Student status */}
                            <Select
                                value={resolvedFilters.status || "all"}
                                onValueChange={setStatus}
                            >
                                <SelectTrigger className="h-9 w-[150px] border-border bg-muted/50">
                                    <SelectValue placeholder="Status" />
                                </SelectTrigger>

                                <SelectContent>
                                    <SelectItem value="all">
                                        All statuses
                                    </SelectItem>

                                    {(options?.statuses ?? []).map((status) => (
                                        <SelectItem
                                            key={status.value}
                                            value={status.value}
                                        >
                                            {status.label}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>

                            {/* Gender */}
                            <Select
                                value={resolvedFilters.gender || "all"}
                                onValueChange={setGender}
                            >
                                <SelectTrigger className="h-9 w-[130px] border-border bg-muted/50">
                                    <SelectValue placeholder="Gender" />
                                </SelectTrigger>

                                <SelectContent>
                                    <SelectItem value="all">
                                        All genders
                                    </SelectItem>
                                    <SelectItem value="male">Male</SelectItem>
                                    <SelectItem value="female">
                                        Female
                                    </SelectItem>
                                    <SelectItem value="other">Other</SelectItem>
                                </SelectContent>
                            </Select>

                            {/* Enrolment status */}
                            <Select
                                value={
                                    resolvedFilters.enrolment_status || "all"
                                }
                                onValueChange={setEnrolmentStatus}
                            >
                                <SelectTrigger className="h-9 w-[160px] border-border bg-muted/50">
                                    <SelectValue placeholder="Enrolment" />
                                </SelectTrigger>

                                <SelectContent>
                                    <SelectItem value="all">
                                        Any enrolment
                                    </SelectItem>
                                    <SelectItem value="enrolled">
                                        Enrolled
                                    </SelectItem>
                                    <SelectItem value="repeated">
                                        Repeated
                                    </SelectItem>
                                    <SelectItem value="completed">
                                        Completed
                                    </SelectItem>
                                    <SelectItem value="deferred">
                                        Deferred
                                    </SelectItem>
                                    <SelectItem value="transferred">
                                        Transferred
                                    </SelectItem>
                                    <SelectItem value="withdrawn">
                                        Withdrawn
                                    </SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    }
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

                {/* Bulk Class Assignment Dialog */}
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

                {/* Delete Confirmation */}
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

/* -------------------------------------------------------------------------- */
/* Layout                                                                     */
/* -------------------------------------------------------------------------- */

StudentIndex.layout = {
    breadcrumbs: [
        {
            title: "Students",
            href: "/students",
        },
    ],
};
