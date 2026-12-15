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
    code: string;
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
    code: "",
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
    const d = value.slice(0, 10);
    return /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : "";
}

function getInitialData(e: Exam | null): FormData {
    if (!e) return { ...EMPTY_FORM };
    return {
        academic_year_id: e.academic_year_id ? String(e.academic_year_id) : "",
        academic_period_id: e.academic_period_id
            ? String(e.academic_period_id)
            : "",
        name: e.name ?? "",
        code: e.code ?? "",
        exam_type: e.exam_type ?? "end_term",
        weight_percentage: e.weight_percentage?.toString() ?? "",
        paper_number: e.paper_number ?? "",
        start_date: toDateInput(e.start_date),
        end_date: toDateInput(e.end_date),
        duration_minutes: e.duration_minutes?.toString() ?? "",
        status: e.status ?? "draft",
        instructions: e.instructions ?? "",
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
                        onValueChange={(v) =>
                            updateField("academic_year_id", v)
                        }
                        disabled={processing}
                    >
                        <SelectTrigger id="academic_year_id">
                            <SelectValue placeholder="Select year" />
                        </SelectTrigger>
                        <SelectContent>
                            {academicYears.map((y) => (
                                <SelectItem key={y.id} value={String(y.id)}>
                                    {y.name}
                                    {y.code ? ` (${y.code})` : ""}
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
                        onValueChange={(v) =>
                            updateField("academic_period_id", v)
                        }
                        disabled={processing}
                    >
                        <SelectTrigger id="academic_period_id">
                            <SelectValue placeholder="Optional" />
                        </SelectTrigger>
                        <SelectContent>
                            {academicPeriods.map((p) => (
                                <SelectItem key={p.id} value={String(p.id)}>
                                    {p.name}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                    <Label htmlFor="name">
                        Name<span className="ml-1 text-destructive">*</span>
                    </Label>
                    <Input
                        id="name"
                        value={data.name}
                        onChange={(e) => updateField("name", e.target.value)}
                        placeholder="e.g. End Term 1 Exam"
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

                <div className="space-y-1.5">
                    <Label htmlFor="code">
                        Code<span className="ml-1 text-destructive">*</span>
                    </Label>
                    <Input
                        id="code"
                        value={data.code}
                        onChange={(e) => updateField("code", e.target.value)}
                        placeholder="e.g. ET1-2025"
                        disabled={processing}
                        required
                        maxLength={60}
                    />
                    {formErrors.code && (
                        <p className="text-xs text-destructive">
                            {formErrors.code}
                        </p>
                    )}
                </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                    <Label htmlFor="exam_type">
                        Type<span className="ml-1 text-destructive">*</span>
                    </Label>
                    <Select
                        value={data.exam_type}
                        onValueChange={(v) =>
                            updateField("exam_type", v as ExamType)
                        }
                        disabled={processing}
                    >
                        <SelectTrigger id="exam_type">
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            {EXAM_TYPES.map((t) => (
                                <SelectItem key={t.value} value={t.value}>
                                    {t.label}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>

                <div className="space-y-1.5">
                    <Label htmlFor="status">
                        Status<span className="ml-1 text-destructive">*</span>
                    </Label>
                    <Select
                        value={data.status}
                        onValueChange={(v) =>
                            updateField("status", v as ExamStatus)
                        }
                        disabled={processing}
                    >
                        <SelectTrigger id="status">
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            {STATUSES.map((s) => (
                                <SelectItem key={s.value} value={s.value}>
                                    {s.label}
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
                        onChange={(e) =>
                            updateField("start_date", e.target.value)
                        }
                        disabled={processing}
                    />
                </div>
                <div className="space-y-1.5">
                    <Label htmlFor="end_date">End Date</Label>
                    <Input
                        id="end_date"
                        type="date"
                        value={data.end_date}
                        onChange={(e) =>
                            updateField("end_date", e.target.value)
                        }
                        min={data.start_date || undefined}
                        disabled={processing}
                    />
                </div>
            </div>

            <div className="space-y-1.5">
                <Label htmlFor="instructions">Instructions</Label>
                <Textarea
                    id="instructions"
                    value={data.instructions}
                    onChange={(e) =>
                        updateField("instructions", e.target.value)
                    }
                    disabled={processing}
                    maxLength={2000}
                    rows={3}
                />
            </div>
        </ScrollableFormDialog>
    );
}
