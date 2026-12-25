// resources/js/components/modals/tenant/finance/student-credit-dialog.tsx
import { useForm } from "@inertiajs/react";
import { useCallback, useEffect } from "react";
import type { FormEvent } from "react";
import { Save } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ScrollableFormDialog } from "@/components/ui/scrollable-form-dialog";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";

import studentCredits from "@/routes/student-credits";
import type { StudentCredit, StudentCreditFormOptions } from "@/types/finance";

interface Props {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    credit: StudentCredit | null;
    options?: StudentCreditFormOptions;
    onSuccess?: () => void;
}

interface FormData {
    student_id: string;
    amount: string;
    currency: string;
    source_type: string;
    notes: string;
}

const EMPTY_FORM: FormData = {
    student_id: "",
    amount: "",
    currency: "KES",
    source_type: "manual",
    notes: "",
};

export default function StudentCreditDialog({
    open,
    onOpenChange,
    credit,
    options,
    onSuccess,
}: Props) {
    const isEdit = credit !== null;
    const { data, setData, post, put, processing, errors, reset, clearErrors } =
        useForm<FormData>(EMPTY_FORM);

    const students = options?.students ?? [];
    const currencies = options?.currencies ?? [];
    const sourceTypes = options?.source_types ?? [];

    useEffect(() => {
        if (!open) {
            reset();
            clearErrors();
            return;
        }
        clearErrors();
        if (credit) {
            setData({
                student_id: String(credit.student?.id ?? ""),
                amount: String(credit.amount ?? 0),
                currency: credit.currency ?? "KES",
                source_type: credit.source_type ?? "manual",
                notes: credit.notes ?? "",
            });
        } else {
            setData(EMPTY_FORM);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, credit?.id]);

    const updateField = useCallback(
        <K extends keyof FormData>(field: K, value: FormData[K]) => {
            setData((prev) => ({ ...prev, [field]: value }));
            clearErrors(field as never);
        },
        [setData, clearErrors],
    );

    const submit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (processing) return;

        const opts = {
            preserveScroll: true,
            onSuccess: () => {
                reset();
                clearErrors();
                onSuccess?.();
            },
        };

        if (credit) {
            put(studentCredits.update.url(credit.id), opts);
        } else {
            post(studentCredits.store.url(), opts);
        }
    };

    const errs = errors as Record<string, string | undefined>;

    return (
        <ScrollableFormDialog
            open={open}
            onOpenChange={onOpenChange}
            title={isEdit ? "Edit Credit" : "Add Credit"}
            description={
                isEdit
                    ? "Update the credit details."
                    : "Create a manual credit (goodwill, correction, advance)."
            }
            onSubmit={submit}
            processing={processing}
            submitLabel={isEdit ? "Update Credit" : "Create Credit"}
            processingLabel="Saving…"
            maxWidthClass="sm:max-w-lg"
        >
            <div className="space-y-4">
                <div className="space-y-1.5">
                    <Label>
                        Student <span className="ml-1 text-destructive">*</span>
                    </Label>
                    <Select
                        value={data.student_id}
                        onValueChange={(v) => updateField("student_id", v)}
                        disabled={processing || isEdit}
                    >
                        <SelectTrigger aria-invalid={Boolean(errs.student_id)}>
                            <SelectValue placeholder="Select student" />
                        </SelectTrigger>
                        <SelectContent>
                            {students.map((s) => (
                                <SelectItem
                                    key={s.value}
                                    value={String(s.value)}
                                >
                                    {s.label}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                    {errs.student_id && (
                        <p className="text-xs text-destructive">
                            {errs.student_id}
                        </p>
                    )}
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="space-y-1.5">
                        <Label>
                            Amount{" "}
                            <span className="ml-1 text-destructive">*</span>
                        </Label>
                        <Input
                            type="number"
                            step="0.01"
                            min="0.01"
                            value={data.amount}
                            onChange={(e) =>
                                updateField("amount", e.target.value)
                            }
                            disabled={processing}
                            aria-invalid={Boolean(errs.amount)}
                        />
                        {errs.amount && (
                            <p className="text-xs text-destructive">
                                {errs.amount}
                            </p>
                        )}
                    </div>

                    <div className="space-y-1.5">
                        <Label>Currency</Label>
                        <Select
                            value={data.currency}
                            onValueChange={(v) => updateField("currency", v)}
                            disabled={processing}
                        >
                            <SelectTrigger>
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                {currencies.map((c) => (
                                    <SelectItem
                                        key={String(c.value)}
                                        value={String(c.value)}
                                    >
                                        {c.label}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                </div>

                <div className="space-y-1.5">
                    <Label>Source</Label>
                    <Select
                        value={data.source_type}
                        onValueChange={(v) => updateField("source_type", v)}
                        disabled={processing || isEdit}
                    >
                        <SelectTrigger>
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            {sourceTypes.map((s) => (
                                <SelectItem
                                    key={String(s.value)}
                                    value={String(s.value)}
                                >
                                    {s.label}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>

                <div className="space-y-1.5">
                    <Label htmlFor="notes">Notes</Label>
                    <Textarea
                        id="notes"
                        value={data.notes}
                        onChange={(e) => updateField("notes", e.target.value)}
                        rows={3}
                        maxLength={1000}
                        placeholder="Why is this credit being created?"
                        disabled={processing}
                    />
                </div>
            </div>
        </ScrollableFormDialog>
    );
}
