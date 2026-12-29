import { GraduationCap, School } from "lucide-react";
import { useMemo } from "react";

import { FormSelect, selectValue } from "@/components/ui/form-select";
import type { RSOption } from "@/components/ui/form-select";
import { Field } from "@/components/input-form-field";
import { FormSection } from "@/components/forms/components";

import type { TabSharedProps } from "@/types/student-form";

function reqLabel(text: string) {
    return (
        <>
            {text} <span className="text-destructive">*</span>
        </>
    );
}

export function EnrolmentTab({
    data,
    errors,
    options,
    setData,
    patch,
}: TabSharedProps) {
    const isSchool = options.is_school_level;
    const isTertiary = options.is_tertiary_level;

    /* ---------------------------------------------------------------------- */
    /* Selected options                                                       */
    /* ---------------------------------------------------------------------- */

    const yearOption =
        options.academic_years.find((y) => y.value === data.academic_year_id) ??
        null;
    const classOption =
        options.classes.find((c) => c.value === data.class_id) ?? null;
    const streamOption =
        options.streams.find((s) => s.value === data.class_stream_id) ?? null;
    const curriculumOption =
        (options.curricula ?? []).find((c) => c.value === data.curriculum_id) ??
        null;

    const selectedCurriculum =
        (options.curricula ?? []).find((c) => c.value === data.curriculum_id) ??
        null;

    /* Pathways for the currently-selected curriculum */
    const availablePathways = useMemo(() => {
        const pathways = options.pathways ?? [];
        if (!data.curriculum_id) return [];
        return pathways.filter(
            (p) =>
                p.curriculum_id === null ||
                p.curriculum_id === data.curriculum_id,
        );
    }, [options.pathways, data.curriculum_id]);

    const pathwayOption =
        availablePathways.find((p) => p.value === data.pathway_id) ?? null;

    const programmeOption =
        options.programmes.find((p) => p.value === data.programme_id) ?? null;
    const courseOption =
        options.courses.find((c) => c.value === data.course_id) ?? null;

    if (!isSchool && !isTertiary) return null;

    /* ---------------------------------------------------------------------- */
    /* School branch                                                          */
    /* ---------------------------------------------------------------------- */

    if (isSchool) {
        const showPathway = selectedCurriculum?.requires_pathway === true;

        const handleClassChange = (option: RSOption<number> | null) => {
            const value = selectValue(option) ?? null;
            const cls = options.classes.find((c) => c.value === value);

            const nextCurriculum = cls?.curriculum_id ?? data.curriculum_id;
            const curriculumChanged = nextCurriculum !== data.curriculum_id;

            setData("class_id", value);
            patch({
                class_stream_id: null,
                curriculum_id: nextCurriculum,
                pathway_id: curriculumChanged ? null : data.pathway_id,
            });
        };

        const handleCurriculumChange = (option: RSOption<number> | null) => {
            const value = selectValue(option) ?? null;
            const curriculum = (options.curricula ?? []).find(
                (c) => c.value === value,
            );

            setData("curriculum_id", value);
            patch({
                pathway_id: curriculum?.requires_pathway
                    ? data.pathway_id
                    : null,
            });
        };

        return (
            <FormSection
                icon={School}
                title="Class enrolment"
                description="Required for primary & secondary students"
            >
                {/* 1. Academic year */}
                <Field
                    label={reqLabel("Academic year")}
                    error={errors.academic_year_id}
                >
                    <FormSelect<RSOption<number>>
                        id="academic_year_id"
                        usePortal
                        options={options.academic_years}
                        value={yearOption}
                        onChange={(option) => {
                            const value = selectValue(option);
                            if (value != null)
                                setData("academic_year_id", value);
                        }}
                    />
                </Field>

                {/* 2. Class */}
                <Field label={reqLabel("Class")} error={errors.class_id}>
                    <FormSelect<RSOption<number>>
                        id="class_id"
                        usePortal
                        isSearchable
                        options={options.classes}
                        value={classOption}
                        onChange={handleClassChange}
                    />
                </Field>

                {/* 3. Stream */}
                <Field
                    label="Stream"
                    error={errors.class_stream_id}
                    hint="Optional."
                >
                    <FormSelect<RSOption<number>>
                        id="class_stream_id"
                        usePortal
                        isClearable
                        options={options.streams}
                        value={streamOption}
                        onChange={(option) => {
                            const value = selectValue(option);
                            setData("class_stream_id", value ?? null);
                        }}
                    />
                </Field>

                {/* 4. Curriculum — auto-filled from the class */}
                <Field
                    label={reqLabel("Curriculum")}
                    error={errors.curriculum_id}
                    hint="Auto-filled when you pick a class."
                >
                    <FormSelect<RSOption<number>>
                        id="curriculum_id"
                        usePortal
                        isSearchable
                        options={options.curricula ?? []}
                        value={curriculumOption}
                        onChange={handleCurriculumChange}
                    />
                </Field>

                {/* 5. Pathway — only when the selected curriculum requires it */}
                {showPathway && (
                    <Field
                        label={reqLabel("Pathway")}
                        error={errors.pathway_id}
                        hint={
                            availablePathways.length > 0
                                ? "Required for CBC students."
                                : "No pathways configured for this curriculum."
                        }
                    >
                        <FormSelect<RSOption<number>>
                            id="pathway_id"
                            usePortal
                            isSearchable
                            isClearable
                            isDisabled={availablePathways.length === 0}
                            options={availablePathways}
                            value={pathwayOption}
                            onChange={(option) => {
                                const value = selectValue(option);
                                setData("pathway_id", value ?? null);
                            }}
                        />
                    </Field>
                )}
            </FormSection>
        );
    }

    /* ---------------------------------------------------------------------- */
    /* Tertiary branch                                                        */
    /* ---------------------------------------------------------------------- */

    return (
        <FormSection
            icon={GraduationCap}
            title="Programme enrolment"
            description="Required for college & university students"
        >
            <Field
                label={reqLabel("Academic year")}
                error={errors.academic_year_id}
            >
                <FormSelect<RSOption<number>>
                    id="academic_year_id"
                    usePortal
                    options={options.academic_years}
                    value={yearOption}
                    onChange={(option) => {
                        const value = selectValue(option);
                        if (value != null) setData("academic_year_id", value);
                    }}
                />
            </Field>

            <Field label={reqLabel("Programme")} error={errors.programme_id}>
                <FormSelect<RSOption<number>>
                    id="programme_id"
                    usePortal
                    options={options.programmes}
                    value={programmeOption}
                    onChange={(option) => {
                        const value = selectValue(option);
                        if (value != null) setData("programme_id", value);
                    }}
                />
            </Field>

            <Field label="Course" error={errors.course_id} hint="Optional.">
                <FormSelect<RSOption<number>>
                    id="course_id"
                    usePortal
                    isClearable
                    options={options.courses}
                    value={courseOption}
                    onChange={(option) => {
                        const value = selectValue(option);
                        setData("course_id", value ?? null);
                    }}
                />
            </Field>

            <div className="col-span-full rounded-lg border border-dashed bg-muted/30 p-3 text-xs text-muted-foreground">
                Units are registered by the student through the portal. This
                form only records the programme enrolment.
            </div>
        </FormSection>
    );
}
