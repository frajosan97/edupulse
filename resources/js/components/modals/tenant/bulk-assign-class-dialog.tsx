import { useForm } from "@inertiajs/react";
import { useCallback, useEffect, useMemo } from "react";
import type { FormEvent } from "react";

import { Label } from "@/components/ui/label";
import { ScrollableFormDialog } from "@/components/ui/scrollable-form-dialog";

import type { Student } from "@/types/student";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

interface AcademicYearOption {
    id: number;
    name: string;
}

interface ClassStreamOption {
    id: number;
    name: string;
    capacity?: number | null;
    available_slots?: number | null;
    is_full?: boolean;
}

interface ClassOption {
    id: number;
    name: string;
    class_streams?: ClassStreamOption[];
}

interface BulkAssignOptions {
    academicYears: AcademicYearOption[];
    classes: ClassOption[];
}

interface Props {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    studentIds: Array<string | number>;
    options?: BulkAssignOptions | null;
    onSuccess?: () => void;
}

interface FormData {
    student_ids: number[];
    academic_year_id: string;
    class_id: string;
    class_stream_id: string;
}

type FormErrors = Partial<Record<keyof FormData, string>>;

/* -------------------------------------------------------------------------- */
/* Constants                                                                  */
/* -------------------------------------------------------------------------- */

const EMPTY_FORM: FormData = {
    student_ids: [],
    academic_year_id: "",
    class_id: "",
    class_stream_id: "",
};

const inputClass =
    "flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50";

/* -------------------------------------------------------------------------- */
/* Component                                                                  */
/* -------------------------------------------------------------------------- */

