// resources/js/Pages/tenant/exams/show.tsx
import { Head, Link, router, usePage } from "@inertiajs/react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
    ArrowLeft,
    Award,
    Check,
    ClipboardList,
    Copy,
    Info,
    Link2,
    Loader2,
    PencilLine,
    Rocket,
    Users,
} from "lucide-react";
import { toast } from "sonner";

import { DataTable } from "@/components/data-table";
import type {
    DataTableColumn,
    DataTableFilters,
    LengthAwarePaginator,
    RouteAction,
} from "@/types/data-table";
import { PageHeader } from "@/components/page-header";
import { StatsCards } from "@/components/stats-card";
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
import { cn } from "@/lib/utils";

import { index as examsIndex } from "@/routes/exams";
import { index as marksEntryIndex } from "@/routes/exams/marks";

import type { Exam } from "@/types/exam";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

interface ExamMarkRow {
    id: number | string;
    student?: {
        name?: string | null;
        full_name?: string | null;
        admission_number?: string | null;
    } | null;
    total_score?: number | string | null;
    maximum_score?: number | string | null;
    percentage?: number | string | null;
    grade?: string | null;
    position?: number | string | null;
    class_size?: number | string | null;
    status?: string | null;
}

interface MarksResponse {
    data?: ExamMarkRow[];
    current_page?: number;
    last_page?: number;
    per_page?: number;
    total?: number;
    from?: number | null;
    to?: number | null;
    links?: LengthAwarePaginator<ExamMarkRow>["links"];
    first_page_url?: string | null;
    last_page_url?: string | null;
    prev_page_url?: string | null;
    next_page_url?: string | null;
    path?: string;
    meta?: {
        current_page?: number;
        last_page?: number;
        per_page?: number;
        total?: number;
        from?: number | null;
        to?: number | null;
        links?: LengthAwarePaginator<ExamMarkRow>["links"];
    };
}

interface FlashToast {
    type?: "success" | "error" | "warning" | "info";
    message?: string;
}

interface FlashPayload {
    toast?: FlashToast | null;
    success?: string | null;
    error?: string | null;
    warning?: string | null;
    info?: string | null;
}

interface Props {
    exam: Exam;
    marks?: MarksResponse | null;
    markFilters?: DataTableFilters | null;
    scopeOptions?: Record<string, { id: number; name: string; code: string }[]>;
    can: {
        update: boolean;
        delete: boolean;
        publish: boolean;
        enterMarks: boolean;
    };
}

type ExamTab = "marks" | "scopes" | "details";

/* -------------------------------------------------------------------------- */
/* Constants & Helpers                                                        */
/* -------------------------------------------------------------------------- */

const STATUS_META: Record<
    string,
    { label: string; dot: string; text: string }
> = {
    published: {
        label: "Published",
        dot: "bg-primary",
        text: "text-primary",
    },
    finalized: {
        label: "Finalized",
        dot: "bg-primary",
        text: "text-primary",
    },
    approved: {
        label: "Approved",
        dot: "bg-primary",
        text: "text-primary",
    },
    submitted: {
        label: "Submitted",
        dot: "bg-primary/70",
        text: "text-foreground",
    },
    active: {
        label: "Active",
        dot: "bg-primary",
        text: "text-primary",
    },
    in_progress: {
        label: "In progress",
        dot: "bg-accent",
        text: "text-foreground/85",
    },
    pending: {
        label: "Pending",
        dot: "bg-accent",
        text: "text-foreground/85",
    },
    draft: {
        label: "Draft",
        dot: "bg-muted-foreground/70",
        text: "text-muted-foreground",
    },
    cancelled: {
        label: "Cancelled",
        dot: "bg-destructive",
        text: "text-destructive",
    },
    rejected: {
        label: "Rejected",
        dot: "bg-destructive",
        text: "text-destructive",
    },
};

