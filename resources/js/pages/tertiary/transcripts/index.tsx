import { Head, router, usePage } from "@inertiajs/react";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
    BookOpen,
    CalendarRange,
    CheckCircle2,
    Download,
    FileText,
    GraduationCap,
    Loader2,
    User,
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
import { Checkbox } from "@/components/ui/checkbox";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";

import { index as transcriptsIndex } from "@/routes/transcripts";

import type { StudentIndexRow } from "@/types/student";
import type { PaginatedData } from "@/types";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

interface AcademicYearOption {
    id: number;
    name: string;
    code: string;
}

interface TranscriptFilters extends DataTableFilters {
    search: string;
    academic_year_id: string;
}

interface Props {
    students: PaginatedData<StudentIndexRow>;
    options: {
        academicYears: AcademicYearOption[];
    };
    filters?: Partial<TranscriptFilters>;
}

type QueryParams = Record<string, string | number | boolean>;

interface BulkResponse {
    batch_id: string;
    status: "completed" | "failed";
    total?: number;
    done?: number;
    failures?: Array<{ student_id?: number; message: string }>;
    zip?: string;
    error?: string;
}

/* -------------------------------------------------------------------------- */
/* Constants                                                                  */
/* -------------------------------------------------------------------------- */

const DEFAULT_FILTERS: TranscriptFilters = {
    search: "",
    academic_year_id: "",
    sort: "name",
    dir: "asc",
    per_page: 25,
};

