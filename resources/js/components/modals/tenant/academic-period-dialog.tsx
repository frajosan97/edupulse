import { useForm } from "@inertiajs/react";
import { useCallback, useEffect } from "react";
import type { FormEvent } from "react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollableFormDialog } from "@/components/ui/scrollable-form-dialog";

import academicPeriods from "@/routes/academic-periods";
import type { AcademicPeriod } from "@/types/academic-period";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

interface AcademicYearOption {
    id: number;
    name: string;
    code: string;
}

interface Props {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    academicPeriod: AcademicPeriod | null;
    academicYears?: AcademicYearOption[];
    onSuccess?: () => void;
}

interface FormData {
    academic_year_id: string;
    name: string;
    period_type: string;
    sequence: string;
    start_date: string;
    end_date: string;
}

type FormErrors = Partial<Record<keyof FormData, string>>;

/* -------------------------------------------------------------------------- */
/* Constants                                                                  */
/* -------------------------------------------------------------------------- */

const EMPTY_FORM: FormData = {
    academic_year_id: "",
    name: "",
    period_type: "term",
    sequence: "1",
    start_date: "",
    end_date: "",
};

const PERIOD_TYPES = [
    { value: "term", label: "Term" },
    { value: "semester", label: "Semester" },
    { value: "trimester", label: "Trimester" },
    { value: "quarter", label: "Quarter" },
];

const inputClass =
    "flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50";

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function toDateInput(value: string | null | undefined): string {
    if (!value) return "";

    const date = value.slice(0, 10);

    return /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : "";
}

function getInitialData(
    academicPeriod: AcademicPeriod | null,
    academicYears: AcademicYearOption[] = [],
): FormData {
    if (!academicPeriod) {
        return {
            ...EMPTY_FORM,
            academic_year_id: academicYears[0]
                ? String(academicYears[0].id)
                : "",
        };
    }

    return {
        academic_year_id: String(academicPeriod.academic_year_id),
        name: academicPeriod.name ?? "",
        period_type: academicPeriod.period_type ?? "term",
        sequence: String(academicPeriod.sequence ?? 1),
        start_date: toDateInput(academicPeriod.start_date),
        end_date: toDateInput(academicPeriod.end_date),
    };
}

/* -------------------------------------------------------------------------- */
/* Component                                                                  */
/* -------------------------------------------------------------------------- */

export default function AcademicPeriodDialog({
    open,
    onOpenChange,
    academicPeriod,
    academicYears = [],
    onSuccess,
}: Props) {
    const { data, setData, post, put, processing, errors, reset, clearErrors } =
        useForm<FormData>({ ...EMPTY_FORM });

    const isEditing = academicPeriod !== null;
    const hasAcademicYears = academicYears.length > 0;

    useEffect(() => {
        if (!open) {
            reset();
            clearErrors();
            return;
        }

        clearErrors();
        setData(getInitialData(academicPeriod, academicYears));

        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, academicPeriod?.id, academicYears]);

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

        if (academicPeriod) {
            put(academicPeriods.update.url(academicPeriod.id), options);
            return;
        }

        post(academicPeriods.store.url(), options);
    };

    const formErrors = errors as FormErrors;

    return (
        <ScrollableFormDialog
            open={open}
            onOpenChange={onOpenChange}
            title={
                isEditing ? "Edit Academic Period" : "Create Academic Period"
            }
            description={
                isEditing
                    ? "Update the academic period details below."
                    : "Add a term, semester, trimester, or quarter to an academic year."
            }
            onSubmit={submit}
            processing={processing}
            disabled={!hasAcademicYears}
            submitLabel={
                isEditing ? "Update Academic Period" : "Create Academic Period"
            }
            processingLabel={isEditing ? "Updating..." : "Creating..."}
            maxWidthClass="sm:max-w-lg"
        >
            {/* Academic Year */}
            <div className="space-y-1.5">
                <Label htmlFor="academic_year_id">
                    Academic Year
                    <span className="ml-1 text-destructive">*</span>
                </Label>

                <select
                    id="academic_year_id"
                    value={data.academic_year_id}
                    onChange={(event) =>
                        updateField("academic_year_id", event.target.value)
                    }
                    disabled={processing || !hasAcademicYears}
                    required
                    aria-invalid={Boolean(formErrors.academic_year_id)}
                    className={inputClass}
                >
                    <option value="" disabled>
                        Select academic year
                    </option>

                    {academicYears.map((year) => (
                        <option key={year.id} value={year.id}>
                            {year.name} ({year.code})
                        </option>
                    ))}
                </select>

                {!hasAcademicYears && (
                    <p className="text-xs text-muted-foreground">
                        Create an academic year first before adding a period.
                    </p>
                )}

                {formErrors.academic_year_id && (
                    <p className="text-xs text-destructive">
                        {formErrors.academic_year_id}
                    </p>
                )}
            </div>

            {/* Name */}
            <div className="space-y-1.5">
                <Label htmlFor="name">
                    Period Name
                    <span className="ml-1 text-destructive">*</span>
                </Label>

                <Input
                    id="name"
                    value={data.name}
                    onChange={(event) =>
                        updateField("name", event.target.value)
                    }
                    placeholder="e.g. Term 1"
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

            {/* Type and sequence */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                    <Label htmlFor="period_type">
                        Period Type
                        <span className="ml-1 text-destructive">*</span>
                    </Label>

                    <select
                        id="period_type"
                        value={data.period_type}
                        onChange={(event) =>
                            updateField("period_type", event.target.value)
                        }
                        disabled={processing}
                        required
                        aria-invalid={Boolean(formErrors.period_type)}
                        className={inputClass}
                    >
                        {PERIOD_TYPES.map((type) => (
                            <option key={type.value} value={type.value}>
                                {type.label}
                            </option>
                        ))}
                    </select>

                    {formErrors.period_type && (
                        <p className="text-xs text-destructive">
                            {formErrors.period_type}
                        </p>
                    )}
                </div>

                <div className="space-y-1.5">
                    <Label htmlFor="sequence">
                        Sequence
                        <span className="ml-1 text-destructive">*</span>
                    </Label>

                    <Input
                        id="sequence"
                        type="number"
                        min="1"
                        step="1"
                        value={data.sequence}
                        onChange={(event) =>
                            updateField("sequence", event.target.value)
                        }
                        disabled={processing}
                        required
                        aria-invalid={Boolean(formErrors.sequence)}
                    />

                    {formErrors.sequence && (
                        <p className="text-xs text-destructive">
                            {formErrors.sequence}
                        </p>
                    )}
                </div>
            </div>

            {/* Date range */}
            <div className="space-y-3">
                <div>
                    <p className="text-sm font-medium">Period Duration</p>

                    <p className="text-xs text-muted-foreground">
                        Select the beginning and ending dates.
                    </p>
                </div>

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
            </div>
        </ScrollableFormDialog>
    );
}