function formatLabel(raw: string | null | undefined, fallback = "—"): string {
    const val = String(raw ?? "").trim();
    if (!val) return fallback;
    return val.replace(/[_-]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

function toFiniteNumber(
    value: number | string | null | undefined,
): number | null {
    if (value === null || value === undefined || value === "") return null;
    const n = typeof value === "string" ? Number(value) : value;
    return Number.isFinite(n) ? n : null;
}

function resolveFlashToast(
    pageFlash?: FlashPayload | null,
    propsFlash?: FlashPayload | null,
): FlashToast | null {
    const sources = [pageFlash, propsFlash];
    for (const src of sources) {
        if (!src) continue;
        if (src.toast?.message) return src.toast;
        if (src.success) return { type: "success", message: src.success };
        if (src.error) return { type: "error", message: src.error };
        if (src.warning) return { type: "warning", message: src.warning };
        if (src.info) return { type: "info", message: src.info };
    }
    return null;
}

/** Unboxed status dot indicator matching student-credits/show.tsx */
function StatusIndicator({ status }: { status: string | null | undefined }) {
    const key = String(status ?? "").toLowerCase();
    const meta = STATUS_META[key] ?? {
        label: formatLabel(status, "Unknown"),
        dot: "bg-muted-foreground/60",
        text: "text-muted-foreground",
    };

    return (
        <span
            className={cn(
                "inline-flex items-center gap-1.5 text-xs font-medium",
                meta.text,
            )}
        >
            <span
                className={cn("h-1.5 w-1.5 shrink-0 rounded-full", meta.dot)}
                aria-hidden="true"
            />
            {meta.label}
        </span>
    );
}

/* -------------------------------------------------------------------------- */
/* Page Component                                                             */
/* -------------------------------------------------------------------------- */

export default function ExamShow({ exam, marks, markFilters, can }: Props) {
    const page = usePage<{ flash?: FlashPayload | null }>();
    const [activeTab, setActiveTab] = useState<ExamTab>("marks");
    const [publishOpen, setPublishOpen] = useState(false);
    const [publishing, setPublishing] = useState(false);
    const [copiedKey, setCopiedKey] = useState<string | null>(null);
    const copyTimerRef = useRef<number | null>(null);
    const lastFlashRef = useRef<string | null>(null);

    const flashToast = resolveFlashToast(
        (page as unknown as { flash?: FlashPayload | null }).flash,
        page.props.flash,
    );

    useEffect(() => {
        if (!flashToast?.message) return;
        const signature = `${flashToast.type ?? "error"}:${flashToast.message}`;
        if (lastFlashRef.current === signature) return;
        lastFlashRef.current = signature;

        switch (flashToast.type) {
            case "success":
                toast.success(flashToast.message);
                break;
            case "warning":
                toast.warning(flashToast.message);
                break;
            case "info":
                toast.info(flashToast.message);
                break;
            default:
                toast.error(flashToast.message);
        }
    }, [flashToast?.type, flashToast?.message]);

    useEffect(() => {
        return () => {
            if (copyTimerRef.current !== null) {
                window.clearTimeout(copyTimerRef.current);
            }
        };
    }, []);

    /* ----------------------- normalized marks & scopes -------------------- */

    const markRows = useMemo(
        () => (Array.isArray(marks?.data) ? marks.data : []),
        [marks?.data],
    );

    const marksTotal = Number(
        marks?.meta?.total ?? marks?.total ?? markRows.length,
    );
    const marksCurrentPage = Number(
        marks?.meta?.current_page ?? marks?.current_page ?? 1,
    );
    const marksLastPage = Math.max(
        1,
        Number(marks?.meta?.last_page ?? marks?.last_page ?? 1),
    );
    const marksPerPage = Number(
        marks?.meta?.per_page ?? marks?.per_page ?? markRows.length ?? 15,
    );
    const marksFrom =
        marks?.meta?.from ?? marks?.from ?? (markRows.length > 0 ? 1 : null);
    const marksTo =
        marks?.meta?.to ??
        marks?.to ??
        (markRows.length > 0 ? markRows.length : null);

    const marksPaginator: LengthAwarePaginator<ExamMarkRow> = useMemo(
        () => ({
            data: markRows,
            current_page: marksCurrentPage,
            last_page: marksLastPage,
            per_page: marksPerPage || 15,
            total: Number.isFinite(marksTotal) ? marksTotal : markRows.length,
            from: marksFrom,
            to: marksTo,
            links: marks?.meta?.links ?? marks?.links ?? [],
            first_page_url: marks?.first_page_url ?? null,
            last_page_url: marks?.last_page_url ?? null,
            prev_page_url: marks?.prev_page_url ?? null,
            next_page_url: marks?.next_page_url ?? null,
            path: marks?.path ?? "",
        }),
        [
            markRows,
            marksCurrentPage,
            marksLastPage,
            marksPerPage,
            marksTotal,
            marksFrom,
            marksTo,
            marks,
        ],
    );

    const scopes = useMemo(
        () => (Array.isArray(exam.scopes) ? exam.scopes : []),
        [exam.scopes],
    );

    const isGeneral = exam.is_general === true || scopes.length === 0;
    const isPublished = String(exam.status ?? "").toLowerCase() === "published";
    const rowOffset = marksFrom ? Math.max(0, marksFrom - 1) : 0;

    const markIndexMap = useMemo(() => {
        const m = new Map<string | number, number>();
        markRows.forEach((row, idx) => m.set(row.id, rowOffset + idx + 1));
        return m;
    }, [markRows, rowOffset]);

    const pageAverage = useMemo(() => {
        let sum = 0;
        let count = 0;
        for (const row of markRows) {
            const pct = toFiniteNumber(row.percentage);
            if (pct !== null) {
                sum += pct;
                count += 1;
            }
        }
        return count > 0 ? { avg: sum / count, count } : null;
    }, [markRows]);

    /* ------------------------------ actions ------------------------------- */

    const handlePublish = useCallback(() => {
        if (publishing || isPublished) return;
        setPublishing(true);
        router.post(
            `/exams/${exam.id}/publish`,
            {},
            {
                preserveScroll: true,
                onSuccess: () => setPublishOpen(false),
                onFinish: () => setPublishing(false),
            },
        );
    }, [exam.id, publishing, isPublished]);

    const handleCopy = async (key: string, value: string, label: string) => {
        try {
            await navigator.clipboard.writeText(value);
            setCopiedKey(key);
            toast.success(`${label} copied`);
            if (copyTimerRef.current !== null) {
                window.clearTimeout(copyTimerRef.current);
            }
            copyTimerRef.current = window.setTimeout(() => {
                setCopiedKey(null);
            }, 1600);
        } catch {
            toast.error("Unable to copy to clipboard");
        }
    };

    const CopyButton = ({
        fieldKey,
        value,
        label,
    }: {
        fieldKey: string;
        value: string;
        label: string;
    }) => {
        const isCopied = copiedKey === fieldKey;
        return (
            <button
                type="button"
                onClick={() => handleCopy(fieldKey, value, label)}
                aria-label={`Copy ${label.toLowerCase()}`}
                title={isCopied ? "Copied" : `Copy ${label.toLowerCase()}`}
                className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
                {isCopied ? (
                    <Check
                        className="h-3.5 w-3.5 text-primary"
                        aria-hidden="true"
                    />
                ) : (
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                )}
            </button>
        );
    };

    /* ----------------------------- KPI & tabs ----------------------------- */

    const stats = useMemo(
        () => [
            {
                id: "marks",
                title: "Recorded marks",
                icon: ClipboardList,
                value: marksPaginator.total.toLocaleString(),
                hint:
                    marksPaginator.total === 1
                        ? "mark entry recorded"
                        : "mark entries recorded",
                accent: true,
            },
            {
                id: "status",
                title: "Status",
                icon: Rocket,
                value: formatLabel(exam.status, "Draft"),
                hint: isPublished
                    ? "Visible to learners & reports"
                    : "Not yet published",
                tone: isPublished ? ("success" as const) : undefined,
            },
            {
                id: "average",
                title: marksLastPage > 1 ? "Page average" : "Average score",
                icon: Award,
                value: pageAverage ? `${pageAverage.avg.toFixed(1)}%` : "—",
                hint: pageAverage
                    ? `Across ${pageAverage.count} scored ${pageAverage.count === 1 ? "entry" : "entries"}`
                    : "No percentage data yet",
            },
            {
                id: "scopes",
                title: "Scope",
                icon: Link2,
                value: isGeneral ? "General" : String(scopes.length),
                hint: isGeneral
                    ? "Applies to all students"
                    : `${scopes.length} ${scopes.length === 1 ? "scope" : "scopes"} attached`,
            },
        ],
        [
            marksPaginator.total,
            marksLastPage,
            exam.status,
            isPublished,
            pageAverage,
            isGeneral,
            scopes.length,
        ],
    );

    const tabs: {
        id: ExamTab;
        label: string;
        icon: React.ComponentType<{ className?: string }>;
        count?: number;
    }[] = [
        {
            id: "marks",
            label: "Marks",
            icon: ClipboardList,
            count: marksPaginator.total,
        },
        {
            id: "scopes",
            label: "Scopes",
            icon: Link2,
            count: scopes.length,
        },
        {
            id: "details",
            label: "Details",
            icon: Info,
        },
    ];

    /* ------------------------------ columns ------------------------------- */

    const columns: DataTableColumn<ExamMarkRow>[] = useMemo(
        () => [
            {
                key: "index",
                label: "#",
                className: "w-12",
                cell: (m) => (
                    <span className="font-mono text-xs text-muted-foreground tabular-nums">
                        {markIndexMap.get(m.id) ?? "—"}
                    </span>
                ),
            },
            {
                key: "student",
                label: "Student",
                cell: (m) => (
                    <div className="min-w-0">
                        <div className="truncate text-sm font-medium text-foreground">
                            {m.student?.name ?? m.student?.full_name ?? "—"}
                        </div>
                        {m.student?.admission_number && (
                            <div className="font-mono text-[11px] text-muted-foreground">
                                {m.student.admission_number}
                            </div>
                        )}
                    </div>
                ),
            },
            {
                key: "total",
                label: "Total",
                align: "right",
                headerClassName: "text-right",
                className: "text-right",
                cell: (m) => (
                    <span className="font-mono text-xs tabular-nums text-foreground">
                        {m.total_score ?? "—"}
                        <span className="text-muted-foreground">
                            {" "}
                            / {m.maximum_score ?? "—"}
                        </span>
                    </span>
                ),
            },
            {
                key: "percentage",
                label: "%",
                align: "right",
                headerClassName: "text-right",
                className: "text-right",
                cell: (m) => {
                    const pct = toFiniteNumber(m.percentage);
                    return (
                        <span className="font-mono text-xs font-semibold tabular-nums text-foreground">
                            {pct !== null ? `${pct.toFixed(1)}%` : "—"}
                        </span>
                    );
                },
            },
            {
                key: "grade",
                label: "Grade",
                align: "center",
                headerClassName: "text-center",
                className: "text-center",
                cell: (m) => (
                    <span className="font-mono text-xs font-semibold text-primary">
                        {m.grade ?? "—"}
                    </span>
                ),
            },
            {
                key: "position",
                label: "Position",
                align: "right",
                headerClassName: "text-right",
                className: "text-right",
                cell: (m) => (
                    <span className="font-mono text-xs tabular-nums text-foreground">
                        {m.position ?? "—"}
                        {m.class_size ? (
                            <span className="text-muted-foreground">
                                {" "}
                                / {m.class_size}
                            </span>
                        ) : null}
                    </span>
                ),
            },
            {
                key: "status",
                label: "Status",
                cell: (m) => <StatusIndicator status={m.status} />,
            },
        ],
        [markIndexMap],
    );

    const routeAction: RouteAction = useMemo(
        () => ({
            url: () =>
                typeof window !== "undefined" ? window.location.pathname : "",
        }),
        [],
    );

    const tableFilters: DataTableFilters = useMemo(
        () => ({
            ...(markFilters ?? {}),
            search: String(markFilters?.search ?? ""),
        }),
        [markFilters],
    );

    const marksEntryHref = marksEntryIndex(exam.id).url;

    return (
        <>
            <Head title={`${exam.name} · Exam`} />

            <div className="mx-auto w-full max-w-5xl space-y-5 p-4 md:p-6">
                <PageHeader
                    title={exam.name}
                    icon={
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                            <ClipboardList
                                className="h-5 w-5"
                                aria-hidden="true"
                            />
                        </div>
                    }
                    meta={
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted-foreground">
                            <span className="font-mono font-medium text-foreground">
                                {exam.code}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{formatLabel(exam.exam_type)}</span>
                            <span aria-hidden="true">·</span>
                            <StatusIndicator status={exam.status} />
                            {isGeneral && (
                                <>
                                    <span aria-hidden="true">·</span>
                                    <span className="font-medium text-primary">
                                        General exam
                                    </span>
                                </>
                            )}
                        </div>
                    }
                    actions={
                        <div className="flex flex-wrap items-center gap-2">
                            <Button variant="outline" size="sm" asChild>
                                <Link href={examsIndex().url}>
                                    <ArrowLeft className="mr-1.5 h-3.5 w-3.5" />
                                    Back
                                </Link>
                            </Button>

                            {can.enterMarks && (
                                <Button variant="outline" size="sm" asChild>
                                    <Link href={marksEntryHref}>
                                        <PencilLine className="mr-1.5 h-3.5 w-3.5" />
                                        Enter Marks
                                    </Link>
                                </Button>
                            )}

                            {can.publish && !isPublished && (
                                <Button
                                    size="sm"
                                    onClick={() => setPublishOpen(true)}
                                    disabled={publishing}
                                >
                                    {publishing ? (
                                        <>
                                            <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                                            Publishing…
                                        </>
                                    ) : (
                                        <>
                                            <Rocket className="mr-1.5 h-3.5 w-3.5" />
                                            Publish
                                        </>
                                    )}
                                </Button>
                            )}
                        </div>
                    }
                />

                {/* Row 1: 4 KPI Cards */}
                <StatsCards data={stats} cols={4} />

                {/* Row 2: Tab Bar + Panels */}
                <div className="space-y-4">
                    <div
                        className="flex flex-wrap items-center gap-1 rounded-xl border border-border bg-muted/40 p-1"
                        role="tablist"
                        aria-label="Exam sections"
                    >
                        {tabs.map((tab) => {
                            const Icon = tab.icon;
                            const isActive = activeTab === tab.id;
                            return (
                                <button
                                    key={tab.id}
                                    type="button"
                                    role="tab"
                                    id={`exam-tab-${tab.id}`}
                                    aria-selected={isActive}
                                    aria-controls={`exam-panel-${tab.id}`}
                                    onClick={() => setActiveTab(tab.id)}
                                    className={cn(
                                        "inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-medium whitespace-nowrap transition-colors",
                                        isActive
                                            ? "border border-border/80 bg-card text-foreground shadow-xs"
                                            : "text-muted-foreground hover:text-foreground",
                                    )}
                                >
                                    <Icon
                                        className="h-3.5 w-3.5 shrink-0"
                                        aria-hidden="true"
                                    />
                                    <span>{tab.label}</span>
                                    {tab.count !== undefined && (
                                        <span
                                            className={cn(
                                                "font-mono text-[11px] tabular-nums",
                                                isActive
                                                    ? "font-semibold text-primary"
                                                    : "text-muted-foreground/80",
                                            )}
                                        >
                                            {tab.count.toLocaleString()}
                                        </span>
                                    )}
                                </button>
                            );
                        })}
                    </div>

                    {/* Tab: Marks */}
                    {activeTab === "marks" && (
                        <section
                            id="exam-panel-marks"
                            role="tabpanel"
                            aria-labelledby="exam-tab-marks"
                            className="overflow-hidden rounded-xl border border-border bg-card"
                        >
                            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-6 py-4">
                                <div>
                                    <h2 className="text-sm font-semibold text-foreground">
                                        Exam marks
                                    </h2>
                                    <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                                        {marksPaginator.total.toLocaleString()}{" "}
                                        {marksPaginator.total === 1
                                            ? "entry"
                                            : "entries"}{" "}
                                        recorded for {exam.name}
                                    </p>
                                </div>
                                {can.enterMarks && (
                                    <Button variant="outline" size="sm" asChild>
                                        <Link href={marksEntryHref}>
                                            <PencilLine className="mr-1.5 h-3.5 w-3.5" />
                                            Open marks grid
                                        </Link>
                                    </Button>
                                )}
                            </div>

                            <DataTable<ExamMarkRow, DataTableFilters>
                                className="rounded-none border-0"
                                paginator={marksPaginator}
                                filters={tableFilters}
                                columns={columns}
                                routeAction={routeAction}
                                rowKey={(m) => m.id}
                                density="compact"
                                verticalAlign="middle"
                                showSearch={false}
                                showDensityToggle={false}
                                emptyIcon={ClipboardList}
                                emptyTitle="No marks recorded yet"
                                emptyDescription={
                                    can.enterMarks
                                        ? "Open the marks entry grid to start capturing scores for this exam."
                                        : "Student scores will appear here once marks are entered."
                                }
                                emptyAction={
                                    can.enterMarks ? (
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            asChild
                                        >
                                            <Link href={marksEntryHref}>
                                                <PencilLine className="mr-1.5 h-3.5 w-3.5" />
                                                Enter Marks
                                            </Link>
                                        </Button>
                                    ) : undefined
                                }
                            />
                        </section>
                    )}

                    {/* Tab: Scopes */}
                    {activeTab === "scopes" && (
                        <section
                            id="exam-panel-scopes"
                            role="tabpanel"
                            aria-labelledby="exam-tab-scopes"
                            className="overflow-hidden rounded-xl border border-border bg-card"
                        >
                            <div className="border-b border-border px-6 py-4">
                                <h2 className="text-sm font-semibold text-foreground">
                                    Exam scopes
                                </h2>
                                <p className="mt-0.5 text-xs text-muted-foreground">
                                    Classes, programmes, or groups linked to
                                    this exam
                                </p>
                            </div>

                            {scopes.length === 0 ? (
                                <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
                                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                                        <Users
                                            className="h-5 w-5"
                                            aria-hidden="true"
                                        />
                                    </div>
                                    <h3 className="mt-3 text-sm font-semibold text-foreground">
                                        General exam
                                    </h3>
                                    <p className="mt-1 max-w-sm text-xs leading-relaxed text-muted-foreground">
                                        No specific scopes are attached — this
                                        exam applies across all students.
                                    </p>
                                </div>
                            ) : (
                                <ul className="divide-y divide-border">
                                    {scopes.map((s) => (
                                        <li
                                            key={s.id}
                                            className="flex flex-wrap items-center justify-between gap-3 px-6 py-3.5"
                                        >
                                            <div className="flex min-w-0 items-center gap-3">
                                                <span
                                                    className="h-1.5 w-1.5 shrink-0 rounded-full bg-primary"
                                                    aria-hidden="true"
                                                />
                                                <div className="min-w-0">
                                                    <div className="truncate text-sm font-medium text-foreground">
                                                        {s.scope?.name ??
                                                            `#${s.scope_id}`}
                                                    </div>
                                                    <div className="text-xs text-muted-foreground">
                                                        {formatLabel(
                                                            s.scope_type,
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                            {s.scope?.code && (
                                                <span className="font-mono text-xs text-muted-foreground">
                                                    {s.scope.code}
                                                </span>
                                            )}
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </section>
                    )}

                    {/* Tab: Details */}
                    {activeTab === "details" && (
                        <section
                            id="exam-panel-details"
                            role="tabpanel"
                            aria-labelledby="exam-tab-details"
                            className="space-y-5"
                        >
                            <div className="overflow-hidden rounded-xl border border-border bg-card">
                                <div className="border-b border-border px-6 py-4">
                                    <h2 className="text-sm font-semibold text-foreground">
                                        Exam details
                                    </h2>
                                    <p className="mt-0.5 text-xs text-muted-foreground">
                                        Identity, classification, and scope
                                        configuration
                                    </p>
                                </div>

                                <dl className="grid grid-cols-1 divide-y divide-border sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-3">
                                    <div className="border-b border-border px-6 py-4 sm:border-r">
                                        <dt className="text-xs text-muted-foreground">
                                            Exam code
                                        </dt>
                                        <dd className="mt-1 flex items-center justify-between gap-2">
                                            <span className="font-mono text-sm font-medium text-foreground">
                                                {exam.code}
                                            </span>
                                            <CopyButton
                                                fieldKey="code"
                                                value={exam.code}
                                                label="Exam code"
                                            />
                                        </dd>
                                    </div>

                                    <div className="border-b border-border px-6 py-4 lg:border-r">
                                        <dt className="text-xs text-muted-foreground">
                                            Exam type
                                        </dt>
                                        <dd className="mt-1 text-sm font-medium text-foreground">
                                            {formatLabel(exam.exam_type)}
                                        </dd>
                                    </div>

                                    <div className="border-b border-border px-6 py-4 sm:border-r lg:border-r-0">
                                        <dt className="text-xs text-muted-foreground">
                                            Status
                                        </dt>
                                        <dd className="mt-1.5">
                                            <StatusIndicator
                                                status={exam.status}
                                            />
                                        </dd>
                                    </div>

                                    <div className="border-b border-border px-6 py-4 sm:border-b-0 sm:border-r">
                                        <dt className="text-xs text-muted-foreground">
                                            Scope mode
                                        </dt>
                                        <dd className="mt-1 text-sm font-medium text-foreground">
                                            {isGeneral
                                                ? "General (all students)"
                                                : `Scoped (${scopes.length})`}
                                        </dd>
                                    </div>

                                    <div className="border-b border-border px-6 py-4 sm:border-b-0 lg:border-r">
                                        <dt className="text-xs text-muted-foreground">
                                            Recorded marks
                                        </dt>
                                        <dd className="mt-1 font-mono text-sm font-medium tabular-nums text-foreground">
                                            {marksPaginator.total.toLocaleString()}
                                        </dd>
                                    </div>

                                    <div className="px-6 py-4">
                                        <dt className="text-xs text-muted-foreground">
                                            Exam name
                                        </dt>
                                        <dd className="mt-1 truncate text-sm font-medium text-foreground">
                                            {exam.name}
                                        </dd>
                                    </div>
                                </dl>
                            </div>

                            {can.publish && !isPublished && (
                                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border border-l-2 border-l-primary bg-muted/40 px-4 py-3 text-xs text-muted-foreground">
                                    <p className="leading-relaxed">
                                        This exam is currently{" "}
                                        <strong className="text-foreground">
                                            {formatLabel(exam.status)}
                                        </strong>
                                        . Publish when marks review is complete.
                                    </p>
                                    <Button
                                        size="sm"
                                        onClick={() => setPublishOpen(true)}
                                        disabled={publishing}
                                    >
                                        <Rocket className="mr-1.5 h-3.5 w-3.5" />
                                        Publish exam
                                    </Button>
                                </div>
                            )}
                        </section>
                    )}
                </div>
            </div>

            {/* Publish confirm */}
            <AlertDialog open={publishOpen} onOpenChange={setPublishOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Publish exam?</AlertDialogTitle>
                        <AlertDialogDescription>
                            You are about to publish{" "}
                            <strong>{exam.name}</strong> (
                            <span className="font-mono">{exam.code}</span>).
                            Published results become finalized for reporting and
                            learner views.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={publishing}>
                            Cancel
                        </AlertDialogCancel>
                        <AlertDialogAction
                            onClick={(e) => {
                                e.preventDefault();
                                handlePublish();
                            }}
                            disabled={publishing}
                        >
                            {publishing ? "Publishing..." : "Publish Exam"}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
}

ExamShow.layout = {
    breadcrumbs: [
        { title: "Exams", href: "/exams" },
        { title: "Details", href: "#" },
    ],
};
