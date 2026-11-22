import { useMemo } from "react";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { formatNumber } from "@/lib/formatters";
import type { MeritRow, AnalysisFilters } from "@/types/results";
import { ArrowUpDown, ArrowUp, ArrowDown, Search } from "lucide-react";

interface Props {
    merit: MeritRow[];
    filters: AnalysisFilters;
    applyFilters: (
        overrides: Partial<AnalysisFilters> & Record<string, unknown>,
    ) => void;
}

export function AnalysisMeritListTab({ merit, filters, applyFilters }: Props) {
    /**
     * Discover subject columns from the current page.
     * Sorted by subject_id for consistent ordering.
     */
    const subjects = useMemo(() => {
        const map = new Map<
            number,
            { name: string; code: string; shortName: string | null }
        >();

        merit.forEach((student) => {
            student.result_subjects?.forEach((rs) => {
                if (!map.has(rs.subject_id)) {
                    map.set(rs.subject_id, {
                        name: rs.subject_name,
                        code: rs.subject_code,
                        shortName: rs.short_name ?? null,
                    });
                }
            });
        });

        return Array.from(map.entries()).sort((a, b) => a[0] - b[0]);
    }, [merit]);

    const getGradeColor = (grade: string | null) => {
        if (!grade) return "text-muted-foreground";

        if (grade.startsWith("E") || grade.startsWith("D"))
            return "text-rose-500";

        if (grade.startsWith("C")) return "text-amber-500";

        return "text-emerald-600";
    };

    const toggleSort = (column: string) => {
        if (filters.sort === column) {
            applyFilters({
                dir: filters.dir === "asc" ? "desc" : "asc",
            });
        } else {
            applyFilters({
                sort: column,
                dir: "asc",
            });
        }
    };

    const SortButton = ({
        label,
        column,
    }: {
        label: string;
        column: string;
    }) => {
        const isSorted = filters.sort === column;

        return (
            <button
                type="button"
                onClick={() => toggleSort(column)}
                className="group inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground transition-colors hover:text-foreground"
            >
                {label}

                <span
                    className={cn(
                        "inline-flex transition-opacity",
                        isSorted
                            ? "opacity-100"
                            : "opacity-0 group-hover:opacity-50",
                    )}
                >
                    {!isSorted && <ArrowUpDown className="h-3 w-3" />}

                    {isSorted && filters.dir === "asc" && (
                        <ArrowUp className="h-3 w-3 text-primary" />
                    )}

                    {isSorted && filters.dir === "desc" && (
                        <ArrowDown className="h-3 w-3 text-primary" />
                    )}
                </span>
            </button>
        );
    };

    return (
        <div className="relative w-full overflow-x-auto rounded-lg border">
            <Table className="w-max min-w-full border-separate border-spacing-0">
                {/* TABLE HEADER */}
                <TableHeader>
                    <TableRow className="hover:bg-transparent">
                        {/* POSITION HEADER */}
                        <TableHead
                            className={cn(
                                "sticky left-0 z-50",
                                "w-[60px] min-w-[60px] max-w-[60px]",
                                "border-b text-center",
                                "!bg-muted",
                            )}
                        >
                            <SortButton label="Pos" column="class_rank" />
                        </TableHead>

                        {/* NAME HEADER */}
                        <TableHead
                            className={cn(
                                "sticky left-[60px] z-50",
                                "min-w-[200px] w-[200px]",
                                "border-b border-r",
                                "!bg-muted",
                            )}
                        >
                            <SortButton label="Name" column="student_name" />
                        </TableHead>

                        {/* SUBJECT HEADERS */}
                        {subjects.map(([subjectId, sub]) => (
                            <TableHead
                                key={subjectId}
                                className="border-b text-center whitespace-nowrap"
                                title={sub.name}
                            >
                                {sub.shortName ||
                                    sub.code ||
                                    sub.name.substring(0, 4)}
                            </TableHead>
                        ))}

                        {/* SUMMARY HEADERS */}
                        <TableHead className="border-b border-l bg-muted/30 text-center">
                            <SortButton label="Marks" column="total_marks" />
                        </TableHead>

                        <TableHead className="border-b bg-muted/30 text-center">
                            <SortButton label="Mean" column="mean_marks" />
                        </TableHead>

                        <TableHead className="border-b bg-muted/30 text-center">
                            <SortButton label="Points" column="total_points" />
                        </TableHead>

                        <TableHead className="border-b bg-muted/30 text-center">
                            <SortButton label="Grade" column="mean_grade" />
                        </TableHead>
                    </TableRow>
                </TableHeader>

                {/* TABLE BODY */}
                <TableBody>
                    {merit.map((student, idx) => {
                        const isEven = idx % 2 === 0;

                        /**
                         * IMPORTANT:
                         * Sticky columns use fully opaque backgrounds.
                         * Never use bg-background/20 or bg-muted/20 here.
                         */
                        const stickyBackground = isEven
                            ? "!bg-background"
                            : "!bg-muted";

                        return (
                            <TableRow
                                key={student.id}
                                className={cn(
                                    "group h-16 transition-colors",
                                    isEven
                                        ? "bg-background hover:bg-muted/50"
                                        : "bg-muted hover:bg-muted/70",
                                )}
                            >
                                {/* POSITION DATA CELL */}
                                <TableCell
                                    className={cn(
                                        "sticky left-0 z-40",
                                        "w-[60px] min-w-[60px] max-w-[60px]",
                                        "text-center font-bold text-muted-foreground",
                                        "border-b",
                                        stickyBackground,
                                        "group-hover:!bg-accent",
                                    )}
                                >
                                    {student.class_rank ?? idx + 1}
                                </TableCell>

                                {/* NAME DATA CELL */}
                                <TableCell
                                    className={cn(
                                        "sticky left-[60px] z-40",
                                        "w-[200px] min-w-[200px]",
                                        "border-b border-r",
                                        stickyBackground,
                                        "group-hover:!bg-accent",
                                    )}
                                >
                                    <div className="flex flex-col">
                                        <span className="font-semibold text-foreground">
                                            {student.student_name}
                                        </span>

                                        <span className="text-xs text-pink-600/70 dark:text-pink-400">
                                            {student.admission_number || "—"}
                                        </span>
                                    </div>
                                </TableCell>

                                {/* SUBJECT SCORES */}
                                {subjects.map(([subjectId]) => {
                                    const result =
                                        student.result_subjects?.find(
                                            (rs) => rs.subject_id === subjectId,
                                        );

                                    if (!result || result.score === null) {
                                        return (
                                            <TableCell
                                                key={subjectId}
                                                className="border-b text-center text-muted-foreground whitespace-nowrap"
                                            >
                                                --
                                            </TableCell>
                                        );
                                    }

                                    return (
                                        <TableCell
                                            key={subjectId}
                                            className="border-b p-2 text-center whitespace-nowrap"
                                        >
                                            <span
                                                className={cn(
                                                    "text-sm",
                                                    result.is_locked &&
                                                        "italic text-muted-foreground",
                                                )}
                                                title={
                                                    result.is_locked
                                                        ? "Locked result"
                                                        : undefined
                                                }
                                            >
                                                {result.score} {result.grade}
                                            </span>
                                        </TableCell>
                                    );
                                })}

                                {/* TOTAL MARKS */}
                                <TableCell className="border-b border-l bg-muted/10 text-center font-bold group-hover:bg-muted/50">
                                    {formatNumber(Number(student.total_marks))}
                                </TableCell>

                                {/* MEAN MARKS */}
                                <TableCell className="border-b bg-muted/10 text-center font-semibold group-hover:bg-muted/50">
                                    {formatNumber(Number(student.mean_marks))}
                                </TableCell>

                                {/* TOTAL POINTS */}
                                <TableCell className="border-b bg-muted/10 text-center font-semibold group-hover:bg-muted/50">
                                    {formatNumber(Number(student.total_points))}
                                </TableCell>

                                {/* MEAN GRADE */}
                                <TableCell className="border-b bg-muted/10 text-center group-hover:bg-muted/50">
                                    <Badge
                                        variant="outline"
                                        className={cn(
                                            "font-bold",
                                            student.mean_grade?.startsWith("A")
                                                ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-600"
                                                : student.mean_grade?.startsWith(
                                                        "B",
                                                    )
                                                  ? "border-sky-500/20 bg-sky-500/10 text-sky-600"
                                                  : student.mean_grade?.startsWith(
                                                          "C",
                                                      )
                                                    ? "border-amber-500/20 bg-amber-500/10 text-amber-600"
                                                    : "border-rose-500/20 bg-rose-500/10 text-rose-600",
                                        )}
                                    >
                                        {student.mean_grade}
                                    </Badge>
                                </TableCell>
                            </TableRow>
                        );
                    })}

                    {/* EMPTY STATE */}
                    {merit.length === 0 && (
                        <TableRow>
                            <TableCell
                                colSpan={subjects.length + 6}
                                className="h-[14rem] text-center"
                            >
                                <div className="flex flex-col items-center gap-3">
                                    <div className="rounded-2xl bg-muted p-4">
                                        <Search className="h-7 w-7 text-muted-foreground" />
                                    </div>

                                    <div className="space-y-1">
                                        <p className="font-medium text-foreground">
                                            No results found
                                        </p>

                                        <p className="text-sm text-muted-foreground">
                                            Try adjusting your search or grade
                                            filter.
                                        </p>
                                    </div>
                                </div>
                            </TableCell>
                        </TableRow>
                    )}
                </TableBody>
            </Table>
        </div>
    );
}
