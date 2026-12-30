import { useCallback, useMemo, useState } from "react";
import {
    AlertCircle,
    BookOpen,
    Calendar,
    CheckCircle2,
    CheckSquare,
    ClipboardList,
    Download,
    Eye,
    GraduationCap,
    Layers,
    Users,
} from "lucide-react";
import { router } from "@inertiajs/react";
import { toast } from "sonner";
import type {
    TeachingAssignmentProp,
    TeachingDashboardProps,
    UpcomingExamProp,
} from "@/types/dashboard";
import type {
    DataTableColumn,
    DataTableFilters,
    LengthAwarePaginator,
} from "@/types/data-table";
import { formatIsoDate } from "@/lib/formatters";
import {
    generatePdfReport,
    type PdfKpi,
    type PdfSection,
} from "@/lib/pdf-report";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { DataTable } from "@/components/data-table";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { StatsCards, type StatCardData } from "@/components/stats-card";
import {
    SalutationCard,
    SalutationFooterItem,
} from "@/components/dashboard/salutation-card";

// Wayfinder routes — resource-backed paths
import exams from "@/routes/exams";

type TeachingDashboardPageProps = TeachingDashboardProps & {
    onNavigate?: (href: string) => void;
};

type AssignmentFilters = DataTableFilters & { class_name?: string };
type ExamFilters = DataTableFilters & { status?: string };

type QuickActionItem = {
    id: string;
    label: string;
    icon: typeof CheckSquare;
    href?: string;
    onClick?: () => void;
    disabled?: boolean;
};

// Fallback URLs for routes without a Wayfinder module yet
const ASSIGNMENTS_ROUTE = { url: () => "/academics/assignments" };
const EXAMS_ROUTE = { url: () => exams.index().url };

const STATUS_COLORS: Record<string, string> = {
    active: "#0F5C4D",
    ongoing: "#0F5C4D",
    in_progress: "#0F5C4D",
    scheduled: "#2563EB",
    upcoming: "#2563EB",
    published: "#0D9488",
    completed: "#475569",
    draft: "#D97706",
    pending: "#D97706",
    cancelled: "#DC2626",
};

const FALLBACK_COLORS = [
    "#0F5C4D",
    "#2563EB",
    "#D97706",
    "#475569",
    "#0D9488",
    "#7C3AED",
];

const EXAM_STATUS_TONE: Record<string, string> = {
    active: "text-primary font-medium",
    ongoing: "text-primary font-medium",
    in_progress: "text-primary font-medium",
    published: "text-primary font-medium",
    scheduled: "text-blue-700 font-medium",
    upcoming: "text-blue-700 font-medium",
    draft: "text-amber-700 font-medium",
    pending: "text-amber-700 font-medium",
    completed: "text-muted-foreground",
    cancelled: "text-destructive font-medium",
};

function formatLabel(value: string): string {
    return String(value ?? "")
        .replace(/[_-]+/g, " ")
        .trim()
        .replace(/\b\w/g, (c) => c.toUpperCase());
}

/**
 * Self-contained horizontal bar chart showing teaching load per class/cohort.
 */
function TeachingLoadBarChart({
    assignments,
    isTertiary,
}: {
    assignments: TeachingAssignmentProp[];
    isTertiary: boolean;
}) {
    const [hoveredKey, setHoveredKey] = useState<string | null>(null);

    const buckets = useMemo(() => {
        const map = new Map<
            string,
            { label: string; code: string; count: number }
        >();
        for (const item of assignments) {
            const label = item.class?.name?.trim() || "Unassigned";
            const code = item.class?.code?.trim() || "";
            const key = item.class?.id != null ? String(item.class.id) : label;
            const existing = map.get(key);
            if (existing) {
                existing.count += 1;
            } else {
                map.set(key, { label, code, count: 1 });
            }
        }
        return Array.from(map.entries())
            .map(([key, value]) => ({ key, ...value }))
            .sort(
                (a, b) => b.count - a.count || a.label.localeCompare(b.label),
            );
    }, [assignments]);

    const maxCount = useMemo(
        () => buckets.reduce((max, b) => Math.max(max, b.count), 0),
        [buckets],
    );
    const totalCount = assignments.length;

    if (buckets.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center py-10 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
                    <Layers className="h-5 w-5" />
                </div>
                <p className="mt-3 text-xs text-muted-foreground">
                    No {isTertiary ? "unit" : "subject"} load distribution yet.
                </p>
            </div>
        );
    }

    return (
        <div className="space-y-3.5">
            {buckets.map((bucket, idx) => {
                const pct =
                    maxCount > 0
                        ? Math.max(6, (bucket.count / maxCount) * 100)
                        : 0;
                const share =
                    totalCount > 0
                        ? Math.round((bucket.count / totalCount) * 100)
                        : 0;
                const active = hoveredKey === bucket.key;
                const dimmed = hoveredKey !== null && !active;

                return (
                    <div
                        key={bucket.key}
                        onMouseEnter={() => setHoveredKey(bucket.key)}
                        onMouseLeave={() => setHoveredKey(null)}
                        className={`space-y-1.5 rounded-lg px-2 py-1.5 transition-colors ${
                            active ? "bg-muted/50" : ""
                        } ${dimmed ? "opacity-50" : "opacity-100"}`}
                    >
                        <div className="flex items-center justify-between gap-3 text-xs leading-tight">
                            <div className="flex min-w-0 items-center gap-2">
                                <span className="truncate font-medium text-foreground">
                                    {bucket.label}
                                </span>
                                {bucket.code && (
                                    <span className="shrink-0 font-mono text-[11px] text-muted-foreground">
                                        {bucket.code}
                                    </span>
                                )}
                            </div>
                            <div className="flex shrink-0 items-center gap-2 tabular-nums">
                                <span className="font-mono font-semibold text-foreground">
                                    {bucket.count}
                                </span>
                                <span className="text-[11px] text-muted-foreground">
                                    {bucket.count === 1
                                        ? isTertiary
                                            ? "unit"
                                            : "subject"
                                        : isTertiary
                                          ? "units"
                                          : "subjects"}{" "}
                                    · {share}%
                                </span>
                            </div>
                        </div>
                        <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
                            <div
                                className="h-full rounded-full transition-all duration-300"
                                style={{
                                    width: `${pct}%`,
                                    backgroundColor:
                                        FALLBACK_COLORS[
                                            idx % FALLBACK_COLORS.length
                                        ],
                                }}
                            />
                        </div>
                    </div>
                );
            })}
        </div>
    );
}

