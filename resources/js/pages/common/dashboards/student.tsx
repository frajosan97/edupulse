import { useCallback, useMemo, useState } from "react";
import {
    Award,
    BookOpen,
    Calendar,
    ClipboardList,
    Download,
    Eye,
    GraduationCap,
    IdCard,
    Layers,
    Receipt,
    Upload,
    Wallet,
} from "lucide-react";
import { router } from "@inertiajs/react";
import { toast } from "sonner";
import type { StudentDashboardProps, StudentMarkProp } from "@/types/dashboard";
import type {
    DataTableColumn,
    DataTableFilters,
    LengthAwarePaginator,
} from "@/types/data-table";
import { formatMoney } from "@/lib/formatters";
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

// Wayfinder routes
import feeInvoices from "@/routes/fee-invoices";

type StudentDashboardPageProps = StudentDashboardProps & {
    currencySymbol?: string;
    onNavigate?: (href: string) => void;
};

type MarkFilters = DataTableFilters & { status?: string };

type QuickActionItem = {
    id: string;
    label: string;
    icon: typeof Calendar;
    href?: string;
    onClick?: () => void;
    disabled?: boolean;
};

// Routes without a Wayfinder module yet — kept as plain URLs
const MARKS_ROUTE = { url: () => "/exams/marks" };

const GRADE_COLORS = [
    "#0F5C4D",
    "#2563EB",
    "#0D9488",
    "#D97706",
    "#475569",
    "#DC2626",
];

const MARK_STATUS_TONE: Record<string, string> = {
    published: "text-primary font-medium",
    approved: "text-primary font-medium",
    final: "text-primary font-medium",
    submitted: "text-blue-700 font-medium",
    draft: "text-amber-700 font-medium",
    pending: "text-amber-700 font-medium",
    rejected: "text-destructive font-medium",
};

function formatLabel(value: string | null | undefined): string {
    const clean = String(value ?? "")
        .replace(/[_-]+/g, " ")
        .trim();
    if (!clean) return "—";
    return clean.replace(/\b\w/g, (c) => c.toUpperCase());
}

/* -------------------------------------------------------------------------- */
/* Exam performance chart                                                     */
/* -------------------------------------------------------------------------- */

