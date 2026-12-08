import { useForm } from "@inertiajs/react";
import { useCallback, useEffect, useMemo } from "react";
import type { FormEvent } from "react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { ScrollableFormDialog } from "@/components/ui/scrollable-form-dialog";

import units from "@/routes/units";
import type { Unit } from "@/types/unit";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

interface ProgrammeOption {
    id: number;
    name: string;
    code: string;
}

interface CourseOption {
    id: number;
    programme_id: number;
    name: string;
    code: string;
}

interface Props {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    unit: Unit | null;
    programmes: ProgrammeOption[];
    courses: CourseOption[];
    onSuccess?: () => void;
    /** Pre-select the programme when opening a new unit. */
    defaultProgrammeId?: number;
    /** Pre-select the course when opening a new unit. */
    defaultCourseId?: number;
}

interface FormData {
    programme_id: string;
    course_id: string;
    name: string;
    code: string;
    credit_hours: string;
    contact_hours: string;
    description: string;
    is_active: boolean;
}

type FormErrors = Partial<Record<keyof FormData, string>>;

/* -------------------------------------------------------------------------- */
/* Constants                                                                  */
/* -------------------------------------------------------------------------- */

/** shadcn Select disallows empty-string SelectItem values. */
const NONE = "__none__";

const EMPTY_FORM: FormData = {
    programme_id: "",
    course_id: "",
    name: "",
    code: "",
    credit_hours: "",
    contact_hours: "",
    description: "",
    is_active: true,
};

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function getInitialData(unit: Unit | null): FormData {
    if (!unit) {
        return { ...EMPTY_FORM };
    }

    return {
        programme_id: String(unit.programme_id ?? ""),
        course_id: String(unit.course_id ?? ""),
        name: unit.name ?? "",
        code: unit.code ?? "",
        credit_hours: String(unit.credit_hours ?? ""),
        contact_hours: String(unit.contact_hours ?? ""),
        description: unit.description ?? "",
        is_active: unit.is_active ?? true,
    };
}

/* -------------------------------------------------------------------------- */
/* Component                                                                  */
/* -------------------------------------------------------------------------- */

