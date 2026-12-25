// resources/js/components/modals/tenant/finance/expense-dialog.tsx
import { useForm } from "@inertiajs/react";
import { useCallback, useEffect } from "react";
import type { FormEvent } from "react";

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

import expenses from "@/routes/expenses";
import type { Expense, ExpenseFormOptions } from "@/types/finance";

interface Props {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    expense: Expense | null;
    options?: ExpenseFormOptions;
    onSuccess?: () => void;
}

interface FormData {
    description: string;
    reference_number: string;
    expense_date: string;
    subtotal: string;
    tax: string;
    expense_category_id: string;
    vendor_id: string;
    notes: string;
}

const EMPTY_FORM: FormData = {
    description: "",
    reference_number: "",
    expense_date: new Date().toISOString().slice(0, 10),
    subtotal: "0",
    tax: "0",
    expense_category_id: "",
    vendor_id: "",
    notes: "",
};

export default function ExpenseDialog({
    open,
    onOpenChange,
    expense,
    options,
    onSuccess,
}: Props) {
    const isEdit = expense !== null;
    const { data, setData, post, put, processing, errors, reset, clearErrors } =
        useForm<FormData>({ ...EMPTY_FORM });

    const categories = options?.expense_categories ?? [];
    const vendors = options?.vendors ?? [];

    useEffect(() => {
        if (!open) {
            reset();
            clearErrors();
            return;
        }
        clearErrors();
        if (expense) {
            setData({
                description: expense.description ?? "",
                reference_number: expense.reference_number ?? "",
                expense_date:
                    expense.expense_date?.slice(0, 10) ??
                    new Date().toISOString().slice(0, 10),
                subtotal: String(expense.subtotal ?? 0),
                tax: String(expense.tax ?? 0),
                expense_category_id: String(expense.category?.id ?? ""),
                vendor_id: expense.vendor ? String(expense.vendor.id) : "",
                notes: "",
            });
        } else {
            setData({ ...EMPTY_FORM });
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, expense?.id]);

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

        if (expense) {
            put(expenses.update.url(expense.id), opts);
        } else {
            post(expenses.store.url(), opts);
        }
    };

    const errs = errors as Record<string, string | undefined>;

    return (
        <ScrollableFormDialog
            open={open}
            onOpenChange={onOpenChange}
            title={isEdit ? "Edit Expense" : "New Expense"}
            description={
                isEdit
                    ? "Update the expense details below."
                    : "Record a new expense. All amounts are in KES."
            }
            onSubmit={submit}
            processing={processing}
            submitLabel={isEdit ? "Update Expense" : "Create Expense"}
            processingLabel="Saving…"
            maxWidthClass="sm:max-w-2xl"
        >
            <div className="space-y-1.5">
                <Label htmlFor="description">
                    Description <span className="ml-1 text-destructive">*</span>
                </Label>
                <Input
                    id="description"
                    value={data.description}
                    onChange={(e) => updateField("description", e.target.value)}
                    placeholder="What is this expense for?"
                    disabled={processing}
                    required
                    aria-invalid={Boolean(errs.description)}
                />
                {errs.description && (
                    <p className="text-xs text-destructive">
                        {errs.description}
                    </p>
                )}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                    <Label>
                        Category{" "}
                        <span className="ml-1 text-destructive">*</span>
                    </Label>
                    <Select
                        value={data.expense_category_id}
                        onValueChange={(v) =>
                            updateField("expense_category_id", v)
                        }
                        disabled={processing}
                    >
                        <SelectTrigger
                            aria-invalid={Boolean(errs.expense_category_id)}
                        >
                            <SelectValue placeholder="Select category" />
                        </SelectTrigger>
                        <SelectContent>
                            {categories.map((c) => (
                                <SelectItem
                                    key={c.value}
                                    value={String(c.value)}
                                >
                                    {c.label}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                    {errs.expense_category_id && (
                        <p className="text-xs text-destructive">
                            {errs.expense_category_id}
                        </p>
                    )}
                </div>

                <div className="space-y-1.5">
                    <Label>Vendor</Label>
                    <Select
                        value={data.vendor_id || "__none__"}
                        onValueChange={(v) =>
                            updateField("vendor_id", v === "__none__" ? "" : v)
                        }
                        disabled={processing}
                    >
                        <SelectTrigger>
                            <SelectValue placeholder="Optional vendor" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="__none__">None</SelectItem>
                            {vendors.map((v) => (
                                <SelectItem
                                    key={v.value}
                                    value={String(v.value)}
                                >
                                    {v.label}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                    <Label>
                        Subtotal (KES){" "}
                        <span className="ml-1 text-destructive">*</span>
                    </Label>
                    <Input
                        type="number"
                        step="0.01"
                        min="0"
                        value={data.subtotal}
                        onChange={(e) =>
                            updateField("subtotal", e.target.value)
                        }
                        disabled={processing}
                        aria-invalid={Boolean(errs.subtotal)}
                    />
                    {errs.subtotal && (
                        <p className="text-xs text-destructive">
                            {errs.subtotal}
                        </p>
                    )}
                </div>

                <div className="space-y-1.5">
                    <Label>Tax (KES)</Label>
                    <Input
                        type="number"
                        step="0.01"
                        min="0"
                        value={data.tax}
                        onChange={(e) => updateField("tax", e.target.value)}
                        disabled={processing}
                    />
                </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                    <Label htmlFor="expense_date">Expense date</Label>
                    <Input
                        id="expense_date"
                        type="date"
                        value={data.expense_date}
                        onChange={(e) =>
                            updateField("expense_date", e.target.value)
                        }
                        disabled={processing}
                    />
                </div>

                <div className="space-y-1.5">
                    <Label htmlFor="reference_number">Reference</Label>
                    <Input
                        id="reference_number"
                        value={data.reference_number}
                        onChange={(e) =>
                            updateField("reference_number", e.target.value)
                        }
                        placeholder="Optional invoice / receipt ref"
                        disabled={processing}
                    />
                </div>
            </div>

            <div className="space-y-1.5">
                <Label htmlFor="notes">Notes</Label>
                <Textarea
                    id="notes"
                    value={data.notes}
                    onChange={(e) => updateField("notes", e.target.value)}
                    rows={2}
                    maxLength={1000}
                    placeholder="Optional internal notes"
                    disabled={processing}
                />
            </div>
        </ScrollableFormDialog>
    );
}
