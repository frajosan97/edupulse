import { Head, router, usePage } from "@inertiajs/react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { toast } from "sonner";

import {
    Award,
    BookOpen,
    CheckCircle2,
    GraduationCap,
    LayoutDashboard,
    Layers,
    Power,
    ChevronLeft,
    ChevronRight,
    ChevronsLeft,
    ChevronsRight,
    ChevronDown,
    Search,
    X,
    FileText,
    FileSpreadsheet,
} from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { StatsCards, type StatCardData } from "@/components/stats-cards";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";

import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import { cn } from "@/lib/utils";
import { formatNumber } from "@/lib/formatters";

import { show as examsShow } from "@/routes/exams";
import { analysis as resultsAnalysis } from "@/routes/results";

import { AnalysisMeritListTab } from "@/components/partials/results/tabs/merit-list-tab";
import { AnalysisGradeDistributionTab } from "@/components/partials/results/tabs/grade-distribution-tab";
import AnalysisOverviewTab from "@/components/partials/results/tabs/overview-tab";

import type {
    MeritRow,
    SubjectStat,
    ClassDistribution,
    ClassSummary,
    AnalysisFilters,
    PaginatedData,
} from "@/types";

import type {
    Exam,
    ExamClass,
    ExamStatus,
    ExamStatusColor,
} from "@/types/exam";

const easeOut = [0.16, 1, 0.3, 1] as const;

const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];

type Tab = "overview" | "merit" | "distribution";

type ExamSummary = Pick<
    Exam,
    | "id"
    | "name"
    | "code"
    | "term_id"
    | "status"
    | "status_label"
    | "status_color"
    | "is_published"
>;

type ClassSummaryRef = Pick<ExamClass, "id"> & {
    name: string;
    is_cbc: boolean;
};

interface ReportGroup {
    id: number | null;
    label: string;
    code: string | null;
    type: "class" | "stream" | "pathway";
}

interface ExportFormat {
    label: string;
    value: "pdf" | "excel";
    icon: typeof FileText;
}

interface Props {
    exam: ExamSummary;
    class: ClassSummaryRef;
    reportGroups: ReportGroup[];
    merit: PaginatedData<MeritRow>;
    subjects: SubjectStat[];
    distribution: ClassDistribution;
    summary: ClassSummary;
    filters: AnalysisFilters;
}

const STATUS_BADGE: Record<ExamStatusColor, string> = {
    green: "bg-green-600 hover:bg-green-700",
    blue: "bg-sky-600 hover:bg-sky-700",
    gray: "bg-slate-500 hover:bg-slate-600",
    yellow: "bg-amber-500 hover:bg-amber-600",
    red: "bg-destructive hover:bg-destructive/90",
};

const STATUS_COLOR_FALLBACK: Record<ExamStatus, ExamStatusColor> = {
    draft: "yellow",
    scheduled: "blue",
    in_progress: "yellow",
    published: "green",
    archived: "gray",
};

function humaniseStatus(status?: ExamStatus): string {
    if (!status) return "Unknown";

    return status
        .replace(/_/g, " ")
        .replace(/\b\w/g, (character) => character.toUpperCase());
}

/*
|--------------------------------------------------------------------------
| Results Export Dropdown
|--------------------------------------------------------------------------
|
| Supports:
| - Merit List PDF
| - Merit List Excel
| - Report Forms
|
| The export action is currently a placeholder.
| Laravel routes will be connected later.
|
*/

