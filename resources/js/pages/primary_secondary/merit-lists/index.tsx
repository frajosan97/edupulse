import { Head, router, usePage } from "@inertiajs/react";
import { useCallback, useEffect, useMemo } from "react";
import { BarChart3, BookOpen, FileText, Trophy, Users } from "lucide-react";
import { toast } from "sonner";

import { DataTable } from "@/components/data-table";
import type {
    DataTableColumn,
    DataTableFilters,
    RouteAction,
} from "@/types/data-table";
import type { PaginatedData } from "@/types";

import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";

import { index as meritListsIndex } from "@/routes/merit-lists";
import { index as reportCardsIndex } from "@/routes/report-cards";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

interface CurriculumRef {
    id: number;
    name: string;
    code: string | null;
}

interface StreamRef {
    id: number;
    name: string;
}

interface ClassRow {
    id: number;
    name: string;
    streams_count: number;
    curriculum: CurriculumRef | null;
    streams: StreamRef[];
}

interface AcademicYear {
    id: number;
    name: string;
    code: string | null;
}

interface MeritListFilters extends DataTableFilters {
    academic_year_id: number | "";
}

interface Props {
    classes: PaginatedData<ClassRow>;
    options: {
        academicYears: AcademicYear[];
    };
    filters?: Partial<MeritListFilters>;
}

type QueryParams = Record<string, string | number | boolean>;

/* -------------------------------------------------------------------------- */
/* Constants                                                                  */
/* -------------------------------------------------------------------------- */

const NONE = "__none__";

const DEFAULT_FILTERS: MeritListFilters = {
    search: "",
    academic_year_id: "",
    sort: "name",
    dir: "asc",
    per_page: 15,
};

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function resolveFilters(filters?: Partial<MeritListFilters>): MeritListFilters {
    const yearId = Number(filters?.academic_year_id);
    const perPage = Number(filters?.per_page);

    return {
        search: filters?.search ?? "",
        academic_year_id: Number.isInteger(yearId) && yearId > 0 ? yearId : "",
        sort: filters?.sort || DEFAULT_FILTERS.sort,
        dir: filters?.dir === "desc" ? "desc" : DEFAULT_FILTERS.dir,
        per_page:
            Number.isInteger(perPage) && perPage > 0
                ? perPage
                : DEFAULT_FILTERS.per_page,
    };
}

function compactParams(values: Record<string, unknown>): QueryParams {
    const params: QueryParams = {};

    Object.entries(values).forEach(([key, value]) => {
        if (value === undefined || value === null || value === "") {
            return;
        }

        if (
            typeof value === "string" ||
            typeof value === "number" ||
            typeof value === "boolean"
        ) {
            params[key] = value;
        }
    });

    return params;
}

/* -------------------------------------------------------------------------- */
/* Page                                                                       */
/* -------------------------------------------------------------------------- */

