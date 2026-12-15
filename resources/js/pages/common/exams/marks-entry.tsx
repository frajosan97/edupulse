import { Head, router, usePage } from "@inertiajs/react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ClipboardList, Loader2, Save, Users } from "lucide-react";
import { toast } from "sonner";

import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

interface ExamBrief {
    id: number;
    name: string;
    code: string;
    exam_type: string;
    status: string;
    grading_system: {
        id: number;
        name: string;
        type: "844" | "cbc" | "gpa";
    } | null;
}

interface StudentRow {
    id: number;
    admission_number: string | null;
    name: string;
}

interface ExistingMarkItem {
    id: number;
    markable_type: string;
    markable_id: number;
    component: string;
    score: number | null;
    maximum_score: number | null;
    grade?: string | null;
    remarks?: string | null;
}

interface ExistingMark {
    id: number;
    student_id: number;
    status: string;
    items: ExistingMarkItem[];
}

interface MarkableOption {
    id: number;
    name: string;
    code?: string;
}

interface Props {
    exam: ExamBrief;
    students: StudentRow[];
    existingMarks: ExistingMark[];
    markables: MarkableOption[];
    components: string[];
    markableType: string;
    can: { enter: boolean };
}

interface CellState {
    score: string;
    maximum_score: string;
    remarks: string;
    grade?: string | null;
}

type GridState = Record<number, Record<number, CellState>>;

