// resources/js/Pages/tenant/exams/marks/setup.tsx
import { Head, Link, router, usePage } from "@inertiajs/react";
import { useEffect, useMemo, useRef, useState } from "react";
import {
    ArrowLeft,
    Check,
    ClipboardEdit,
    Loader2,
    RotateCcw,
    Search,
    ShieldAlert,
} from "lucide-react";
import { toast } from "sonner";

import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import {
    FormSelect,
    RSOption,
    selectValue,
    toOptions,
} from "@/components/ui/form-select";
import { cn } from "@/lib/utils";

import { show as examsShow } from "@/routes/exams";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

interface Option {
    id: number;
    name: string;
    code?: string;
    curriculum_id?: number | null;
}

interface ExamOption extends Option {
    academic_year_id: number;
    academic_period_id: number | null;
}

interface ClassStreamOption {
    id: number;
    class_id: number;
    stream_id: number;
    name: string;
    code?: string;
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
    exam: { id: number; name: string; code: string } | null;
    institutionType: string;
    usesClasses: boolean;
    markableType: string;
    options?: {
        academicYears?: Option[];
        academicPeriods?: Option[];
        exams?: ExamOption[];
        classes?: Option[];
        classStreams?: ClassStreamOption[];
        subjects?: Option[];
        programmes?: Option[];
        courses?: Option[];
        units?: Option[];
    } | null;
    can: { enter: boolean };
}

type NumOption = RSOption<number>;

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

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

/* -------------------------------------------------------------------------- */
/* Page Component                                                             */
/* -------------------------------------------------------------------------- */

