import { GraduationCap, School } from "lucide-react";

import { FormSelect, selectValue } from "@/components/ui/form-select";
import type { RSOption } from "@/components/ui/form-select";
import { Field } from "@/components/input-form-field";
import { FormSection } from "@/components/forms";

import type { TabSharedProps } from "../types";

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
}: TabSharedProps) {
    const isSchool = options.is_school_level;
    const isTertiary = options.is_tertiary_level;

    const yearOption =
        options.academic_years.find((y) => y.value === data.academic_year_id) ??
        null;
    const classOption =
        options.classes.find((c) => c.value === data.class_id) ?? null;
    const streamOption =
        options.streams.find((s) => s.value === data.class_stream_id) ?? null;
    const programmeOption =
        options.programmes.find((p) => p.value === data.programme_id) ?? null;
    const courseOption =
        options.courses.find((c) => c.value === data.course_id) ?? null;

    if (!isSchool && !isTertiary) return null;

    if (isSchool) {
        return (
            <FormSection
                icon={School}
                title="Class enrolment"
                description="Required for primary & secondary students"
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
                            if (value != null)
                                setData("academic_year_id", value);
                        }}
                    />
                </Field>

                <Field label={reqLabel("Class")} error={errors.class_id}>
                    <FormSelect<RSOption<number>>
                        id="class_id"
                        usePortal
                        options={options.classes}
                        value={classOption}
                        onChange={(option) => {
                            const value = selectValue(option);
                            if (value != null) setData("class_id", value);
                        }}
                    />
                </Field>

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
            </FormSection>
        );
    }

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
        </FormSection>
    );
}
