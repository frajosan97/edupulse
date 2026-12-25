// resources/js/components/modals/tenant/finance/journal-entry-dialog.tsx
import { useForm } from "@inertiajs/react";
import { useCallback, useEffect, useMemo } from "react";
import type { FormEvent } from "react";
import { Plus, Trash2 } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { ScrollableFormDialog } from "@/components/ui/scrollable-form-dialog";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";

import journalEntries from "@/routes/journal-entries";
import type { JournalEntry, Option } from "@/types/finance";

interface Props {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    entry: JournalEntry | null;
    chartAccounts?: Option[];
    sourceTypes?: Option[];
    onSuccess?: () => void;
}

interface LineFormData {
    chart_account_id: string;
    description: string;
    debit: string;
    credit: string;
}

interface FormData {
    entry_date: string;
    description: string;
    source_type: string;
    remarks: string;
    lines: LineFormData[];
}

type FormErrors = Partial<Record<keyof FormData | "lines", string>>;

const EMPTY_LINE: LineFormData = {
    chart_account_id: "",
    description: "",
    debit: "",
    credit: "",
};

function todayIso(): string {
    return new Date().toISOString().slice(0, 10);
}

const EMPTY_FORM: FormData = {
    entry_date: todayIso(),
    description: "",
    source_type: "manual",
    remarks: "",
    lines: [{ ...EMPTY_LINE }, { ...EMPTY_LINE }],
};

function getInitialData(entry: JournalEntry | null): FormData {
    if (!entry)
        return { ...EMPTY_FORM, lines: [{ ...EMPTY_LINE }, { ...EMPTY_LINE }] };

    return {
        entry_date: entry.entry_date?.slice(0, 10) ?? todayIso(),
        description: entry.description ?? "",
        source_type: entry.source_type ?? "manual",
        remarks: "",
        lines:
            entry.lines && entry.lines.length >= 2
                ? entry.lines.map((l) => ({
                      chart_account_id: String(l.chart_account?.id ?? ""),
                      description: l.description ?? "",
                      debit:
                          l.debit && Number(l.debit) > 0 ? String(l.debit) : "",
                      credit:
                          l.credit && Number(l.credit) > 0
                              ? String(l.credit)
                              : "",
                  }))
                : [{ ...EMPTY_LINE }, { ...EMPTY_LINE }],
    };
}

