import { Head, router } from "@inertiajs/react";
import { useMemo, useState } from "react";
import { ArrowLeft, Search } from "lucide-react";
import { toast } from "sonner";

import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import {
    FormSelect,
    RSOption,
    selectValue,
    toOptions,
} from "@/components/ui/form-select";

import { show as examsShow } from "@/routes/exams";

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

interface Props {
    exam: { id: number; name: string; code: string } | null;
    institutionType: string;
    usesClasses: boolean;
    markableType: string;
    options: {
        academicYears: Option[];
        academicPeriods: Option[];
        exams: ExamOption[];
        classes?: Option[];
        classStreams?: ClassStreamOption[];
        subjects?: Option[];
        programmes?: Option[];
        courses?: Option[];
        units?: Option[];
    };
    can: { enter: boolean };
}

type NumOption = RSOption<number>;

const EMPTY_OPTIONS: Props["options"] = {
    academicYears: [],
    academicPeriods: [],
    exams: [],
    classes: [],
    classStreams: [],
    subjects: [],
    programmes: [],
    courses: [],
    units: [],
};

export default function MarksSetup({
    exam,
    usesClasses,
    markableType,
    options = EMPTY_OPTIONS,
    can,
}: Props) {
    const [examId, setExamId] = useState<number | null>(exam?.id ?? null);
    const [academicYearId, setAcademicYearId] = useState<number | null>(null);
    const [academicPeriodId, setAcademicPeriodId] = useState<number | null>(
        null,
    );
    const [classId, setClassId] = useState<number | null>(null);
    const [classStreamId, setClassStreamId] = useState<number | null>(null);
    const [subjectId, setSubjectId] = useState<number | null>(null);
    const [programmeId, setProgrammeId] = useState<number | null>(null);
    const [courseId, setCourseId] = useState<number | null>(null);
    const [unitId, setUnitId] = useState<number | null>(null);

    /* ------------------------------ options ------------------------------ */

    const examOptions = useMemo<NumOption[]>(
        () => toOptions(options.exams, "id", "name"),
        [options.exams],
    );

    const selectedExam = useMemo(
        () => options.exams.find((e) => e.id === examId) ?? null,
        [options.exams, examId],
    );

    const yearOptions = useMemo<NumOption[]>(() => {
        if (selectedExam?.academic_year_id) {
            const y = options.academicYears.find(
                (v) => v.id === selectedExam.academic_year_id,
            );
            return y ? [{ value: y.id, label: y.name }] : [];
        }
        return toOptions(options.academicYears, "id", "name");
    }, [options.academicYears, selectedExam]);

    const periodOptions = useMemo<NumOption[]>(() => {
        if (selectedExam?.academic_period_id) {
            const p = options.academicPeriods.find(
                (v) => v.id === selectedExam.academic_period_id,
            );
            return p ? [{ value: p.id, label: p.name }] : [];
        }
        return toOptions(options.academicPeriods, "id", "name");
    }, [options.academicPeriods, selectedExam]);

    const classOptions = useMemo<NumOption[]>(
        () => toOptions(options.classes, "id", "name"),
        [options.classes],
    );

    const streamOptions = useMemo<NumOption[]>(
        () =>
            (options.classStreams ?? [])
                .filter((s) => s.class_id === classId)
                .map((s) => ({ value: s.id, label: s.name })),
        [options.classStreams, classId],
    );

    const selectedClass = useMemo(
        () => (options.classes ?? []).find((c) => c.id === classId) ?? null,
        [options.classes, classId],
    );

    // Subjects valid for the selected class: subjects tied to the
    // class's curriculum, plus subjects with no curriculum (which
    // apply to both CBC and 844).
    const subjectOptions = useMemo<NumOption[]>(() => {
        const classCurriculum = selectedClass?.curriculum_id ?? null;

        return (options.subjects ?? [])
            .filter((s) => {
                if (s.curriculum_id == null) return true;
                return (
                    classCurriculum !== null &&
                    s.curriculum_id === classCurriculum
                );
            })
            .map((s) => ({ value: s.id, label: s.name }));
    }, [options.subjects, selectedClass]);

    const programmeOptions = useMemo<NumOption[]>(
        () => toOptions(options.programmes, "id", "name"),
        [options.programmes],
    );

    const courseOptions = useMemo<NumOption[]>(
        () => toOptions(options.courses, "id", "name"),
        [options.courses],
    );

    const unitOptions = useMemo<NumOption[]>(
        () =>
            (options.units ?? []).map((u) => ({ value: u.id, label: u.name })),
        [options.units],
    );

    /* ------------------------------ submit ------------------------------- */

    const canSubmit =
        can.enter &&
        examId !== null &&
        (usesClasses
            ? classId !== null && subjectId !== null
            : programmeId !== null && unitId !== null);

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

        router.visit(`/exams/${examId}/marks/grid?${params.toString()}`, {
            onError: () => toast.error("Could not load students."),
        });
    };

    const markableLabel = markableType === "unit" ? "Unit" : "Subject";

    return (
        <>
            <Head title={exam ? `Marks entry · ${exam.name}` : "Marks entry"} />

            <div className="mx-auto w-full max-w-7xl space-y-5 p-4 md:p-6">
                <PageHeader
                    title="Marks Entry"
                    meta={
                        exam
                            ? `Choose the scope for ${exam.name}`
                            : "Pick an exam and scope, then load students."
                    }
                    backHref={exam ? examsShow(exam.id).url : "/exams"}
                />

                <div className="grid gap-4 rounded-lg border p-4 md:grid-cols-2">
                    {/* Exam */}
                    <div className="md:col-span-2">
                        <FormSelect<NumOption, false>
                            label="Exam"
                            required
                            id="exam"
                            options={examOptions}
                            value={
                                examOptions.find((o) => o.value === examId) ??
                                null
                            }
                            onChange={(opt) => {
                                const id = selectValue(opt as NumOption | null);
                                setExamId(id);
                                const picked =
                                    options.exams.find((e) => e.id === id) ??
                                    null;
                                setAcademicYearId(
                                    picked?.academic_year_id ?? null,
                                );
                                setAcademicPeriodId(
                                    picked?.academic_period_id ?? null,
                                );
                            }}
                            isDisabled={exam !== null}
                            placeholder="Select exam"
                        />
                    </div>

                    <FormSelect<NumOption, false>
                        label="Academic Year"
                        required
                        id="academic-year"
                        options={yearOptions}
                        value={
                            yearOptions.find(
                                (o) => o.value === academicYearId,
                            ) ?? null
                        }
                        onChange={(opt) =>
                            setAcademicYearId(
                                selectValue(opt as NumOption | null),
                            )
                        }
                        isClearable
                        placeholder="Select year"
                    />

                    <FormSelect<NumOption, false>
                        label="Academic Period"
                        id="academic-period"
                        options={periodOptions}
                        value={
                            periodOptions.find(
                                (o) => o.value === academicPeriodId,
                            ) ?? null
                        }
                        onChange={(opt) =>
                            setAcademicPeriodId(
                                selectValue(opt as NumOption | null),
                            )
                        }
                        isClearable
                        placeholder="Select period"
                    />

                    {usesClasses ? (
                        <>
                            <FormSelect<NumOption, false>
                                label="Class"
                                required
                                id="class"
                                options={classOptions}
                                value={
                                    classOptions.find(
                                        (o) => o.value === classId,
                                    ) ?? null
                                }
                                onChange={(opt) => {
                                    setClassId(
                                        selectValue(opt as NumOption | null),
                                    );
                                    setClassStreamId(null);
                                    setSubjectId(null);
                                }}
                                placeholder="Select class"
                            />

                            <FormSelect<NumOption, false>
                                label="Class Stream (optional)"
                                id="class-stream"
                                options={streamOptions}
                                value={
                                    streamOptions.find(
                                        (o) => o.value === classStreamId,
                                    ) ?? null
                                }
                                onChange={(opt) =>
                                    setClassStreamId(
                                        selectValue(opt as NumOption | null),
                                    )
                                }
                                isClearable
                                isDisabled={classId === null}
                                placeholder="All streams"
                            />

                            <div className="md:col-span-2">
                                <FormSelect<NumOption, false>
                                    label={markableLabel}
                                    required
                                    id="subject"
                                    options={subjectOptions}
                                    value={
                                        subjectOptions.find(
                                            (o) => o.value === subjectId,
                                        ) ?? null
                                    }
                                    onChange={(opt) =>
                                        setSubjectId(
                                            selectValue(
                                                opt as NumOption | null,
                                            ),
                                        )
                                    }
                                    isDisabled={classId === null}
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
                                        (o) => o.value === programmeId,
                                    ) ?? null
                                }
                                onChange={(opt) =>
                                    setProgrammeId(
                                        selectValue(opt as NumOption | null),
                                    )
                                }
                                placeholder="Select programme"
                            />

                            <FormSelect<NumOption, false>
                                label="Course (optional)"
                                id="course"
                                options={courseOptions}
                                value={
                                    courseOptions.find(
                                        (o) => o.value === courseId,
                                    ) ?? null
                                }
                                onChange={(opt) =>
                                    setCourseId(
                                        selectValue(opt as NumOption | null),
                                    )
                                }
                                isClearable
                                placeholder="All courses"
                            />

                            <div className="md:col-span-2">
                                <FormSelect<NumOption, false>
                                    label="Unit"
                                    required
                                    id="unit"
                                    options={unitOptions}
                                    value={
                                        unitOptions.find(
                                            (o) => o.value === unitId,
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

                <div className="flex justify-between">
                    <Button
                        variant="outline"
                        onClick={() =>
                            router.visit(
                                exam ? examsShow(exam.id).url : "/exams",
                            )
                        }
                    >
                        <ArrowLeft className="mr-2 h-4 w-4" />
                        Back
                    </Button>
                    <Button onClick={loadStudents} disabled={!canSubmit}>
                        <Search className="mr-2 h-4 w-4" />
                        Load Students
                    </Button>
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
