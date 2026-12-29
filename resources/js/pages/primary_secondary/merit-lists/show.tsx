import { Head, router, usePage } from "@inertiajs/react";
import {
    useCallback,
    useEffect,
    useLayoutEffect,
    useMemo,
    useRef,
    useState,
} from "react";
import {
    BarChart3,
    FileSpreadsheet,
    FileText,
    Layers,
    RotateCcw,
    SlidersHorizontal,
    TrendingDown,
    TrendingUp,
    Trophy,
    Users,
} from "lucide-react";
import { toast } from "sonner";

import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";

import { index as meritListsIndex } from "@/routes/merit-lists";

const useIsomorphicLayoutEffect =
    typeof window !== "undefined" ? useLayoutEffect : useEffect;

interface CurriculumRef {
    id: number;
    name: string;
    code: string | null;
}

interface ClassStreamOption {
    id: number;
    name: string;
}

interface ExamRef {
    id: number;
    name: string;
    code: string | null;
    exam_type: string | null;
    status: string | null;
    academic_year: string | null;
}

interface PathwayRef {
    id: number;
    name: string;
}

interface MeritRow {
    position: number;
    student_id: number;
    admission_number: string | null;
    name: string | null;
    total_score: number | null;
    maximum_score: number | null;
    percentage: number | null;
    grade: string | null;
    grade_label: string | null;
    classification: string | null;
    remarks: string | null;
    stream?: string | null;
    pathway?: string | null;
}

interface SubjectAverage {
    name: string;
    mean: number | null;
    count: number;
}

interface StreamAverage {
    mean: number | null;
    count: number;
}

interface Summary {
    students: number;
    mean: number | null;
    highest: number | null;
    lowest: number | null;
    pass_rate: number | null;
}

type GradeDistribution = Record<string, number>;
type NamedGradeDistribution = Record<string, GradeDistribution>;

interface Analysis {
    /*
     * Ordered grade labels from the institution's active grading system.
     * Do not hardcode these in the frontend.
     */
    grade_order: string[];

    overview: {
        exam: {
            id: number;
            name: string;
            code: string | null;
            academic_year: string | null;
        } | null;
        subject_averages: Record<string, SubjectAverage>;
        stream_averages: Record<string, StreamAverage>;
        summary: Summary | null;
    } | null;

    merit_list: MeritRow[];

    grade_distribution: {
        overall: GradeDistribution;
        by_subject: NamedGradeDistribution;
        by_stream: NamedGradeDistribution;
    };

    summary: Summary | null;
}

interface Props {
    class: {
        id: number;
        name: string;
        curriculum: CurriculumRef | null;
        streams: ClassStreamOption[];
    };

    filters: {
        exam_id: number | null;
        stream_id: number | null;
        pathway_id: number | null;
        academic_year_id: number | null;
    };

    exams: ExamRef[];
    pathways: PathwayRef[];
    analysis: Analysis;

    export: {
        pdf_url: string | null;
        excel_url: string | null;
    };
}

const NONE = "__none__";

function formatNumber(value: number | null, decimals = 2): string {
    if (value === null || !Number.isFinite(value)) {
        return "—";
    }

    return value.toFixed(decimals);
}

function formatPercentage(value: number | null): string {
    return value === null ? "—" : `${formatNumber(value)}%`;
}

function formatCount(value: number): string {
    return new Intl.NumberFormat().format(value);
}

function getGradeOrder(analysis: Analysis): string[] {
    const supplied = Array.isArray(analysis.grade_order)
        ? analysis.grade_order
        : [];

    if (supplied.length > 0) {
        return supplied;
    }

    /*
     * Defensive fallback only. The backend should always provide
     * grade_order from the applicable grading system.
     */
    const discovered = new Set<string>();

    Object.keys(analysis.grade_distribution?.overall ?? {}).forEach((grade) =>
        discovered.add(grade),
    );

    Object.values(analysis.grade_distribution?.by_subject ?? {}).forEach(
        (distribution) => {
            Object.keys(distribution).forEach((grade) => discovered.add(grade));
        },
    );

    Object.values(analysis.grade_distribution?.by_stream ?? {}).forEach(
        (distribution) => {
            Object.keys(distribution).forEach((grade) => discovered.add(grade));
        },
    );

    return Array.from(discovered);
}