const NONE = "__none__";

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function resolveFilters(
    filters?: Partial<TranscriptFilters>,
): TranscriptFilters {
    return {
        search: filters?.search ?? "",
        academic_year_id: filters?.academic_year_id
            ? String(filters.academic_year_id)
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

function csrfToken(): string {
    return (
        (
            document.querySelector(
                'meta[name="csrf-token"]',
            ) as HTMLMetaElement | null
        )?.content ?? ""
    );
}

/* -------------------------------------------------------------------------- */
/* Toolbar                                                                    */
/* -------------------------------------------------------------------------- */

function TranscriptFilterBar({
    filters,
    academicYears,
    routeAction,
}: {
    filters: TranscriptFilters;
    academicYears: AcademicYearOption[];
    routeAction: RouteAction;
}) {
    const apply = useCallback(
        (patch: Partial<TranscriptFilters>) => {
            const next = compactParams({ ...filters, ...patch, page: "" });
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
                value={filters.academic_year_id || NONE}
                onValueChange={(value) =>
                    apply({ academic_year_id: value === NONE ? "" : value })
                }
            >
                <SelectTrigger className="h-9 w-full border-border bg-muted/50 sm:w-56">
                    <CalendarRange className="mr-1.5 h-3.5 w-3.5 text-muted-foreground" />
                    <SelectValue placeholder="All academic years" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value={NONE}>All academic years</SelectItem>
                    {academicYears.map((year) => (
                        <SelectItem key={year.id} value={String(year.id)}>
                            {year.name} ({year.code})
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
        </div>
    );
}

/* -------------------------------------------------------------------------- */
/* Bulk dialog — synchronous, no polling                                      */
/* -------------------------------------------------------------------------- */

function BulkDialog({
    open,
    onOpenChange,
    selectedIds,
    academicYears,
    defaultYearId,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    selectedIds: number[];
    academicYears: AcademicYearOption[];
    defaultYearId: string;
}) {
    const [yearId, setYearId] = useState(defaultYearId);
    const [mode, setMode] = useState<"per-student" | "combined">("per-student");
    const [submitting, setSubmitting] = useState(false);
    const [result, setResult] = useState<BulkResponse | null>(null);

    useEffect(() => {
        if (!open) {
            setResult(null);
            setSubmitting(false);
            setYearId(defaultYearId);
            setMode("per-student");
        }
    }, [open, defaultYearId]);

    const start = useCallback(async () => {
        if (!selectedIds.length || submitting) return;

        setSubmitting(true);

        try {
            const res = await fetch("/transcripts/bulk", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Accept: "application/json",
                    "X-CSRF-TOKEN": csrfToken(),
                },
                body: JSON.stringify({
                    student_ids: selectedIds,
                    academic_year_id: yearId || null,
                    mode,
                }),
            });

            const data = (await res.json()) as BulkResponse;
            setResult(data);

            if (data.status === "failed") {
                toast.error(data.error ?? "Failed to generate transcripts.");
            } else {
                toast.success(
                    `Generated ${data.done ?? data.total ?? 0} transcript(s).`,
                );
            }
        } catch {
            toast.error("Failed to generate transcripts.");
            setResult({
                batch_id: "",
                status: "failed",
                error: "Network error",
            });
        } finally {
            setSubmitting(false);
        }
    }, [selectedIds, submitting, yearId, mode]);

    const canDownload = result?.status === "completed" && !!result.batch_id;

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Generate transcripts</DialogTitle>
                    <DialogDescription>
                        {selectedIds.length} student(s) selected.
                    </DialogDescription>
                </DialogHeader>

                {!result ? (
                    <div className="space-y-4">
                        <div className="space-y-1.5">
                            <label className="text-xs font-medium text-muted-foreground">
                                Academic year
                            </label>
                            <Select value={yearId} onValueChange={setYearId}>
                                <SelectTrigger className="w-full">
                                    <SelectValue placeholder="Latest year" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value={NONE}>
                                        Latest year
                                    </SelectItem>
                                    {academicYears.map((y) => (
                                        <SelectItem
                                            key={y.id}
                                            value={String(y.id)}
                                        >
                                            {y.name} ({y.code})
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-1.5">
                            <label className="text-xs font-medium text-muted-foreground">
                                Output
                            </label>
                            <Select
                                value={mode}
                                onValueChange={(v) =>
                                    setMode(v as "per-student" | "combined")
                                }
                            >
                                <SelectTrigger className="w-full">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="per-student">
                                        One PDF per student (ZIP)
                                    </SelectItem>
                                    <SelectItem value="combined">
                                        Combined single PDF
                                    </SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                ) : (
                    <div className="space-y-3">
                        {result.status === "completed" ? (
                            <>
                                <p className="text-sm">
                                    Generated{" "}
                                    <strong>
                                        {result.done ?? result.total ?? 0}
                                    </strong>{" "}
                                    transcript(s).
                                </p>
                                {result.failures &&
                                    result.failures.length > 0 && (
                                        <p className="text-xs text-destructive">
                                            {result.failures.length} failed.
                                            Check logs.
                                        </p>
                                    )}
                            </>
                        ) : (
                            <p className="text-sm text-destructive">
                                Failed: {result.error ?? "Unknown error"}
                            </p>
                        )}
                    </div>
                )}

                <DialogFooter>
                    {!result ? (
                        <>
                            <Button
                                variant="ghost"
                                onClick={() => onOpenChange(false)}
                                disabled={submitting}
                            >
                                Cancel
                            </Button>
                            <Button onClick={start} disabled={submitting}>
                                {submitting ? (
                                    <>
                                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                        Generating…
                                    </>
                                ) : (
                                    "Generate"
                                )}
                            </Button>
                        </>
                    ) : (
                        <>
                            <Button
                                variant="ghost"
                                onClick={() => onOpenChange(false)}
                            >
                                Close
                            </Button>
                            {canDownload && (
                                <Button asChild>
                                    <a
                                        href={`/transcripts/bulk/${result.batch_id}/download`}
                                    >
                                        <Download className="mr-2 h-4 w-4" />
                                        Download ZIP
                                    </a>
                                </Button>
                            )}
                        </>
                    )}
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

/* -------------------------------------------------------------------------- */
/* Page                                                                       */
/* -------------------------------------------------------------------------- */

export default function TranscriptsIndex({
    students,
    options,
    filters,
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

    const [viewingId, setViewingId] = useState<number | null>(null);
    const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
    const [bulkOpen, setBulkOpen] = useState(false);

    const pageIds = useMemo(
        () => students.data.map((s) => s.id),
        [students.data],
    );

    const allOnPageSelected =
        pageIds.length > 0 && pageIds.every((id) => selectedIds.has(id));

    const someOnPageSelected =
        pageIds.some((id) => selectedIds.has(id)) && !allOnPageSelected;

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

    const routeAction: RouteAction = useMemo(
        () => ({
            url: (params) =>
                transcriptsIndex({ query: (params ?? {}) as QueryParams }).url,
        }),
        [],
    );

    const toggleSelection = useCallback((id: number) => {
        setSelectedIds((prev) => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });
    }, []);

    const toggleSelectAllOnPage = useCallback(() => {
        setSelectedIds((prev) => {
            const next = new Set(prev);
            if (allOnPageSelected) {
                pageIds.forEach((id) => next.delete(id));
            } else {
                pageIds.forEach((id) => next.add(id));
            }
            return next;
        });
    }, [allOnPageSelected, pageIds]);

    const clearSelection = useCallback(() => setSelectedIds(new Set()), []);

    const viewTranscript = useCallback(
        (student: StudentIndexRow) => {
            setViewingId(student.id);
            router.visit(
                `/transcripts/students/${student.id}${
                    resolvedFilters.academic_year_id
                        ? `?academic_year_id=${resolvedFilters.academic_year_id}`
                        : ""
                }`,
                {
                    preserveScroll: true,
                    onFinish: () => setViewingId(null),
                },
            );
        },
        [resolvedFilters.academic_year_id],
    );

    const columns: DataTableColumn<StudentIndexRow>[] = useMemo(
        () => [
            {
                key: "__select",
                label: (
                    <Checkbox
                        checked={
                            allOnPageSelected
                                ? true
                                : someOnPageSelected
                                  ? "indeterminate"
                                  : false
                        }
                        onCheckedChange={toggleSelectAllOnPage}
                        onClick={(e) => e.stopPropagation()}
                        aria-label="Select all students on this page"
                    />
                ),
                sortable: false,
                headerClassName: "w-[40px]",
                cell: (student) => (
                    <Checkbox
                        checked={selectedIds.has(student.id)}
                        onCheckedChange={() => toggleSelection(student.id)}
                        onClick={(e) => e.stopPropagation()}
                        aria-label={`Select ${student.name ?? "student"}`}
                    />
                ),
            },
            {
                key: "name",
                label: "Student",
                sortable: true,
                icon: User,
                headerClassName: "w-[30%]",
                cell: (student) => (
                    <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                            <User className="h-4 w-4" />
                        </div>
                        <div className="min-w-0 space-y-1">
                            <span className="truncate font-medium text-foreground">
                                {student.name || "—"}
                            </span>
                            <p className="truncate font-mono text-xs text-muted-foreground">
                                {student.admission_number ?? "—"}
                            </p>
                        </div>
                    </div>
                ),
            },
            {
                key: "programme",
                label: "Programme",
                sortable: false,
                icon: GraduationCap,
                headerClassName: "hidden w-[22%] md:table-cell",
                className: "hidden md:table-cell",
                cell: (student) => (
                    <span className="truncate text-sm text-muted-foreground">
                        {student.programme?.name ?? "—"}
                    </span>
                ),
            },
            {
                key: "course",
                label: "Course",
                sortable: false,
                icon: BookOpen,
                headerClassName: "hidden w-[22%] lg:table-cell",
                className: "hidden lg:table-cell",
                cell: (student) => (
                    <span className="truncate text-sm text-muted-foreground">
                        {student.course?.name ?? "—"}
                    </span>
                ),
            },
            {
                key: "is_active",
                label: "Status",
                sortable: true,
                icon: CheckCircle2,
                headerClassName: "hidden w-[12%] xl:table-cell",
                className: "hidden xl:table-cell",
                cell: (student) => (
                    <ActiveBadge isActive={student.is_active ?? true} />
                ),
            },
        ],
        [
            selectedIds,
            toggleSelection,
            toggleSelectAllOnPage,
            allOnPageSelected,
            someOnPageSelected,
        ],
    );

    return (
        <>
            <Head title="Transcripts" />

            <div className="mx-auto w-full max-w-7xl space-y-5 p-4 md:p-6">
                <PageHeader
                    title="Transcripts"
                    icon={
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground ring-1 ring-primary/20">
                            <FileText className="h-6 w-6" />
                        </div>
                    }
                    meta={
                        <p className="text-sm text-muted-foreground">
                            {students.total} student(s) · View academic
                            transcripts.
                        </p>
                    }
                />

                {selectedIds.size > 0 && (
                    <div className="flex items-center justify-between rounded-lg border bg-muted/40 px-4 py-2">
                        <span className="text-sm font-medium">
                            {selectedIds.size} student(s) selected
                        </span>
                        <div className="flex items-center gap-2">
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={clearSelection}
                            >
                                Clear
                            </Button>
                            <Button size="sm" onClick={() => setBulkOpen(true)}>
                                <FileText className="mr-2 h-4 w-4" />
                                Generate transcripts
                            </Button>
                        </div>
                    </div>
                )}

                <DataTable<StudentIndexRow, TranscriptFilters>
                    paginator={students}
                    filters={resolvedFilters}
                    columns={columns}
                    routeAction={routeAction}
                    rowKey={(student) => student.id}
                    searchPlaceholder="Search by admission number, name or email..."
                    emptyIcon={FileText}
                    emptyTitle="No students found"
                    emptyDescription="There are no students available for transcripts yet."
                    toolbar={
                        <TranscriptFilterBar
                            filters={resolvedFilters}
                            academicYears={options.academicYears}
                            routeAction={routeAction}
                        />
                    }
                    actions={(student) => (
                        <Button
                            size="sm"
                            variant="outline"
                            disabled={viewingId === student.id}
                            onClick={() => viewTranscript(student)}
                            aria-label={`View transcript for ${student.name ?? "student"}`}
                        >
                            {viewingId === student.id ? (
                                <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    Loading...
                                </>
                            ) : (
                                <>
                                    <FileText className="mr-2 h-4 w-4" />
                                    View transcript
                                </>
                            )}
                        </Button>
                    )}
                />
            </div>

            <BulkDialog
                open={bulkOpen}
                onOpenChange={setBulkOpen}
                selectedIds={Array.from(selectedIds)}
                academicYears={options.academicYears}
                defaultYearId={resolvedFilters.academic_year_id || NONE}
            />
        </>
    );
}

TranscriptsIndex.layout = {
    breadcrumbs: [
        { title: "Academics", href: "#" },
        { title: "Transcripts", href: "/transcripts" },
    ],
};