function ExamPerformanceChart({ marks }: { marks: StudentMarkProp[] }) {
    const [hoveredId, setHoveredId] = useState<number | null>(null);

    const validMarks = useMemo(
        () =>
            marks.filter(
                (m) =>
                    m.percentage != null &&
                    Number.isFinite(Number(m.percentage)),
            ),
        [marks],
    );

    const average = useMemo(() => {
        if (validMarks.length === 0) return 0;
        const sum = validMarks.reduce(
            (acc, m) => acc + Math.max(0, Math.min(100, Number(m.percentage))),
            0,
        );
        return sum / validMarks.length;
    }, [validMarks]);

    const gradeBuckets = useMemo(() => {
        const map = new Map<string, number>();
        for (const m of marks) {
            const key =
                String(m.grade ?? "")
                    .trim()
                    .toUpperCase() || "—";
            map.set(key, (map.get(key) ?? 0) + 1);
        }
        return Array.from(map.entries())
            .map(([grade, count], idx) => ({
                grade,
                count,
                color: GRADE_COLORS[idx % GRADE_COLORS.length],
            }))
            .sort((a, b) => a.grade.localeCompare(b.grade));
    }, [marks]);

    if (validMarks.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center py-10 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
                    <Award className="h-5 w-5" />
                </div>
                <p className="mt-3 text-xs text-muted-foreground">
                    Exam score trend will appear once results are recorded.
                </p>
            </div>
        );
    }

    const chartW = 540;
    const chartH = 196;
    const padL = 34;
    const padR = 14;
    const padT = 18;
    const padB = 34;
    const plotW = chartW - padL - padR;
    const plotH = chartH - padT - padB;
    const yTicks = [0, 25, 50, 75, 100];
    const slotW = plotW / validMarks.length;
    const barW = Math.min(44, Math.max(16, slotW * 0.56));
    const avgY = padT + plotH - (average / 100) * plotH;

    const activeMark =
        hoveredId != null
            ? (validMarks.find((m) => m.id === hoveredId) ?? null)
            : null;

    return (
        <div className="space-y-4">
            <div className="flex min-h-[24px] flex-wrap items-center justify-between gap-2 text-xs">
                {activeMark ? (
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-foreground">
                        <span className="font-semibold">
                            {activeMark.exam ?? "Exam"}
                        </span>
                        <span className="font-mono font-semibold tabular-nums text-primary">
                            {Number(activeMark.percentage).toFixed(1)}%
                        </span>
                        <span>Grade {activeMark.grade ?? "—"}</span>
                        {activeMark.position != null && (
                            <span className="font-mono tabular-nums text-muted-foreground">
                                Rank {activeMark.position}/
                                {activeMark.class_size ?? "?"}
                            </span>
                        )}
                    </div>
                ) : (
                    <span className="text-muted-foreground">
                        Hover any bar to inspect score and class rank
                    </span>
                )}
                <span className="shrink-0 font-mono text-xs font-medium tabular-nums text-primary">
                    Avg {average.toFixed(1)}%
                </span>
            </div>

            <div className="w-full overflow-x-auto">
                <svg
                    viewBox={`0 0 ${chartW} ${chartH}`}
                    className="h-auto w-full min-w-[320px]"
                    role="img"
                    aria-label="Recent exam percentage scores"
                >
                    {yTicks.map((tick) => {
                        const y = padT + plotH - (tick / 100) * plotH;
                        return (
                            <g key={tick}>
                                <line
                                    x1={padL}
                                    x2={chartW - padR}
                                    y1={y}
                                    y2={y}
                                    stroke="hsl(var(--border))"
                                    strokeWidth={1}
                                />
                                <text
                                    x={padL - 8}
                                    y={y + 3.5}
                                    textAnchor="end"
                                    className="fill-muted-foreground font-mono text-[10px]"
                                >
                                    {tick}
                                </text>
                            </g>
                        );
                    })}

                    {validMarks.map((mark, idx) => {
                        const val = Math.max(
                            0,
                            Math.min(100, Number(mark.percentage)),
                        );
                        const h = (val / 100) * plotH;
                        const cx = padL + idx * slotW + slotW / 2;
                        const x = cx - barW / 2;
                        const y = padT + plotH - h;
                        const isActive = hoveredId === mark.id;
                        const isDimmed = hoveredId != null && !isActive;
                        const shortLabel = (mark.exam ?? `E${idx + 1}`).slice(
                            0,
                            10,
                        );

                        return (
                            <g
                                key={mark.id}
                                onMouseEnter={() => setHoveredId(mark.id)}
                                onMouseLeave={() => setHoveredId(null)}
                                className="cursor-pointer"
                                opacity={isDimmed ? 0.45 : 1}
                            >
                                <rect
                                    x={x}
                                    y={y}
                                    width={barW}
                                    height={Math.max(2, h)}
                                    rx={4}
                                    fill={isActive ? "#0B463B" : "#0F5C4D"}
                                    className="transition-all duration-200"
                                />
                                <text
                                    x={cx}
                                    y={Math.max(padT + 10, y - 5)}
                                    textAnchor="middle"
                                    className="fill-foreground font-mono text-[9.5px] font-medium"
                                >
                                    {val.toFixed(0)}%
                                </text>
                                <text
                                    x={cx}
                                    y={chartH - 12}
                                    textAnchor="middle"
                                    className="fill-muted-foreground text-[10px]"
                                >
                                    {shortLabel}
                                </text>
                            </g>
                        );
                    })}

                    <line
                        x1={padL}
                        x2={chartW - padR}
                        y1={avgY}
                        y2={avgY}
                        stroke="#D97706"
                        strokeWidth={1.5}
                        strokeDasharray="4 4"
                    />
                </svg>
            </div>

            {gradeBuckets.length > 0 && (
                <div className="space-y-2.5 border-t border-border pt-4">
                    <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-muted-foreground">
                            Grade distribution
                        </span>
                        <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
                            {marks.length}{" "}
                            {marks.length === 1 ? "exam" : "exams"}
                        </span>
                    </div>
                    <div className="flex h-2.5 w-full gap-px overflow-hidden rounded-full bg-muted">
                        {gradeBuckets.map((b) => (
                            <div
                                key={b.grade}
                                style={{
                                    width: `${(b.count / marks.length) * 100}%`,
                                    backgroundColor: b.color,
                                }}
                                title={`Grade ${b.grade}: ${b.count}`}
                            />
                        ))}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
                        {gradeBuckets.map((b) => (
                            <span
                                key={b.grade}
                                className="inline-flex items-center gap-1.5"
                            >
                                <span
                                    className="h-2 w-2 shrink-0 rounded-sm"
                                    style={{ backgroundColor: b.color }}
                                />
                                <span className="font-medium text-foreground">
                                    {b.grade}
                                </span>
                                <span className="font-mono tabular-nums">
                                    {b.count}
                                </span>
                            </span>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}

/* -------------------------------------------------------------------------- */
/* Fee progress donut                                                         */
/* -------------------------------------------------------------------------- */

function FeeProgressDonut({
    invoiced,
    paid,
    balance,
    currencySymbol = "",
}: {
    invoiced: number;
    paid: number;
    balance: number;
    currencySymbol?: string;
}) {
    const [hovered, setHovered] = useState<"paid" | "balance" | null>(null);

    const safeInvoiced = Math.max(0, Number(invoiced) || 0);
    const safePaid = Math.max(0, Number(paid) || 0);
    const safeBalance = Math.max(0, Number(balance) || 0);
    const totalBase = Math.max(safeInvoiced, safePaid + safeBalance);
    const paidPct =
        totalBase > 0
            ? Math.min(100, Math.round((safePaid / totalBase) * 100))
            : 0;

    if (totalBase <= 0) {
        return (
            <div className="flex flex-col items-center justify-center py-8 text-center">
                <div className="flex h-24 w-24 items-center justify-center rounded-full border-4 border-dashed border-border font-mono text-xs text-muted-foreground">
                    0%
                </div>
                <p className="mt-3 text-xs text-muted-foreground">
                    No fee invoices billed yet.
                </p>
            </div>
        );
    }

    const radius = 56;
    const strokeWidth = 17;
    const circumference = 2 * Math.PI * radius;
    const paidDash = (safePaid / totalBase) * circumference;
    const balanceDash = (safeBalance / totalBase) * circumference;

    return (
        <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative h-36 w-36 shrink-0">
                <svg
                    viewBox="0 0 152 152"
                    className="h-full w-full -rotate-90"
                    role="img"
                    aria-label="Fee settlement progress"
                >
                    <circle
                        cx="76"
                        cy="76"
                        r={radius}
                        fill="none"
                        stroke="hsl(var(--muted))"
                        strokeWidth={strokeWidth}
                    />
                    {safePaid > 0 && (
                        <circle
                            cx="76"
                            cy="76"
                            r={radius}
                            fill="none"
                            stroke="#0F5C4D"
                            strokeWidth={
                                hovered === "paid"
                                    ? strokeWidth + 3
                                    : strokeWidth
                            }
                            strokeDasharray={`${Math.max(0, paidDash - 1.5)} ${circumference}`}
                            strokeDashoffset={0}
                            className="cursor-pointer transition-all duration-200"
                            opacity={hovered === "balance" ? 0.35 : 1}
                            onMouseEnter={() => setHovered("paid")}
                            onMouseLeave={() => setHovered(null)}
                        />
                    )}
                    {safeBalance > 0 && (
                        <circle
                            cx="76"
                            cy="76"
                            r={radius}
                            fill="none"
                            stroke="#DC2626"
                            strokeWidth={
                                hovered === "balance"
                                    ? strokeWidth + 3
                                    : strokeWidth
                            }
                            strokeDasharray={`${Math.max(0, balanceDash - 1.5)} ${circumference}`}
                            strokeDashoffset={-paidDash}
                            className="cursor-pointer transition-all duration-200"
                            opacity={hovered === "paid" ? 0.35 : 1}
                            onMouseEnter={() => setHovered("balance")}
                            onMouseLeave={() => setHovered(null)}
                        />
                    )}
                </svg>

                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-3 text-center">
                    <span className="font-mono text-xl font-semibold tabular-nums text-foreground">
                        {hovered === "balance"
                            ? `${100 - paidPct}%`
                            : `${paidPct}%`}
                    </span>
                    <span className="text-[11px] font-medium text-muted-foreground">
                        {hovered === "balance" ? "Remaining" : "Settled"}
                    </span>
                </div>
            </div>

            <ul className="w-full space-y-2.5 text-xs">
                <li className="flex items-center justify-between gap-3 rounded-lg bg-muted/50 px-2.5 py-1.5">
                    <span className="font-medium text-muted-foreground">
                        Total invoiced
                    </span>
                    <span className="font-mono font-semibold tabular-nums text-foreground">
                        {formatMoney(safeInvoiced, currencySymbol)}
                    </span>
                </li>
                <li
                    onMouseEnter={() => setHovered("paid")}
                    onMouseLeave={() => setHovered(null)}
                    className="flex cursor-pointer items-center justify-between gap-3 rounded-lg px-2.5 py-1.5 hover:bg-muted/40"
                >
                    <div className="flex items-center gap-2">
                        <span className="h-2.5 w-2.5 rounded-sm bg-[#0F5C4D]" />
                        <span className="font-medium text-foreground">
                            Paid
                        </span>
                    </div>
                    <span className="font-mono font-semibold tabular-nums text-primary">
                        {formatMoney(safePaid, currencySymbol)}
                    </span>
                </li>
                <li
                    onMouseEnter={() => setHovered("balance")}
                    onMouseLeave={() => setHovered(null)}
                    className="flex cursor-pointer items-center justify-between gap-3 rounded-lg px-2.5 py-1.5 hover:bg-muted/40"
                >
                    <div className="flex items-center gap-2">
                        <span className="h-2.5 w-2.5 rounded-sm bg-destructive" />
                        <span className="font-medium text-foreground">
                            Balance
                        </span>
                    </div>
                    <span
                        className={`font-mono font-semibold tabular-nums ${
                            safeBalance > 0
                                ? "text-destructive"
                                : "text-primary"
                        }`}
                    >
                        {formatMoney(safeBalance, currencySymbol)}
                    </span>
                </li>
            </ul>
        </div>
    );
}

/* -------------------------------------------------------------------------- */
/* Client-side paginator                                                      */
/* -------------------------------------------------------------------------- */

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

/* -------------------------------------------------------------------------- */
/* Page                                                                       */
/* -------------------------------------------------------------------------- */

export default function StudentDashboard({
    student,
    finance,
    recentMarks,
    currentYear,
    institution,
    user,
    institution_folder,
    role,
    is_school_level,
    is_tertiary_level,
    modules,
    currencySymbol = "",
    onNavigate,
}: StudentDashboardPageProps) {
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

    const hasFinance = Boolean(modules?.finance);
    const hasExams = Boolean(modules?.exams);
    const hasAcademics = Boolean(modules?.academics);

    // ----------------------------------------------------------------------
    // Table state
    // ----------------------------------------------------------------------
    const [marksFilters, setMarksFilters] = useState<MarkFilters>({
        sort: "exam",
        dir: "asc",
        page: 1,
        per_page: 5,
        status: "",
    });

    const availableStatuses = useMemo(() => {
        const set = new Set<string>();
        for (const m of recentMarks) {
            if (m.status) set.add(String(m.status).toLowerCase());
        }
        return Array.from(set).sort();
    }, [recentMarks]);

    const averageScore = useMemo(() => {
        const valid = recentMarks.filter(
            (m) =>
                m.percentage != null && Number.isFinite(Number(m.percentage)),
        );
        if (valid.length === 0) return null;
        const sum = valid.reduce((acc, m) => acc + Number(m.percentage), 0);
        return sum / valid.length;
    }, [recentMarks]);

    const sortedMarks = useMemo(() => {
        const status = marksFilters.status || "";
        const filtered = recentMarks.filter((m) =>
            !status ? true : String(m.status ?? "").toLowerCase() === status,
        );
        const dir = marksFilters.dir === "desc" ? -1 : 1;
        const field = marksFilters.sort ?? "exam";

        return [...filtered].sort((a, b) => {
            if (field === "percentage") {
                return (Number(a.percentage) - Number(b.percentage)) * dir;
            }
            if (field === "position") {
                return (Number(a.position) - Number(b.position)) * dir;
            }
            if (field === "type") {
                return (
                    String(a.exam_type ?? "").localeCompare(
                        String(b.exam_type ?? ""),
                    ) * dir
                );
            }
            if (field === "grade") {
                return (
                    String(a.grade ?? "").localeCompare(String(b.grade ?? "")) *
                    dir
                );
            }
            if (field === "status") {
                return (
                    String(a.status ?? "").localeCompare(
                        String(b.status ?? ""),
                    ) * dir
                );
            }
            return (
                String(a.exam ?? "").localeCompare(String(b.exam ?? "")) * dir
            );
        });
    }, [recentMarks, marksFilters.status, marksFilters.sort, marksFilters.dir]);

    const marksPaginator = useMemo(
        () =>
            toClientPaginator(
                sortedMarks,
                Number(marksFilters.page ?? 1),
                Number(marksFilters.per_page ?? 5),
                MARKS_ROUTE.url(),
            ),
        [sortedMarks, marksFilters.page, marksFilters.per_page],
    );

    const marksColumns = useMemo<DataTableColumn<StudentMarkProp>[]>(
        () => [
            {
                key: "exam",
                label: "Exam",
                sortable: true,
                sortKey: "exam",
                className: "font-medium text-foreground whitespace-nowrap",
                cell: (m) => m.exam ?? "—",
            },
            {
                key: "type",
                label: "Type",
                sortable: true,
                sortKey: "type",
                className: "text-xs text-muted-foreground whitespace-nowrap",
                cell: (m) => formatLabel(m.exam_type),
            },
            {
                key: "percentage",
                label: "Score",
                sortable: true,
                sortKey: "percentage",
                align: "right",
                className:
                    "font-mono text-xs font-semibold tabular-nums whitespace-nowrap",
                cell: (m) =>
                    m.percentage != null
                        ? `${Number(m.percentage).toFixed(1)}%`
                        : "—",
            },
            {
                key: "grade",
                label: "Grade",
                sortable: true,
                sortKey: "grade",
                className:
                    "font-mono text-xs font-semibold text-primary whitespace-nowrap",
                cell: (m) => m.grade ?? "—",
            },
            {
                key: "position",
                label: "Position",
                sortable: true,
                sortKey: "position",
                align: "right",
                className:
                    "font-mono text-xs text-muted-foreground tabular-nums whitespace-nowrap",
                cell: (m) =>
                    m.position != null
                        ? `${m.position} / ${m.class_size ?? "?"}`
                        : "—",
            },
            {
                key: "status",
                label: "Status",
                sortable: true,
                sortKey: "status",
                className: "text-xs whitespace-nowrap",
                cell: (m) => {
                    const key = String(m.status ?? "").toLowerCase();
                    return (
                        <span
                            className={
                                MARK_STATUS_TONE[key] ?? "text-muted-foreground"
                            }
                        >
                            {formatLabel(m.status)}
                        </span>
                    );
                },
            },
        ],
        [],
    );

    // ----------------------------------------------------------------------
    // Derived KPI cards — memoized so the PDF exporter can depend on them
    // ----------------------------------------------------------------------
    const feeSettledPct = useMemo(
        () =>
            finance.invoiced > 0
                ? Math.min(
                      100,
                      Math.round((finance.paid / finance.invoiced) * 100),
                  )
                : null,
        [finance.invoiced, finance.paid],
    );

    const overviewCards = useMemo<StatCardData[]>(() => {
        if (!student) return [];
        const cards: StatCardData[] = [];

        if (hasAcademics && is_school_level && student.class) {
            cards.push({
                id: "class",
                title: "Class",
                value: student.class.name,
                icon: GraduationCap,
                description: student.class.code ?? undefined,
            });
        }

        if (hasAcademics && is_tertiary_level && student.programme) {
            cards.push({
                id: "programme",
                title: "Programme",
                value: student.programme.name,
                icon: GraduationCap,
                description: student.programme.code ?? undefined,
            });
        }

        if (hasAcademics && is_tertiary_level && student.units_taken != null) {
            cards.push({
                id: "units-taken",
                title: "Units taken",
                value: student.units_taken.toLocaleString(),
                icon: Layers,
                description: "Enrolled this session",
            });
        } else {
            cards.push({
                id: "status",
                title: "Status",
                value: formatLabel(student.student_status),
                icon: IdCard,
                description: student.admission_number,
                tone: "success",
            });
        }

        if (hasExams) {
            cards.push({
                id: "average-score",
                title: "Average score",
                value:
                    averageScore != null ? `${averageScore.toFixed(1)}%` : "—",
                icon: Award,
                description: `${recentMarks.length} ${recentMarks.length === 1 ? "exam recorded" : "exams recorded"}`,
            });
        }

        if (hasFinance) {
            cards.push({
                id: "fee-balance",
                title: "Fee balance",
                value: formatMoney(finance.balance, currencySymbol),
                icon: Wallet,
                description:
                    feeSettledPct != null
                        ? `${feeSettledPct}% of invoiced paid`
                        : "No invoices billed yet",
                tone: finance.balance > 0 ? "danger" : "success",
            });
        }

        return cards;
    }, [
        student,
        hasAcademics,
        is_school_level,
        is_tertiary_level,
        hasExams,
        hasFinance,
        averageScore,
        recentMarks.length,
        finance.balance,
        feeSettledPct,
        currencySymbol,
    ]);

    const overviewCardsForPdf = useMemo(
        () =>
            overviewCards.map((c) => ({
                title: String(c.title ?? ""),
                value: String(c.value ?? ""),
                description:
                    typeof c.description === "string" ? c.description : "",
            })),
        [overviewCards],
    );

    const hasAnyExportData =
        overviewCardsForPdf.length > 0 || recentMarks.length > 0;

    // ----------------------------------------------------------------------
    // PDF export
    // ----------------------------------------------------------------------
    const exportStudentPdf = useCallback(async () => {
        if (!student || !hasAnyExportData) {
            toast.info("There is no student data to export yet.");
            return;
        }

        const kpis: PdfKpi[] = overviewCardsForPdf.map((c) => ({
            title: c.title,
            value: c.value,
            sub: c.description,
        }));

        const sections: PdfSection[] = [];

        // Academic profile
        if (hasAcademics) {
            const rows: Array<[string, string]> = [
                ["Admission #", student.admission_number ?? "—"],
                ["Status", formatLabel(student.student_status)],
            ];
            if (student.class) {
                rows.push([
                    "Class",
                    `${student.class.name}${student.class.code ? ` (${student.class.code})` : ""}`,
                ]);
            }
            if (student.programme) {
                rows.push([
                    "Programme",
                    `${student.programme.name}${student.programme.code ? ` (${student.programme.code})` : ""}`,
                ]);
            }
            if (student.units_taken != null) {
                rows.push(["Units taken", String(student.units_taken)]);
            }
            sections.push({
                type: "kv",
                title: "Academic Profile",
                rows,
            });
        }

        // Fee snapshot
        if (hasFinance) {
            sections.push({
                type: "kv",
                title: "Fee Snapshot",
                rows: [
                    [
                        "Total invoiced",
                        formatMoney(finance.invoiced, currencySymbol),
                    ],
                    ["Paid", formatMoney(finance.paid, currencySymbol)],
                    ["Balance", formatMoney(finance.balance, currencySymbol)],
                    [
                        "Settlement",
                        feeSettledPct != null ? `${feeSettledPct}%` : "—",
                    ],
                ],
            });
        }

        // Exam performance summary
        if (hasExams && recentMarks.length > 0) {
            const validMarks = recentMarks.filter(
                (m) =>
                    m.percentage != null &&
                    Number.isFinite(Number(m.percentage)),
            );
            if (validMarks.length > 0) {
                sections.push({
                    type: "table",
                    title: "Recent Exam Results",
                    columns: [
                        { header: "Exam", weight: 1.8 },
                        { header: "Type", weight: 1 },
                        { header: "Score", weight: 1, align: "right" },
                        { header: "Grade", weight: 0.8 },
                        { header: "Rank", weight: 1, align: "right" },
                        { header: "Status", weight: 1 },
                    ],
                    rows: sortedMarks.map((m) => [
                        m.exam ?? "—",
                        formatLabel(m.exam_type),
                        m.percentage != null
                            ? `${Number(m.percentage).toFixed(1)}%`
                            : "—",
                        m.grade ?? "—",
                        m.position != null
                            ? `${m.position} / ${m.class_size ?? "?"}`
                            : "—",
                        formatLabel(m.status),
                    ]),
                });
            }

            if (averageScore != null) {
                sections.push({
                    type: "note",
                    title: "Performance Summary",
                    body: `Average score across ${recentMarks.length} recent ${recentMarks.length === 1 ? "exam" : "exams"}: ${averageScore.toFixed(1)}%.`,
                });
            }
        }

        const filename = `student-dashboard-${student.admission_number ?? "report"}-${new Date()
            .toISOString()
            .slice(0, 10)}`;

        const result = await generatePdfReport({
            title: "Student Dashboard Report",
            subtitle: [student.admission_number, currentYear?.name]
                .filter(Boolean)
                .join(" · "),
            institution: {
                name: institution.name || "Institution",
            },
            generatedBy: user.name || undefined,
            currencyCode: currencySymbol || undefined,
            filename,
            kpis,
            sections,
        });

        if (!result.ok) {
            toast.error(result.error);
        }
    }, [
        student,
        hasAnyExportData,
        overviewCardsForPdf,
        hasAcademics,
        hasFinance,
        hasExams,
        finance,
        recentMarks,
        sortedMarks,
        averageScore,
        feeSettledPct,
        currentYear?.name,
        institution.name,
        user.name,
        currencySymbol,
    ]);

    // ----------------------------------------------------------------------
    // Quick actions
    // ----------------------------------------------------------------------
    const quickActions = useMemo<QuickActionItem[]>(() => {
        const items: QuickActionItem[] = [
            {
                id: "timetable",
                label: "Timetable",
                icon: Calendar,
                href: "/academics/timetable",
            },
            {
                id: "results",
                label: "Exam results",
                icon: ClipboardList,
                href: "/exams/marks",
            },
            {
                id: "assignments",
                label: "Assignments",
                icon: Upload,
                href: "/academics/assignments",
            },
            {
                id: "invoices",
                label: "Fee invoices",
                icon: Receipt,
                href: feeInvoices.index().url,
            },
            {
                id: "export",
                label: "Export PDF",
                icon: Download,
                onClick: () => {
                    void exportStudentPdf();
                },
                disabled: !hasAnyExportData,
            },
        ];
        return items.filter((a) => {
            if (a.id === "timetable" || a.id === "assignments")
                return hasAcademics;
            if (a.id === "results") return hasExams;
            if (a.id === "invoices") return hasFinance;
            return true; // export always visible
        });
    }, [
        hasAcademics,
        hasExams,
        hasFinance,
        exportStudentPdf,
        hasAnyExportData,
    ]);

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
    // Early return for missing student profile — after all hooks
    // ----------------------------------------------------------------------
    if (!student) {
        return (
            <DashboardShell
                institution={institution}
                user={user}
                institution_folder={institution_folder}
                role={role}
                title="Student"
            >
                <EmptyState
                    title="Student profile not found"
                    description="Your account is not linked to a student record yet. Contact the registrar."
                />
            </DashboardShell>
        );
    }

    const salutationSummary = (
        <>
            {is_tertiary_level && student.programme
                ? `Enrolled in ${student.programme.name}.`
                : is_school_level && student.class
                  ? `Currently in ${student.class.name}.`
                  : "Welcome to your dashboard."}
            {hasFinance && finance.invoiced > 0
                ? finance.balance === 0
                    ? " Your fee account is cleared in full."
                    : ` ${formatMoney(finance.balance, currencySymbol)} remaining on your fee account.`
                : ""}
        </>
    );

    const salutationFooter = (
        <>
            {student.class && (
                <SalutationFooterItem>
                    {student.class.code ?? student.class.name}
                </SalutationFooterItem>
            )}
            {student.programme && (
                <SalutationFooterItem separator={Boolean(student.class)}>
                    {student.programme.code ?? student.programme.name}
                </SalutationFooterItem>
            )}
            {hasFinance && (
                <SalutationFooterItem
                    separator={Boolean(student.class || student.programme)}
                >
                    {formatMoney(finance.balance, currencySymbol)} balance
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
            title="Student dashboard"
            subtitle={currentYear?.name ?? user.role_label}
        >
            <section className="space-y-4">
                <SalutationCard
                    userName={user.name}
                    institutionName={institution.name}
                    bannerUrl={institution.banner_url}
                    meta={[student.admission_number, currentYear?.name]}
                    summary={salutationSummary}
                    footer={salutationFooter}
                />

                {quickActions.length > 0 && (
                    <div
                        className={`grid gap-3 items-stretch ${
                            quickActions.length >= 4
                                ? "grid-cols-2 sm:grid-cols-3 lg:grid-cols-5"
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
                                    <span className="truncate">
                                        {action.label}
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                )}
            </section>

            {overviewCards.length > 0 && (
                <StatsCards
                    data={overviewCards}
                    cols={Math.min(4, overviewCards.length) as 1 | 2 | 3 | 4}
                    staggerDelay={0.06}
                />
            )}

            {(hasExams || hasFinance) && (
                <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                    {hasExams && (
                        <div
                            className={`${
                                hasFinance ? "lg:col-span-7" : "lg:col-span-12"
                            } flex flex-col justify-between gap-4 rounded-xl border border-border bg-card p-6`}
                        >
                            <div className="flex items-start justify-between gap-3">
                                <div className="min-w-0">
                                    <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                                        <Award className="w-4 h-4 text-primary" />
                                        Exam performance
                                    </h2>
                                    <p className="mt-0.5 text-xs text-muted-foreground">
                                        Percentage scores across recent
                                        assessments with average line
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => nav("/exams/marks")}
                                    className="shrink-0 text-xs font-medium whitespace-nowrap text-primary hover:underline"
                                >
                                    All results
                                </button>
                            </div>
                            <ExamPerformanceChart marks={recentMarks} />
                        </div>
                    )}

                    {hasFinance && (
                        <div
                            className={`${
                                hasExams ? "lg:col-span-5" : "lg:col-span-12"
                            } flex flex-col justify-between gap-5 rounded-xl border border-border bg-card p-6`}
                        >
                            <div className="flex items-start justify-between gap-3">
                                <div className="min-w-0">
                                    <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                                        <Wallet className="w-4 h-4 text-primary" />
                                        Fee settlement
                                    </h2>
                                    <p className="mt-0.5 text-xs text-muted-foreground">
                                        Paid amount vs remaining balance
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => nav(feeInvoices.index().url)}
                                    className="shrink-0 text-xs font-medium whitespace-nowrap text-primary hover:underline"
                                >
                                    View invoices
                                </button>
                            </div>
                            <FeeProgressDonut
                                invoiced={finance.invoiced}
                                paid={finance.paid}
                                balance={finance.balance}
                                currencySymbol={currencySymbol}
                            />
                        </div>
                    )}
                </section>
            )}

            {hasExams && (
                <section className="overflow-hidden rounded-xl border border-border bg-card">
                    <div className="flex items-center justify-between gap-3 border-b border-border px-6 py-4">
                        <div className="min-w-0">
                            <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                                <BookOpen className="w-4 h-4 text-primary" />
                                Recent exam results
                            </h2>
                            <p className="mt-0.5 text-xs tabular-nums text-muted-foreground">
                                {recentMarks.length} latest{" "}
                                {recentMarks.length === 1 ? "mark" : "marks"}{" "}
                                recorded
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={() => nav("/exams/marks")}
                            className="shrink-0 text-xs font-medium whitespace-nowrap text-primary hover:underline"
                        >
                            All results
                        </button>
                    </div>

                    <DataTable<StudentMarkProp, MarkFilters>
                        className="rounded-none border-0"
                        paginator={marksPaginator}
                        filters={marksFilters}
                        columns={marksColumns}
                        routeAction={MARKS_ROUTE}
                        rowKey={(m) => m.id}
                        density="compact"
                        verticalAlign="middle"
                        defaultSort="exam"
                        defaultDir="asc"
                        pageSizeOptions={[5, 10]}
                        showSearch={false}
                        showFilters={
                            recentMarks.length > 0 &&
                            availableStatuses.length > 1
                        }
                        emptyIcon={BookOpen}
                        emptyTitle="No exam results recorded yet"
                        emptyDescription="Published marks will appear here automatically."
                        toolbar={
                            availableStatuses.length > 1 ? (
                                <Select
                                    value={marksFilters.status || "all"}
                                    onValueChange={(value) =>
                                        setMarksFilters((prev) => ({
                                            ...prev,
                                            status:
                                                value === "all" ? "" : value,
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
                                        {availableStatuses.map((st) => (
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
                        actions={(m) => (
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8"
                                title="View result"
                                aria-label={`View ${m.exam ?? "exam"} result`}
                                onClick={(e) => {
                                    e.stopPropagation();
                                    nav("/exams/marks");
                                }}
                            >
                                <Eye className="h-4 w-4" />
                            </Button>
                        )}
                        onRowClick={() => nav("/exams/marks")}
                        onChange={(patch) =>
                            setMarksFilters((prev) => ({
                                ...prev,
                                ...patch,
                                status:
                                    "status" in patch
                                        ? String(patch.status ?? "")
                                        : patch.sort === "exam" &&
                                            patch.dir === "asc"
                                          ? ""
                                          : prev.status,
                                page: Number(patch.page) || 1,
                            }))
                        }
                        onPageChange={(page) =>
                            setMarksFilters((prev) => ({ ...prev, page }))
                        }
                    />
                </section>
            )}

            {!hasAcademics && !hasFinance && !hasExams && (
                <EmptyState
                    title="No modules active"
                    description="Your institution has not enabled any student-facing modules yet."
                />
            )}
        </DashboardShell>
    );
}

StudentDashboard.layout = {
    breadcrumbs: [{ title: "Dashboard", href: "/dashboard" }],
};
