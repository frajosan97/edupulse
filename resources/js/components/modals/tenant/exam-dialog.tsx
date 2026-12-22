import { useForm } from "@inertiajs/react";
import { useCallback, useEffect } from "react";
import type { FormEvent } from "react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { ScrollableFormDialog } from "@/components/ui/scrollable-form-dialog";

import exams from "@/routes/exams";
import type { Exam, ExamStatus, ExamType } from "@/types/exam";

interface Props {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    exam: Exam | null;
    academicYears: { id: number; name: string; code: string | null }[];
    academicPeriods: { id: number; name: string }[];
    onSuccess?: () => void;
}

interface FormData {
    academic_year_id: string;
    academic_period_id: string;
    name: string;
    exam_type: ExamType;
    weight_percentage: string;
    paper_number: string;
    start_date: string;
    end_date: string;
    duration_minutes: string;
    status: ExamStatus;
    instructions: string;
}

const EMPTY_FORM: FormData = {
    academic_year_id: "",
    academic_period_id: "",
    name: "",
    exam_type: "end_term",
    weight_percentage: "",
    paper_number: "",
    start_date: "",
    end_date: "",
    duration_minutes: "",
    status: "draft",
    instructions: "",
};

const EXAM_TYPES: { value: ExamType; label: string }[] = [
    { value: "opening", label: "Opening" },
    { value: "mid_term", label: "Mid Term" },
    { value: "end_term", label: "End Term" },
    { value: "cat", label: "CAT" },
    { value: "mock", label: "Mock" },
    { value: "national", label: "National" },
    { value: "final", label: "Final" },
    { value: "supplementary", label: "Supplementary" },
    { value: "special", label: "Special" },
    { value: "continuous", label: "Continuous" },
];

const STATUSES: { value: ExamStatus; label: string }[] = [
    { value: "draft", label: "Draft" },
    { value: "scheduled", label: "Scheduled" },
    { value: "ongoing", label: "Ongoing" },
    { value: "completed", label: "Completed" },
    { value: "marked", label: "Marked" },
    { value: "moderated", label: "Moderated" },
    { value: "published", label: "Published" },
    { value: "cancelled", label: "Cancelled" },
];

function toDateInput(value: string | null | undefined): string {
    if (!value) return "";

    const date = value.slice(0, 10);

    return /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : "";
}

function getInitialData(exam: Exam | null): FormData {
    if (!exam) {
        return { ...EMPTY_FORM };
    }

    return {
        academic_year_id: exam.academic_year_id
            ? String(exam.academic_year_id)
            : "",
        academic_period_id: exam.academic_period_id
            ? String(exam.academic_period_id)
            : "",
        name: exam.name ?? "",
        exam_type: exam.exam_type ?? "end_term",
        weight_percentage: exam.weight_percentage?.toString() ?? "",
        paper_number: exam.paper_number ?? "",
        start_date: toDateInput(exam.start_date),
        end_date: toDateInput(exam.end_date),
        duration_minutes: exam.duration_minutes?.toString() ?? "",
        status: exam.status ?? "draft",
        instructions: exam.instructions ?? "",
    };
}