/**
 * Self-contained interactive SVG donut chart for Upcoming Exams by Status.
 */
function ExamStatusDonutChart({ exams }: { exams: UpcomingExamProp[] }) {
    const [hoveredKey, setHoveredKey] = useState<string | null>(null);

    const buckets = useMemo(() => {
        const map = new Map<string, number>();
        for (const exam of exams) {
            const key = String(exam.status || "unknown").toLowerCase();
            map.set(key, (map.get(key) ?? 0) + 1);
        }
        return Array.from(map.entries())
            .map(([status, count], idx) => ({
                status,
                label: formatLabel(status),
                count,
                color:
                    STATUS_COLORS[status] ??
                    FALLBACK_COLORS[idx % FALLBACK_COLORS.length],
            }))
            .sort(
                (a, b) => b.count - a.count || a.label.localeCompare(b.label),
            );
    }, [exams]);

    const total = exams.length;

    if (total === 0) {
        return (
            <div className="flex flex-col items-center justify-center py-8 text-center">
                <div className="flex h-20 w-20 items-center justify-center rounded-full border-4 border-dashed border-border font-mono text-xs text-muted-foreground">
                    0
                </div>
                <p className="mt-3 text-xs text-muted-foreground">
                    No upcoming exam statuses to chart yet.
                </p>
            </div>
        );
    }

    const radius = 56;
    const strokeWidth = 17;
    const circumference = 2 * Math.PI * radius;
    let runningOffset = 0;

    const activeBucket = hoveredKey
        ? (buckets.find((b) => b.status === hoveredKey) ?? null)
        : null;
    const activeShare = activeBucket
        ? Math.round((activeBucket.count / total) * 100)
        : 100;

    return (
        <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative h-36 w-36 shrink-0">
                <svg
                    viewBox="0 0 152 152"
                    className="h-full w-full -rotate-90"
                    role="img"
                    aria-label="Upcoming exams by status"
                >
                    <circle
                        cx="76"
                        cy="76"
                        r={radius}
                        fill="none"
                        stroke="hsl(var(--muted))"
                        strokeWidth={strokeWidth}
                    />
                    {buckets.map((bucket) => {
                        const dash = (bucket.count / total) * circumference;
                        const offset = -runningOffset;
                        runningOffset += dash;
                        const isActive = hoveredKey === bucket.status;
                        const isDimmed = hoveredKey !== null && !isActive;

                        return (
                            <circle
                                key={bucket.status}
                                cx="76"
                                cy="76"
                                r={radius}
                                fill="none"
                                stroke={bucket.color}
                                strokeWidth={
                                    isActive ? strokeWidth + 3 : strokeWidth
                                }
                                strokeDasharray={`${Math.max(0, dash - 2)} ${circumference}`}
                                strokeDashoffset={offset}
                                className="cursor-pointer transition-all duration-200"
                                opacity={isDimmed ? 0.35 : 1}
                                onMouseEnter={() =>
                                    setHoveredKey(bucket.status)
                                }
                                onMouseLeave={() => setHoveredKey(null)}
                            />
                        );
                    })}
                </svg>

                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-3 text-center">
                    <span className="font-mono text-2xl font-semibold tabular-nums text-foreground">
                        {activeBucket ? activeBucket.count : total}
                    </span>
                    <span className="text-[11px] font-medium leading-tight text-muted-foreground">
                        {activeBucket
                            ? `${activeBucket.label} (${activeShare}%)`
                            : "Total exams"}
                    </span>
                </div>
            </div>

            <ul className="w-full space-y-2.5 text-xs">
                {buckets.map((bucket) => {
                    const share = Math.round((bucket.count / total) * 100);
                    const isActive = hoveredKey === bucket.status;
                    return (
                        <li
                            key={bucket.status}
                            onMouseEnter={() => setHoveredKey(bucket.status)}
                            onMouseLeave={() => setHoveredKey(null)}
                            className={`flex cursor-pointer items-center justify-between gap-3 rounded-lg px-2.5 py-1.5 transition-colors ${
                                isActive ? "bg-muted/60" : "hover:bg-muted/40"
                            }`}
                        >
                            <div className="flex min-w-0 items-center gap-2">
                                <span
                                    className="h-2.5 w-2.5 shrink-0 rounded-sm"
                                    style={{ backgroundColor: bucket.color }}
                                />
                                <span className="truncate font-medium text-foreground">
                                    {bucket.label}
                                </span>
                            </div>
                            <div className="flex shrink-0 items-center gap-2 tabular-nums">
                                <span className="font-mono font-semibold text-foreground">
                                    {bucket.count}
                                </span>
                                <span className="w-9 text-right font-mono text-[11px] text-muted-foreground">
                                    {share}%
                                </span>
                            </div>
                        </li>
                    );
                })}
            </ul>
        </div>
    );
}

