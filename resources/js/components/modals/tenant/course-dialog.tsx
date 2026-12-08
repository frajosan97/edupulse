import { useForm } from "@inertiajs/react";
import { useCallback, useEffect } from "react";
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

import courses from "@/routes/courses";
import type { Course } from "@/types/course";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

interface ProgrammeOption {
    id: number;
    name: string;
    code: string;
}

interface Props {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    course: Course | null;
    programmes: ProgrammeOption[];
    onSuccess?: () => void;
}

interface FormData {
    programme_id: string;
    name: string;
    code: string;
    description: string;
    is_active: boolean;
}

type FormErrors = Partial<Record<keyof FormData, string>>;

/* -------------------------------------------------------------------------- */
/* Defaults                                                                   */
/* -------------------------------------------------------------------------- */

const EMPTY_FORM: FormData = {
    programme_id: "",
    name: "",
    code: "",
    description: "",
    is_active: true,
};

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function getInitialData(course: Course | null): FormData {
    if (!course) {
        return { ...EMPTY_FORM };
    }

    return {
        programme_id: String(course.programme_id ?? ""),
        name: course.name ?? "",
        code: course.code ?? "",
        description: course.description ?? "",
        is_active: course.is_active ?? true,
    };
}

/* -------------------------------------------------------------------------- */
/* Component                                                                  */
/* -------------------------------------------------------------------------- */

export default function CourseDialog({
    open,
    onOpenChange,
    course,
    programmes,
    onSuccess,
}: Props) {
    const { data, setData, post, put, processing, errors, reset, clearErrors } =
        useForm<FormData>({ ...EMPTY_FORM });

    const isEditing = course !== null;

    useEffect(() => {
        if (!open) {
            reset();
            clearErrors();
            return;
        }

        clearErrors();
        setData(getInitialData(course));

        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, course?.id]);

    const updateField = useCallback(
        <K extends keyof FormData>(field: K, value: FormData[K]) => {
            setData(field, value as never);
            clearErrors(field);
        },
        [setData, clearErrors],
    );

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

        if (course) {
            put(courses.update.url(course.id), options);
            return;
        }

        post(courses.store.url(), options);
    };

    const formErrors = errors as FormErrors;

    return (
        <ScrollableFormDialog
            open={open}
            onOpenChange={onOpenChange}
            title={isEditing ? "Edit Course" : "Create Course"}
            description={
                isEditing
                    ? "Update the course details below."
                    : "Add a new course under a programme."
            }
            onSubmit={submit}
            processing={processing}
            submitLabel={isEditing ? "Update Course" : "Create Course"}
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
                    onValueChange={(value) =>
                        updateField("programme_id", value)
                    }
                    disabled={processing}
                >
                    <SelectTrigger>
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

            {/* Name */}
            <div className="space-y-1.5">
                <Label htmlFor="name">
                    Course Name
                    <span className="ml-1 text-destructive">*</span>
                </Label>

                <Input
                    id="name"
                    value={data.name}
                    onChange={(e) => updateField("name", e.target.value)}
                    placeholder="e.g. Software Engineering"
                    disabled={processing}
                    required
                    maxLength={255}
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
                    placeholder="e.g. SEC"
                    disabled={processing}
                    required
                    maxLength={50}
                />

                {formErrors.code && (
                    <p className="text-xs text-destructive">
                        {formErrors.code}
                    </p>
                )}
            </div>

            {/* Description */}
            <div className="space-y-1.5">
                <Label htmlFor="description">Description</Label>

                <Textarea
                    id="description"
                    value={data.description}
                    onChange={(e) => updateField("description", e.target.value)}
                    placeholder="Brief description of the course..."
                    disabled={processing}
                    rows={3}
                    maxLength={2000}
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