export default function MarksEntry({
    exam,
    students = [],
    existingMarks = [],
    markables = [],
    components = [""],
    markableType,
    can,
}: Props) {
    const { flash } = usePage<{
        flash?: {
            toast?: {
                type?: "success" | "error" | "warning" | "info";
                message?: string;
            } | null;
        } | null;
    }>().props;

    useEffect(() => {
        const n = flash?.toast;
        if (!n?.message) return;
        switch (n.type) {
            case "success":
                toast.success(n.message);
                break;
            case "warning":
                toast.warning(n.message);
                break;
            case "info":
                toast.info(n.message);
                break;
            default:
                toast.error(n.message);
        }
    }, [flash?.toast?.message, flash?.toast?.type]);

    const markable = markables[0] ?? null;
    const isMultiComponent =
        components.length > 1 ||
        (components.length === 1 && components[0] !== "");

    const componentIndex = useCallback(
        (name: string): number => {
            const idx = components.indexOf(name);
            return idx >= 0 ? idx : 0;
        },
        [components],
    );

    // Grid state: [studentId][componentIndex] → cell
    const initialGrid = useMemo<GridState>(() => {
        const grid: GridState = {};
        for (const mark of existingMarks) {
            grid[mark.student_id] = grid[mark.student_id] ?? {};
            for (const item of mark.items) {
                const idx = componentIndex(item.component ?? "");
                grid[mark.student_id][idx] = {
                    score: item.score != null ? String(item.score) : "",
                    maximum_score:
                        item.maximum_score != null
                            ? String(item.maximum_score)
                            : "100",
                    remarks: item.remarks ?? "",
                    grade: item.grade ?? null,
                };
            }
        }
        return grid;
    }, [existingMarks, componentIndex]);

    const [grid, setGrid] = useState<GridState>(initialGrid);
    const [processing, setProcessing] = useState(false);

    const setCell = useCallback(
        (
            studentId: number,
            compIdx: number,
            field: "score" | "maximum_score" | "remarks",
            value: string,
        ) => {
            setGrid((prev) => {
                const next = { ...prev };
                const studentRow = { ...(next[studentId] ?? {}) };
                const current = studentRow[compIdx] ?? {
                    score: "",
                    maximum_score: "100",
                    remarks: "",
                };
                studentRow[compIdx] = { ...current, [field]: value };
                next[studentId] = studentRow;
                return next;
            });
        },
        [],
    );

    const rowTotals = useCallback(
        (studentId: number): { total: number; max: number; pct: string } => {
            const row = grid[studentId] ?? {};
            let total = 0;
            let max = 0;
            for (const cell of Object.values(row)) {
                const s = cell.score === "" ? null : Number(cell.score);
                const m =
                    cell.maximum_score === ""
                        ? null
                        : Number(cell.maximum_score);
                if (s !== null) total += s;
                if (m !== null) max += m;
            }
            return {
                total,
                max,
                pct: max > 0 ? `${((total / max) * 100).toFixed(1)}%` : "—",
            };
        },
        [grid],
    );

    const submit = useCallback(() => {
        if (processing || !markable) return;

        setProcessing(true);

        const marks: { student_id: number; items: any[] }[] = [];

        for (const [studentIdStr, row] of Object.entries(grid)) {
            const items: any[] = [];

            for (const [idxStr, cell] of Object.entries(row)) {
                const idx = Number(idxStr);
                const compName = components[idx] ?? "";
                const score = cell.score === "" ? null : Number(cell.score);
                const max =
                    cell.maximum_score === ""
                        ? null
                        : Number(cell.maximum_score);

                if (score === null && (cell.remarks ?? "") === "") continue;

                items.push({
                    markable_type: markableType,
                    markable_id: markable.id,
                    component: compName,
                    score,
                    maximum_score: max ?? 100,
                    status: score === null ? "pending" : "marked",
                    remarks: cell.remarks || null,
                });
            }

            if (items.length > 0) {
                marks.push({ student_id: Number(studentIdStr), items });
            }
        }

        if (marks.length === 0) {
            toast.info("No marks to save.");
            setProcessing(false);
            return;
        }

        router.post(
            `/exams/${exam.id}/marks`,
            { marks },
            {
                preserveScroll: true,
                onSuccess: () => toast.success("Marks saved successfully."),
                onError: () => toast.error("Failed to save marks."),
                onFinish: () => setProcessing(false),
            },
        );
    }, [grid, exam.id, markable, markableType, components, processing]);

    return (
        <>
            <Head title={`Marks · ${exam.name}`} />

            <div className="mx-auto w-full max-w-6xl space-y-5 p-4 md:p-6">
                <PageHeader
                    title={exam.name}
                    icon={
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground ring-1 ring-primary/20">
                            <ClipboardList className="h-6 w-6" />
                        </div>
                    }
                    meta={
                        <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                            <span className="font-mono">{exam.code}</span>
                            <Badge variant="outline" className="capitalize">
                                {exam.exam_type.replace(/_/g, " ")}
                            </Badge>
                            {markable && (
                                <Badge variant="outline">{markable.name}</Badge>
                            )}
                            {exam.grading_system && (
                                <Badge variant="outline">
                                    {exam.grading_system.name} (
                                    {exam.grading_system.type})
                                </Badge>
                            )}
                        </div>
                    }
                    backHref={`/exams/${exam.id}/marks/setup`}
                    actions={
                        can.enter && (
                            <Button onClick={submit} disabled={processing}>
                                {processing ? (
                                    <>
                                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />{" "}
                                        Saving...
                                    </>
                                ) : (
                                    <>
                                        <Save className="mr-2 h-4 w-4" /> Save
                                        marks
                                    </>
                                )}
                            </Button>
                        )
                    }
                />

                <div className="overflow-x-auto rounded-lg border">
                    <table className="w-full text-sm">
                        <thead className="bg-muted/40 text-left text-xs uppercase">
                            <tr>
                                <th className="px-3 py-2 min-w-[180px]">
                                    <div className="flex items-center gap-2">
                                        <Users className="h-3 w-3" />
                                        Student
                                    </div>
                                </th>

                                {isMultiComponent ? (
                                    <>
                                        {components.map((comp, idx) => (
                                            <th
                                                key={idx}
                                                className="px-3 py-2 min-w-[150px]"
                                            >
                                                {comp || "Score"}
                                            </th>
                                        ))}
                                        <th className="px-3 py-2 w-[110px]">
                                            Total
                                        </th>
                                        <th className="px-3 py-2 w-[120px]">
                                            %
                                        </th>
                                        <th className="px-3 py-2 w-[100px]">
                                            Grade
                                        </th>
                                        <th className="px-3 py-2 min-w-[200px]">
                                            Remarks
                                        </th>
                                    </>
                                ) : (
                                    <>
                                        <th className="px-3 py-2 w-[110px]">
                                            Marks
                                        </th>
                                        <th className="px-3 py-2 w-[110px]">
                                            Out Of
                                        </th>
                                        <th className="px-3 py-2 w-[120px]">
                                            Percentage
                                        </th>
                                        <th className="px-3 py-2 w-[100px]">
                                            Grade
                                        </th>
                                        <th className="px-3 py-2 min-w-[200px]">
                                            Remarks
                                        </th>
                                    </>
                                )}
                            </tr>
                        </thead>
                        <tbody>
                            {students.map((st) => {
                                const row = grid[st.id] ?? {};
                                const totals = rowTotals(st.id);

                                return (
                                    <tr key={st.id} className="border-t">
                                        <td className="px-3 py-2">
                                            <div className="font-medium">
                                                {st.name || "—"}
                                            </div>
                                            <div className="text-xs text-muted-foreground">
                                                {st.admission_number}
                                            </div>
                                        </td>

                                        {isMultiComponent ? (
                                            <>
                                                {components.map((_, idx) => {
                                                    const cell = row[idx];
                                                    return (
                                                        <td
                                                            key={idx}
                                                            className="px-2 py-1"
                                                        >
                                                            <Input
                                                                type="number"
                                                                step="any"
                                                                min={0}
                                                                value={
                                                                    cell?.score ??
                                                                    ""
                                                                }
                                                                onChange={(e) =>
                                                                    setCell(
                                                                        st.id,
                                                                        idx,
                                                                        "score",
                                                                        e.target
                                                                            .value,
                                                                    )
                                                                }
                                                                className="h-8 text-sm"
                                                                placeholder="—"
                                                                disabled={
                                                                    !can.enter
                                                                }
                                                            />
                                                            <Input
                                                                type="number"
                                                                step="any"
                                                                min={1}
                                                                value={
                                                                    cell?.maximum_score ??
                                                                    "100"
                                                                }
                                                                onChange={(e) =>
                                                                    setCell(
                                                                        st.id,
                                                                        idx,
                                                                        "maximum_score",
                                                                        e.target
                                                                            .value,
                                                                    )
                                                                }
                                                                className="mt-1 h-7 text-xs"
                                                                disabled={
                                                                    !can.enter
                                                                }
                                                            />
                                                        </td>
                                                    );
                                                })}
                                                <td className="px-3 py-2 text-sm tabular-nums text-muted-foreground">
                                                    {totals.total}
                                                    {totals.max > 0 && (
                                                        <span className="text-xs">
                                                            {" "}
                                                            /{totals.max}
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="px-3 py-2 text-sm tabular-nums text-muted-foreground">
                                                    {totals.pct}
                                                </td>
                                                <td className="px-3 py-2">
                                                    {row[0]?.grade ? (
                                                        <Badge variant="outline">
                                                            {row[0].grade}
                                                        </Badge>
                                                    ) : (
                                                        <span className="text-xs text-muted-foreground">
                                                            —
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="px-2 py-1">
                                                    <Input
                                                        type="text"
                                                        value={
                                                            row[0]?.remarks ??
                                                            ""
                                                        }
                                                        onChange={(e) =>
                                                            setCell(
                                                                st.id,
                                                                0,
                                                                "remarks",
                                                                e.target.value,
                                                            )
                                                        }
                                                        className="h-8 text-sm"
                                                        placeholder="—"
                                                        disabled={!can.enter}
                                                    />
                                                </td>
                                            </>
                                        ) : (
                                            <>
                                                <td className="px-2 py-1">
                                                    <Input
                                                        type="number"
                                                        step="any"
                                                        min={0}
                                                        value={
                                                            row[0]?.score ?? ""
                                                        }
                                                        onChange={(e) =>
                                                            setCell(
                                                                st.id,
                                                                0,
                                                                "score",
                                                                e.target.value,
                                                            )
                                                        }
                                                        className="h-8 text-sm"
                                                        placeholder="—"
                                                        disabled={!can.enter}
                                                    />
                                                </td>
                                                <td className="px-2 py-1">
                                                    <Input
                                                        type="number"
                                                        step="any"
                                                        min={1}
                                                        value={
                                                            row[0]
                                                                ?.maximum_score ??
                                                            "100"
                                                        }
                                                        onChange={(e) =>
                                                            setCell(
                                                                st.id,
                                                                0,
                                                                "maximum_score",
                                                                e.target.value,
                                                            )
                                                        }
                                                        className="h-8 text-sm"
                                                        disabled={!can.enter}
                                                    />
                                                </td>
                                                <td className="px-3 py-2 text-sm tabular-nums text-muted-foreground">
                                                    {totals.pct}
                                                </td>
                                                <td className="px-3 py-2">
                                                    {row[0]?.grade ? (
                                                        <Badge variant="outline">
                                                            {row[0].grade}
                                                        </Badge>
                                                    ) : (
                                                        <span className="text-xs text-muted-foreground">
                                                            —
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="px-2 py-1">
                                                    <Input
                                                        type="text"
                                                        value={
                                                            row[0]?.remarks ??
                                                            ""
                                                        }
                                                        onChange={(e) =>
                                                            setCell(
                                                                st.id,
                                                                0,
                                                                "remarks",
                                                                e.target.value,
                                                            )
                                                        }
                                                        className="h-8 text-sm"
                                                        placeholder="—"
                                                        disabled={!can.enter}
                                                    />
                                                </td>
                                            </>
                                        )}
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>

                {students.length === 0 && (
                    <div className="rounded-lg border border-dashed p-8 text-center">
                        <Users className="mx-auto h-8 w-8 text-muted-foreground" />
                        <p className="mt-2 text-sm font-medium">
                            No students in scope
                        </p>
                        <p className="text-xs text-muted-foreground">
                            Pick a different class / programme, or make sure
                            students are enrolled.
                        </p>
                    </div>
                )}

                <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>
                        {students.length} student(s)
                        {markable ? ` · ${markable.name}` : ""}
                        {isMultiComponent
                            ? ` · ${components.length} component(s)`
                            : ""}
                    </span>
                    <span>
                        Marks are saved lazily — only students with at least one
                        score or remark get a row.
                    </span>
                </div>
            </div>
        </>
    );
}

MarksEntry.layout = {
    breadcrumbs: [
        { title: "Exams", href: "/exams" },
        { title: "Marks", href: "#" },
    ],
};