export default function MeritListIndex({ classes, options, filters }: Props) {
    const { flash } = usePage<{
        flash?: {
            toast?: {
                type?: "success" | "error" | "warning" | "info";
                message?: string;
            } | null;
        } | null;
    }>().props;

    const resolvedFilters = useMemo(() => resolveFilters(filters), [filters]);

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
                meritListsIndex({
                    query: (params ?? {}) as QueryParams,
                }).url,
        }),
        [],
    );

    const academicYears = options?.academicYears ?? [];

    const applyFilter = useCallback(
        (patch: Partial<MeritListFilters>) => {
            router.get(
                routeAction.url({}),
                compactParams({
                    ...resolvedFilters,
                    ...patch,
                    page: "",
                }),
                {
                    preserveState: true,
                    preserveScroll: true,
                    replace: true,
                },
            );
        },
        [resolvedFilters, routeAction],
    );

    const toolbarFilters = useMemo(
        () => [
            <Select
                key="academic_year_id"
                value={
                    resolvedFilters.academic_year_id === ""
                        ? NONE
                        : String(resolvedFilters.academic_year_id)
                }
                onValueChange={(value) =>
                    applyFilter({
                        academic_year_id: value === NONE ? "" : Number(value),
                    })
                }
            >
                <SelectTrigger
                    aria-label="Filter by academic year"
                    className="h-9 w-[200px] border-border bg-background text-sm"
                >
                    <SelectValue placeholder="Academic year" />
                </SelectTrigger>

                <SelectContent>
                    <SelectItem value={NONE}>All academic years</SelectItem>
                    {academicYears.map((year) => (
                        <SelectItem key={year.id} value={String(year.id)}>
                            {year.name}
                            {year.code ? ` (${year.code})` : ""}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>,
        ],
        [resolvedFilters.academic_year_id, academicYears, applyFilter],
    );

    const hasActiveFilters = Boolean(
        resolvedFilters.search || resolvedFilters.academic_year_id !== "",
    );

    const columns: DataTableColumn<ClassRow>[] = useMemo(
        () => [
            {
                key: "name",
                label: "Class",
                sortable: true,
                icon: BookOpen,
                headerClassName: "w-[35%]",
                cell: (classroom) => (
                    <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                            <BookOpen className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                            <p className="truncate font-medium">
                                {classroom.name}
                            </p>
                            <p className="truncate text-xs text-muted-foreground">
                                {classroom.curriculum
                                    ? `${classroom.curriculum.name}${
                                          classroom.curriculum.code
                                              ? ` · ${classroom.curriculum.code}`
                                              : ""
                                      }`
                                    : "No curriculum assigned"}
                            </p>
                        </div>
                    </div>
                ),
            },
            {
                key: "streams_count",
                label: "Streams",
                sortable: true,
                icon: Users,
                cell: (classroom) => (
                    <Badge variant="secondary" className="gap-1">
                        <Users className="h-3 w-3" />
                        {classroom.streams_count ?? 0}
                    </Badge>
                ),
            },
            {
                key: "streams",
                label: "Stream names",
                sortable: false,
                headerClassName: "hidden md:table-cell",
                className: "hidden md:table-cell",
                cell: (classroom) => {
                    const streams = classroom.streams ?? [];

                    if (!streams.length) {
                        return (
                            <span className="text-xs text-muted-foreground">
                                No streams assigned
                            </span>
                        );
                    }

                    return (
                        <div className="flex flex-wrap gap-1">
                            {streams.slice(0, 4).map((stream) => (
                                <Badge
                                    key={stream.id}
                                    variant="outline"
                                    className="text-xs font-normal"
                                >
                                    {stream.name}
                                </Badge>
                            ))}
                            {streams.length > 4 && (
                                <Badge variant="outline" className="text-xs">
                                    +{streams.length - 4} more
                                </Badge>
                            )}
                        </div>
                    );
                },
            },
        ],
        [],
    );

    return (
        <>
            <Head title="Merit Lists" />

            <div className="mx-auto w-full max-w-7xl space-y-5 p-4 md:p-6">
                <PageHeader
                    title="Class Performance Analysis"
                    icon={
                        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
                            <Trophy className="h-6 w-6" />
                        </div>
                    }
                    meta={
                        <p className="text-sm text-muted-foreground">
                            Analyse class performance, student rankings and
                            grade distributions.
                        </p>
                    }
                    actions={
                        <Button
                            variant="outline"
                            onClick={() => router.visit(reportCardsIndex().url)}
                        >
                            <FileText className="mr-2 h-4 w-4" />
                            Report Cards
                        </Button>
                    }
                />

                <DataTable<ClassRow, MeritListFilters>
                    paginator={classes}
                    filters={resolvedFilters}
                    columns={columns}
                    routeAction={routeAction}
                    defaultSort={DEFAULT_FILTERS.sort}
                    defaultDir={DEFAULT_FILTERS.dir}
                    rowKey={(classroom) => classroom.id}
                    searchPlaceholder="Search classes, curriculum..."
                    emptyIcon={BarChart3}
                    emptyTitle="No classes found"
                    emptyDescription={
                        hasActiveFilters
                            ? "No classes match your filters. Adjust your search or academic year."
                            : "There are currently no classes available for performance analysis."
                    }
                    toolbar={toolbarFilters}
                    actions={(classroom) => (
                        <Button
                            size="sm"
                            variant="outline"
                            onClick={() =>
                                router.visit(
                                    `/merit-lists/class/${classroom.id}`,
                                )
                            }
                        >
                            <BarChart3 className="mr-2 h-4 w-4" />
                            View Analysis
                        </Button>
                    )}
                />
            </div>
        </>
    );
}

MeritListIndex.layout = {
    breadcrumbs: [{ title: "Merit Lists", href: "/merit-lists" }],
};
