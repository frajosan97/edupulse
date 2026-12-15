import { Head, Link, router, usePage } from "@inertiajs/react";
import {
    Eye,
    GraduationCap,
    Loader2,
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
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

import type {
    DataTableColumn,
    DataTableFilters,
    RouteAction,
} from "@/types/data-table";
import type { PaginatedData } from "@/types";
import { cn } from "@/lib/utils";

import {
    index as studentsIndex,
    create as studentsCreate,
    show as studentsShow,
    edit as studentsEdit,
    destroy as studentsDestroy,
} from "@/routes/students";

import type { StatusOption, Student, StudentFilters } from "@/types/student";

/* -------------------------------------------------------------------------- */

interface Props {
    students: PaginatedData<Student>;
    filters?: Partial<StudentFilters>;
    options: {
        statuses: StatusOption[];
    };
    can: {
        create: boolean;
        update: boolean;
        delete: boolean;
        restore: boolean;
        forceDelete: boolean;
    };
}

const DEFAULT_FILTERS: StudentFilters = {
    search: "",
    status: "",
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
    can,
}: Props) {
    const { flash } = usePage<{
        flash?: {
            toast?: {
                type?: "success" | "error";
                message?: string;
            } | null;
            success?: string | null;
            error?: string | null;
        } | null;
    }>().props;

    const resolvedFilters = useMemo<StudentFilters>(
        () => ({
            search: filters?.search ?? DEFAULT_FILTERS.search,
            status: filters?.status ?? DEFAULT_FILTERS.status,
            sort: filters?.sort ?? DEFAULT_FILTERS.sort,
            dir: filters?.dir === "asc" ? "asc" : "desc",
            per_page: filters?.per_page ?? DEFAULT_FILTERS.per_page,

            constituency_id: filters?.constituency_id ?? null,
            ward_id: filters?.ward_id ?? null,
            location_id: filters?.location_id ?? null,
            gender: filters?.gender ?? "",
            enrolment_status: filters?.enrolment_status ?? "",
        }),
        [filters],
    );

    const [deleteTarget, setDeleteTarget] = useState<Student | null>(null);
    const [deleting, setDeleting] = useState(false);

    /* ---------------------------------------------------------------------- */
    /* Flash Messages                                                         */
    /* ---------------------------------------------------------------------- */

    useEffect(() => {
        const t = flash?.toast;

        if (t?.message) {
            if (t.type === "error") {
                toast.error(t.message);
            } else {
                toast.success(t.message);
            }
            return;
        }

        if (flash?.success) toast.success(flash.success);
        if (flash?.error) toast.error(flash.error);
    }, [flash?.toast, flash?.success, flash?.error]);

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
    /* Filter helpers                                                         */
    /* ---------------------------------------------------------------------- */

    const buildParams = useCallback(
        (overrides: Partial<StudentFilters> = {}) => {
            const merged = { ...resolvedFilters, ...overrides };

            const params: Record<string, string | number> = {
                per_page: merged.per_page,
                sort: merged.sort,
                dir: merged.dir,
            };

            if (merged.search) params.search = merged.search;
            if (merged.status) params.status = merged.status;
            if (merged.gender) params.gender = merged.gender;
            if (merged.enrolment_status)
                params.enrolment_status = merged.enrolment_status;
            if (merged.constituency_id)
                params.constituency_id = merged.constituency_id;
            if (merged.ward_id) params.ward_id = merged.ward_id;
            if (merged.location_id) params.location_id = merged.location_id;
            if (merged.trashed) params.trashed = merged.trashed;

            return params;
        },
        [resolvedFilters],
    );

    const applyFilter = useCallback(
        (overrides: Partial<StudentFilters>) => {
            router.get(
                studentsIndex({ query: buildParams(overrides) }).url,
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

    const setStatus = (value: string) =>
        applyFilter({
            status: value === "all" ? "" : (value as StudentFilters["status"]),
        });

    const setGender = (value: string) =>
        applyFilter({
            gender: value === "all" ? "" : (value as StudentFilters["gender"]),
        });

    const setEnrolmentStatus = (value: string) =>
        applyFilter({ enrolment_status: value === "all" ? "" : value });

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

                cell: (s) => {
                    const studentName = s.name?.trim() || "Unnamed student";

                    return (
                        <div className="flex min-w-0 items-center gap-3">
                            <StudentAvatar
                                name={s.name}
                                initials={s.initials}
                                src={s.avatar_url}
                            />

                            <div className="min-w-0">
                                <div className="truncate font-medium text-foreground">
                                    {studentName}
                                </div>
                                <div className="flex items-center gap-2 truncate text-xs text-muted-foreground">
                                    <span className="truncate">
                                        {s.email || "No email address"}
                                    </span>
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

                cell: (s) => (
                    <span className="font-mono text-xs">
                        {s.admission_number || "—"}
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

                cell: (s) => (
                    <span className="text-xs text-muted-foreground">
                        {s.is_school_level
                            ? (s.class_enrolment?.display_label ?? "—")
                            : (s.programme_enrolment?.display_label ?? "—")}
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

                cell: (s) =>
                    s.phone ? (
                        <span className="flex items-center gap-1 text-xs text-muted-foreground">
                            <Phone className="h-3 w-3" />
                            {s.phone}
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

                cell: (s) => <StatusBadge status={s.student_status} />,
            },
        ],
        [],
    );

    /* ---------------------------------------------------------------------- */
    /* Render                                                                  */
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
                            All enrolled students across class and programme
                            levels.
                        </p>
                    }
                    actions={
                        can.create ? (
                            <Button asChild>
                                <Link href={studentsCreate().url}>
                                    <Plus className="mr-2 h-4 w-4" />
                                    Add student
                                </Link>
                            </Button>
                        ) : null
                    }
                />

                <DataTable<Student, StudentFilters & DataTableFilters>
                    paginator={students}
                    filters={
                        resolvedFilters as StudentFilters & DataTableFilters
                    }
                    columns={columns}
                    routeAction={routeAction}
                    rowKey={(s) => s.id}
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
                    toolbar={
                        <div className="flex flex-wrap items-center gap-2">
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
                                    {(options.statuses ?? []).map((s) => (
                                        <SelectItem
                                            key={s.value}
                                            value={s.value}
                                        >
                                            {s.label}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>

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
                    actions={(s) => {
                        const studentName = s.name?.trim() || "this student";

                        return (
                            <>
                                <Button
                                    asChild
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8"
                                >
                                    <Link
                                        href={studentsShow(s.id).url}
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
                                            href={studentsEdit(s.id).url}
                                            aria-label={`Edit ${studentName}`}
                                        >
                                            <Pencil className="h-4 w-4" />
                                        </Link>
                                    </Button>
                                )}

                                {can.delete && (
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-8 w-8 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                                        onClick={() => setDeleteTarget(s)}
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
            </div>
        </>
    );
}

StudentIndex.layout = {
    breadcrumbs: [{ title: "Students", href: "/students" }],
};
