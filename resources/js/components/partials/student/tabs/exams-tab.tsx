import { useState } from "react";
import {
    Award,
    ChevronDown,
    ChevronRight,
    ClipboardCheck,
    GraduationCap,
    Info,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { cn, formatDate } from "@/lib/utils";

import type { ExamMark, ExamMarkItem, Student } from "@/types/student";

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function humanise(value: string | null | undefined): string | null {
    if (!value) return null;
    return value
        .replace(/[_-]+/g, " ")
        .replace(/\s+/g, " ")
        .trim()
        .replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatPercent(value: number | null | undefined): string {
    if (value == null) return "—";
    return `${value.toFixed(1)}%`;
}

function formatScore(
    score: number | null | undefined,
    max: number | null | undefined,
): string {
    if (score == null && max == null) return "—";
    return `${score ?? "—"} / ${max ?? "—"}`;
}

/* -------------------------------------------------------------------------- */
/* Badges                                                                     */
/* -------------------------------------------------------------------------- */

function GradeBadge({
    grade,
    label,
}: {
    grade?: string | null;
    label?: string | null;
}) {
    if (!grade) {
        return <span className="text-xs text-muted-foreground">—</span>;
    }

    const colors: Record<string, string> = {
        A: "bg-emerald-600 text-white",
        B: "bg-sky-600 text-white",
        C: "bg-amber-500 text-white",
        D: "bg-orange-500 text-white",
        E: "bg-rose-500 text-white",
        F: "bg-rose-700 text-white",
    };

    return (
        <Badge
            className={cn(
                "rounded-full border-none px-2.5 py-0.5 font-semibold",
                colors[grade.toUpperCase()] ?? "bg-slate-500 text-white",
            )}
        >
            {label ?? grade}
        </Badge>
    );
}

function ExamTypeBadge({ type }: { type?: string | null }) {
    if (!type) return null;

    const label = humanise(type) ?? type;

    const colors: Record<string, string> = {
        opening: "bg-slate-500 text-white",
        mid_term: "bg-sky-600 text-white",
        end_term: "bg-indigo-600 text-white",
        cat: "bg-amber-500 text-white",
        mock: "bg-purple-600 text-white",
        national: "bg-rose-600 text-white",
        final: "bg-emerald-600 text-white",
        supplementary: "bg-teal-600 text-white",
        special: "bg-pink-600 text-white",
        continuous: "bg-teal-500 text-white",
    };

    return (
        <Badge
            className={cn(
                "rounded-full border-none px-2.5 py-0.5 text-xs font-semibold",
                colors[type] ?? "bg-slate-400 text-white",
            )}
        >
            {label}
        </Badge>
    );
}

function ExamStatusBadge({ status }: { status?: string | null }) {
    if (!status) return null;

    const s = status.toLowerCase();
    const map: Record<string, string> = {
        draft: "bg-slate-500 text-white",
        scheduled: "bg-sky-500 text-white",
        ongoing: "bg-amber-500 text-white",
        completed: "bg-teal-600 text-white",
        marked: "bg-indigo-600 text-white",
        moderated: "bg-purple-600 text-white",
        published: "bg-emerald-600 text-white",
        cancelled: "bg-rose-600 text-white",
    };

    return (
        <Badge
            variant="outline"
            className={cn(
                "rounded-full border-none px-2 py-0.5 text-[10px] capitalize font-semibold",
                map[s] ?? "bg-slate-400 text-white",
            )}
        >
            {s}
        </Badge>
    );
}

/* -------------------------------------------------------------------------- */
/* Items breakdown table                                                      */
/* -------------------------------------------------------------------------- */

function ItemsTable({ items }: { items: ExamMarkItem[] }) {
    if (items.length === 0) return null;

    return (
        <div className="mt-3 overflow-x-auto rounded-lg border">
            <table className="w-full text-xs">
                <thead className="bg-muted/50 uppercase text-muted-foreground">
                    <tr>
                        <th className="px-3 py-2 text-left">Subject / Unit</th>
                        <th className="px-3 py-2 text-right">Score</th>
                        <th className="px-3 py-2 text-right">%</th>
                        <th className="px-3 py-2 text-left">Grade</th>
                        <th className="px-3 py-2 text-left">Status</th>
                    </tr>
                </thead>

                <tbody>
                    {items.map((item) => (
                        <tr key={item.id} className="border-t">
                            <td className="px-3 py-2 font-medium">
                                {item.markable_name || "—"}
                                {item.component && (
                                    <span className="ml-1 text-muted-foreground">
                                        ({item.component})
                                    </span>
                                )}
                            </td>
                            <td className="px-3 py-2 text-right font-mono">
                                {formatScore(item.score, item.maximum_score)}
                            </td>
                            <td className="px-3 py-2 text-right font-mono">
                                {formatPercent(item.percentage)}
                            </td>
                            <td className="px-3 py-2">
                                <GradeBadge
                                    grade={item.grade}
                                    label={item.grade_label}
                                />
                            </td>
                            <td className="px-3 py-2 capitalize text-muted-foreground">
                                {item.status || "—"}
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

/* -------------------------------------------------------------------------- */
/* Stat cell                                                                  */
/* -------------------------------------------------------------------------- */

function Stat({ label, value }: { label: string; value: React.ReactNode }) {
    return (
        <div className="rounded-lg border bg-background p-2">
            <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                {label}
            </p>
            <p className="mt-0.5 text-sm font-semibold">{value}</p>
        </div>
    );
}

/* -------------------------------------------------------------------------- */
/* Exam card                                                                  */
/* -------------------------------------------------------------------------- */

function ExamCard({ mark }: { mark: ExamMark }) {
    const [open, setOpen] = useState(false);
    const exam = mark.exam;
    const hasItems = (mark.items?.length ?? 0) > 0;

    return (
        <div className="rounded-xl border bg-card p-4">
            {/* Header */}
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate font-semibold">
                            {exam?.name ?? `Exam #${mark.exam_id}`}
                        </p>
                        <ExamTypeBadge type={exam?.exam_type} />
                        <ExamStatusBadge status={exam?.status} />
                    </div>
                    <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
                        {exam?.code && (
                            <span className="font-mono">{exam.code}</span>
                        )}
                        {exam?.academic_year && (
                            <span>Year: {exam.academic_year}</span>
                        )}
                        {exam?.start_date && (
                            <span>
                                {formatDate(exam.start_date)}
                                {exam.end_date &&
                                    ` – ${formatDate(exam.end_date)}`}
                            </span>
                        )}
                    </p>
                </div>

                <div className="flex items-center gap-2">
                    <GradeBadge grade={mark.grade} label={mark.grade_label} />
                    {mark.position != null && mark.class_size != null && (
                        <Badge variant="outline" className="rounded-full">
                            <Award className="mr-1 h-3 w-3" />#{mark.position} /{" "}
                            {mark.class_size}
                        </Badge>
                    )}
                </div>
            </div>

            {/* Score grid */}
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <Stat
                    label="Score"
                    value={formatScore(mark.total_score, mark.maximum_score)}
                />
                <Stat
                    label="Percentage"
                    value={formatPercent(mark.percentage)}
                />
                <Stat
                    label="Classification"
                    value={mark.classification ?? "—"}
                />
                <Stat
                    label="Status"
                    value={<span className="capitalize">{mark.status}</span>}
                />
            </div>

            {mark.remarks && (
                <p className="mt-3 rounded-md bg-muted/40 p-2 text-xs text-muted-foreground">
                    <Info className="mr-1 inline h-3 w-3" />
                    {mark.remarks}
                </p>
            )}

            {/* Expand toggle for items */}
            {hasItems && (
                <>
                    <button
                        type="button"
                        onClick={() => setOpen((v) => !v)}
                        className="mt-3 flex w-full items-center justify-between rounded-md border bg-muted/30 px-3 py-2 text-xs font-medium text-muted-foreground hover:bg-muted/50"
                    >
                        <span className="inline-flex items-center gap-1.5">
                            {open ? (
                                <ChevronDown className="h-3.5 w-3.5" />
                            ) : (
                                <ChevronRight className="h-3.5 w-3.5" />
                            )}
                            {mark.items.length} subject
                            {mark.items.length === 1 ? "" : "s"}
                        </span>
                        <span>Toggle breakdown</span>
                    </button>

                    {open && <ItemsTable items={mark.items} />}
                </>
            )}
        </div>
    );
}

/* -------------------------------------------------------------------------- */
/* Main tab                                                                   */
/* -------------------------------------------------------------------------- */

export function ExamsTab({ student }: { student: Student }) {
    const marks = student.exam_marks ?? [];

    if (marks.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center gap-3 py-12 text-center">
                <div className="rounded-full bg-muted p-4">
                    <ClipboardCheck className="h-7 w-7 text-muted-foreground" />
                </div>
                <div className="space-y-1">
                    <p className="text-sm font-semibold">No exam records</p>
                    <p className="mx-auto max-w-sm text-xs text-muted-foreground">
                        Exam results, grades and performance will appear here
                        once marks have been entered and published.
                    </p>
                </div>
            </div>
        );
    }

    /* Sort: newest first by exam start_date, fall back to id */
    const sorted = [...marks].sort((a, b) => {
        const da = a.exam?.start_date ?? "";
        const db = b.exam?.start_date ?? "";
        if (da !== db) return db.localeCompare(da);
        return b.id - a.id;
    });

    return (
        <div className="space-y-4">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <GraduationCap className="h-4 w-4" />
                <span>
                    {marks.length} exam{marks.length === 1 ? "" : "s"} recorded
                </span>
            </div>

            <div className="space-y-3">
                {sorted.map((mark) => (
                    <ExamCard key={mark.id} mark={mark} />
                ))}
            </div>
        </div>
    );
}
