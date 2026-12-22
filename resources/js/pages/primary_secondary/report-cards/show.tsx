import { Head, router, usePage } from "@inertiajs/react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { FileText, Package, Users } from "lucide-react";
import { toast } from "sonner";

import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";

import { index as reportCardsIndex } from "@/routes/report-cards";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

interface ClassStreamRef {
    /**
     * This must be class_streams.id, not streams.id.
     */
    id: number;
    name: string;
}

interface CurriculumRef {
    id: number;
    name: string;
    code: string | null;
}

interface ExamRef {
    id: number;
    name: string;
    code: string | null;
    academic_year: string | null;
    status: string | null;
}

interface PathwayRef {
    id: number;
    name: string;
}

interface StudentOption {
    id: number;
    name: string | null;
    admission_number: string | null;
}

interface ReportCardSubject {
    subject_name: string;
    score: number | null;
    maximum_score: number | null;
    percentage: number | null;
    grade: string | null;
    remarks: string | null;
}

interface ReportCardPreview {
    student: {
        id: number;
        name: string | null;
        admission_number: string | null;
    };
    exam: {
        id: number;
        name: string;
        code: string | null;
        academic_year: string | null;
    };
    class: {
        id: number | null;
        name: string | null;
    };
    subjects: ReportCardSubject[];
    totals: {
        total_score: number | null;
        maximum_score: number | null;
        percentage: number | null;
        grade: string | null;
        remarks: string | null;
    };
    class_rank: number | null;
    class_size: number | null;
}

interface ReportCardFilters {
    exam_id: number | null;
    stream_id: number | null;
    pathway_id: number | null;
    student_id: number | null;
}

interface Props {
    class: {
        id: number;
        name: string;
        curriculum: CurriculumRef | null;
        streams: ClassStreamRef[];
    };
    filters: ReportCardFilters;
    exams: ExamRef[];
    pathways: PathwayRef[];
    students: StudentOption[];
    preview: ReportCardPreview | null;
    urls: {
        single_pdf: string | null;
        bulk_url: string | null;
    };
}

interface FlashProps {
    flash?: {
        toast?: {
            type?: "success" | "error" | "warning" | "info";
            message?: string;
        } | null;
    } | null;
}

/* -------------------------------------------------------------------------- */
/* Constants                                                                  */
/* -------------------------------------------------------------------------- */

const NONE = "__none__";

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function formatNumber(value: number | null, decimals = 1): string {
    if (value === null || !Number.isFinite(value)) {
        return "—";
    }

    return value.toFixed(decimals);
}

function formatPercentage(value: number | null): string {
    if (value === null || !Number.isFinite(value)) {
        return "—";
    }

    return `${value.toFixed(2)}%`;
}

function formatRank(rank: number | null, size: number | null): string {
    if (rank === null) {
        return "—";
    }

    return size !== null ? `${rank} / ${size}` : String(rank);
}

function getScopeLabel(
    filters: ReportCardFilters,
): "stream" | "pathway" | "whole class" {
    if (filters.stream_id !== null) {
        return "stream";
    }

    if (filters.pathway_id !== null) {
        return "pathway";
    }

    return "whole class";
}

/**
 * Keep query parameters clean and remove empty filters.
 */
function buildQuery(filters: ReportCardFilters): Record<string, number> {
    return Object.fromEntries(
        Object.entries(filters).filter(
            ([, value]) =>
                value !== null && value !== undefined && Number.isFinite(value),
        ),
    ) as Record<string, number>;
}

/* -------------------------------------------------------------------------- */
/* Page                                                                       */
/* -------------------------------------------------------------------------- */