export default function JournalEntryDialog({
    open,
    onOpenChange,
    entry,
    chartAccounts = [],
    sourceTypes = [],
    onSuccess,
}: Props) {
    const {
        data,
        setData,
        post,
        put,
        transform,
        processing,
        errors,
        reset,
        clearErrors,
    } = useForm<FormData>({ ...EMPTY_FORM });

    const isEditing = entry !== null;

    useEffect(() => {
        if (!open) {
            reset();
            clearErrors();
            return;
        }
        clearErrors();
        setData(getInitialData(entry));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, entry?.id]);

    const updateField = useCallback(
        <K extends keyof FormData>(field: K, value: FormData[K]) => {
            setData((prev) => ({ ...prev, [field]: value }));
            clearErrors(field as never);
        },
        [setData, clearErrors],
    );

    const updateLine = useCallback(
        (index: number, patch: Partial<LineFormData>) => {
            setData((prev) => ({
                ...prev,
                lines: prev.lines.map((line, i) =>
                    i === index ? { ...line, ...patch } : line,
                ),
            }));
        },
        [setData],
    );

    const addLine = useCallback(() => {
        setData((prev) => ({
            ...prev,
            lines: [...prev.lines, { ...EMPTY_LINE }],
        }));
    }, [setData]);

    const removeLine = useCallback(
        (index: number) => {
            setData((prev) => {
                if (prev.lines.length <= 2) return prev;
                return {
                    ...prev,
                    lines: prev.lines.filter((_, i) => i !== index),
                };
            });
        },
        [setData],
    );

    const totals = useMemo(() => {
        let debit = 0;
        let credit = 0;
        for (const line of data.lines) {
            debit += Number(line.debit) || 0;
            credit += Number(line.credit) || 0;
        }
        return {
            debit,
            credit,
            balanced: Math.abs(debit - credit) < 0.01 && debit > 0,
        };
    }, [data.lines]);

    const submit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (processing) return;

        transform(
            (current): Record<string, unknown> => ({
                entry_date: current.entry_date,
                description: current.description.trim(),
                source_type: current.source_type || "manual",
                remarks: current.remarks.trim() || null,
                lines: current.lines.map((line, idx) => ({
                    chart_account_id: line.chart_account_id,
                    description: line.description.trim() || null,
                    debit: Number(line.debit) || 0,
                    credit: Number(line.credit) || 0,
                    line_order: idx,
                })),
            }),
        );

        const options = {
            preserveScroll: true,
            onSuccess: () => {
                reset();
                clearErrors();
                transform((d) => d);
                onSuccess?.();
            },
        };

        if (entry) {
            put(journalEntries.update.url(entry.id), options);
            return;
        }

        post(journalEntries.store.url(), options);
    };

    const formErrors = errors as FormErrors;
    const lineErrors = errors as Record<string, string | undefined>;

    return (
        <ScrollableFormDialog
            open={open}
            onOpenChange={onOpenChange}
            title={isEditing ? "Edit Journal Entry" : "Create Journal Entry"}
            description={
                isEditing
                    ? "Update the draft journal entry below."
                    : "Enter the entry details and at least two lines."
            }
            onSubmit={submit}
            processing={processing}
            submitLabel={isEditing ? "Update Entry" : "Create Entry"}
            processingLabel={isEditing ? "Updating..." : "Creating..."}
            maxWidthClass="sm:max-w-3xl"
        >
            {/* Entry date */}
            <div className="space-y-1.5">
                <Label htmlFor="entry_date">
                    Entry Date
                    <span className="ml-1 text-destructive">*</span>
                </Label>
                <Input
                    id="entry_date"
                    type="date"
                    value={data.entry_date}
                    onChange={(e) => updateField("entry_date", e.target.value)}
                    disabled={processing}
                    required
                    aria-invalid={Boolean(formErrors.entry_date)}
                />
                {formErrors.entry_date && (
                    <p className="text-xs text-destructive">
                        {formErrors.entry_date}
                    </p>
                )}
            </div>

            {/* Description */}
            <div className="space-y-1.5">
                <Label htmlFor="description">
                    Description
                    <span className="ml-1 text-destructive">*</span>
                </Label>
                <Input
                    id="description"
                    value={data.description}
                    onChange={(e) => updateField("description", e.target.value)}
                    placeholder="e.g. Monthly rent payment"
                    disabled={processing}
                    required
                    maxLength={500}
                    aria-invalid={Boolean(formErrors.description)}
                />
                {formErrors.description && (
                    <p className="text-xs text-destructive">
                        {formErrors.description}
                    </p>
                )}
            </div>

            {/* Source type */}
            <div className="space-y-1.5">
                <Label>Source</Label>
                <Select
                    value={data.source_type}
                    onValueChange={(v) => updateField("source_type", v)}
                    disabled={processing}
                >
                    <SelectTrigger>
                        <SelectValue placeholder="Select source" />
                    </SelectTrigger>
                    <SelectContent>
                        {sourceTypes.map((t) => (
                            <SelectItem key={t.value} value={String(t.value)}>
                                {t.label}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>

            {/* Lines */}
            <div className="space-y-3 rounded-lg border p-3">
                <div className="flex items-center justify-between">
                    <Label>
                        Lines
                        <span className="ml-1 text-destructive">*</span>
                    </Label>
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={addLine}
                        disabled={processing}
                    >
                        <Plus className="mr-1 h-3 w-3" />
                        Add line
                    </Button>
                </div>

                {formErrors.lines && (
                    <p className="text-xs text-destructive">
                        {formErrors.lines}
                    </p>
                )}

                <div className="space-y-2">
                    {data.lines.map((line, index) => {
                        const accErr =
                            lineErrors[`lines.${index}.chart_account_id`];
                        const debitErr = lineErrors[`lines.${index}.debit`];
                        const creditErr = lineErrors[`lines.${index}.credit`];

                        return (
                            <div
                                key={index}
                                className="grid grid-cols-12 gap-2 rounded-md border bg-muted/30 p-2"
                            >
                                <div className="col-span-12 sm:col-span-5">
                                    <Select
                                        value={line.chart_account_id}
                                        onValueChange={(v) =>
                                            updateLine(index, {
                                                chart_account_id: v,
                                            })
                                        }
                                        disabled={processing}
                                    >
                                        <SelectTrigger
                                            aria-invalid={Boolean(accErr)}
                                        >
                                            <SelectValue placeholder="Account" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {chartAccounts.map((a) => (
                                                <SelectItem
                                                    key={a.value}
                                                    value={String(a.value)}
                                                >
                                                    {a.label}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>

                                <div className="col-span-12 sm:col-span-2">
                                    <Input
                                        type="number"
                                        step="0.01"
                                        min="0"
                                        value={line.debit}
                                        onChange={(e) =>
                                            updateLine(index, {
                                                debit: e.target.value,
                                                credit: "",
                                            })
                                        }
                                        placeholder="Debit"
                                        disabled={processing}
                                        aria-invalid={Boolean(debitErr)}
                                    />
                                </div>

                                <div className="col-span-12 sm:col-span-2">
                                    <Input
                                        type="number"
                                        step="0.01"
                                        min="0"
                                        value={line.credit}
                                        onChange={(e) =>
                                            updateLine(index, {
                                                credit: e.target.value,
                                                debit: "",
                                            })
                                        }
                                        placeholder="Credit"
                                        disabled={processing}
                                        aria-invalid={Boolean(creditErr)}
                                    />
                                </div>

                                <div className="col-span-10 sm:col-span-2">
                                    <Input
                                        value={line.description}
                                        onChange={(e) =>
                                            updateLine(index, {
                                                description: e.target.value,
                                            })
                                        }
                                        placeholder="Memo"
                                        disabled={processing}
                                    />
                                </div>

                                <div className="col-span-2 flex items-center justify-end sm:col-span-1">
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon"
                                        onClick={() => removeLine(index)}
                                        disabled={
                                            processing || data.lines.length <= 2
                                        }
                                        aria-label="Remove line"
                                    >
                                        <Trash2 className="h-4 w-4 text-destructive" />
                                    </Button>
                                </div>
                            </div>
                        );
                    })}
                </div>

                {/* Totals / balance indicator */}
                <div className="flex items-center justify-between rounded-md bg-muted/50 px-3 py-2 text-sm">
                    <span className="text-muted-foreground">Totals</span>
                    <div className="flex items-center gap-4">
                        <span className="tabular-nums">
                            Debit: {totals.debit.toFixed(2)}
                        </span>
                        <span className="tabular-nums">
                            Credit: {totals.credit.toFixed(2)}
                        </span>
                        <span
                            className={
                                totals.balanced
                                    ? "font-medium text-emerald-600"
                                    : "font-medium text-destructive"
                            }
                        >
                            {totals.balanced ? "Balanced" : "Unbalanced"}
                        </span>
                    </div>
                </div>
            </div>

            {/* Remarks */}
            <div className="space-y-1.5">
                <Label htmlFor="remarks">Remarks</Label>
                <Textarea
                    id="remarks"
                    value={data.remarks}
                    onChange={(e) => updateField("remarks", e.target.value)}
                    placeholder="Optional internal notes"
                    disabled={processing}
                    rows={2}
                    maxLength={1000}
                    aria-invalid={Boolean(formErrors.remarks)}
                />
                {formErrors.remarks && (
                    <p className="text-xs text-destructive">
                        {formErrors.remarks}
                    </p>
                )}
            </div>
        </ScrollableFormDialog>
    );
}