function ResultsExportDropdown({
    title,
    icon: Icon,
    groups,
    formats,
    reportType,
}: {
    title: string;
    icon: typeof FileText;
    groups: ReportGroup[];
    formats?: ExportFormat[];
    reportType: "merit-list" | "report-form";
}) {
    const handleExport = (
        group: ReportGroup,
        format: "pdf" | "excel" | "report-form",
    ) => {
        const payload = {
            report_type: reportType,
            format,
            group_type: group.type,
            group_id: group.id,
            group_name: group.label,
        };

        toast.info(
            `${group.label} ${
                format === "report-form" ? "report form" : format.toUpperCase()
            } export will be available soon.`,
        );
    };

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button type="button" variant="outline" className="h-9 gap-2">
                    <Icon className="h-4 w-4" />
                    {title}
                    <ChevronDown className="h-4 w-4 opacity-60" />
                </Button>
            </DropdownMenuTrigger>

            <DropdownMenuContent align="end" className="w-60">
                {formats
                    ? formats.map((format, index) => {
                          const FormatIcon = format.icon;

                          return (
                              <div key={format.value}>
                                  {index > 0 && <DropdownMenuSeparator />}

                                  <DropdownMenuLabel className="flex items-center gap-2 text-xs font-semibold">
                                      <FormatIcon className="h-4 w-4 text-muted-foreground" />
                                      {format.label}
                                  </DropdownMenuLabel>

                                  {groups.map((group, groupIndex) => (
                                      <DropdownMenuItem
                                          key={`${format.value}-${group.type}-${group.id}`}
                                          className={cn(
                                              "cursor-pointer",
                                              groupIndex > 0 && "pl-8",
                                          )}
                                          onSelect={() =>
                                              handleExport(group, format.value)
                                          }
                                      >
                                          {groupIndex === 0 && (
                                              <GraduationCap className="h-4 w-4 text-muted-foreground" />
                                          )}

                                          {group.label}
                                      </DropdownMenuItem>
                                  ))}
                              </div>
                          );
                      })
                    : groups.map((group, groupIndex) => (
                          <DropdownMenuItem
                              key={`${group.type}-${group.id}`}
                              className="cursor-pointer"
                              onSelect={() =>
                                  handleExport(group, "report-form")
                              }
                          >
                              {groupIndex === 0 ? (
                                  <GraduationCap className="mr-2 h-4 w-4 text-muted-foreground" />
                              ) : (
                                  <Layers className="mr-2 h-4 w-4 text-muted-foreground" />
                              )}

                              {group.label}
                          </DropdownMenuItem>
                      ))}

                {groups.length === 0 && (
                    <DropdownMenuItem disabled>
                        No groups available
                    </DropdownMenuItem>
                )}
            </DropdownMenuContent>
        </DropdownMenu>
    );
}

/*
|--------------------------------------------------------------------------
| Results Analysis
|--------------------------------------------------------------------------
*/