export default function ReportCardsShow({
    class: classroom,
    filters,
    exams,
    pathways,
    students,
    preview,
    urls,
}: Props) {
    const { flash } = usePage().props as FlashProps;

    const [refreshing, setRefreshing] = useState(false);

    /* ---------------------------------------------------------------------- */
    /* Notifications                                                          */
    /* ---------------------------------------------------------------------- */

    useEffect(() => {
        const notification = flash?.toast;

        if (!notification?.message) {
            return;
        }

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
                break;
        }
    }, [flash?.toast?.message, flash?.toast?.type]);

    /* ---------------------------------------------------------------------- */
    /* Derived values                                                         */
    /* ---------------------------------------------------------------------- */

    const scopeLabel = useMemo(
        () => getScopeLabel(filters),
        [filters.stream_id, filters.pathway_id],
    );

    const query = useMemo(
        () => buildQuery(filters),
        [
            filters.exam_id,
            filters.stream_id,
            filters.pathway_id,
            filters.student_id,
        ],
    );

    /* ---------------------------------------------------------------------- */
    /* Refresh                                                                */
    /* ---------------------------------------------------------------------- */

    const handleRefresh = useCallback(() => {
        setRefreshing(true);

        router.reload({
            only: [
                "class",
                "filters",
                "exams",
                "pathways",
                "students",
                "preview",
                "urls",
            ],
            onFinish: () => setRefreshing(false),
        });
    }, []);

    /* ---------------------------------------------------------------------- */
    /* Filters                                                                */
    /* ---------------------------------------------------------------------- */

    const updateFilter = useCallback(
        (patch: Partial<ReportCardFilters>) => {
            const nextFilters: ReportCardFilters = {
                ...filters,
                ...patch,
            };

            router.get(
                `/report-cards/class/${classroom.id}`,
                buildQuery(nextFilters),
                {
                    preserveState: true,
                    preserveScroll: true,
                    replace: true,
                },
            );
        },
        [filters, classroom.id],
    );

    const handleExamChange = useCallback(
        (value: string) => {
            updateFilter({
                exam_id: value === NONE ? null : Number(value),
                student_id: null,
            });
        },
        [updateFilter],
    );

    const handleStreamChange = useCallback(
        (value: string) => {
            updateFilter({
                stream_id: value === NONE ? null : Number(value),
                student_id: null,
            });
        },
        [updateFilter],
    );

    const handlePathwayChange = useCallback(
        (value: string) => {
            updateFilter({
                pathway_id: value === NONE ? null : Number(value),
                student_id: null,
            });
        },
        [updateFilter],
    );

    const handleStudentSelect = useCallback(
        (studentId: number) => {
            updateFilter({
                student_id: studentId,
            });
        },
        [updateFilter],
    );

    /* ---------------------------------------------------------------------- */
    /* Render                                                                 */
    /* ---------------------------------------------------------------------- */

    return (
        <>
            <Head title={`${classroom.name} · Report Cards`} />

            <div className="mx-auto w-full max-w-7xl space-y-5 p-4 md:p-6">
                <PageHeader
                    title={`${classroom.name} · Report Cards`}
                    icon={
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground ring-1 ring-primary/20">
                            <FileText className="h-6 w-6" />
                        </div>
                    }
                    meta={
                        <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                            {classroom.curriculum && (
                                <span>{classroom.curriculum.name}</span>
                            )}

                            <Badge variant="outline">
                                <Users className="mr-1 h-3 w-3" />
                                {students.length} students
                            </Badge>
                        </div>
                    }
                    backHref={reportCardsIndex().url}
                    onRefresh={handleRefresh}
                    isRefreshing={refreshing}
                />

                {/* Filters */}
                <Card>
                    <CardHeader className="pb-3">
                        <CardTitle className="text-base">
                            Report Card Filters
                        </CardTitle>
                        <CardDescription>
                            Select an examination and optionally narrow the
                            report cards by stream or pathway.
                        </CardDescription>
                    </CardHeader>

                    <CardContent className="flex flex-wrap items-end gap-4">
                        {/* Examination */}
                        <div className="min-w-[200px] flex-1">
                            <label className="mb-1 block text-xs font-medium text-muted-foreground">
                                Examination
                            </label>

                            <Select
                                value={filters.exam_id?.toString() ?? NONE}
                                onValueChange={handleExamChange}
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder="Select examination" />
                                </SelectTrigger>

                                <SelectContent>
                                    <SelectItem value={NONE}>
                                        Select examination
                                    </SelectItem>

                                    {exams.map((exam) => (
                                        <SelectItem
                                            key={exam.id}
                                            value={exam.id.toString()}
                                        >
                                            {exam.name}
                                            {exam.academic_year
                                                ? ` · ${exam.academic_year}`
                                                : ""}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        {/* Stream */}
                        {classroom.streams.length > 0 && (
                            <div className="min-w-[160px] flex-1">
                                <label className="mb-1 block text-xs font-medium text-muted-foreground">
                                    Stream
                                </label>

                                <Select
                                    value={
                                        filters.stream_id?.toString() ?? NONE
                                    }
                                    onValueChange={handleStreamChange}
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder="All streams" />
                                    </SelectTrigger>

                                    <SelectContent>
                                        <SelectItem value={NONE}>
                                            All streams
                                        </SelectItem>

                                        {classroom.streams.map((stream) => (
                                            <SelectItem
                                                key={stream.id}
                                                value={stream.id.toString()}
                                            >
                                                {stream.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        )}

                        {/* Pathway */}
                        {pathways.length > 0 && (
                            <div className="min-w-[160px] flex-1">
                                <label className="mb-1 block text-xs font-medium text-muted-foreground">
                                    Pathway
                                </label>

                                <Select
                                    value={
                                        filters.pathway_id?.toString() ?? NONE
                                    }
                                    onValueChange={handlePathwayChange}
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder="All pathways" />
                                    </SelectTrigger>

                                    <SelectContent>
                                        <SelectItem value={NONE}>
                                            All pathways
                                        </SelectItem>

                                        {pathways.map((pathway) => (
                                            <SelectItem
                                                key={pathway.id}
                                                value={pathway.id.toString()}
                                            >
                                                {pathway.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        )}
                    </CardContent>
                </Card>

                {/* Main content */}
                <div className="grid gap-5 lg:grid-cols-[280px_minmax(0,1fr)]">
                    {/* Student list */}
                    <Card className="h-fit">
                        <CardHeader className="pb-3">
                            <CardTitle className="flex items-center gap-2 text-base">
                                <Users className="h-4 w-4" />
                                Students
                                <Badge variant="secondary">
                                    {students.length}
                                </Badge>
                            </CardTitle>

                            <CardDescription>
                                Select a student to preview their report card.
                            </CardDescription>
                        </CardHeader>

                        <CardContent className="max-h-[520px] space-y-1 overflow-y-auto p-2">
                            {students.length === 0 ? (
                                <p className="py-6 text-center text-sm text-muted-foreground">
                                    No students found for the selected filters.
                                </p>
                            ) : (
                                students.map((student) => {
                                    const active =
                                        filters.student_id === student.id;

                                    return (
                                        <button
                                            key={student.id}
                                            type="button"
                                            onClick={() =>
                                                handleStudentSelect(student.id)
                                            }
                                            aria-pressed={active}
                                            className={`flex w-full items-center justify-between gap-2 rounded-md px-3 py-2 text-left text-sm transition-colors ${
                                                active
                                                    ? "bg-primary text-primary-foreground"
                                                    : "hover:bg-muted"
                                            }`}
                                        >
                                            <span className="min-w-0 truncate font-medium">
                                                {student.name ??
                                                    "Unnamed student"}
                                            </span>

                                            <span
                                                className={`shrink-0 text-xs ${
                                                    active
                                                        ? "text-primary-foreground/80"
                                                        : "text-muted-foreground"
                                                }`}
                                            >
                                                {student.admission_number ??
                                                    "—"}
                                            </span>
                                        </button>
                                    );
                                })
                            )}
                        </CardContent>
                    </Card>

                    {/* Preview and actions */}
                    <div className="min-w-0 space-y-5">
                        {/* Bulk generation */}
                        <Card>
                            <CardHeader className="pb-3">
                                <CardTitle className="text-base">
                                    Bulk generation
                                </CardTitle>

                                <CardDescription>
                                    Generate report cards for the current{" "}
                                    {scopeLabel}.
                                </CardDescription>
                            </CardHeader>

                            <CardContent className="flex flex-wrap gap-2">
                                {urls.bulk_url ? (
                                    <Button asChild>
                                        <a href={urls.bulk_url}>
                                            <Package className="mr-1.5 h-4 w-4" />
                                            {scopeLabel === "stream"
                                                ? "Download Stream ZIP"
                                                : scopeLabel === "pathway"
                                                  ? "Download Pathway ZIP"
                                                  : "Download Class ZIP"}
                                        </a>
                                    </Button>
                                ) : (
                                    <Button disabled>
                                        <Package className="mr-1.5 h-4 w-4" />
                                        Bulk download unavailable
                                    </Button>
                                )}

                                {urls.single_pdf && (
                                    <Button asChild variant="outline">
                                        <a
                                            href={urls.single_pdf}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                        >
                                            <FileText className="mr-1.5 h-4 w-4" />
                                            Selected student PDF
                                        </a>
                                    </Button>
                                )}
                            </CardContent>
                        </Card>

                        {/* Report card preview */}
                        {!preview ? (
                            <Card>
                                <CardContent className="py-16 text-center">
                                    <FileText className="mx-auto mb-3 h-10 w-10 text-muted-foreground/50" />

                                    <p className="font-medium">
                                        No report card preview
                                    </p>

                                    <p className="mt-1 text-sm text-muted-foreground">
                                        {filters.exam_id === null
                                            ? "Select an examination to continue."
                                            : "Select a student to preview their report card."}
                                    </p>
                                </CardContent>
                            </Card>
                        ) : (
                            <Card>
                                <CardHeader className="pb-3">
                                    <div className="flex flex-wrap items-start justify-between gap-3">
                                        <div className="min-w-0">
                                            <CardTitle className="truncate text-base">
                                                {preview.student.name ??
                                                    "Unnamed student"}
                                            </CardTitle>

                                            <CardDescription className="mt-1">
                                                {preview.student
                                                    .admission_number ?? "—"}
                                                {" · "}
                                                {preview.exam.name}
                                                {preview.exam.academic_year
                                                    ? ` · ${preview.exam.academic_year}`
                                                    : ""}
                                            </CardDescription>
                                        </div>

                                        <div className="text-right">
                                            <div className="text-xs text-muted-foreground">
                                                Class rank
                                            </div>

                                            <div className="text-lg font-semibold tabular-nums">
                                                {formatRank(
                                                    preview.class_rank,
                                                    preview.class_size,
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </CardHeader>

                                <CardContent>
                                    {/* Subject results */}
                                    <div className="overflow-x-auto">
                                        <Table>
                                            <TableHeader>
                                                <TableRow>
                                                    <TableHead>
                                                        Subject
                                                    </TableHead>

                                                    <TableHead className="text-right">
                                                        Score
                                                    </TableHead>

                                                    <TableHead className="text-right">
                                                        Percentage
                                                    </TableHead>

                                                    <TableHead className="text-center">
                                                        Grade
                                                    </TableHead>

                                                    <TableHead className="hidden md:table-cell">
                                                        Remarks
                                                    </TableHead>
                                                </TableRow>
                                            </TableHeader>

                                            <TableBody>
                                                {preview.subjects.length ===
                                                0 ? (
                                                    <TableRow>
                                                        <TableCell
                                                            colSpan={5}
                                                            className="py-8 text-center text-sm text-muted-foreground"
                                                        >
                                                            No subject marks
                                                            recorded.
                                                        </TableCell>
                                                    </TableRow>
                                                ) : (
                                                    preview.subjects.map(
                                                        (subject, index) => (
                                                            <TableRow
                                                                key={`${subject.subject_name}-${index}`}
                                                            >
                                                                <TableCell className="font-medium">
                                                                    {
                                                                        subject.subject_name
                                                                    }
                                                                </TableCell>

                                                                <TableCell className="text-right tabular-nums">
                                                                    {formatNumber(
                                                                        subject.score,
                                                                    )}

                                                                    {subject.maximum_score !==
                                                                        null && (
                                                                        <span className="text-xs text-muted-foreground">
                                                                            {" "}
                                                                            /{" "}
                                                                            {formatNumber(
                                                                                subject.maximum_score,
                                                                                0,
                                                                            )}
                                                                        </span>
                                                                    )}
                                                                </TableCell>

                                                                <TableCell className="text-right tabular-nums">
                                                                    {formatPercentage(
                                                                        subject.percentage,
                                                                    )}
                                                                </TableCell>

                                                                <TableCell className="text-center">
                                                                    {subject.grade ? (
                                                                        <Badge variant="outline">
                                                                            {
                                                                                subject.grade
                                                                            }
                                                                        </Badge>
                                                                    ) : (
                                                                        "—"
                                                                    )}
                                                                </TableCell>

                                                                <TableCell className="hidden text-xs text-muted-foreground md:table-cell">
                                                                    {subject.remarks ??
                                                                        "—"}
                                                                </TableCell>
                                                            </TableRow>
                                                        ),
                                                    )
                                                )}
                                            </TableBody>
                                        </Table>
                                    </div>

                                    {/* Summary */}
                                    <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                                        <StatBox
                                            label="Total score"
                                            value={formatNumber(
                                                preview.totals.total_score,
                                            )}
                                            description={
                                                preview.totals.maximum_score !==
                                                null
                                                    ? `Out of ${formatNumber(
                                                          preview.totals
                                                              .maximum_score,
                                                          0,
                                                      )}`
                                                    : undefined
                                            }
                                        />

                                        <StatBox
                                            label="Percentage"
                                            value={formatPercentage(
                                                preview.totals.percentage,
                                            )}
                                        />

                                        <StatBox
                                            label="Overall grade"
                                            value={preview.totals.grade ?? "—"}
                                            isGrade
                                        />

                                        <StatBox
                                            label="Class rank"
                                            value={formatRank(
                                                preview.class_rank,
                                                preview.class_size,
                                            )}
                                        />
                                    </div>

                                    {/* Overall remarks */}
                                    {preview.totals.remarks && (
                                        <div className="mt-4 rounded-md border bg-muted/40 p-3">
                                            <div className="mb-1 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                                                Overall remarks
                                            </div>

                                            <p className="text-sm">
                                                {preview.totals.remarks}
                                            </p>
                                        </div>
                                    )}
                                </CardContent>
                            </Card>
                        )}
                    </div>
                </div>
            </div>
        </>
    );
}

/* -------------------------------------------------------------------------- */
/* Page layout                                                                 */
/* -------------------------------------------------------------------------- */

ReportCardsShow.layout = {
    breadcrumbs: [
        {
            title: "Report Cards",
            href: "/report-cards",
        },
        {
            title: "Generate",
            href: "#",
        },
    ],
};

/* -------------------------------------------------------------------------- */
/* Summary component                                                           */
/* -------------------------------------------------------------------------- */

function StatBox({
    label,
    value,
    description,
    isGrade = false,
}: {
    label: string;
    value: string;
    description?: string;
    isGrade?: boolean;
}) {
    return (
        <div className="rounded-md border bg-muted/40 p-3 text-center">
            <div className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                {label}
            </div>

            <div className="mt-1 text-lg font-semibold tabular-nums">
                {isGrade ? <Badge variant="outline">{value}</Badge> : value}
            </div>

            {description && (
                <div className="mt-1 text-xs text-muted-foreground">
                    {description}
                </div>
            )}
        </div>
    );
}