function toClientPaginator<T>(
    rows: T[],
    page: number,
    perPage: number,
    path: string,
): LengthAwarePaginator<T> {
    const total = rows.length;
    const lastPage = Math.max(1, Math.ceil(total / perPage));
    const safePage = Math.min(Math.max(1, page), lastPage);
    const start = (safePage - 1) * perPage;
    const slice = rows.slice(start, start + perPage);

    return {
        data: slice,
        current_page: safePage,
        last_page: lastPage,
        per_page: perPage,
        total,
        from: total === 0 ? null : start + 1,
        to: total === 0 ? null : start + slice.length,
        path,
        first_page_url: `${path}?page=1`,
        last_page_url: `${path}?page=${lastPage}`,
        prev_page_url: safePage > 1 ? `${path}?page=${safePage - 1}` : null,
        next_page_url:
            safePage < lastPage ? `${path}?page=${safePage + 1}` : null,
        links: [],
    };
}

export default function TeachingDashboard({
    teacher,
    assignments,
    assignments_count,
    upcomingExams,
    upcoming_exams_count,
    pendingMarks,
    institution,
    user,
    institution_folder,
    role,
    is_tertiary_level,
    modules,
    onNavigate,
}: TeachingDashboardPageProps) {
    // ----------------------------------------------------------------------
    // Navigation — no hook needed. onNavigate overrides; otherwise Inertia.
    // ----------------------------------------------------------------------
    const nav = useCallback(
        (href: string, opts?: { preserveState?: boolean }) => {
            if (typeof onNavigate === "function") {
                onNavigate(href);
                return;
            }
            router.visit(href, {
                preserveScroll: opts?.preserveState ?? false,
                preserveState: opts?.preserveState ?? false,
            });
        },
        [onNavigate],
    );

    const hasAcademics = Boolean(modules?.academics);
    const hasExams = Boolean(modules?.exams);

    const unitLabel = is_tertiary_level ? "Unit" : "Subject";
    const unitLabelLower = is_tertiary_level ? "unit" : "subject";
    const unitLabelPlural = is_tertiary_level ? "Units" : "Subjects";
    const cohortLabel = is_tertiary_level ? "Cohort" : "Class";

    // ----------------------------------------------------------------------
    // Derived collections
    // ----------------------------------------------------------------------
    const uniqueClasses = useMemo(() => {
        const names = new Set<string>();
        for (const a of assignments) {
            if (a.class?.name) names.add(a.class.name);
        }
        return Array.from(names).sort((a, b) => a.localeCompare(b));
    }, [assignments]);

    const examStatuses = useMemo(() => {
        const set = new Set<string>();
        for (const e of upcomingExams) {
            if (e.status) set.add(String(e.status).toLowerCase());
        }
        return Array.from(set).sort();
    }, [upcomingExams]);

    const examTypeBuckets = useMemo(() => {
        const map = new Map<string, number>();
        for (const e of upcomingExams) {
            const key = String(e.exam_type || "other").toLowerCase();
            map.set(key, (map.get(key) ?? 0) + 1);
        }
        return Array.from(map.entries())
            .map(([type, count], idx) => ({
                type,
                label: formatLabel(type),
                count,
                color: FALLBACK_COLORS[idx % FALLBACK_COLORS.length],
            }))
            .sort(
                (a, b) => b.count - a.count || a.label.localeCompare(b.label),
            );
    }, [upcomingExams]);

    // ----------------------------------------------------------------------
    // Client-side DataTable state
    // ----------------------------------------------------------------------
    const [assignmentFilters, setAssignmentFilters] =
        useState<AssignmentFilters>({
            sort: "subject",
            dir: "asc",
            page: 1,
            per_page: 5,
            class_name: "",
        });

    const [examFilters, setExamFilters] = useState<ExamFilters>({
        sort: "start_date",
        dir: "asc",
        page: 1,
        per_page: 5,
        status: "",
    });

    const sortedAssignments = useMemo(() => {
        const className = assignmentFilters.class_name || "";
        const filtered = assignments.filter((a) =>
            !className ? true : (a.class?.name ?? "") === className,
        );
        const dir = assignmentFilters.dir === "desc" ? -1 : 1;
        const field = assignmentFilters.sort ?? "subject";

        return [...filtered].sort((a, b) => {
            if (field === "code") {
                return (
                    (a.subject?.code ?? "").localeCompare(
                        b.subject?.code ?? "",
                    ) * dir
                );
            }
            if (field === "class") {
                return (
                    (a.class?.name ?? "").localeCompare(b.class?.name ?? "") *
                    dir
                );
            }
            return (
                (a.subject?.name ?? "").localeCompare(b.subject?.name ?? "") *
                dir
            );
        });
    }, [
        assignments,
        assignmentFilters.class_name,
        assignmentFilters.sort,
        assignmentFilters.dir,
    ]);

    const sortedExams = useMemo(() => {
        const status = examFilters.status || "";
        const filtered = upcomingExams.filter((e) =>
            !status ? true : String(e.status).toLowerCase() === status,
        );
        const dir = examFilters.dir === "desc" ? -1 : 1;
        const field = examFilters.sort ?? "start_date";

        return [...filtered].sort((a, b) => {
            if (field === "name") return a.name.localeCompare(b.name) * dir;
            if (field === "type") {
                return (
                    String(a.exam_type).localeCompare(String(b.exam_type)) * dir
                );
            }
            if (field === "status") {
                return String(a.status).localeCompare(String(b.status)) * dir;
            }
            return (
                (a.start_date ?? "9999-12-31").localeCompare(
                    b.start_date ?? "9999-12-31",
                ) * dir
            );
        });
    }, [upcomingExams, examFilters.status, examFilters.sort, examFilters.dir]);

    const assignmentPaginator = useMemo(
        () =>
            toClientPaginator(
                sortedAssignments,
                Number(assignmentFilters.page ?? 1),
                Number(assignmentFilters.per_page ?? 5),
                ASSIGNMENTS_ROUTE.url(),
            ),
        [sortedAssignments, assignmentFilters.page, assignmentFilters.per_page],
    );

    const examPaginator = useMemo(
        () =>
            toClientPaginator(
                sortedExams,
                Number(examFilters.page ?? 1),
                Number(examFilters.per_page ?? 5),
                EXAMS_ROUTE.url(),
            ),
        [sortedExams, examFilters.page, examFilters.per_page],
    );

    const assignmentColumns = useMemo<
        DataTableColumn<TeachingAssignmentProp>[]
    >(
        () => [
            {
                key: "subject",
                label: unitLabel,
                sortable: true,
                sortKey: "subject",
                className: "font-medium text-foreground whitespace-nowrap",
                cell: (row) => row.subject?.name ?? "—",
            },
            {
                key: "code",
                label: "Code",
                sortable: true,
                sortKey: "code",
                className:
                    "font-mono text-xs text-muted-foreground whitespace-nowrap",
                cell: (row) => row.subject?.code ?? "—",
            },
            {
                key: "class",
                label: cohortLabel,
                sortable: true,
                sortKey: "class",
                className: "text-xs text-muted-foreground whitespace-nowrap",
                cell: (row) => row.class?.name ?? "—",
            },
        ],
        [unitLabel, cohortLabel],
    );

    const examColumns = useMemo<DataTableColumn<UpcomingExamProp>[]>(
        () => [
            {
                key: "name",
                label: "Exam",
                sortable: true,
                sortKey: "name",
                className: "whitespace-nowrap",
                cell: (row) => (
                    <div>
                        <div className="font-medium text-foreground whitespace-nowrap">
                            {row.name}
                        </div>
                        <div className="font-mono text-[11px] text-muted-foreground whitespace-nowrap">
                            {row.code}
                        </div>
                    </div>
                ),
            },
            {
                key: "type",
                label: "Type",
                sortable: true,
                sortKey: "type",
                className: "text-xs text-muted-foreground whitespace-nowrap",
                cell: (row) => formatLabel(row.exam_type),
            },
            {
                key: "schedule",
                label: "Schedule",
                sortable: true,
                sortKey: "start_date",
                className:
                    "font-mono text-xs text-muted-foreground tabular-nums whitespace-nowrap",
                cell: (row) => (
                    <>
                        {row.start_date ? formatIsoDate(row.start_date) : "—"}
                        {row.end_date
                            ? ` → ${formatIsoDate(row.end_date)}`
                            : ""}
                    </>
                ),
            },
            {
                key: "status",
                label: "Status",
                sortable: true,
                sortKey: "status",
                className: "text-xs whitespace-nowrap",
                cell: (row) => {
                    const key = String(row.status ?? "").toLowerCase();
                    return (
                        <span
                            className={
                                EXAM_STATUS_TONE[key] ??
                                "text-muted-foreground capitalize"
                            }
                        >
                            {formatLabel(row.status)}
                        </span>
                    );
                },
            },
        ],
        [],
    );

    // ----------------------------------------------------------------------
    // Stat cards — memoized so downstream (PDF) can depend on them
    // ----------------------------------------------------------------------
    const statCards = useMemo<StatCardData[]>(() => {
        const cards: StatCardData[] = [];
        if (hasAcademics) {
            cards.push(
                {
                    id: "assignments",
                    title: `${unitLabelPlural} assigned`,
                    value: assignments_count,
                    icon: GraduationCap,
                    description: "Active teaching allocations",
                },
                {
                    id: "cohorts",
                    title: is_tertiary_level
                        ? "Cohorts covered"
                        : "Classes covered",
                    value: uniqueClasses.length,
                    icon: Layers,
                    description: `Distinct ${is_tertiary_level ? "cohorts" : "classes"} loaded`,
                },
            );
        }
        if (hasExams) {
            cards.push(
                {
                    id: "upcoming-exams",
                    title: "Upcoming exams",
                    value: upcoming_exams_count,
                    icon: BookOpen,
                    description: "Scheduled & active windows",
                },
                {
                    id: "pending-marks",
                    title: "Pending marks",
                    value: pendingMarks,
                    icon: ClipboardList,
                    description:
                        pendingMarks > 0
                            ? "Draft entries awaiting submission"
                            : "All marks submitted",
                    tone: pendingMarks > 0 ? "warning" : "success",
                },
            );
        }
        if (cards.length === 0) {
            cards.push({
                id: "profile",
                title: "Employee #",
                value: teacher?.employee_number ?? "—",
                icon: Users,
            });
        }
        return cards;
    }, [
        hasAcademics,
        hasExams,
        unitLabelPlural,
        assignments_count,
        uniqueClasses.length,
        is_tertiary_level,
        upcoming_exams_count,
        pendingMarks,
        teacher?.employee_number,
    ]);

    const statCardsForPdf = useMemo(
        () =>
            statCards.map((c) => ({
                title: String(c.title ?? ""),
                value: String(c.value ?? ""),
                description:
                    typeof c.description === "string" ? c.description : "",
            })),
        [statCards],
    );

    const hasAnyExportData =
        statCardsForPdf.length > 0 ||
        assignments.length > 0 ||
        upcomingExams.length > 0;

    // ----------------------------------------------------------------------
    // PDF export
    // ----------------------------------------------------------------------
    const exportTeachingPdf = useCallback(async () => {
        if (!hasAnyExportData) {
            toast.info("There is no teaching data to export yet.");
            return;
        }

        const kpis: PdfKpi[] = statCardsForPdf.map((c) => ({
            title: c.title,
            value: c.value,
            sub: c.description,
        }));

        const sections: PdfSection[] = [];

        // Teaching load by class/cohort
        if (hasAcademics && assignments.length > 0) {
            const loadMap = new Map<
                string,
                { name: string; code: string; count: number }
            >();
            for (const a of assignments) {
                const label = a.class?.name?.trim() || "Unassigned";
                const code = a.class?.code?.trim() || "";
                const key = a.class?.id != null ? String(a.class.id) : label;
                const existing = loadMap.get(key);
                if (existing) existing.count += 1;
                else loadMap.set(key, { name: label, code, count: 1 });
            }
            const loadRows = Array.from(loadMap.values()).sort(
                (a, b) => b.count - a.count || a.name.localeCompare(b.name),
            );

            sections.push({
                type: "table",
                title: `Teaching Load by ${cohortLabel}`,
                columns: [
                    { header: cohortLabel, weight: 1.6 },
                    { header: "Code", weight: 1 },
                    {
                        header: `${unitLabelPlural}`,
                        weight: 1,
                        align: "right",
                    },
                ],
                rows: loadRows.map((b) => [b.name, b.code || "—", b.count]),
            });
        }

        // Exam pipeline
        if (hasExams && upcomingExams.length > 0) {
            const statusMap = new Map<string, number>();
            for (const e of upcomingExams) {
                const key = String(e.status || "unknown").toLowerCase();
                statusMap.set(key, (statusMap.get(key) ?? 0) + 1);
            }
            const statusRows = Array.from(statusMap.entries()).sort(
                (a, b) => b[1] - a[1],
            );

            sections.push({
                type: "table",
                title: "Exam Pipeline by Status",
                columns: [
                    { header: "Status", weight: 1.5 },
                    { header: "Count", weight: 1, align: "right" },
                ],
                rows: statusRows.map(([status, count]) => [
                    formatLabel(status),
                    count,
                ]),
            });

            if (examTypeBuckets.length > 0) {
                sections.push({
                    type: "table",
                    title: "Exam Mix by Type",
                    columns: [
                        { header: "Type", weight: 1.5 },
                        { header: "Count", weight: 1, align: "right" },
                    ],
                    rows: examTypeBuckets.map((b) => [b.label, b.count]),
                });
            }
        }

        // Gradebook status note
        if (hasExams) {
            sections.push({
                type: "note",
                title: "Gradebook Status",
                body:
                    pendingMarks > 0
                        ? `${pendingMarks} draft ${pendingMarks === 1 ? "mark" : "marks"} awaiting submission. Draft marks must be submitted before exam results can be published.`
                        : "All marks have been submitted. The gradebook is up to date.",
            });
        }

        // Assignments table
        if (hasAcademics && sortedAssignments.length > 0) {
            sections.push({
                type: "table",
                title: `${unitLabel} Assignments`,
                columns: [
                    { header: unitLabel, weight: 2 },
                    { header: "Code", weight: 1 },
                    { header: cohortLabel, weight: 1.4 },
                ],
                rows: sortedAssignments.map((a) => [
                    a.subject?.name ?? "—",
                    a.subject?.code ?? "—",
                    a.class?.name ?? "—",
                ]),
            });
        }

        // Upcoming exams table
        if (hasExams && sortedExams.length > 0) {
            sections.push({
                type: "table",
                title: "Upcoming Exams",
                columns: [
                    { header: "Exam", weight: 1.8 },
                    { header: "Type", weight: 1 },
                    { header: "Schedule", weight: 1.4 },
                    { header: "Status", weight: 1 },
                ],
                rows: sortedExams.map((e) => [
                    e.name,
                    formatLabel(e.exam_type),
                    `${e.start_date ? formatIsoDate(e.start_date) : "—"}${
                        e.end_date ? ` → ${formatIsoDate(e.end_date)}` : ""
                    }`,
                    formatLabel(e.status),
                ]),
            });
        }

        const filename = `teaching-dashboard-${new Date()
            .toISOString()
            .slice(0, 10)}`;

        const result = await generatePdfReport({
            title: is_tertiary_level
                ? "Lecturer Dashboard Report"
                : "Teacher Dashboard Report",
            subtitle: [teacher?.employee_number, user.role_label]
                .filter(Boolean)
                .join(" · "),
            institution: {
                name: institution.name || "Institution",
            },
            generatedBy: user.name || undefined,
            filename,
            kpis,
            sections,
        });

        if (!result.ok) {
            toast.error(result.error);
        }
    }, [
        hasAnyExportData,
        hasAcademics,
        hasExams,
        statCardsForPdf,
        assignments,
        upcomingExams,
        examTypeBuckets,
        pendingMarks,
        sortedAssignments,
        sortedExams,
        unitLabel,
        unitLabelPlural,
        cohortLabel,
        is_tertiary_level,
        teacher?.employee_number,
        user.role_label,
        user.name,
        institution.name,
    ]);

    // ----------------------------------------------------------------------
    // Quick actions
    // ----------------------------------------------------------------------
    const quickActions = useMemo<QuickActionItem[]>(() => {
        const items: QuickActionItem[] = [
            {
                id: "attendance",
                label: "Mark register",
                icon: CheckSquare,
                href: "/attendance",
            },
            {
                id: "marks",
                label: "Enter marks",
                icon: ClipboardList,
                href: "/exams/marks?status=draft",
            },
            {
                id: "schedule",
                label: "Exam schedule",
                icon: BookOpen,
                href: exams.index().url,
            },
            {
                id: "leave",
                label: "Request leave",
                icon: Calendar,
                href: "/hr/leave",
            },
            {
                id: "export",
                label: "Export PDF",
                icon: Download,
                onClick: () => {
                    void exportTeachingPdf();
                },
                disabled: !hasAnyExportData,
            },
        ];
        return items.filter((a) => {
            if (a.id === "attendance") return hasAcademics;
            if (a.id === "marks" || a.id === "schedule") return hasExams;
            return true; // leave + export always visible
        });
    }, [hasAcademics, hasExams, exportTeachingPdf, hasAnyExportData]);

    const handleQuickAction = useCallback(
        (action: QuickActionItem) => {
            if (action.disabled) return;
            if (typeof action.onClick === "function") {
                action.onClick();
                return;
            }
            if (action.href) nav(action.href);
        },
        [nav],
    );

    // ----------------------------------------------------------------------
    // Salutation
    // ----------------------------------------------------------------------
    const summaryParts: string[] = [];
    if (hasAcademics && assignments_count > 0) {
        summaryParts.push(
            `${assignments_count} ${unitLabelLower} ${assignments_count === 1 ? "assignment" : "assignments"}`,
        );
    }
    if (hasExams && upcoming_exams_count > 0) {
        summaryParts.push(
            `${upcoming_exams_count} upcoming ${upcoming_exams_count === 1 ? "exam" : "exams"}`,
        );
    }
    if (hasExams && pendingMarks > 0) {
        summaryParts.push(
            `${pendingMarks} mark${pendingMarks === 1 ? "" : "s"} pending`,
        );
    }

    const salutationSummary = (
        <>
            {summaryParts.length > 0
                ? `${summaryParts.join(" · ")}.`
                : "No teaching activity recorded yet."}
        </>
    );

    const salutationFooter = (
        <>
            {teacher?.employee_number && (
                <SalutationFooterItem>
                    {teacher.employee_number}
                </SalutationFooterItem>
            )}
            {hasAcademics && (
                <SalutationFooterItem
                    separator={Boolean(teacher?.employee_number)}
                >
                    {assignments_count} {unitLabelPlural.toLowerCase()}
                </SalutationFooterItem>
            )}
            {hasExams && (
                <SalutationFooterItem
                    separator={
                        Boolean(teacher?.employee_number) || hasAcademics
                    }
                >
                    {pendingMarks} pending marks
                </SalutationFooterItem>
            )}
        </>
    );

    return (
        <DashboardShell
            institution={institution}
            user={user}
            institution_folder={institution_folder}
            role={role}
            title={
                is_tertiary_level ? "Lecturer dashboard" : "Teacher dashboard"
            }
            subtitle={user.role_label}
        >
            <section className="space-y-4">
                <SalutationCard
                    userName={user.name}
                    institutionName={institution.name}
                    bannerUrl={institution.banner_url}
                    meta={[teacher?.employee_number, user.role_label]}
                    summary={salutationSummary}
                    footer={salutationFooter}
                />

                {/* Module-aware quick action strip */}
                <div
                    className={`grid gap-3 items-stretch ${
                        quickActions.length >= 4
                            ? "grid-cols-2 sm:grid-cols-4"
                            : quickActions.length === 3
                              ? "grid-cols-1 sm:grid-cols-3"
                              : "grid-cols-2"
                    }`}
                >
                    {quickActions.map((action) => {
                        const Icon = action.icon;
                        return (
                            <button
                                key={action.id}
                                type="button"
                                disabled={action.disabled}
                                onClick={() => handleQuickAction(action)}
                                className="flex h-full min-h-[44px] items-center justify-center gap-2 rounded-xl border border-border bg-card px-3.5 py-3 text-xs font-medium text-foreground transition-colors whitespace-nowrap hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:border-border disabled:hover:text-foreground"
                            >
                                <Icon className="w-3.5 h-3.5 shrink-0" />
                                <span className="truncate">{action.label}</span>
                            </button>
                        );
                    })}
                </div>
            </section>

            {statCards.length > 0 && (
                <StatsCards
                    data={statCards}
                    cols={Math.min(4, statCards.length) as 1 | 2 | 3 | 4}
                    staggerDelay={0.06}
                />
            )}

            {(hasAcademics || hasExams) && (
                <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                    {hasAcademics && (
                        <div
                            className={`${
                                hasExams ? "lg:col-span-6" : "lg:col-span-12"
                            } flex flex-col justify-between gap-4 rounded-xl border border-border bg-card p-6`}
                        >
                            <div className="flex items-start justify-between gap-3">
                                <div className="min-w-0">
                                    <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                                        <Layers className="w-4 h-4 text-primary" />
                                        Teaching load by{" "}
                                        {cohortLabel.toLowerCase()}
                                    </h2>
                                    <p className="mt-0.5 text-xs text-muted-foreground">
                                        Distribution of assigned{" "}
                                        {unitLabelPlural.toLowerCase()} across{" "}
                                        {is_tertiary_level
                                            ? "cohorts"
                                            : "classes"}
                                    </p>
                                </div>
                                <span className="shrink-0 font-mono text-xs tabular-nums whitespace-nowrap text-muted-foreground">
                                    {assignments.length} loaded
                                </span>
                            </div>
                            <TeachingLoadBarChart
                                assignments={assignments}
                                isTertiary={is_tertiary_level}
                            />
                        </div>
                    )}

                    {hasExams && (
                        <div
                            className={`${
                                hasAcademics
                                    ? "lg:col-span-6"
                                    : "lg:col-span-12"
                            } flex flex-col justify-between gap-5 rounded-xl border border-border bg-card p-6`}
                        >
                            <div className="flex items-start justify-between gap-3">
                                <div className="min-w-0">
                                    <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                                        <BookOpen className="w-4 h-4 text-primary" />
                                        Exam pipeline & types
                                    </h2>
                                    <p className="mt-0.5 text-xs text-muted-foreground">
                                        Upcoming assessments grouped by status
                                        and type
                                    </p>
                                </div>
                                <span className="shrink-0 font-mono text-xs tabular-nums whitespace-nowrap text-muted-foreground">
                                    {upcomingExams.length} loaded
                                </span>
                            </div>

                            <ExamStatusDonutChart exams={upcomingExams} />

                            {examTypeBuckets.length > 0 && (
                                <div className="space-y-2.5 border-t border-border pt-4">
                                    <div className="flex items-center justify-between text-xs">
                                        <span className="font-medium text-muted-foreground">
                                            Mix by exam type
                                        </span>
                                        <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
                                            {upcomingExams.length} total
                                        </span>
                                    </div>
                                    <div className="flex h-2.5 w-full gap-px overflow-hidden rounded-full bg-muted">
                                        {examTypeBuckets.map((bucket) => (
                                            <div
                                                key={bucket.type}
                                                style={{
                                                    width: `${(bucket.count / upcomingExams.length) * 100}%`,
                                                    backgroundColor:
                                                        bucket.color,
                                                }}
                                                title={`${bucket.label}: ${bucket.count}`}
                                            />
                                        ))}
                                    </div>
                                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
                                        {examTypeBuckets.map((bucket) => (
                                            <span
                                                key={bucket.type}
                                                className="inline-flex items-center gap-1.5"
                                            >
                                                <span
                                                    className="h-2 w-2 shrink-0 rounded-sm"
                                                    style={{
                                                        backgroundColor:
                                                            bucket.color,
                                                    }}
                                                />
                                                <span>{bucket.label}</span>
                                                <span className="font-mono tabular-nums">
                                                    {bucket.count}
                                                </span>
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                </section>
            )}

            {hasExams && (
                <section
                    className={`flex flex-col justify-between gap-4 rounded-xl border p-5 sm:flex-row sm:items-center ${
                        pendingMarks > 0
                            ? "border-amber-200 bg-amber-50/70"
                            : "border-border bg-card"
                    }`}
                >
                    <div className="flex items-start gap-3">
                        <div
                            className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                                pendingMarks > 0
                                    ? "bg-amber-100 text-amber-700"
                                    : "bg-primary/10 text-primary"
                            }`}
                        >
                            {pendingMarks > 0 ? (
                                <AlertCircle className="h-4 w-4" />
                            ) : (
                                <CheckCircle2 className="h-4 w-4" />
                            )}
                        </div>
                        <div className="min-w-0">
                            <p className="text-sm font-semibold text-foreground">
                                {pendingMarks > 0
                                    ? `${pendingMarks} draft ${pendingMarks === 1 ? "mark" : "marks"} awaiting submission`
                                    : "Gradebook is up to date"}
                            </p>
                            <p className="mt-0.5 text-xs text-muted-foreground">
                                {pendingMarks > 0
                                    ? "Draft marks must be submitted before exam results can be published."
                                    : "No draft marks are currently awaiting submission."}
                            </p>
                        </div>
                    </div>
                    <Button
                        type="button"
                        size="sm"
                        variant={pendingMarks > 0 ? "default" : "outline"}
                        onClick={() =>
                            nav(
                                pendingMarks > 0
                                    ? "/exams/marks?status=draft"
                                    : "/exams/marks",
                            )
                        }
                        className="shrink-0 whitespace-nowrap"
                    >
                        Open gradebook
                    </Button>
                </section>
            )}

            {(hasAcademics || hasExams) && (
                <section className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
                    {hasAcademics && (
                        <div
                            className={`${
                                hasExams ? "xl:col-span-6" : "xl:col-span-12"
                            } overflow-hidden rounded-xl border border-border bg-card`}
                        >
                            <div className="flex items-center justify-between gap-3 border-b border-border px-6 py-4">
                                <div className="min-w-0">
                                    <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                                        <GraduationCap className="w-4 h-4 text-primary" />
                                        {unitLabel} assignments
                                    </h2>
                                    <p className="mt-0.5 text-xs tabular-nums text-muted-foreground">
                                        {assignments.length < assignments_count
                                            ? `Showing ${assignments.length} of ${assignments_count} active`
                                            : `${assignments_count} active ${assignments_count === 1 ? "assignment" : "assignments"}`}
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => nav(ASSIGNMENTS_ROUTE.url())}
                                    className="shrink-0 text-xs font-medium whitespace-nowrap text-primary hover:underline"
                                >
                                    View all
                                </button>
                            </div>

                            <DataTable<
                                TeachingAssignmentProp,
                                AssignmentFilters
                            >
                                className="rounded-none border-0"
                                paginator={assignmentPaginator}
                                filters={assignmentFilters}
                                columns={assignmentColumns}
                                routeAction={ASSIGNMENTS_ROUTE}
                                rowKey={(row) => row.id}
                                density="compact"
                                verticalAlign="middle"
                                defaultSort="subject"
                                defaultDir="asc"
                                pageSizeOptions={[5, 10]}
                                showSearch={false}
                                showFilters={
                                    assignments.length > 0 &&
                                    uniqueClasses.length > 1
                                }
                                emptyIcon={GraduationCap}
                                emptyTitle={`No ${unitLabelLower} assignments`}
                                emptyDescription="No active teaching assignments found for your account."
                                toolbar={
                                    uniqueClasses.length > 1 ? (
                                        <Select
                                            value={
                                                assignmentFilters.class_name ||
                                                "all"
                                            }
                                            onValueChange={(value) =>
                                                setAssignmentFilters(
                                                    (prev) => ({
                                                        ...prev,
                                                        class_name:
                                                            value === "all"
                                                                ? ""
                                                                : value,
                                                        page: 1,
                                                    }),
                                                )
                                            }
                                        >
                                            <SelectTrigger className="h-8 w-[160px] border-border bg-background text-xs">
                                                <SelectValue
                                                    placeholder={`All ${is_tertiary_level ? "cohorts" : "classes"}`}
                                                />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem
                                                    value="all"
                                                    className="text-xs"
                                                >
                                                    All{" "}
                                                    {is_tertiary_level
                                                        ? "cohorts"
                                                        : "classes"}
                                                </SelectItem>
                                                {uniqueClasses.map((name) => (
                                                    <SelectItem
                                                        key={name}
                                                        value={name}
                                                        className="text-xs"
                                                    >
                                                        {name}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    ) : undefined
                                }
                                actions={(row) => (
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon"
                                        className="h-8 w-8"
                                        title="Open assignment"
                                        aria-label={`Open ${row.subject?.name ?? "assignment"}`}
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            nav(
                                                `${ASSIGNMENTS_ROUTE.url()}/${row.id}`,
                                            );
                                        }}
                                    >
                                        <Eye className="h-4 w-4" />
                                    </Button>
                                )}
                                onRowClick={(row) =>
                                    nav(`${ASSIGNMENTS_ROUTE.url()}/${row.id}`)
                                }
                                onChange={(patch) =>
                                    setAssignmentFilters((prev) => ({
                                        ...prev,
                                        ...patch,
                                        class_name:
                                            "class_name" in patch
                                                ? String(patch.class_name ?? "")
                                                : patch.sort === "subject" &&
                                                    patch.dir === "asc"
                                                  ? ""
                                                  : prev.class_name,
                                        page: Number(patch.page) || 1,
                                    }))
                                }
                                onPageChange={(page) =>
                                    setAssignmentFilters((prev) => ({
                                        ...prev,
                                        page,
                                    }))
                                }
                            />
                        </div>
                    )}

                    {hasExams && (
                        <div
                            className={`${
                                hasAcademics
                                    ? "xl:col-span-6"
                                    : "xl:col-span-12"
                            } overflow-hidden rounded-xl border border-border bg-card`}
                        >
                            <div className="flex items-center justify-between gap-3 border-b border-border px-6 py-4">
                                <div className="min-w-0">
                                    <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                                        <BookOpen className="w-4 h-4 text-primary" />
                                        Upcoming exams
                                    </h2>
                                    <p className="mt-0.5 text-xs tabular-nums text-muted-foreground">
                                        {upcomingExams.length <
                                        upcoming_exams_count
                                            ? `Showing ${upcomingExams.length} of ${upcoming_exams_count} upcoming`
                                            : `${upcoming_exams_count} upcoming ${upcoming_exams_count === 1 ? "exam" : "exams"}`}
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => nav(exams.index().url)}
                                    className="shrink-0 text-xs font-medium whitespace-nowrap text-primary hover:underline"
                                >
                                    View all
                                </button>
                            </div>

                            <DataTable<UpcomingExamProp, ExamFilters>
                                className="rounded-none border-0"
                                paginator={examPaginator}
                                filters={examFilters}
                                columns={examColumns}
                                routeAction={EXAMS_ROUTE}
                                rowKey={(row) => row.id}
                                density="compact"
                                verticalAlign="middle"
                                defaultSort="start_date"
                                defaultDir="asc"
                                pageSizeOptions={[5, 10]}
                                showSearch={false}
                                showFilters={
                                    upcomingExams.length > 0 &&
                                    examStatuses.length > 1
                                }
                                emptyIcon={BookOpen}
                                emptyTitle="No upcoming exams"
                                emptyDescription="No exams are currently scheduled for your account."
                                toolbar={
                                    examStatuses.length > 1 ? (
                                        <Select
                                            value={examFilters.status || "all"}
                                            onValueChange={(value) =>
                                                setExamFilters((prev) => ({
                                                    ...prev,
                                                    status:
                                                        value === "all"
                                                            ? ""
                                                            : value,
                                                    page: 1,
                                                }))
                                            }
                                        >
                                            <SelectTrigger className="h-8 w-[150px] border-border bg-background text-xs">
                                                <SelectValue placeholder="All statuses" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem
                                                    value="all"
                                                    className="text-xs"
                                                >
                                                    All statuses
                                                </SelectItem>
                                                {examStatuses.map((st) => (
                                                    <SelectItem
                                                        key={st}
                                                        value={st}
                                                        className="text-xs"
                                                    >
                                                        {formatLabel(st)}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    ) : undefined
                                }
                                actions={(row) => (
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon"
                                        className="h-8 w-8"
                                        title="Open exam"
                                        aria-label={`Open ${row.name}`}
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            nav(
                                                exams.show({
                                                    exam: row.id,
                                                }).url,
                                            );
                                        }}
                                    >
                                        <Eye className="h-4 w-4" />
                                    </Button>
                                )}
                                onRowClick={(row) =>
                                    nav(exams.show({ exam: row.id }).url)
                                }
                                onChange={(patch) =>
                                    setExamFilters((prev) => ({
                                        ...prev,
                                        ...patch,
                                        status:
                                            "status" in patch
                                                ? String(patch.status ?? "")
                                                : patch.sort === "start_date" &&
                                                    patch.dir === "asc"
                                                  ? ""
                                                  : prev.status,
                                        page: Number(patch.page) || 1,
                                    }))
                                }
                                onPageChange={(page) =>
                                    setExamFilters((prev) => ({
                                        ...prev,
                                        page,
                                    }))
                                }
                            />
                        </div>
                    )}
                </section>
            )}

            {!hasAcademics && !hasExams && (
                <EmptyState
                    title="No modules active"
                    description="Your institution has not enabled any teaching modules yet."
                />
            )}
        </DashboardShell>
    );
}

TeachingDashboard.layout = {
    breadcrumbs: [{ title: "Dashboard", href: "/dashboard" }],
};