export default function MarksSetup({
    exam,
    usesClasses,
    markableType,
    options,
    can,
}: Props) {
    const page = usePage<{ flash?: FlashPayload | null }>();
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

    /* ------------------------------ safe lists ----------------------------- */

    const safeExams = useMemo(
        () => (Array.isArray(options?.exams) ? options.exams : []),
        [options?.exams],
    );
    const safeYears = useMemo(
        () =>
            Array.isArray(options?.academicYears) ? options.academicYears : [],
        [options?.academicYears],
    );
    const safePeriods = useMemo(
        () =>
            Array.isArray(options?.academicPeriods)
                ? options.academicPeriods
                : [],
        [options?.academicPeriods],
    );
    const safeClasses = useMemo(
        () => (Array.isArray(options?.classes) ? options.classes : []),
        [options?.classes],
    );
    const safeStreams = useMemo(
        () =>
            Array.isArray(options?.classStreams) ? options.classStreams : [],
        [options?.classStreams],
    );
    const safeSubjects = useMemo(
        () => (Array.isArray(options?.subjects) ? options.subjects : []),
        [options?.subjects],
    );
    const safeProgrammes = useMemo(
        () => (Array.isArray(options?.programmes) ? options.programmes : []),
        [options?.programmes],
    );
    const safeCourses = useMemo(
        () => (Array.isArray(options?.courses) ? options.courses : []),
        [options?.courses],
    );
    const safeUnits = useMemo(
        () => (Array.isArray(options?.units) ? options.units : []),
        [options?.units],
    );

    const initialExam = useMemo(
        () => (exam ? (safeExams.find((e) => e.id === exam.id) ?? null) : null),
        [exam, safeExams],
    );

    /* ------------------------------- state -------------------------------- */

    const [examId, setExamId] = useState<number | null>(exam?.id ?? null);
    const [academicYearId, setAcademicYearId] = useState<number | null>(
        initialExam?.academic_year_id ?? null,
    );
    const [academicPeriodId, setAcademicPeriodId] = useState<number | null>(
        initialExam?.academic_period_id ?? null,
    );
    const [classId, setClassId] = useState<number | null>(null);
    const [classStreamId, setClassStreamId] = useState<number | null>(null);
    const [subjectId, setSubjectId] = useState<number | null>(null);
    const [programmeId, setProgrammeId] = useState<number | null>(null);
    const [courseId, setCourseId] = useState<number | null>(null);
    const [unitId, setUnitId] = useState<number | null>(null);
    const [loading, setLoading] = useState(false);

    /* ------------------------------ options ------------------------------- */

    const examOptions = useMemo<NumOption[]>(
        () => toOptions(safeExams, "id", "name"),
        [safeExams],
    );

    const selectedExam = useMemo(
        () => safeExams.find((e) => e.id === examId) ?? null,
        [safeExams, examId],
    );

    const yearOptions = useMemo<NumOption[]>(() => {
        if (selectedExam?.academic_year_id) {
            const y = safeYears.find(
                (v) => v.id === selectedExam.academic_year_id,
            );
            return y ? [{ value: y.id, label: y.name }] : [];
        }
        return toOptions(safeYears, "id", "name");
    }, [safeYears, selectedExam]);

    const periodOptions = useMemo<NumOption[]>(() => {
        if (selectedExam?.academic_period_id) {
            const p = safePeriods.find(
                (v) => v.id === selectedExam.academic_period_id,
            );
            return p ? [{ value: p.id, label: p.name }] : [];
        }
        return toOptions(safePeriods, "id", "name");
    }, [safePeriods, selectedExam]);

    const classOptions = useMemo<NumOption[]>(
        () => toOptions(safeClasses, "id", "name"),
        [safeClasses],
    );

    const streamOptions = useMemo<NumOption[]>(
        () =>
            safeStreams
                .filter((s) => s.class_id === classId)
                .map((s) => ({ value: s.id, label: s.name })),
        [safeStreams, classId],
    );

    const selectedClass = useMemo(
        () => safeClasses.find((c) => c.id === classId) ?? null,
        [safeClasses, classId],
    );

    // Subjects valid for the selected class: subjects tied to the
    // class's curriculum, plus subjects with no curriculum (which
    // apply to both CBC and 844).
    const subjectOptions = useMemo<NumOption[]>(() => {
        const classCurriculum = selectedClass?.curriculum_id ?? null;

        return safeSubjects
            .filter((s) => {
                if (s.curriculum_id == null) return true;
                return (
                    classCurriculum !== null &&
                    s.curriculum_id === classCurriculum
                );
            })
            .map((s) => ({ value: s.id, label: s.name }));
    }, [safeSubjects, selectedClass]);

    const programmeOptions = useMemo<NumOption[]>(
        () => toOptions(safeProgrammes, "id", "name"),
        [safeProgrammes],
    );

    const courseOptions = useMemo<NumOption[]>(
        () => toOptions(safeCourses, "id", "name"),
        [safeCourses],
    );

    const unitOptions = useMemo<NumOption[]>(
        () => safeUnits.map((u) => ({ value: u.id, label: u.name })),
        [safeUnits],
    );

    /* -------------------------- resolved labels --------------------------- */

    const examLabel =
        exam?.name ??
        examOptions.find((o) => o.value === examId)?.label ??
        null;
    const yearLabel =
        yearOptions.find((o) => o.value === academicYearId)?.label ?? null;
    const periodLabel =
        periodOptions.find((o) => o.value === academicPeriodId)?.label ?? null;
    const classLabel =
        classOptions.find((o) => o.value === classId)?.label ?? null;
    const streamLabel =
        streamOptions.find((o) => o.value === classStreamId)?.label ?? null;
    const subjectLabel =
        subjectOptions.find((o) => o.value === subjectId)?.label ?? null;
    const programmeLabel =
        programmeOptions.find((o) => o.value === programmeId)?.label ?? null;
    const courseLabel =
        courseOptions.find((o) => o.value === courseId)?.label ?? null;
    const unitLabel =
        unitOptions.find((o) => o.value === unitId)?.label ?? null;

    const markableLabel = markableType === "unit" ? "Unit" : "Subject";
    const backHref = exam ? examsShow(exam.id).url : "/exams";

    /* ------------------------------ submit -------------------------------- */

    const requiredItems = usesClasses
        ? [
              { label: "Exam", value: examLabel, required: true },
              {
                  label: "Academic Year",
                  value: yearLabel,
                  required: false,
              },
              {
                  label: "Academic Period",
                  value: periodLabel,
                  required: false,
              },
              { label: "Class", value: classLabel, required: true },
              {
                  label: "Stream",
                  value: streamLabel ?? "All streams",
                  required: false,
                  isDefault: streamLabel === null,
              },
              { label: markableLabel, value: subjectLabel, required: true },
          ]
        : [
              { label: "Exam", value: examLabel, required: true },
              {
                  label: "Academic Year",
                  value: yearLabel,
                  required: false,
              },
              {
                  label: "Academic Period",
                  value: periodLabel,
                  required: false,
              },
              { label: "Programme", value: programmeLabel, required: true },
              {
                  label: "Course",
                  value: courseLabel ?? "All courses",
                  required: false,
                  isDefault: courseLabel === null,
              },
              { label: "Unit", value: unitLabel, required: true },
          ];

    const totalRequired = requiredItems.filter((i) => i.required).length;
    const completedRequired = requiredItems.filter(
        (i) => i.required && i.value !== null,
    ).length;

    const canSubmit =
        can.enter &&
        !loading &&
        examId !== null &&
        (usesClasses
            ? classId !== null && subjectId !== null
            : programmeId !== null && unitId !== null);

    const hasSelections = Boolean(
        (!exam && examId !== null) ||
        classId !== null ||
        classStreamId !== null ||
        subjectId !== null ||
        programmeId !== null ||
        courseId !== null ||
        unitId !== null,
    );

    const resetScope = () => {
        if (!exam) {
            setExamId(null);
            setAcademicYearId(null);
            setAcademicPeriodId(null);
        } else {
            setAcademicYearId(initialExam?.academic_year_id ?? null);
            setAcademicPeriodId(initialExam?.academic_period_id ?? null);
        }
        setClassId(null);
        setClassStreamId(null);
        setSubjectId(null);
        setProgrammeId(null);
        setCourseId(null);
        setUnitId(null);
    };

    const loadStudents = () => {
        if (!canSubmit || examId === null) return;

        const params = new URLSearchParams();
        params.set("exam_id", String(examId));

        if (academicYearId !== null) {
            params.set("academic_year_id", String(academicYearId));
        }
        if (academicPeriodId !== null) {
            params.set("academic_period_id", String(academicPeriodId));
        }

        if (usesClasses) {
            params.set("class_id", String(classId));
            if (classStreamId !== null) {
                params.set("class_stream_id", String(classStreamId));
            }
            params.set("subject_id", String(subjectId));
        } else {
            params.set("programme_id", String(programmeId));
            if (courseId !== null) {
                params.set("course_id", String(courseId));
            }
            params.set("unit_id", String(unitId));
        }

        setLoading(true);
        router.visit(`/exams/${examId}/marks/grid?${params.toString()}`, {
            onError: () => toast.error("Could not load students."),
            onFinish: () => setLoading(false),
        });
    };

    return (
        <>
            <Head title={exam ? `Marks Entry · ${exam.name}` : "Marks Entry"} />

            <div className="mx-auto w-full max-w-5xl space-y-5 p-4 md:p-6">
                <PageHeader
                    title="Marks Entry"
                    icon={
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                            <ClipboardEdit
                                className="h-5 w-5"
                                aria-hidden="true"
                            />
                        </div>
                    }
                    meta={
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted-foreground">
                            {exam?.code && (
                                <>
                                    <span className="font-mono font-medium text-foreground">
                                        {exam.code}
                                    </span>
                                    <span aria-hidden="true">·</span>
                                </>
                            )}
                            <span>
                                {exam
                                    ? exam.name
                                    : usesClasses
                                      ? `Class & ${markableLabel}`
                                      : "Programme & Unit"}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span
                                className={cn(
                                    "inline-flex items-center gap-1.5 font-medium",
                                    completedRequired === totalRequired &&
                                        can.enter
                                        ? "text-primary"
                                        : "text-muted-foreground",
                                )}
                            >
                                <span
                                    className={cn(
                                        "h-1.5 w-1.5 shrink-0 rounded-full",
                                        completedRequired === totalRequired &&
                                            can.enter
                                            ? "bg-primary"
                                            : "bg-muted-foreground/60",
                                    )}
                                    aria-hidden="true"
                                />
                                {!can.enter
                                    ? "Read-only"
                                    : completedRequired === totalRequired
                                      ? "Ready to load"
                                      : `${completedRequired}/${totalRequired} required`}
                            </span>
                        </div>
                    }
                    actions={
                        <Button variant="outline" size="sm" asChild>
                            <Link href={backHref}>
                                <ArrowLeft className="mr-1.5 h-3.5 w-3.5" />
                                Back
                            </Link>
                        </Button>
                    }
                />

                {!can.enter && (
                    <div className="flex items-start gap-2.5 rounded-xl border border-border border-l-2 border-l-destructive bg-muted/40 px-4 py-3 text-xs text-muted-foreground">
                        <ShieldAlert
                            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-destructive"
                            aria-hidden="true"
                        />
                        <p className="leading-relaxed">
                            You do not have permission to enter marks for this
                            exam. Contact an administrator if you need access.
                        </p>
                    </div>
                )}

                <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
                    {/* Main Scope Selector Card */}
                    <section className="rounded-xl border border-border bg-card lg:col-span-8">
                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-t-xl border-b border-border px-6 py-4">
                            <div>
                                <h2 className="text-sm font-semibold text-foreground">
                                    Capture scope
                                </h2>
                                <p className="mt-0.5 text-xs text-muted-foreground">
                                    {exam
                                        ? `Choose the ${usesClasses ? `class and ${markableType}` : "programme and unit"} to open the marks grid`
                                        : "Pick an exam and scope, then load students"}
                                </p>
                            </div>
                            {hasSelections && (
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={resetScope}
                                    className="text-xs text-muted-foreground hover:text-foreground"
                                >
                                    <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
                                    Reset
                                </Button>
                            )}
                        </div>

                        <div className="divide-y divide-border">
                            {/* Section 1: Exam & Academic Period */}
                            <div className="space-y-4 p-6">
                                <p className="text-xs font-semibold text-muted-foreground">
                                    1. Exam & period
                                </p>

                                <div className="grid gap-4 md:grid-cols-2">
                                    <div className="md:col-span-2">
                                        <FormSelect<NumOption, false>
                                            label="Exam"
                                            required
                                            id="exam"
                                            options={examOptions}
                                            value={
                                                examOptions.find(
                                                    (o) => o.value === examId,
                                                ) ?? null
                                            }
                                            onChange={(opt) => {
                                                const id = selectValue(
                                                    opt as NumOption | null,
                                                );
                                                setExamId(id);
                                                const picked =
                                                    safeExams.find(
                                                        (e) => e.id === id,
                                                    ) ?? null;
                                                setAcademicYearId(
                                                    picked?.academic_year_id ??
                                                        null,
                                                );
                                                setAcademicPeriodId(
                                                    picked?.academic_period_id ??
                                                        null,
                                                );
                                            }}
                                            isDisabled={exam !== null}
                                            placeholder="Select exam"
                                            usePortal
                                        />
                                    </div>

                                    <FormSelect<NumOption, false>
                                        label="Academic Year"
                                        required
                                        id="academic-year"
                                        options={yearOptions}
                                        value={
                                            yearOptions.find(
                                                (o) =>
                                                    o.value === academicYearId,
                                            ) ?? null
                                        }
                                        onChange={(opt) =>
                                            setAcademicYearId(
                                                selectValue(
                                                    opt as NumOption | null,
                                                ),
                                            )
                                        }
                                        isClearable
                                        placeholder="Select year"
                                        usePortal
                                    />

                                    <FormSelect<NumOption, false>
                                        label="Academic Period"
                                        id="academic-period"
                                        options={periodOptions}
                                        value={
                                            periodOptions.find(
                                                (o) =>
                                                    o.value ===
                                                    academicPeriodId,
                                            ) ?? null
                                        }
                                        onChange={(opt) =>
                                            setAcademicPeriodId(
                                                selectValue(
                                                    opt as NumOption | null,
                                                ),
                                            )
                                        }
                                        isClearable
                                        placeholder="Select period"
                                        usePortal
                                    />
                                </div>
                            </div>

                            {/* Section 2: Cohort & Markable */}
                            <div className="space-y-4 p-6">
                                <p className="text-xs font-semibold text-muted-foreground">
                                    {usesClasses
                                        ? `2. Class & ${markableType}`
                                        : "2. Programme & unit"}
                                </p>

                                <div className="grid gap-4 md:grid-cols-2">
                                    {usesClasses ? (
                                        <>
                                            <FormSelect<NumOption, false>
                                                label="Class"
                                                required
                                                id="class"
                                                options={classOptions}
                                                value={
                                                    classOptions.find(
                                                        (o) =>
                                                            o.value === classId,
                                                    ) ?? null
                                                }
                                                onChange={(opt) => {
                                                    setClassId(
                                                        selectValue(
                                                            opt as NumOption | null,
                                                        ),
                                                    );
                                                    setClassStreamId(null);
                                                    setSubjectId(null);
                                                }}
                                                placeholder="Select class"
                                                usePortal
                                            />

                                            <FormSelect<NumOption, false>
                                                label="Class Stream (optional)"
                                                id="class-stream"
                                                options={streamOptions}
                                                value={
                                                    streamOptions.find(
                                                        (o) =>
                                                            o.value ===
                                                            classStreamId,
                                                    ) ?? null
                                                }
                                                onChange={(opt) =>
                                                    setClassStreamId(
                                                        selectValue(
                                                            opt as NumOption | null,
                                                        ),
                                                    )
                                                }
                                                isClearable
                                                isDisabled={classId === null}
                                                placeholder="All streams"
                                                usePortal
                                            />

                                            <div className="md:col-span-2">
                                                <FormSelect<NumOption, false>
                                                    label={markableLabel}
                                                    required
                                                    id="subject"
                                                    options={subjectOptions}
                                                    value={
                                                        subjectOptions.find(
                                                            (o) =>
                                                                o.value ===
                                                                subjectId,
                                                        ) ?? null
                                                    }
                                                    onChange={(opt) =>
                                                        setSubjectId(
                                                            selectValue(
                                                                opt as NumOption | null,
                                                            ),
                                                        )
                                                    }
                                                    isDisabled={
                                                        classId === null
                                                    }
                                                    placeholder={
                                                        classId === null
                                                            ? "Select a class first"
                                                            : `Select ${markableType}`
                                                    }
                                                    hint={`Pick one ${markableType} to capture.`}
                                                    usePortal
                                                />
                                            </div>
                                        </>
                                    ) : (
                                        <>
                                            <FormSelect<NumOption, false>
                                                label="Programme"
                                                required
                                                id="programme"
                                                options={programmeOptions}
                                                value={
                                                    programmeOptions.find(
                                                        (o) =>
                                                            o.value ===
                                                            programmeId,
                                                    ) ?? null
                                                }
                                                onChange={(opt) =>
                                                    setProgrammeId(
                                                        selectValue(
                                                            opt as NumOption | null,
                                                        ),
                                                    )
                                                }
                                                placeholder="Select programme"
                                                usePortal
                                            />

                                            <FormSelect<NumOption, false>
                                                label="Course (optional)"
                                                id="course"
                                                options={courseOptions}
                                                value={
                                                    courseOptions.find(
                                                        (o) =>
                                                            o.value ===
                                                            courseId,
                                                    ) ?? null
                                                }
                                                onChange={(opt) =>
                                                    setCourseId(
                                                        selectValue(
                                                            opt as NumOption | null,
                                                        ),
                                                    )
                                                }
                                                isClearable
                                                placeholder="All courses"
                                                usePortal
                                            />

                                            <div className="md:col-span-2">
                                                <FormSelect<NumOption, false>
                                                    label="Unit"
                                                    required
                                                    id="unit"
                                                    options={unitOptions}
                                                    value={
                                                        unitOptions.find(
                                                            (o) =>
                                                                o.value ===
                                                                unitId,
                                                        ) ?? null
                                                    }
                                                    onChange={(opt) =>
                                                        setUnitId(
                                                            selectValue(
                                                                opt as NumOption | null,
                                                            ),
                                                        )
                                                    }
                                                    placeholder="Select unit"
                                                    hint="Pick one unit to capture."
                                                    usePortal
                                                />
                                            </div>
                                        </>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Card Footer Actions */}
                        <div className="flex flex-wrap items-center justify-between gap-3 rounded-b-xl border-t border-border bg-muted/30 px-6 py-4">
                            <Button variant="outline" size="sm" asChild>
                                <Link href={backHref}>
                                    <ArrowLeft className="mr-1.5 h-3.5 w-3.5" />
                                    Back
                                </Link>
                            </Button>

                            <Button
                                size="sm"
                                onClick={loadStudents}
                                disabled={!canSubmit}
                            >
                                {loading ? (
                                    <>
                                        <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                                        Loading…
                                    </>
                                ) : (
                                    <>
                                        <Search className="mr-1.5 h-3.5 w-3.5" />
                                        Load Students
                                    </>
                                )}
                            </Button>
                        </div>
                    </section>

                    {/* Live Scope Summary Sidebar */}
                    <aside className="overflow-hidden rounded-xl border border-border bg-card lg:col-span-4">
                        <div className="flex items-center justify-between gap-2 border-b border-border px-5 py-3.5">
                            <h2 className="text-sm font-semibold text-foreground">
                                Selected scope
                            </h2>
                            <span className="font-mono text-[11px] font-medium tabular-nums text-primary">
                                {completedRequired}/{totalRequired} required
                            </span>
                        </div>

                        <dl className="divide-y divide-border text-xs">
                            {requiredItems.map((item) => {
                                const filled =
                                    item.value !== null && !item.isDefault;
                                return (
                                    <div
                                        key={item.label}
                                        className="flex items-center justify-between gap-3 px-5 py-3"
                                    >
                                        <dt className="flex items-center gap-1.5 text-muted-foreground">
                                            {item.required && (
                                                <span
                                                    className={cn(
                                                        "flex h-4 w-4 shrink-0 items-center justify-center rounded-full",
                                                        filled
                                                            ? "bg-primary/15 text-primary"
                                                            : "bg-muted text-muted-foreground/60",
                                                    )}
                                                    aria-hidden="true"
                                                >
                                                    <Check className="h-2.5 w-2.5" />
                                                </span>
                                            )}
                                            <span>{item.label}</span>
                                        </dt>
                                        <dd
                                            className={cn(
                                                "max-w-[58%] truncate text-right font-medium",
                                                filled
                                                    ? "text-foreground"
                                                    : "text-muted-foreground",
                                            )}
                                        >
                                            {item.value ?? "—"}
                                        </dd>
                                    </div>
                                );
                            })}
                        </dl>
                    </aside>
                </div>
            </div>
        </>
    );
}

MarksSetup.layout = {
    breadcrumbs: [
        { title: "Exams", href: "/exams" },
        { title: "Marks Entry", href: "#" },
    ],
};