export default function BulkAssignClassDialog({
    open,
    onOpenChange,
    studentIds,
    options,
    onSuccess,
}: Props) {
    const { data, setData, post, processing, errors, reset, clearErrors } =
        useForm<FormData>({ ...EMPTY_FORM });

    const academicYears = options?.academicYears ?? [];
    const classes = options?.classes ?? [];

    const hasAcademicYears = academicYears.length > 0;
    const hasClasses = classes.length > 0;

    const selectedClass = useMemo(
        () => classes.find((item) => String(item.id) === data.class_id),
        [classes, data.class_id],
    );

    const availableStreams = selectedClass?.class_streams ?? [];

    const selectedStream = useMemo(
        () =>
            availableStreams.find(
                (stream) => String(stream.id) === data.class_stream_id,
            ),
        [availableStreams, data.class_stream_id],
    );

    const formErrors = errors as FormErrors;

    /* ---------------------------------------------------------------------- */
    /* Initialize Form                                                        */
    /* ---------------------------------------------------------------------- */

    useEffect(() => {
        if (!open) return;

        clearErrors();

        setData({
            ...EMPTY_FORM,
            student_ids: studentIds.map(Number),
            academic_year_id: academicYears[0]
                ? String(academicYears[0].id)
                : "",
        });

        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, studentIds.join(","), academicYears]);

    /* ---------------------------------------------------------------------- */
    /* Form Helpers                                                           */
    /* ---------------------------------------------------------------------- */

    const updateField = useCallback(
        (field: keyof FormData, value: string) => {
            setData(field, value);
            clearErrors(field);
        },
        [setData, clearErrors],
    );

    const closeDialog = useCallback(
        (nextOpen: boolean) => {
            if (processing) return;

            onOpenChange(nextOpen);

            if (!nextOpen) {
                reset();
                clearErrors();
            }
        },
        [processing, onOpenChange, reset, clearErrors],
    );

    /* ---------------------------------------------------------------------- */
    /* Submit                                                                 */
    /* ---------------------------------------------------------------------- */

    const submit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        if (processing || studentIds.length === 0) return;

        if (!data.academic_year_id || !data.class_id) return;

        if (selectedStream?.is_full) return;

        post("/students/bulk-assign-class", {
            preserveScroll: true,

            onSuccess: () => {
                reset();
                clearErrors();
                onOpenChange(false);
                onSuccess?.();
            },
        });
    };

    /* ---------------------------------------------------------------------- */
    /* Render                                                                 */
    /* ---------------------------------------------------------------------- */

    return (
        <ScrollableFormDialog
            open={open}
            onOpenChange={closeDialog}
            title="Assign Students to a Class"
            description={`Assign ${studentIds.length} selected active student${
                studentIds.length === 1 ? "" : "s"
            } to an academic year and class.`}
            onSubmit={submit}
            processing={processing}
            disabled={
                !hasAcademicYears ||
                !hasClasses ||
                studentIds.length === 0 ||
                !data.academic_year_id ||
                !data.class_id ||
                Boolean(selectedStream?.is_full)
            }
            submitLabel="Assign Students"
            processingLabel="Assigning..."
            maxWidthClass="sm:max-w-lg"
        >
            {/* Selected Students */}
            <div className="rounded-lg border bg-muted/30 p-3">
                <p className="text-sm font-medium">
                    {studentIds.length} selected student
                    {studentIds.length === 1 ? "" : "s"}
                </p>

                <p className="mt-1 text-xs text-muted-foreground">
                    Only active students can be assigned to a class.
                </p>
            </div>

            {/* Academic Year */}
            <div className="space-y-1.5">
                <Label htmlFor="bulk-academic-year">
                    Academic Year
                    <span className="ml-1 text-destructive">*</span>
                </Label>

                <select
                    id="bulk-academic-year"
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
                        <option key={year.id} value={String(year.id)}>
                            {year.name}
                        </option>
                    ))}
                </select>

                {!hasAcademicYears && (
                    <p className="text-xs text-muted-foreground">
                        Create an academic year first before assigning students.
                    </p>
                )}

                {formErrors.academic_year_id && (
                    <p className="text-xs text-destructive">
                        {formErrors.academic_year_id}
                    </p>
                )}
            </div>

            {/* Class */}
            <div className="space-y-1.5">
                <Label htmlFor="bulk-class">
                    Class
                    <span className="ml-1 text-destructive">*</span>
                </Label>

                <select
                    id="bulk-class"
                    value={data.class_id}
                    onChange={(event) => {
                        updateField("class_id", event.target.value);
                        setData("class_stream_id", "");
                        clearErrors("class_stream_id");
                    }}
                    disabled={processing || !hasClasses}
                    required
                    aria-invalid={Boolean(formErrors.class_id)}
                    className={inputClass}
                >
                    <option value="" disabled>
                        Select class
                    </option>

                    {classes.map((item) => (
                        <option key={item.id} value={String(item.id)}>
                            {item.name}
                        </option>
                    ))}
                </select>

                {!hasClasses && (
                    <p className="text-xs text-muted-foreground">
                        No classes are currently available.
                    </p>
                )}

                {formErrors.class_id && (
                    <p className="text-xs text-destructive">
                        {formErrors.class_id}
                    </p>
                )}
            </div>

            {/* Class Stream */}
            {data.class_id && availableStreams.length > 0 && (
                <div className="space-y-1.5">
                    <Label htmlFor="bulk-class-stream">
                        Class Stream
                        <span className="ml-1 text-muted-foreground">
                            (Optional)
                        </span>
                    </Label>

                    <select
                        id="bulk-class-stream"
                        value={data.class_stream_id || "none"}
                        onChange={(event) =>
                            updateField(
                                "class_stream_id",
                                event.target.value === "none"
                                    ? ""
                                    : event.target.value,
                            )
                        }
                        disabled={processing}
                        aria-invalid={Boolean(formErrors.class_stream_id)}
                        className={inputClass}
                    >
                        <option value="none">No stream</option>

                        {availableStreams.map((stream) => (
                            <option
                                key={stream.id}
                                value={String(stream.id)}
                                disabled={stream.is_full}
                            >
                                {stream.name}
                                {stream.capacity != null
                                    ? ` (${stream.available_slots ?? 0} slots available)`
                                    : ""}
                                {stream.is_full ? " — Full" : ""}
                            </option>
                        ))}
                    </select>

                    {selectedStream && (
                        <p className="text-xs text-muted-foreground">
                            {selectedStream.is_full
                                ? "This stream has reached its capacity."
                                : selectedStream.capacity == null
                                  ? "No stream capacity limit is configured."
                                  : `${selectedStream.available_slots ?? 0} available slots out of ${selectedStream.capacity}.`}
                        </p>
                    )}

                    {formErrors.class_stream_id && (
                        <p className="text-xs text-destructive">
                            {formErrors.class_stream_id}
                        </p>
                    )}
                </div>
            )}

            {/* Information */}
            <div className="rounded-lg border bg-muted/30 p-3 text-sm text-muted-foreground">
                Students who already have an active enrolment for the selected
                academic year will be checked by the server. Existing enrolments
                will not be duplicated.
            </div>

            {/* General Validation Error */}
            {formErrors.student_ids && (
                <p className="text-sm text-destructive">
                    {formErrors.student_ids}
                </p>
            )}
        </ScrollableFormDialog>
    );
}