export default function ExamDialog({
    open,
    onOpenChange,
    exam,
    academicYears,
    academicPeriods,
    onSuccess,
}: Props) {
    const { data, setData, post, put, processing, errors, reset, clearErrors } =
        useForm<FormData>({ ...EMPTY_FORM });

    const isEditing = exam !== null;

    useEffect(() => {
        if (!open) {
            reset();
            clearErrors();
            return;
        }

        clearErrors();
        setData(getInitialData(exam));

        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, exam?.id]);

    const updateField = useCallback(
        <K extends keyof FormData>(field: K, value: FormData[K]) => {
            setData((currentData) => ({ ...currentData, [field]: value }));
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

        if (exam) {
            put(exams.update.url(exam.id), options);
            return;
        }

        post(exams.store.url(), options);
    };

    const formErrors = errors as Partial<Record<keyof FormData, string>>;

    return (
        <ScrollableFormDialog
            open={open}
            onOpenChange={onOpenChange}
            title={isEditing ? "Edit Exam" : "Create Exam"}
            description={
                isEditing ? "Update the exam details." : "Create a new exam."
            }
            onSubmit={submit}
            processing={processing}
            submitLabel={isEditing ? "Update Exam" : "Create Exam"}
            processingLabel={isEditing ? "Updating..." : "Creating..."}
            maxWidthClass="sm:max-w-lg"
        >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                    <Label htmlFor="academic_year_id">
                        Academic Year
                        <span className="ml-1 text-destructive">*</span>
                    </Label>

                    <Select
                        value={data.academic_year_id}
                        onValueChange={(value) =>
                            updateField("academic_year_id", value)
                        }
                        disabled={processing}
                    >
                        <SelectTrigger id="academic_year_id">
                            <SelectValue placeholder="Select year" />
                        </SelectTrigger>

                        <SelectContent>
                            {academicYears.map((year) => (
                                <SelectItem
                                    key={year.id}
                                    value={String(year.id)}
                                >
                                    {year.name}
                                    {year.code ? ` (${year.code})` : ""}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>

                    {formErrors.academic_year_id && (
                        <p className="text-xs text-destructive">
                            {formErrors.academic_year_id}
                        </p>
                    )}
                </div>

                <div className="space-y-1.5">
                    <Label htmlFor="academic_period_id">Academic Period</Label>

                    <Select
                        value={data.academic_period_id}
                        onValueChange={(value) =>
                            updateField("academic_period_id", value)
                        }
                        disabled={processing}
                    >
                        <SelectTrigger id="academic_period_id">
                            <SelectValue placeholder="Optional" />
                        </SelectTrigger>

                        <SelectContent>
                            {academicPeriods.map((period) => (
                                <SelectItem
                                    key={period.id}
                                    value={String(period.id)}
                                >
                                    {period.name}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
            </div>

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
                    placeholder="e.g. End Term 1 Examination"
                    disabled={processing}
                    required
                    maxLength={180}
                />

                {formErrors.name && (
                    <p className="text-xs text-destructive">
                        {formErrors.name}
                    </p>
                )}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                    <Label htmlFor="exam_type">
                        Type
                        <span className="ml-1 text-destructive">*</span>
                    </Label>

                    <Select
                        value={data.exam_type}
                        onValueChange={(value) =>
                            updateField("exam_type", value as ExamType)
                        }
                        disabled={processing}
                    >
                        <SelectTrigger id="exam_type">
                            <SelectValue />
                        </SelectTrigger>

                        <SelectContent>
                            {EXAM_TYPES.map((type) => (
                                <SelectItem key={type.value} value={type.value}>
                                    {type.label}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>

                <div className="space-y-1.5">
                    <Label htmlFor="status">
                        Status
                        <span className="ml-1 text-destructive">*</span>
                    </Label>

                    <Select
                        value={data.status}
                        onValueChange={(value) =>
                            updateField("status", value as ExamStatus)
                        }
                        disabled={processing}
                    >
                        <SelectTrigger id="status">
                            <SelectValue />
                        </SelectTrigger>

                        <SelectContent>
                            {STATUSES.map((status) => (
                                <SelectItem
                                    key={status.value}
                                    value={status.value}
                                >
                                    {status.label}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                    <Label htmlFor="start_date">Start Date</Label>

                    <Input
                        id="start_date"
                        type="date"
                        value={data.start_date}
                        onChange={(event) =>
                            updateField("start_date", event.target.value)
                        }
                        disabled={processing}
                    />

                    {formErrors.start_date && (
                        <p className="text-xs text-destructive">
                            {formErrors.start_date}
                        </p>
                    )}
                </div>

                <div className="space-y-1.5">
                    <Label htmlFor="end_date">End Date</Label>

                    <Input
                        id="end_date"
                        type="date"
                        value={data.end_date}
                        onChange={(event) =>
                            updateField("end_date", event.target.value)
                        }
                        min={data.start_date || undefined}
                        disabled={processing}
                    />

                    {formErrors.end_date && (
                        <p className="text-xs text-destructive">
                            {formErrors.end_date}
                        </p>
                    )}
                </div>
            </div>

            <div className="space-y-1.5">
                <Label htmlFor="instructions">Instructions</Label>

                <Textarea
                    id="instructions"
                    value={data.instructions}
                    onChange={(event) =>
                        updateField("instructions", event.target.value)
                    }
                    disabled={processing}
                    maxLength={2000}
                    rows={3}
                    placeholder="Enter examination instructions..."
                />

                {formErrors.instructions && (
                    <p className="text-xs text-destructive">
                        {formErrors.instructions}
                    </p>
                )}
            </div>
        </ScrollableFormDialog>
    );
}