export default function UnitDialog({
    open,
    onOpenChange,
    unit,
    programmes,
    courses,
    onSuccess,
    defaultProgrammeId,
    defaultCourseId,
}: Props) {
    const { data, setData, post, put, processing, errors, reset, clearErrors } =
        useForm<FormData>({ ...EMPTY_FORM });

    const isEditing = unit !== null;

    /* ---------------------------------------------------------------------- */
    /* Seed form on open                                                      */
    /* ---------------------------------------------------------------------- */

    useEffect(() => {
        if (!open) {
            reset();
            clearErrors();
            return;
        }

        clearErrors();

        if (unit) {
            setData(getInitialData(unit));
            return;
        }

        // New unit — apply defaults passed by the caller.
        setData({
            ...EMPTY_FORM,
            programme_id: defaultProgrammeId ? String(defaultProgrammeId) : "",
            course_id: defaultCourseId ? String(defaultCourseId) : "",
        });

        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, unit?.id, defaultProgrammeId, defaultCourseId]);

    /* ---------------------------------------------------------------------- */
    /* Field helpers                                                          */
    /* ---------------------------------------------------------------------- */

    const updateField = useCallback(
        <K extends keyof FormData>(field: K, value: FormData[K]) => {
            setData(field, value as never);
            clearErrors(field);
        },
        [setData, clearErrors],
    );

    /** Changing programme resets the course to avoid orphaned selections. */
    const handleProgrammeChange = useCallback(
        (value: string) => {
            setData((current) => ({
                ...current,
                programme_id: value,
                course_id:
                    current.course_id &&
                    courses.some(
                        (c) =>
                            String(c.id) === current.course_id &&
                            String(c.programme_id) === value,
                    )
                        ? current.course_id
                        : "",
            }));
            clearErrors("programme_id");
            clearErrors("course_id");
        },
        [courses, setData, clearErrors],
    );

    /* ---------------------------------------------------------------------- */
    /* Course options — filtered by selected programme                        */
    /* ---------------------------------------------------------------------- */

    const visibleCourses = useMemo(() => {
        if (!data.programme_id) return [];
        return courses.filter(
            (c) => String(c.programme_id) === data.programme_id,
        );
    }, [courses, data.programme_id]);

    /* ---------------------------------------------------------------------- */
    /* Submit                                                                 */
    /* ---------------------------------------------------------------------- */

    const submit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (processing) return;

        const options = {
            preserveScroll: true,
            onSuccess: () => {
                reset();
                clearErrors();
                onSuccess?.();
            },
        };

        if (unit) {
            put(units.update.url(unit.id), options);
            return;
        }

        post(units.store.url(), options);
    };

    const formErrors = errors as FormErrors;

    return (
        <ScrollableFormDialog
            open={open}
            onOpenChange={onOpenChange}
            title={isEditing ? "Edit Unit" : "Create Unit"}
            description={
                isEditing
                    ? "Update the unit details below."
                    : "Add a new unit to a programme or course."
            }
            onSubmit={submit}
            processing={processing}
            submitLabel={isEditing ? "Update Unit" : "Create Unit"}
            processingLabel={isEditing ? "Updating..." : "Creating..."}
            maxWidthClass="sm:max-w-lg"
        >
            {/* Programme */}
            <div className="space-y-1.5">
                <Label htmlFor="programme_id">
                    Programme
                    <span className="ml-1 text-destructive">*</span>
                </Label>

                <Select
                    value={data.programme_id}
                    onValueChange={handleProgrammeChange}
                    disabled={processing}
                >
                    <SelectTrigger
                        id="programme_id"
                        aria-invalid={Boolean(formErrors.programme_id)}
                    >
                        <SelectValue placeholder="Select a programme..." />
                    </SelectTrigger>

                    <SelectContent>
                        {programmes.map((programme) => (
                            <SelectItem
                                key={programme.id}
                                value={String(programme.id)}
                            >
                                {programme.name} ({programme.code})
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>

                {formErrors.programme_id && (
                    <p className="text-xs text-destructive">
                        {formErrors.programme_id}
                    </p>
                )}
            </div>

            {/* Course (optional, filtered to selected programme) */}
            <div className="space-y-1.5">
                <Label htmlFor="course_id">Course (optional)</Label>

                <Select
                    value={data.course_id || NONE}
                    onValueChange={(value) =>
                        updateField("course_id", value === NONE ? "" : value)
                    }
                    disabled={
                        processing ||
                        !data.programme_id ||
                        visibleCourses.length === 0
                    }
                >
                    <SelectTrigger
                        id="course_id"
                        aria-invalid={Boolean(formErrors.course_id)}
                    >
                        <SelectValue
                            placeholder={
                                !data.programme_id
                                    ? "Select a programme first"
                                    : visibleCourses.length === 0
                                      ? "No courses for this programme"
                                      : "No course (programme-level unit)"
                            }
                        />
                    </SelectTrigger>

                    <SelectContent>
                        <SelectItem value={NONE}>
                            No course (programme-level unit)
                        </SelectItem>

                        {visibleCourses.map((course) => (
                            <SelectItem
                                key={course.id}
                                value={String(course.id)}
                            >
                                {course.name} ({course.code})
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>

                {formErrors.course_id && (
                    <p className="text-xs text-destructive">
                        {formErrors.course_id}
                    </p>
                )}
            </div>

            {/* Name */}
            <div className="space-y-1.5">
                <Label htmlFor="name">
                    Unit Name
                    <span className="ml-1 text-destructive">*</span>
                </Label>

                <Input
                    id="name"
                    value={data.name}
                    onChange={(e) => updateField("name", e.target.value)}
                    placeholder="e.g. Data Structures"
                    disabled={processing}
                    required
                    maxLength={255}
                    aria-invalid={Boolean(formErrors.name)}
                />

                {formErrors.name && (
                    <p className="text-xs text-destructive">
                        {formErrors.name}
                    </p>
                )}
            </div>

            {/* Code */}
            <div className="space-y-1.5">
                <Label htmlFor="code">
                    Code
                    <span className="ml-1 text-destructive">*</span>
                </Label>

                <Input
                    id="code"
                    value={data.code}
                    onChange={(e) =>
                        updateField("code", e.target.value.toUpperCase())
                    }
                    placeholder="e.g. CS101"
                    disabled={processing}
                    required
                    maxLength={50}
                    aria-invalid={Boolean(formErrors.code)}
                />

                {formErrors.code && (
                    <p className="text-xs text-destructive">
                        {formErrors.code}
                    </p>
                )}
            </div>

            {/* Credit + Contact hours */}
            <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                    <Label htmlFor="credit_hours">Credit Hours</Label>

                    <Input
                        id="credit_hours"
                        type="number"
                        min={1}
                        max={20}
                        value={data.credit_hours}
                        onChange={(e) =>
                            updateField("credit_hours", e.target.value)
                        }
                        placeholder="e.g. 3"
                        disabled={processing}
                        aria-invalid={Boolean(formErrors.credit_hours)}
                    />

                    {formErrors.credit_hours && (
                        <p className="text-xs text-destructive">
                            {formErrors.credit_hours}
                        </p>
                    )}
                </div>

                <div className="space-y-1.5">
                    <Label htmlFor="contact_hours">Contact Hours</Label>

                    <Input
                        id="contact_hours"
                        type="number"
                        min={1}
                        max={200}
                        value={data.contact_hours}
                        onChange={(e) =>
                            updateField("contact_hours", e.target.value)
                        }
                        placeholder="e.g. 45"
                        disabled={processing}
                        aria-invalid={Boolean(formErrors.contact_hours)}
                    />

                    {formErrors.contact_hours && (
                        <p className="text-xs text-destructive">
                            {formErrors.contact_hours}
                        </p>
                    )}
                </div>
            </div>

            {/* Description */}
            <div className="space-y-1.5">
                <Label htmlFor="description">Description</Label>

                <Textarea
                    id="description"
                    value={data.description}
                    onChange={(e) => updateField("description", e.target.value)}
                    placeholder="Brief description of the unit..."
                    disabled={processing}
                    rows={3}
                    maxLength={2000}
                    aria-invalid={Boolean(formErrors.description)}
                />

                {formErrors.description && (
                    <p className="text-xs text-destructive">
                        {formErrors.description}
                    </p>
                )}
            </div>

            {/* Active */}
            <div className="flex items-center gap-2">
                <Checkbox
                    id="is_active"
                    checked={data.is_active}
                    onCheckedChange={(checked) =>
                        updateField("is_active", checked === true)
                    }
                    disabled={processing}
                />

                <Label htmlFor="is_active" className="cursor-pointer">
                    Active
                </Label>
            </div>
        </ScrollableFormDialog>
    );
}
