import { Head, router, usePage } from "@inertiajs/react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ClipboardList, Loader2, Save, Settings2, Users } from "lucide-react";
import { toast } from "sonner";

import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import PapersDialog, {
    PaperConfig,
} from "@/components/modals/tenant/papers-dialog";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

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

interface ExistingMarkComponent {
    id: number;
    component: string;
    name: string;
    score: number | null;
    maximum_score: number | null;
    percentage?: number | null;
    grade?: string | null;
    grade_label?: string | null;
    remarks?: string | null;
    status: string;
    display_order: number;
    is_active: boolean;
}

interface ExistingMarkItem {
    id: number;
    markable_type: string;
    markable_id: number;
    score: number | null;
    maximum_score: number | null;
    percentage?: number | null;
    grade?: string | null;
    grade_label?: string | null;
    remarks?: string | null;
    components: ExistingMarkComponent[];
}

interface ExistingMark {
    id: number;
    student_id: number;
    status: string;
    grade?: string | null;
    grade_label?: string | null;
    percentage?: number | null;
    total_score?: number | null;
    maximum_score?: number | null;
    items: ExistingMarkItem[];
}

interface MarkableOption {
    id: number;
    name: string;
    code?: string;
}

interface ComponentPayload {
    component: string;
    name: string;
    maximum_score: number;
}

interface Props {
    exam: ExamBrief;
    students: StudentRow[];
    existingMarks: ExistingMark[];
    markables: MarkableOption[];
    components?: ComponentPayload[];
    markableType: string;
    can: { enter: boolean };
}

/** Only `score` is stored in the grid — `out_of` lives on the paper config. */
interface CellState {
    score: string;
}

type GridState = Record<number, Record<string, CellState>>;

const DEFAULT_OUT_OF = 100;

const DEFAULT_PAPER: PaperConfig = {
    key: "score",
    name: "Score",
    max_score: DEFAULT_OUT_OF,
};

