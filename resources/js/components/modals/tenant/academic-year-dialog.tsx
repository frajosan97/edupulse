import { useForm } from "@inertiajs/react";
import { useCallback, useEffect } from "react";
import type { FormEvent } from "react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollableFormDialog } from "@/components/ui/scrollable-form-dialog";

import academicYears from "@/routes/academic-years";
import type { AcademicYear } from "@/types/academic-year";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

interface Props {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    academicYear: AcademicYear | null;
    onSuccess?: () => void;
}

interface FormData {
    name: string;
    code: string;
    start_date: string;
    end_date: string;
}

type FormErrors = Partial<Record<keyof FormData, string>>;

/* -------------------------------------------------------------------------- */
/* Constants                                                                  */
/* -------------------------------------------------------------------------- */

const EMPTY_FORM: FormData = {
    name: "",
    code: "",
    start_date: "",
    end_date: "",
};

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function toDateInput(value: string | null | undefined): string {
    if (!value) return "";

    const date = value.slice(0, 10);

    return /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : "";
}

function getInitialData(academicYear: AcademicYear | null): FormData {
    if (!academicYear) return { ...EMPTY_FORM };

    return {
        name: academicYear.name ?? "",
        code: academicYear.code ?? "",
        start_date: toDateInput(academicYear.start_date),
        end_date: toDateInput(academicYear.end_date),
    };
}

/* -------------------------------------------------------------------------- */
/* Component                                                                  */
/* -------------------------------------------------------------------------- */

export default function AcademicYearDialog({
    open,
    onOpenChange,
    academicYear,
    onSuccess,
}: Props) {
    const { data, setData, post, put, processing, errors, reset, clearErrors } =
        useForm<FormData>({ ...EMPTY_FORM });

    const isEditing = academicYear !== null;

    useEffect(() => {
        if (!open) {
            reset();
            clearErrors();
            return;
        }

        clearErrors();
        setData(getInitialData(academicYear));

        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, academicYear?.id]);

    const updateField = useCallback(
        (field: keyof FormData, value: string) => {
            setData(field, value);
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

        if (academicYear) {
            put(academicYears.update.url(academicYear.id), options);
            return;
        }

        post(academicYears.store.url(), options);
    };

    const formErrors = errors as FormErrors;

    return (
        <ScrollableFormDialog
            open={open}
            onOpenChange={onOpenChange}
            title={isEditing ? "Edit Academic Year" : "Create Academic Year"}
            description={
                isEditing
                    ? "Update the academic year details below."
                    : "Add a new academic year."
            }
            onSubmit={submit}
            processing={processing}
            submitLabel={
                isEditing ? "Update Academic Year" : "Create Academic Year"
            }
            processingLabel={isEditing ? "Updating..." : "Creating..."}
            maxWidthClass="sm:max-w-lg"
        >
            {/* Name */}
            <div className="space-y-1.5">
                <Label htmlFor="name">
                    Name
                    <span className="ml-1 text-destructive">*</span>
                </Label>

                <Input
                    id="name"
                    value={data.name}
                    onChange={(event) =>
                        updateField("name", event.target.value)
                    }
                    placeholder="e.g. 2025/2026"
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
                    onChange={(event) =>
                        updateField("code", event.target.value)
                    }
                    placeholder="e.g. 2025-2026"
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

            {/* Dates */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                    <Label htmlFor="start_date">
                        Start Date
                        <span className="ml-1 text-destructive">*</span>
                    </Label>

                    <Input
                        id="start_date"
                        type="date"
                        value={data.start_date}
                        onChange={(event) =>
                            updateField("start_date", event.target.value)
                        }
                        disabled={processing}
                        required
                        aria-invalid={Boolean(formErrors.start_date)}
                    />

                    {formErrors.start_date && (
                        <p className="text-xs text-destructive">
                            {formErrors.start_date}
                        </p>
                    )}
                </div>

                <div className="space-y-1.5">
                    <Label htmlFor="end_date">
                        End Date
                        <span className="ml-1 text-destructive">*</span>
                    </Label>

                    <Input
                        id="end_date"
                        type="date"
                        value={data.end_date}
                        onChange={(event) =>
                            updateField("end_date", event.target.value)
                        }
                        min={data.start_date || undefined}
                        disabled={processing}
                        required
                        aria-invalid={Boolean(formErrors.end_date)}
                    />

                    {formErrors.end_date && (
                        <p className="text-xs text-destructive">
                            {formErrors.end_date}
                        </p>
                    )}
                </div>
            </div>
        </ScrollableFormDialog>
    );
}