function cleanParams(
    values: Record<string, string | number | null | undefined>,
): Record<string, string | number> {
    const params: Record<string, string | number> = {};

    Object.entries(values).forEach(([key, value]) => {
        if (value === null || value === undefined || value === "") {
            return;
        }

        params[key] = value;
    });

    return params;
}

export default function MeritListShow({
    class: classroom,
    filters,
    exams,
    pathways,
    analysis,
    export: exports,
}: Props) {
    const { flash } = usePage<{
        flash?: {
            toast?: {
                type?: "success" | "error" | "warning" | "info";
                message?: string;
            } | null;
        } | null;
    }>().props;

    const [tab, setTab] = useState("overview");
    const [refreshing, setRefreshing] = useState(false);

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

    const gradeOrder = useMemo(() => getGradeOrder(analysis), [analysis]);

    const handleRefresh = useCallback(() => {
        setRefreshing(true);

        router.reload({
            only: [
                "class",
                "filters",
                "exams",
                "pathways",
                "analysis",
                "export",
            ],
            onFinish: () => setRefreshing(false),
        });
    }, []);

    const updateFilter = useCallback(
        (
            patch: Partial<{
                exam_id: number | null;
                stream_id: number | null;
                pathway_id: number | null;
                academic_year_id: number | null;
            }>,
        ) => {
            const params = cleanParams({
                ...filters,
                ...patch,
                page: undefined,
            });

            router.get(`/merit-lists/class/${classroom.id}`, params, {
                preserveState: true,
                preserveScroll: true,
                replace: true,
            });
        },
        [filters, classroom.id],
    );

    /* ---------------------------------------------------------------------- */
    /* Single-line responsive filter bar & More Filters dialog                */
    /* ---------------------------------------------------------------------- */

    const filterItems = useMemo(() => {
        const items = [
            {
                key: "exam_id",
                widthClass: "w-[clamp(175px,44vw,300px)] shrink-0",
                element: (
                    <div>
                        <label className="mb-1 block text-xs font-medium text-muted-foreground">
                            Examination
                        </label>
                        <Select
                            value={filters.exam_id?.toString() ?? NONE}
                            onValueChange={(value) =>
                                updateFilter({
                                    exam_id:
                                        value === NONE ? null : Number(value),
                                })
                            }
                        >
                            <SelectTrigger aria-label="Examination">
                                <SelectValue placeholder="Select examination" />
                            </SelectTrigger>

                            <SelectContent>
                                <SelectItem value={NONE}>
                                    Select examination
                                </SelectItem>

                                {exams.map((exam) => (
                                    <SelectItem
                                        key={exam.id}
                                        value={String(exam.id)}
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
                ),
            },
        ];

        if (classroom.streams.length > 0) {
            items.push({
                key: "stream_id",
                widthClass: "w-[175px] shrink-0",
                element: (
                    <div>
                        <label className="mb-1 block text-xs font-medium text-muted-foreground">
                            Stream
                        </label>
                        <Select
                            value={filters.stream_id?.toString() ?? NONE}
                            onValueChange={(value) =>
                                updateFilter({
                                    stream_id:
                                        value === NONE ? null : Number(value),
                                })
                            }
                        >
                            <SelectTrigger aria-label="Stream">
                                <SelectValue placeholder="All streams" />
                            </SelectTrigger>

                            <SelectContent>
                                <SelectItem value={NONE}>
                                    All streams
                                </SelectItem>

                                {classroom.streams.map((stream) => (
                                    <SelectItem
                                        key={stream.id}
                                        value={String(stream.id)}
                                    >
                                        {stream.name}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                ),
            });
        }

        if (pathways.length > 0) {
            items.push({
                key: "pathway_id",
                widthClass: "w-[175px] shrink-0",
                element: (
                    <div>
                        <label className="mb-1 block text-xs font-medium text-muted-foreground">
                            Pathway
                        </label>
                        <Select
                            value={filters.pathway_id?.toString() ?? NONE}
                            onValueChange={(value) =>
                                updateFilter({
                                    pathway_id:
                                        value === NONE ? null : Number(value),
                                })
                            }
                        >
                            <SelectTrigger aria-label="Pathway">
                                <SelectValue placeholder="All pathways" />
                            </SelectTrigger>

                            <SelectContent>
                                <SelectItem value={NONE}>
                                    All pathways
                                </SelectItem>

                                {pathways.map((pathway) => (
                                    <SelectItem
                                        key={pathway.id}
                                        value={String(pathway.id)}
                                    >
                                        {pathway.name}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                ),
            });
        }

        return items;
    }, [
        filters.exam_id,
        filters.stream_id,
        filters.pathway_id,
        exams,
        classroom.streams,
        pathways,
        updateFilter,
    ]);

    const itemCount = filterItems.length;
    const [visibleCount, setVisibleCount] = useState<number>(itemCount);
    const [moreFiltersOpen, setMoreFiltersOpen] = useState(false);

    const filterRowRef = useRef<HTMLDivElement | null>(null);
    const moreBtnMeasureRef = useRef<HTMLButtonElement | null>(null);
    const itemRefs = useRef<(HTMLDivElement | null)[]>([]);
    const measuredWidthsRef = useRef<number[]>([]);
    const prevItemCountRef = useRef<number>(itemCount);

    const recalculateFilters = useCallback(() => {
        const rowEl = filterRowRef.current;
        if (!rowEl || itemCount === 0) return;

        const rowWidth = rowEl.clientWidth;
        if (rowWidth <= 0) return;

        const computed = window.getComputedStyle(rowEl);
        const gap =
            parseFloat(computed.columnGap || computed.gap || "12") || 12;

        for (let i = 0; i < itemCount; i++) {
            const el = itemRefs.current[i];
            if (el) {
                measuredWidthsRef.current[i] = Math.ceil(
                    el.getBoundingClientRect().width,
                );
            }
        }

        for (let i = 0; i < itemCount; i++) {
            if (measuredWidthsRef.current[i] === undefined) return;
        }

        const moreBtnWidth = moreBtnMeasureRef.current
            ? Math.ceil(moreBtnMeasureRef.current.getBoundingClientRect().width)
            : 120;

        let totalAll = 0;
        for (let i = 0; i < itemCount; i++) {
            totalAll += measuredWidthsRef.current[i];
            if (i > 0) totalAll += gap;
        }

        if (totalAll <= rowWidth) {
            setVisibleCount((prev) => (prev === itemCount ? prev : itemCount));
            return;
        }

        let nextVisible = 0;
        let runningWidth = 0;
        for (let i = 0; i < itemCount; i++) {
            const itemWidth = measuredWidthsRef.current[i];
            const widthWithThisItem =
                runningWidth + (i > 0 ? gap : 0) + itemWidth;
            const totalWithMoreBtn = widthWithThisItem + gap + moreBtnWidth;

            if (totalWithMoreBtn <= rowWidth) {
                runningWidth = widthWithThisItem;
                nextVisible = i + 1;
            } else {
                break;
            }
        }

        setVisibleCount((prev) => (prev === nextVisible ? prev : nextVisible));
    }, [itemCount]);

    useIsomorphicLayoutEffect(() => {
        if (prevItemCountRef.current !== itemCount) {
            prevItemCountRef.current = itemCount;
            measuredWidthsRef.current = [];
            itemRefs.current = [];
            setVisibleCount(itemCount);
            return;
        }

        recalculateFilters();
    }, [itemCount, visibleCount, filterItems, recalculateFilters]);

    useEffect(() => {
        const rowEl = filterRowRef.current;
        if (
            !rowEl ||
            itemCount === 0 ||
            typeof ResizeObserver === "undefined"
        ) {
            return;
        }

        const observer = new ResizeObserver(() => {
            recalculateFilters();
        });
        observer.observe(rowEl);
        return () => observer.disconnect();
    }, [itemCount, recalculateFilters]);

    const safeVisibleCount = Math.min(visibleCount, itemCount);
    const visibleFilterItems = filterItems.slice(0, safeVisibleCount);
    const hiddenFilterItems = filterItems.slice(safeVisibleCount);

    useEffect(() => {
        if (moreFiltersOpen && hiddenFilterItems.length === 0) {
            setMoreFiltersOpen(false);
        }
    }, [moreFiltersOpen, hiddenFilterItems.length]);

    const hasSubFilters = Boolean(filters.stream_id || filters.pathway_id);

    const summary = analysis.summary;
    const subjectAverages = analysis.overview?.subject_averages ?? {};
    const streamAverages = analysis.overview?.stream_averages ?? {};
    const distribution = analysis.grade_distribution;
    const hasAnalysis = Boolean(summary);

    return (
        <>
            <Head title={`${classroom.name} · Merit List`} />

            <div className="mx-auto w-full max-w-7xl space-y-5 p-4 md:p-6">
                <PageHeader
                    title={classroom.name}
                    icon={
                        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
                            <BarChart3 className="h-6 w-6" />
                        </div>
                    }
                    meta={
                        <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                            {classroom.curriculum && (
                                <span>
                                    {classroom.curriculum.name}
                                    {classroom.curriculum.code
                                        ? ` · ${classroom.curriculum.code}`
                                        : ""}
                                </span>
                            )}

                            {summary && (
                                <>
                                    <Badge variant="outline">
                                        <Users className="mr-1 h-3 w-3" />
                                        {formatCount(summary.students)} students
                                    </Badge>

                                    <Badge variant="outline">
                                        Mean {formatPercentage(summary.mean)}
                                    </Badge>
                                </>
                            )}
                        </div>
                    }
                    backHref={meritListsIndex().url}
                    onRefresh={handleRefresh}
                    isRefreshing={refreshing}
                    actions={
                        <div className="flex flex-wrap items-center gap-2">
                            {hasAnalysis && exports.pdf_url && (
                                <Button asChild variant="outline" size="sm">
                                    <a
                                        href={exports.pdf_url}
                                        target="_blank"
                                        rel="noreferrer"
                                    >
                                        <FileText className="mr-1.5 h-4 w-4" />
                                        PDF
                                    </a>
                                </Button>
                            )}

                            {hasAnalysis && exports.excel_url && (
                                <Button asChild variant="outline" size="sm">
                                    <a href={exports.excel_url}>
                                        <FileSpreadsheet className="mr-1.5 h-4 w-4" />
                                        Excel
                                    </a>
                                </Button>
                            )}
                        </div>
                    }
                />

                <Card>
                    <CardContent className="relative p-4">
                        {/* Hidden reference button for exact width measurement */}
                        <Button
                            ref={moreBtnMeasureRef}
                            type="button"
                            variant="outline"
                            size="sm"
                            tabIndex={-1}
                            aria-hidden="true"
                            className="pointer-events-none invisible absolute -z-10 h-9 shrink-0 gap-1.5 px-2.5 text-xs font-medium"
                        >
                            <SlidersHorizontal className="h-3.5 w-3.5" />
                            <span className="sm:hidden">Filters</span>
                            <span className="hidden sm:inline">
                                More filters
                            </span>
                            <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-primary/10 px-1 text-[11px] font-semibold tabular-nums text-primary">
                                {itemCount}
                            </span>
                        </Button>

                        <div
                            ref={filterRowRef}
                            className="flex flex-nowrap items-end gap-3 overflow-hidden"
                        >
                            {visibleFilterItems.map((item, idx) => (
                                <div
                                    key={item.key}
                                    ref={(el) => {
                                        itemRefs.current[idx] = el;
                                    }}
                                    className={item.widthClass}
                                >
                                    {item.element}
                                </div>
                            ))}

                            {hiddenFilterItems.length > 0 && (
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setMoreFiltersOpen(true)}
                                    className="h-9 shrink-0 gap-1.5 px-2.5 text-xs font-medium"
                                >
                                    <SlidersHorizontal className="h-3.5 w-3.5" />
                                    <span className="sm:hidden">Filters</span>
                                    <span className="hidden sm:inline">
                                        More filters
                                    </span>
                                    <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-primary/10 px-1 text-[11px] font-semibold tabular-nums text-primary">
                                        {hiddenFilterItems.length}
                                    </span>
                                </Button>
                            )}
                        </div>
                    </CardContent>
                </Card>

                {/* Remaining Filters Dialog */}
                <Dialog
                    open={moreFiltersOpen}
                    onOpenChange={setMoreFiltersOpen}
                >
                    <DialogContent className="sm:max-w-lg">
                        <DialogHeader>
                            <DialogTitle>More filters</DialogTitle>
                            <DialogDescription>
                                Refine the class analysis using the remaining
                                filters.
                            </DialogDescription>
                        </DialogHeader>

                        <div className="grid grid-cols-1 gap-3 py-2 sm:grid-cols-2">
                            {hiddenFilterItems.map((item) => (
                                <div
                                    key={item.key}
                                    className="min-w-0 [&>*]:!w-full"
                                >
                                    {item.element}
                                </div>
                            ))}
                        </div>

                        <DialogFooter className="gap-2 sm:justify-between">
                            {hasSubFilters ? (
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={() =>
                                        updateFilter({
                                            stream_id: null,
                                            pathway_id: null,
                                        })
                                    }
                                    className="gap-1.5 text-muted-foreground hover:text-foreground"
                                >
                                    <RotateCcw className="h-3.5 w-3.5" />
                                    Reset filters
                                </Button>
                            ) : (
                                <div />
                            )}
                            <Button
                                type="button"
                                size="sm"
                                onClick={() => setMoreFiltersOpen(false)}
                            >
                                Done
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>

                {!hasAnalysis ? (
                    <Card>
                        <CardContent className="py-16 text-center">
                            <BarChart3 className="mx-auto mb-3 h-9 w-9 text-muted-foreground" />
                            <h3 className="font-medium">
                                No performance data available
                            </h3>
                            <p className="mt-1 text-sm text-muted-foreground">
                                Select an examination with recorded marks, or
                                change the stream or pathway filter.
                            </p>
                        </CardContent>
                    </Card>
                ) : (
                    <div className="rounded-lg border bg-background">
                        <Tabs
                            value={tab}
                            onValueChange={setTab}
                            className="w-full"
                        >
                            <TabsList className="m-3 grid h-auto max-w-2xl grid-cols-3">
                                <TabsTrigger value="overview" className="gap-2">
                                    <BarChart3 className="h-4 w-4" />
                                    Overview
                                </TabsTrigger>

                                <TabsTrigger value="merit" className="gap-2">
                                    <Trophy className="h-4 w-4" />
                                    Merit List
                                    <Badge variant="secondary">
                                        {analysis.merit_list.length}
                                    </Badge>
                                </TabsTrigger>

                                <TabsTrigger
                                    value="distribution"
                                    className="gap-2"
                                >
                                    <Layers className="h-4 w-4" />
                                    Distribution
                                </TabsTrigger>
                            </TabsList>

                            <TabsContent
                                value="overview"
                                className="mt-0 space-y-4 border-t p-4"
                            >
                                <SummaryCards summary={summary!} />

                                <div className="grid gap-4 lg:grid-cols-2">
                                    <SubjectAveragesCard
                                        data={subjectAverages}
                                    />
                                    <StreamAveragesCard data={streamAverages} />
                                </div>

                                <div className="grid gap-4 lg:grid-cols-2">
                                    <OverallDistributionCard
                                        overall={distribution.overall}
                                        gradeOrder={gradeOrder}
                                    />

                                    <BySubjectDistributionCard
                                        bySubject={distribution.by_subject}
                                        gradeOrder={gradeOrder}
                                    />
                                </div>
                            </TabsContent>

                            <TabsContent
                                value="merit"
                                className="mt-0 border-t p-4"
                            >
                                <MeritTable rows={analysis.merit_list} />
                            </TabsContent>

                            <TabsContent
                                value="distribution"
                                className="mt-0 space-y-4 border-t p-4"
                            >
                                <OverallDistributionCard
                                    overall={distribution.overall}
                                    gradeOrder={gradeOrder}
                                />

                                <BySubjectDistributionCard
                                    bySubject={distribution.by_subject}
                                    gradeOrder={gradeOrder}
                                />

                                {Object.keys(distribution.by_stream).length >
                                    0 && (
                                    <ByStreamDistributionCard
                                        byStream={distribution.by_stream}
                                        gradeOrder={gradeOrder}
                                    />
                                )}
                            </TabsContent>
                        </Tabs>
                    </div>
                )}
            </div>
        </>
    );
}

MeritListShow.layout = {
    breadcrumbs: [
        { title: "Merit Lists", href: "/merit-lists" },
        { title: "Analysis", href: "#" },
    ],
};

/* -------------------------------------------------------------------------- */
/* Summary cards                                                              */
/* -------------------------------------------------------------------------- */

function SummaryCards({ summary }: { summary: Summary }) {
    const items = [
        {
            label: "Students",
            value: formatCount(summary.students),
            icon: Users,
        },
        {
            label: "Mean",
            value: formatPercentage(summary.mean),
            icon: TrendingUp,
        },
        {
            label: "Highest",
            value: formatPercentage(summary.highest),
            icon: TrendingUp,
        },
        {
            label: "Lowest",
            value: formatPercentage(summary.lowest),
            icon: TrendingDown,
        },
        {
            label: "Pass rate",
            value: formatPercentage(summary.pass_rate),
            icon: Trophy,
        },
    ];

    return (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {items.map((item) => (
                <Card key={item.label}>
                    <CardContent className="flex items-center gap-3 p-4">
                        <item.icon className="h-5 w-5 text-muted-foreground" />
                        <div>
                            <p className="text-xs text-muted-foreground">
                                {item.label}
                            </p>
                            <p className="text-lg font-semibold tabular-nums">
                                {item.value}
                            </p>
                        </div>
                    </CardContent>
                </Card>
            ))}
        </div>
    );
}

/* -------------------------------------------------------------------------- */
/* Subject averages                                                           */
/* -------------------------------------------------------------------------- */

function SubjectAveragesCard({
    data,
}: {
    data: Record<string, SubjectAverage>;
}) {
    const entries = Object.entries(data);
    const max = Math.max(0, ...entries.map(([, item]) => item.mean ?? 0));

    return (
        <Card>
            <CardHeader className="pb-3">
                <CardTitle className="text-base">Subject averages</CardTitle>
                <CardDescription>Mean score by subject</CardDescription>
            </CardHeader>

            <CardContent>
                {entries.length === 0 ? (
                    <EmptyMessage message="No subject averages available." />
                ) : (
                    <div className="space-y-4">
                        {entries.map(([key, item]) => (
                            <div key={key}>
                                <div className="mb-1 flex items-center justify-between gap-3 text-sm">
                                    <span className="truncate font-medium">
                                        {item.name}
                                    </span>
                                    <span className="shrink-0 text-muted-foreground tabular-nums">
                                        {formatPercentage(item.mean)}
                                        <span className="ml-1 text-xs">
                                            ({item.count})
                                        </span>
                                    </span>
                                </div>

                                <div className="h-2 overflow-hidden rounded-full bg-muted">
                                    <div
                                        className="h-full rounded-full bg-primary"
                                        style={{
                                            width:
                                                max > 0
                                                    ? `${
                                                          Math.max(
                                                              0,
                                                              (item.mean ?? 0) /
                                                                  max,
                                                          ) * 100
                                                      }%`
                                                    : "0%",
                                        }}
                                    />
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </CardContent>
        </Card>
    );
}

/* -------------------------------------------------------------------------- */
/* Stream averages                                                            */
/* -------------------------------------------------------------------------- */

function StreamAveragesCard({ data }: { data: Record<string, StreamAverage> }) {
    const entries = Object.entries(data);
    const max = Math.max(0, ...entries.map(([, item]) => item.mean ?? 0));

    return (
        <Card>
            <CardHeader className="pb-3">
                <CardTitle className="text-base">Stream averages</CardTitle>
                <CardDescription>Mean score by stream</CardDescription>
            </CardHeader>

            <CardContent>
                {entries.length === 0 ? (
                    <EmptyMessage message="Stream comparison is not available for this selection." />
                ) : (
                    <div className="space-y-4">
                        {entries.map(([name, item]) => (
                            <div key={name}>
                                <div className="mb-1 flex items-center justify-between gap-3 text-sm">
                                    <span className="truncate font-medium">
                                        {name}
                                    </span>
                                    <span className="shrink-0 text-muted-foreground tabular-nums">
                                        {formatPercentage(item.mean)}
                                        <span className="ml-1 text-xs">
                                            ({item.count})
                                        </span>
                                    </span>
                                </div>

                                <div className="h-2 overflow-hidden rounded-full bg-muted">
                                    <div
                                        className="h-full rounded-full bg-primary/70"
                                        style={{
                                            width:
                                                max > 0
                                                    ? `${
                                                          Math.max(
                                                              0,
                                                              (item.mean ?? 0) /
                                                                  max,
                                                          ) * 100
                                                      }%`
                                                    : "0%",
                                        }}
                                    />
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </CardContent>
        </Card>
    );
}

/* -------------------------------------------------------------------------- */
/* Overall grade distribution                                                 */
/* -------------------------------------------------------------------------- */

function OverallDistributionCard({
    overall,
    gradeOrder,
}: {
    overall: GradeDistribution;
    gradeOrder: string[];
}) {
    const total = Object.values(overall).reduce((sum, count) => sum + count, 0);

    const grades = gradeOrder.filter((grade) => (overall[grade] ?? 0) > 0);

    const maxCount = Math.max(0, ...grades.map((grade) => overall[grade] ?? 0));

    return (
        <Card>
            <CardHeader className="pb-3">
                <CardTitle className="text-base">
                    Overall grade distribution
                </CardTitle>
                <CardDescription>
                    {formatCount(total)} graded records
                </CardDescription>
            </CardHeader>

            <CardContent>
                {grades.length === 0 ? (
                    <EmptyMessage message="No grade distribution available." />
                ) : (
                    <div className="flex min-h-44 items-end gap-2 overflow-x-auto pb-1">
                        {grades.map((grade) => {
                            const count = overall[grade] ?? 0;
                            const height =
                                maxCount > 0 ? (count / maxCount) * 100 : 0;

                            return (
                                <div
                                    key={grade}
                                    className="flex min-w-8 flex-1 flex-col items-center gap-1"
                                >
                                    <span className="text-xs font-medium tabular-nums">
                                        {count}
                                    </span>

                                    <div className="flex h-32 w-full items-end rounded-t bg-muted">
                                        <div
                                            className="w-full rounded-t bg-primary/70"
                                            style={{
                                                height: `${height}%`,
                                            }}
                                        />
                                    </div>

                                    <span className="text-xs font-medium">
                                        {grade}
                                    </span>
                                </div>
                            );
                        })}
                    </div>
                )}
            </CardContent>
        </Card>
    );
}

/* -------------------------------------------------------------------------- */
/* Subject grade distribution                                                 */
/* -------------------------------------------------------------------------- */

function BySubjectDistributionCard({
    bySubject,
    gradeOrder,
}: {
    bySubject: NamedGradeDistribution;
    gradeOrder: string[];
}) {
    const subjects = Object.entries(bySubject);

    return (
        <Card>
            <CardHeader className="pb-3">
                <CardTitle className="text-base">
                    Grade distribution by subject
                </CardTitle>
                <CardDescription>
                    Number of students in each configured grade
                </CardDescription>
            </CardHeader>

            <CardContent className="overflow-x-auto">
                {subjects.length === 0 ? (
                    <EmptyMessage message="No subject grade distribution available." />
                ) : gradeOrder.length === 0 ? (
                    <EmptyMessage message="No grading scale is configured for this examination." />
                ) : (
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Subject</TableHead>
                                {gradeOrder.map((grade) => (
                                    <TableHead
                                        key={grade}
                                        className="text-center"
                                    >
                                        {grade}
                                    </TableHead>
                                ))}
                            </TableRow>
                        </TableHeader>

                        <TableBody>
                            {subjects.map(([subject, grades]) => (
                                <TableRow key={subject}>
                                    <TableCell className="min-w-36 font-medium">
                                        {subject}
                                    </TableCell>

                                    {gradeOrder.map((grade) => {
                                        const count = grades[grade] ?? 0;

                                        return (
                                            <TableCell
                                                key={grade}
                                                className="text-center tabular-nums"
                                            >
                                                {count > 0 ? count : "—"}
                                            </TableCell>
                                        );
                                    })}
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                )}
            </CardContent>
        </Card>
    );
}

/* -------------------------------------------------------------------------- */
/* Stream grade distribution                                                  */
/* -------------------------------------------------------------------------- */

function ByStreamDistributionCard({
    byStream,
    gradeOrder,
}: {
    byStream: NamedGradeDistribution;
    gradeOrder: string[];
}) {
    const streams = Object.entries(byStream);

    return (
        <Card>
            <CardHeader className="pb-3">
                <CardTitle className="text-base">
                    Grade distribution by stream
                </CardTitle>
                <CardDescription>
                    Number of students in each configured grade
                </CardDescription>
            </CardHeader>

            <CardContent className="overflow-x-auto">
                {streams.length === 0 ? (
                    <EmptyMessage message="No stream grade distribution available." />
                ) : gradeOrder.length === 0 ? (
                    <EmptyMessage message="No grading scale is configured for this examination." />
                ) : (
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Stream</TableHead>
                                {gradeOrder.map((grade) => (
                                    <TableHead
                                        key={grade}
                                        className="text-center"
                                    >
                                        {grade}
                                    </TableHead>
                                ))}
                            </TableRow>
                        </TableHeader>

                        <TableBody>
                            {streams.map(([stream, grades]) => (
                                <TableRow key={stream}>
                                    <TableCell className="min-w-36 font-medium">
                                        {stream}
                                    </TableCell>

                                    {gradeOrder.map((grade) => {
                                        const count = grades[grade] ?? 0;

                                        return (
                                            <TableCell
                                                key={grade}
                                                className="text-center tabular-nums"
                                            >
                                                {count > 0 ? count : "—"}
                                            </TableCell>
                                        );
                                    })}
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                )}
            </CardContent>
        </Card>
    );
}

/* -------------------------------------------------------------------------- */
/* Merit table                                                                */
/* -------------------------------------------------------------------------- */

function MeritTable({ rows }: { rows: MeritRow[] }) {
    return (
        <Card>
            <CardHeader className="pb-3">
                <CardTitle className="text-base">Student merit list</CardTitle>
                <CardDescription>
                    {formatCount(rows.length)} students ranked by performance
                </CardDescription>
            </CardHeader>

            <CardContent className="overflow-x-auto">
                {rows.length === 0 ? (
                    <EmptyMessage message="No students have been ranked for this selection." />
                ) : (
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead className="w-12">Position</TableHead>
                                <TableHead>Student</TableHead>
                                <TableHead className="hidden md:table-cell">
                                    Admission number
                                </TableHead>
                                <TableHead className="hidden lg:table-cell">
                                    Stream
                                </TableHead>
                                <TableHead className="hidden lg:table-cell">
                                    Pathway
                                </TableHead>
                                <TableHead className="text-right">
                                    Total
                                </TableHead>
                                <TableHead className="text-right">
                                    Percentage
                                </TableHead>
                                <TableHead className="text-center">
                                    Grade
                                </TableHead>
                                <TableHead className="hidden xl:table-cell">
                                    Remarks
                                </TableHead>
                            </TableRow>
                        </TableHeader>

                        <TableBody>
                            {rows.map((row) => (
                                <TableRow key={row.student_id}>
                                    <TableCell className="font-semibold tabular-nums">
                                        {row.position}
                                    </TableCell>

                                    <TableCell className="min-w-40 font-medium">
                                        {row.name ?? "—"}
                                    </TableCell>

                                    <TableCell className="hidden text-muted-foreground md:table-cell">
                                        {row.admission_number ?? "—"}
                                    </TableCell>

                                    <TableCell className="hidden lg:table-cell">
                                        {row.stream ?? "—"}
                                    </TableCell>

                                    <TableCell className="hidden lg:table-cell">
                                        {row.pathway ?? "—"}
                                    </TableCell>

                                    <TableCell className="text-right tabular-nums">
                                        {formatNumber(row.total_score, 1)}
                                        {row.maximum_score !== null && (
                                            <span className="text-muted-foreground">
                                                {" "}
                                                /{" "}
                                                {formatNumber(
                                                    row.maximum_score,
                                                    1,
                                                )}
                                            </span>
                                        )}
                                    </TableCell>

                                    <TableCell className="text-right tabular-nums">
                                        {formatPercentage(row.percentage)}
                                    </TableCell>

                                    <TableCell className="text-center">
                                        {row.grade ? (
                                            <Badge variant="outline">
                                                {row.grade_label ?? row.grade}
                                            </Badge>
                                        ) : (
                                            "—"
                                        )}
                                    </TableCell>

                                    <TableCell className="hidden text-xs text-muted-foreground xl:table-cell">
                                        {row.remarks ?? "—"}
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                )}
            </CardContent>
        </Card>
    );
}

/* -------------------------------------------------------------------------- */
/* Shared empty state                                                         */
/* -------------------------------------------------------------------------- */

function EmptyMessage({ message }: { message: string }) {
    return (
        <p className="py-8 text-center text-sm text-muted-foreground">
            {message}
        </p>
    );
}
