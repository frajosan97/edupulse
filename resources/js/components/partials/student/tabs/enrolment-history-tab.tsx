import { GraduationCap, School } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { cn, formatDate } from "@/lib/utils";

import type {
    ClassEnrolmentHistoryRow,
    ProgrammeEnrolmentHistoryRow,
    Student,
} from "@/types/student";

function StatusBadge({ status }: { status?: string | null }) {
    const s = status?.trim().toLowerCase() || "unknown";

    const map: Record<string, string> = {
        enrolled: "bg-emerald-600 text-white",
        repeated: "bg-amber-500 text-white",
        completed: "bg-sky-600 text-white",
        deferred: "bg-amber-500 text-white",
        transferred: "bg-amber-600 text-white",
        withdrawn: "bg-rose-600 text-white",
    };

    return (
        <Badge
            className={cn(
                "rounded-full border-none px-2.5 py-0.5 capitalize",
                map[s] ?? "bg-slate-500 text-white",
            )}
        >
            {s}
        </Badge>
    );
}

function ClassHistoryTable({ rows }: { rows: ClassEnrolmentHistoryRow[] }) {
    if (rows.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center gap-2 border-t py-10 text-center">
                <School className="h-7 w-7 text-muted-foreground/50" />
                <p className="text-sm font-medium">No class enrolments</p>
                <p className="max-w-sm text-xs text-muted-foreground">
                    Class enrolments for this student will appear here.
                </p>
            </div>
        );
    }

    return (
        <div className="overflow-x-auto rounded-lg border">
            <table className="w-full text-sm">
                <thead className="bg-muted/50 text-xs uppercase text-muted-foreground">
                    <tr>
                        <th className="px-3 py-2 text-left">Year</th>
                        <th className="px-3 py-2 text-left">Class</th>
                        <th className="px-3 py-2 text-left">Stream</th>
                        <th className="px-3 py-2 text-left">Status</th>
                        <th className="px-3 py-2 text-left">Enrolled</th>
                        <th className="px-3 py-2 text-left">Completed</th>
                    </tr>
                </thead>

                <tbody>
                    {rows.map((r) => (
                        <tr key={r.id} className="border-t">
                            <td className="px-3 py-2 font-mono text-xs">
                                {r.academic_year_code || "—"}
                            </td>
                            <td className="px-3 py-2">{r.class_name || "—"}</td>
                            <td className="px-3 py-2 text-muted-foreground">
                                {r.stream_name || "—"}
                            </td>
                            <td className="px-3 py-2">
                                <StatusBadge status={r.status} />
                            </td>
                            <td className="px-3 py-2 text-xs text-muted-foreground">
                                {r.enrolment_date
                                    ? formatDate(r.enrolment_date)
                                    : "—"}
                            </td>
                            <td className="px-3 py-2 text-xs text-muted-foreground">
                                {r.completion_date
                                    ? formatDate(r.completion_date)
                                    : "—"}
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

function ProgrammeHistoryTable({
    rows,
}: {
    rows: ProgrammeEnrolmentHistoryRow[];
}) {
    if (rows.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center gap-2 border-t py-10 text-center">
                <GraduationCap className="h-7 w-7 text-muted-foreground/50" />
                <p className="text-sm font-medium">No programme enrolments</p>
                <p className="max-w-sm text-xs text-muted-foreground">
                    Programme enrolments for this student will appear here.
                </p>
            </div>
        );
    }

    return (
        <div className="overflow-x-auto rounded-lg border">
            <table className="w-full text-sm">
                <thead className="bg-muted/50 text-xs uppercase text-muted-foreground">
                    <tr>
                        <th className="px-3 py-2 text-left">Year</th>
                        <th className="px-3 py-2 text-left">Programme</th>
                        <th className="px-3 py-2 text-left">Course</th>
                        <th className="px-3 py-2 text-left">Status</th>
                        <th className="px-3 py-2 text-left">Enrolled</th>
                        <th className="px-3 py-2 text-left">Completed</th>
                    </tr>
                </thead>

                <tbody>
                    {rows.map((r) => (
                        <tr key={r.id} className="border-t">
                            <td className="px-3 py-2 font-mono text-xs">
                                {r.academic_year_code || "—"}
                            </td>
                            <td className="px-3 py-2">
                                {r.programme_name || "—"}
                            </td>
                            <td className="px-3 py-2 text-muted-foreground">
                                {r.course_name || "—"}
                            </td>
                            <td className="px-3 py-2">
                                <StatusBadge status={r.status} />
                            </td>
                            <td className="px-3 py-2 text-xs text-muted-foreground">
                                {r.enrolment_date
                                    ? formatDate(r.enrolment_date)
                                    : "—"}
                            </td>
                            <td className="px-3 py-2 text-xs text-muted-foreground">
                                {r.completion_date
                                    ? formatDate(r.completion_date)
                                    : "—"}
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

export function EnrolmentHistoryTab({ student }: { student: Student }) {
    return (
        <div className="space-y-4">
            {student.is_school_level ? (
                <ClassHistoryTable
                    rows={student.class_enrolment_history ?? []}
                />
            ) : (
                <ProgrammeHistoryTable
                    rows={student.programme_enrolment_history ?? []}
                />
            )}
        </div>
    );
}