function prettyName(key: string): string {
    return key.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

/* -------------------------------------------------------------------------- */
/* MarksEntry                                                                 */
/* -------------------------------------------------------------------------- */

export default function MarksEntry({
    exam,
    students = [],
    existingMarks = [],
    markables = [],
    components: incomingComponents = [],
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

    /* ---------------------------------------------------------------------- */
    /* Saved grades per student — from the ITEM (per markable), not the mark  */
    /* ---------------------------------------------------------------------- */

    const savedGrades = useMemo<
        Record<number, { grade: string | null; label: string | null }>
    >(() => {
        const map: Record<
            number,
            { grade: string | null; label: string | null }
        > = {};

        for (const mark of existingMarks) {
            // The controller filters items[] to the current markable — so
            // items[0] is the item we're displaying.
            const item = mark.items?.[0];
            map[mark.student_id] = {
                grade: item?.grade ?? null,
                label: item?.grade_label ?? null,
            };
        }

        return map;
    }, [existingMarks]);

    /* ---------------------------------------------------------------------- */
    /* Papers — preferred source is the backend catalogue; fall back to       */
    /* deriving from item.components.                                         */
    /* ---------------------------------------------------------------------- */

    const derivedPapers = useMemo<PaperConfig[]>(() => {
        if (incomingComponents.length > 0) {
            return incomingComponents.map((c) => ({
                key: c.component,
                name: c.name || prettyName(c.component),
                max_score: Number(c.maximum_score) || DEFAULT_OUT_OF,
            }));
        }

        const seen = new Map<string, PaperConfig>();

        for (const mark of existingMarks) {
            for (const item of mark.items) {
                for (const comp of item.components ?? []) {
                    const key = (comp.component ?? "").trim();
                    if (!key) continue;

                    if (!seen.has(key)) {
                        seen.set(key, {
                            key,
                            name: comp.name || prettyName(key),
                            max_score:
                                Number(comp.maximum_score) || DEFAULT_OUT_OF,
                        });
                    } else {
                        const prev = seen.get(key)!;
                        const m = Number(comp.maximum_score) || prev.max_score;
                        if (m > prev.max_score) prev.max_score = m;
                    }
                }
            }
        }

        if (seen.size === 0) return [{ ...DEFAULT_PAPER }];
        return Array.from(seen.values());
    }, [incomingComponents, existingMarks]);

    const [papers, setPapers] = useState<PaperConfig[]>(derivedPapers);
    const [papersOpen, setPapersOpen] = useState(false);

    useEffect(() => {
        setPapers(derivedPapers);
    }, [derivedPapers]);

    const markable = markables[0] ?? null;

    /* ---------------------------------------------------------------------- */
    /* Grid — keyed by paper key; values from item.components[].score         */
    /* ---------------------------------------------------------------------- */

    const initialGrid = useMemo<GridState>(() => {
        const grid: GridState = {};

        for (const mark of existingMarks) {
            grid[mark.student_id] = grid[mark.student_id] ?? {};

            for (const item of mark.items) {
                for (const comp of item.components ?? []) {
                    const key = (comp.component ?? "").trim();
                    if (!key) continue;

                    grid[mark.student_id][key] = {
                        score: comp.score != null ? String(comp.score) : "",
                    };
                }
            }
        }

        return grid;
    }, [existingMarks]);

    const [grid, setGrid] = useState<GridState>(initialGrid);
    const [processing, setProcessing] = useState(false);

    useEffect(() => {
        setGrid(initialGrid);
    }, [initialGrid]);

    const setScore = useCallback(
        (studentId: number, paperKey: string, value: string) => {
            setGrid((prev) => {
                const next = { ...prev };
                const studentRow = { ...(next[studentId] ?? {}) };
                const current = studentRow[paperKey] ?? { score: "" };
                studentRow[paperKey] = { ...current, score: value };
                next[studentId] = studentRow;
                return next;
            });
        },
        [],
    );

    /**
     * Overall percentage for the ITEM currently on screen — read from the
     * item's own score / maximum_score, not the exam mark's.
     *
     * Falls back to a live preview (mean of the student's per-paper
     * percentages) when the item hasn't been saved yet.
     */
    const rowTotals = useCallback(
        (studentId: number): { pct: string } => {
            const mark = existingMarks.find((m) => m.student_id === studentId);
            const item = mark?.items?.[0];

            if (
                item &&
                item.score != null &&
                item.maximum_score != null &&
                item.maximum_score > 0
            ) {
                const pct = (item.score / item.maximum_score) * 100;
                return { pct: `${pct.toFixed(1)}%` };
            }

            // Live preview from grid state.
            const row = grid[studentId] ?? {};
            const pcts: number[] = [];

            for (const paper of papers) {
                const cell = row[paper.key];
                if (!cell) continue;
                if (cell.score === "") continue;

                const s = Number(cell.score);
                const o = Number(paper.max_score);
                if (!Number.isFinite(s) || !Number.isFinite(o) || o <= 0)
                    continue;

                const clamped = Math.max(0, Math.min(s, o));
                pcts.push((clamped / o) * 100);
            }

            if (pcts.length === 0) return { pct: "—" };

            const total = pcts.reduce((s, v) => s + v, 0);
            return { pct: `${(total / pcts.length).toFixed(1)}%` };
        },
        [grid, papers, existingMarks],
    );

    /* ---------------------------------------------------------------------- */
    /* Submit                                                                 */
    /* ---------------------------------------------------------------------- */

    const submit = useCallback(() => {
        if (processing || !markable) return;

        setProcessing(true);

        const marks: { student_id: number; items: any[] }[] = [];

        for (const [studentIdStr, row] of Object.entries(grid)) {
            const items: any[] = [];

            for (const paper of papers) {
                const cell = row[paper.key];
                if (!cell) continue;
                if (cell.score === "") continue;

                const raw = Number(cell.score);
                const max = Number(paper.max_score);

                if (!Number.isFinite(raw) || !Number.isFinite(max) || max <= 0)
                    continue;

                const score = Math.max(0, Math.min(raw, max));

                items.push({
                    markable_type: markableType,
                    markable_id: markable.id,
                    component: paper.key,
                    score,
                    maximum_score: max,
                    status: "marked",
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
                onSuccess: () => {},
                onError: (errors) => {
                    const first = Object.values(errors)[0];
                    toast.error(
                        (typeof first === "string" && first) ||
                            "Failed to save marks.",
                    );
                },
                onFinish: () => setProcessing(false),
            },
        );
    }, [grid, exam.id, markable, markableType, papers, processing]);

    const inputsDisabled = processing || !can.enter;
    const hasStudents = students.length > 0;
    const actionsDisabled = !hasStudents || processing;

    /* ---------------------------------------------------------------------- */
    /* Render                                                                 */
    /* ---------------------------------------------------------------------- */

    return (
        <>
            <Head title={`Marks · ${exam.name}`} />

            <div className="mx-auto w-full max-w-7xl space-y-5 p-4 md:p-6">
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
                            <div className="flex gap-2">
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => setPapersOpen(true)}
                                    disabled={actionsDisabled}
                                >
                                    <Settings2 className="mr-2 h-4 w-4" />
                                    Configure papers
                                </Button>
                                <Button
                                    onClick={submit}
                                    disabled={actionsDisabled}
                                >
                                    {processing ? (
                                        <>
                                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />{" "}
                                            Saving...
                                        </>
                                    ) : (
                                        <>
                                            <Save className="mr-2 h-4 w-4" />{" "}
                                            Save marks
                                        </>
                                    )}
                                </Button>
                            </div>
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

                                {papers.map((paper) => (
                                    <th
                                        key={paper.key}
                                        className="px-3 py-2 min-w-[140px] whitespace-nowrap"
                                    >
                                        <span>{paper.name}</span>
                                        <span className="text-muted-foreground font-normal">
                                            {" "}
                                            / {paper.max_score}
                                        </span>
                                    </th>
                                ))}

                                <th className="px-3 py-2 w-[120px]">Overall</th>
                                <th className="px-3 py-2 w-[100px]">Grade</th>
                            </tr>
                        </thead>
                        <tbody>
                            {students.map((st) => {
                                const row = grid[st.id] ?? {};
                                const totals = rowTotals(st.id);
                                const saved = savedGrades[st.id];
                                const grade = saved?.grade ?? null;
                                const gradeLabel = saved?.label ?? null;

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

                                        {papers.map((paper) => {
                                            const cell = row[paper.key];
                                            const scoreVal = cell?.score ?? "";
                                            const max = Number(paper.max_score);

                                            return (
                                                <td
                                                    key={paper.key}
                                                    className="px-2 py-1"
                                                >
                                                    <Input
                                                        type="number"
                                                        step="any"
                                                        min={0}
                                                        max={max}
                                                        aria-label={`${st.name} ${paper.name} score out of ${max}`}
                                                        value={scoreVal}
                                                        onChange={(e) => {
                                                            const v =
                                                                e.target.value;

                                                            if (v === "") {
                                                                setScore(
                                                                    st.id,
                                                                    paper.key,
                                                                    "",
                                                                );
                                                                return;
                                                            }

                                                            const n = Number(v);
                                                            if (
                                                                !Number.isFinite(
                                                                    n,
                                                                )
                                                            ) {
                                                                return;
                                                            }

                                                            const clamped =
                                                                Math.max(
                                                                    0,
                                                                    Math.min(
                                                                        n,
                                                                        max,
                                                                    ),
                                                                );

                                                            setScore(
                                                                st.id,
                                                                paper.key,
                                                                String(clamped),
                                                            );
                                                        }}
                                                        className="h-8 text-sm w-full"
                                                        placeholder={`0 – ${max}`}
                                                        disabled={
                                                            inputsDisabled
                                                        }
                                                    />
                                                </td>
                                            );
                                        })}

                                        <td className="px-3 py-2 text-sm tabular-nums text-muted-foreground">
                                            {totals.pct}
                                        </td>
                                        <td className="px-3 py-2">
                                            {grade ? (
                                                <div className="flex items-center gap-1.5">
                                                    <Badge variant="outline">
                                                        {grade}
                                                    </Badge>
                                                    {gradeLabel && (
                                                        <span className="text-[10px] text-muted-foreground">
                                                            {gradeLabel}
                                                        </span>
                                                    )}
                                                </div>
                                            ) : (
                                                <span className="text-xs text-muted-foreground">
                                                    —
                                                </span>
                                            )}
                                        </td>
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
                        {` · ${papers.length} paper(s)`}
                    </span>
                    <span>
                        Marks are saved lazily — only students with at least one
                        score get a row.
                    </span>
                </div>
            </div>

            {hasStudents && (
                <PapersDialog
                    open={papersOpen}
                    onOpenChange={setPapersOpen}
                    initial={papers}
                    onApply={(next: PaperConfig[]) => setPapers(next)}
                />
            )}
        </>
    );
}

MarksEntry.layout = {
    breadcrumbs: [
        { title: "Exams", href: "/exams" },
        { title: "Marks", href: "#" },
    ],
};