export default function ResultsAnalysis({
    exam,
    class: classData,
    reportGroups,
    merit,
    subjects,
    distribution,
    summary,
    filters,
}: Props) {
    const [tab, setTab] = useState<Tab>("overview");
    const [search, setSearch] = useState(filters.search ?? "");
    const [processing, setProcessing] = useState(false);

    const { flash } = usePage<{
        flash?: {
            success?: string;
            error?: string;
        };
    }>().props;

    /*
    |--------------------------------------------------------------------------
    | Notifications
    |--------------------------------------------------------------------------
    */

    useEffect(() => {
        if (flash?.success) {
            toast.success(flash.success);
        }

        if (flash?.error) {
            toast.error(flash.error);
        }
    }, [flash?.success, flash?.error]);

    /*
    |--------------------------------------------------------------------------
    | Exam Status
    |--------------------------------------------------------------------------
    */

    const statusLabel = exam.status_label ?? humaniseStatus(exam.status);

    const statusColor: ExamStatusColor =
        exam.status_color ??
        (exam.status ? STATUS_COLOR_FALLBACK[exam.status] : "gray");

    /*
    |--------------------------------------------------------------------------
    | Grade Options
    |--------------------------------------------------------------------------
    */

    const gradeOptions = useMemo(() => {
        const overall = Object.values(distribution?.overall ?? {})[0];

        return Object.keys(overall?.distribution ?? {});
    }, [distribution?.overall]);

    /*
    |--------------------------------------------------------------------------
    | Analysis URL
    |--------------------------------------------------------------------------
    */

    const analysisUrl = useMemo(
        () =>
            resultsAnalysis({
                exam: exam.id,
                class: classData.id,
            }).url,
        [exam.id, classData.id],
    );

    /*
    |--------------------------------------------------------------------------
    | Filter Handling
    |--------------------------------------------------------------------------
    */

    const applyFilters = useCallback(
        (overrides: Partial<AnalysisFilters> = {}) => {
            const payload = {
                ...filters,
                ...overrides,
                search,
            };

            router.get(analysisUrl, payload as any, {
                preserveState: true,
                preserveScroll: true,
                replace: true,
                onStart: () => setProcessing(true),
                onFinish: () => setProcessing(false),
            });
        },
        [filters, search, analysisUrl],
    );

    // Debounced search
    useEffect(() => {
        if (search === (filters.search ?? "")) {
            return;
        }

        const timeout = window.setTimeout(() => {
            applyFilters({
                search,
                page: 1,
            });
        }, 350);

        return () => window.clearTimeout(timeout);
    }, [search, filters.search, applyFilters]);

    // Clear all filters while preserving page size
    const clearFilters = useCallback(() => {
        setSearch("");

        router.get(
            analysisUrl,
            {
                page: 1,
                per_page: merit.per_page,
            },
            {
                preserveScroll: true,
                preserveState: true,
                replace: true,
                onStart: () => setProcessing(true),
                onFinish: () => setProcessing(false),
            },
        );
    }, [analysisUrl, merit.per_page]);

    const hasFilters =
        Boolean(search.trim()) ||
        Boolean(filters.grade) ||
        filters.sort !== "class_rank" ||
        filters.dir !== "asc";

    /*
    |--------------------------------------------------------------------------
    | Pagination
    |--------------------------------------------------------------------------
    */

    const currentPage = merit.current_page;
    const lastPage = merit.last_page;
    const currentPerPage = merit.per_page;

    const goToPage = (page: number) => {
        if (page < 1 || page > lastPage || page === currentPage) {
            return;
        }

        applyFilters({
            page,
        });
    };

    // Show nearby page numbers
    const visiblePages = useMemo(() => {
        const start = Math.max(1, currentPage - 1);
        const end = Math.min(lastPage, currentPage + 1);

        return Array.from(
            {
                length: Math.max(0, end - start + 1),
            },
            (_, index) => start + index,
        );
    }, [currentPage, lastPage]);

    /*
    |--------------------------------------------------------------------------
    | Statistics Cards
    |--------------------------------------------------------------------------
    */

    const statCards: StatCardData[] = [
        {
            id: "students",
            label: "Total Students",
            value: summary.total_students.toString(),
            hint: `${summary.total_published} published · ${summary.total_unpublished} pending`,
            icon: GraduationCap,
            accent: true,
        },
        {
            id: "mean_marks",
            label: "Mean Marks",
            value: formatNumber(summary.mean_marks),
            hint: `Mean points: ${formatNumber(summary.mean_points)}`,
            icon: Award,
        },
        {
            id: "mean_grade",
            label: "Mean Grade",
            value: summary.mean_grade || "N/A",
            hint: summary.class_comment,
            icon: BookOpen,
        },
        {
            id: "pass_rate",
            label: "Pass Rate",
            value: `${formatNumber(summary.pass_rate)}%`,
            hint: `${summary.pass_count} of ${summary.total_students} passed`,
            icon: CheckCircle2,
        },
    ];

    /*
    |--------------------------------------------------------------------------
    | Tabs
    |--------------------------------------------------------------------------
    */

    const tabs: {
        id: Tab;
        label: string;
        icon: typeof Award;
    }[] = [
        {
            id: "overview",
            label: "Overview",
            icon: LayoutDashboard,
        },
        {
            id: "merit",
            label: "Merit List",
            icon: Award,
        },
        {
            id: "distribution",
            label: "Grade Distribution",
            icon: Layers,
        },
    ];

    /*
    |--------------------------------------------------------------------------
    | Render
    |--------------------------------------------------------------------------
    */

    return (
        <>
            <Head title={`Analysis - ${exam.name}`} />

            <div className="mx-auto w-full max-w-[1600px] space-y-5 p-4 md:p-6">
                {/* Page Header */}

                <PageHeader
                    title={`${classData.name} - ${exam.name}`}
                    icon={
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary ring-1 ring-primary/20">
                            <BookOpen className="h-6 w-6" />
                        </div>
                    }
                    meta={
                        <>
                            <Badge className="rounded-md bg-sky-500 px-2 py-0.5 text-xs font-semibold text-white">
                                {exam.code || "TERM"}
                            </Badge>

                            <Badge
                                className={cn(
                                    "ml-2 rounded-full border-none px-3 py-1 font-semibold text-white",
                                    STATUS_BADGE[statusColor],
                                )}
                            >
                                <Power className="mr-1.5 h-3.5 w-3.5" />
                                {statusLabel}
                            </Badge>
                        </>
                    }
                    backHref={examsShow({ exam: exam.id }).url}
                    actions={
                        <div className="flex flex-wrap items-center gap-2">
                            <ResultsExportDropdown
                                title="Merit List"
                                icon={Award}
                                groups={reportGroups ?? []}
                                reportType="merit-list"
                                formats={[
                                    {
                                        label: "PDF",
                                        value: "pdf",
                                        icon: FileText,
                                    },
                                    {
                                        label: "Excel",
                                        value: "excel",
                                        icon: FileSpreadsheet,
                                    },
                                ]}
                            />

                            <ResultsExportDropdown
                                title="Report Forms"
                                icon={FileText}
                                groups={reportGroups ?? []}
                                reportType="report-form"
                            />
                        </div>
                    }
                />

                {/* Summary Statistics */}

                <StatsCards data={statCards} cols={4} />

                {/* Analysis Container */}

                <motion.div
                    initial={{
                        opacity: 0,
                        y: 8,
                    }}
                    animate={{
                        opacity: 1,
                        y: 0,
                    }}
                    transition={{
                        duration: 0.4,
                        delay: 0.15,
                        ease: easeOut,
                    }}
                    className="overflow-hidden rounded-xl border bg-card shadow-sm"
                >
                    {/* Tabs Navigation */}

                    <div className="border-b px-3">
                        <div
                            role="tablist"
                            aria-label="Results analysis sections"
                            className="flex items-center gap-1 overflow-x-auto overflow-y-hidden"
                        >
                            {tabs.map((item) => {
                                const Icon = item.icon;
                                const active = tab === item.id;

                                return (
                                    <button
                                        key={item.id}
                                        type="button"
                                        role="tab"
                                        aria-selected={active}
                                        onClick={() => setTab(item.id)}
                                        className={cn(
                                            "relative flex shrink-0 items-center gap-2 whitespace-nowrap px-4 py-4 text-sm font-medium transition-colors",
                                            active
                                                ? "text-primary"
                                                : "text-muted-foreground hover:text-foreground",
                                        )}
                                    >
                                        <Icon className="h-4 w-4" />

                                        {item.label}

                                        {active && (
                                            <motion.div
                                                layoutId="analysis-tab-underline"
                                                className="absolute inset-x-0 bottom-0 h-0.5 bg-primary"
                                                transition={{
                                                    type: "spring",
                                                    stiffness: 380,
                                                    damping: 30,
                                                }}
                                            />
                                        )}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Tab Content */}

                    <div className="min-h-[500px] bg-muted/10 p-4 md:p-6">
                        <AnimatePresence mode="wait">
                            <motion.div
                                key={tab}
                                initial={{
                                    opacity: 0,
                                    y: 6,
                                }}
                                animate={{
                                    opacity: 1,
                                    y: 0,
                                }}
                                exit={{
                                    opacity: 0,
                                    y: -6,
                                }}
                                transition={{
                                    duration: 0.15,
                                    ease: easeOut,
                                }}
                            >
                                {/* Overview */}

                                {tab === "overview" && (
                                    <AnalysisOverviewTab
                                        subjects={subjects}
                                        distribution={distribution}
                                    />
                                )}

                                {/* Merit List */}

                                {tab === "merit" && (
                                    <div className="space-y-5">
                                        {/* Filters */}

                                        <div className="flex flex-col gap-3 rounded-xl border bg-card p-3 shadow-sm md:flex-row md:items-center">
                                            {/* Search */}

                                            <div className="relative w-full md:max-w-sm">
                                                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

                                                <Input
                                                    type="search"
                                                    placeholder="Search by name or admission number..."
                                                    value={search}
                                                    onChange={(event) =>
                                                        setSearch(
                                                            event.target.value,
                                                        )
                                                    }
                                                    className="h-9 border-border bg-muted/50 pl-9 pr-9 focus-visible:bg-background"
                                                />

                                                {search && (
                                                    <button
                                                        type="button"
                                                        aria-label="Clear search"
                                                        onClick={() =>
                                                            setSearch("")
                                                        }
                                                        className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                                                    >
                                                        <X className="h-3.5 w-3.5" />
                                                    </button>
                                                )}
                                            </div>

                                            {/* Grade Filter and Clear */}

                                            <div className="flex flex-wrap items-center gap-2 md:ml-auto">
                                                <div className="flex items-center gap-2">
                                                    <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                                                        Grade
                                                    </span>

                                                    <Select
                                                        value={
                                                            filters.grade ||
                                                            "all"
                                                        }
                                                        onValueChange={(
                                                            value,
                                                        ) =>
                                                            applyFilters({
                                                                grade:
                                                                    value ===
                                                                    "all"
                                                                        ? ""
                                                                        : value,
                                                                page: 1,
                                                            })
                                                        }
                                                    >
                                                        <SelectTrigger className="h-9 w-[110px] border-border bg-background text-xs">
                                                            <SelectValue placeholder="All grades" />
                                                        </SelectTrigger>

                                                        <SelectContent>
                                                            <SelectItem
                                                                value="all"
                                                                className="text-xs"
                                                            >
                                                                All grades
                                                            </SelectItem>

                                                            {gradeOptions.map(
                                                                (grade) => (
                                                                    <SelectItem
                                                                        key={
                                                                            grade
                                                                        }
                                                                        value={
                                                                            grade
                                                                        }
                                                                        className="text-xs"
                                                                    >
                                                                        {grade}
                                                                    </SelectItem>
                                                                ),
                                                            )}
                                                        </SelectContent>
                                                    </Select>
                                                </div>

                                                <AnimatePresence>
                                                    {hasFilters && (
                                                        <motion.div
                                                            initial={{
                                                                opacity: 0,
                                                                scale: 0.95,
                                                            }}
                                                            animate={{
                                                                opacity: 1,
                                                                scale: 1,
                                                            }}
                                                            exit={{
                                                                opacity: 0,
                                                                scale: 0.95,
                                                            }}
                                                        >
                                                            <Button
                                                                type="button"
                                                                variant="ghost"
                                                                size="sm"
                                                                onClick={
                                                                    clearFilters
                                                                }
                                                                className="h-9 text-muted-foreground"
                                                            >
                                                                <X className="mr-1.5 h-3.5 w-3.5" />
                                                                Clear filters
                                                            </Button>
                                                        </motion.div>
                                                    )}
                                                </AnimatePresence>
                                            </div>
                                        </div>

                                        {/* Merit Table */}

                                        <div className="relative w-full min-w-0 overflow-hidden rounded-xl border bg-card shadow-sm">
                                            {/* Loading Indicator */}

                                            {processing && (
                                                <div className="absolute inset-x-0 top-0 z-20 h-0.5 overflow-hidden bg-muted">
                                                    <motion.div
                                                        className="h-full w-1/3 bg-primary"
                                                        animate={{
                                                            x: [
                                                                "-100%",
                                                                "300%",
                                                            ],
                                                        }}
                                                        transition={{
                                                            duration: 1.2,
                                                            repeat: Infinity,
                                                            ease: "linear",
                                                        }}
                                                    />
                                                </div>
                                            )}

                                            <AnalysisMeritListTab
                                                merit={merit.data}
                                                filters={filters}
                                                applyFilters={applyFilters}
                                            />

                                            {/* Pagination */}

                                            <div className="flex flex-col gap-3 border-t bg-muted/30 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                                                {/* Pagination Information */}

                                                <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
                                                    <div className="flex items-center gap-2">
                                                        <span className="text-xs">
                                                            Rows per page
                                                        </span>

                                                        <Select
                                                            value={String(
                                                                currentPerPage,
                                                            )}
                                                            onValueChange={(
                                                                value,
                                                            ) =>
                                                                applyFilters({
                                                                    per_page:
                                                                        Number(
                                                                            value,
                                                                        ),
                                                                    page: 1,
                                                                })
                                                            }
                                                        >
                                                            <SelectTrigger className="h-8 w-[75px] border-border bg-background text-xs">
                                                                <SelectValue />
                                                            </SelectTrigger>

                                                            <SelectContent>
                                                                {PAGE_SIZE_OPTIONS.map(
                                                                    (size) => (
                                                                        <SelectItem
                                                                            key={
                                                                                size
                                                                            }
                                                                            value={String(
                                                                                size,
                                                                            )}
                                                                            className="text-xs"
                                                                        >
                                                                            {
                                                                                size
                                                                            }
                                                                        </SelectItem>
                                                                    ),
                                                                )}
                                                            </SelectContent>
                                                        </Select>
                                                    </div>

                                                    <span className="hidden sm:inline">
                                                        ·
                                                    </span>

                                                    <span className="text-xs">
                                                        Showing{" "}
                                                        <span className="font-semibold text-foreground">
                                                            {merit.from ?? 0}
                                                        </span>{" "}
                                                        to{" "}
                                                        <span className="font-semibold text-foreground">
                                                            {merit.to ?? 0}
                                                        </span>{" "}
                                                        of{" "}
                                                        <span className="font-semibold text-foreground">
                                                            {merit.total}
                                                        </span>{" "}
                                                        results
                                                    </span>
                                                </div>

                                                {/* Pagination Controls */}

                                                <div className="flex items-center gap-1">
                                                    <Button
                                                        type="button"
                                                        variant="outline"
                                                        size="icon"
                                                        className="h-8 w-8"
                                                        disabled={
                                                            processing ||
                                                            currentPage <= 1
                                                        }
                                                        onClick={() =>
                                                            goToPage(1)
                                                        }
                                                        aria-label="First page"
                                                    >
                                                        <ChevronsLeft className="h-3.5 w-3.5" />
                                                    </Button>

                                                    <Button
                                                        type="button"
                                                        variant="outline"
                                                        size="icon"
                                                        className="h-8 w-8"
                                                        disabled={
                                                            processing ||
                                                            currentPage <= 1
                                                        }
                                                        onClick={() =>
                                                            goToPage(
                                                                currentPage - 1,
                                                            )
                                                        }
                                                        aria-label="Previous page"
                                                    >
                                                        <ChevronLeft className="h-3.5 w-3.5" />
                                                    </Button>

                                                    {visiblePages[0] > 1 && (
                                                        <span className="px-1 text-xs text-muted-foreground">
                                                            ...
                                                        </span>
                                                    )}

                                                    {visiblePages.map(
                                                        (page) => (
                                                            <Button
                                                                key={page}
                                                                type="button"
                                                                variant={
                                                                    page ===
                                                                    currentPage
                                                                        ? "default"
                                                                        : "ghost"
                                                                }
                                                                size="sm"
                                                                disabled={
                                                                    processing
                                                                }
                                                                onClick={() =>
                                                                    goToPage(
                                                                        page,
                                                                    )
                                                                }
                                                                className="h-8 min-w-8 text-xs"
                                                            >
                                                                {page}
                                                            </Button>
                                                        ),
                                                    )}

                                                    {visiblePages[
                                                        visiblePages.length - 1
                                                    ] < lastPage && (
                                                        <span className="px-1 text-xs text-muted-foreground">
                                                            ...
                                                        </span>
                                                    )}

                                                    <Button
                                                        type="button"
                                                        variant="outline"
                                                        size="icon"
                                                        className="h-8 w-8"
                                                        disabled={
                                                            processing ||
                                                            currentPage >=
                                                                lastPage
                                                        }
                                                        onClick={() =>
                                                            goToPage(
                                                                currentPage + 1,
                                                            )
                                                        }
                                                        aria-label="Next page"
                                                    >
                                                        <ChevronRight className="h-3.5 w-3.5" />
                                                    </Button>

                                                    <Button
                                                        type="button"
                                                        variant="outline"
                                                        size="icon"
                                                        className="h-8 w-8"
                                                        disabled={
                                                            processing ||
                                                            currentPage >=
                                                                lastPage
                                                        }
                                                        onClick={() =>
                                                            goToPage(lastPage)
                                                        }
                                                        aria-label="Last page"
                                                    >
                                                        <ChevronsRight className="h-3.5 w-3.5" />
                                                    </Button>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* Grade Distribution */}

                                {tab === "distribution" && (
                                    <AnalysisGradeDistributionTab
                                        distribution={distribution}
                                    />
                                )}
                            </motion.div>
                        </AnimatePresence>
                    </div>
                </motion.div>
            </div>
        </>
    );
}

/*
|--------------------------------------------------------------------------
| Layout
|--------------------------------------------------------------------------
*/

ResultsAnalysis.layout = (props: Props) => ({
    breadcrumbs: [
        {
            title: "Exams",
            href: "/exams",
        },
        {
            title: props.exam?.name ?? "Exam",
            href: `/exams/${props.exam?.id}`,
        },
        {
            title: "Analysis",
            href: "#",
        },
    ],
});
