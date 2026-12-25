// resources/js/components/modals/tenant/finance/fee-invoice-dialog.tsx
import { useForm } from "@inertiajs/react";
import { useCallback, useEffect } from "react";
import type { FormEvent } from "react";
import { Plus, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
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

import feeInvoices from "@/routes/fee-invoices";
import type {
    FeeInvoice,
    FeeInvoiceFormOptions,
    FeeInvoiceItem,
    NumberOption,
} from "@/types/finance";

/* -------------------------------------------------------------------------- */
/* Props                                                                      */
/* -------------------------------------------------------------------------- */

interface Props {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    invoice: FeeInvoice | null;
    options?: FeeInvoiceFormOptions;
    onSuccess?: () => void;
}

/* -------------------------------------------------------------------------- */
/* Form shape                                                                 */
/* -------------------------------------------------------------------------- */

interface ItemFormData {
    description: string;
    fee_category_id: string;
    quantity: string;
    unit_price: string;
    discount: string;
    tax: string;
}

interface FormData {
    student_id: string;
    academic_year_id: string;
    academic_period_id: string;
    invoice_date: string;
    due_date: string;
    notes: string;
    items: ItemFormData[];
}

type FormErrors = Partial<
    Record<
        string,
        string | Record<number, Partial<Record<keyof ItemFormData, string>>>
    >
>;

const NONE = "__none__";

const EMPTY_ITEM: ItemFormData = {
    description: "",
    fee_category_id: "",
    quantity: "1",
    unit_price: "0",
    discount: "0",
    tax: "0",
};

const EMPTY_FORM: FormData = {
    student_id: "",
    academic_year_id: "",
    academic_period_id: "",
    invoice_date: todayIso(),
    due_date: "",
    notes: "",
    items: [{ ...EMPTY_ITEM }],
};

function todayIso(): string {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    const d = String(now.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
}

function toNumber(value: string | number | null | undefined): number {
    if (value === null || value === undefined) return 0;
    const n = typeof value === "string" ? Number(value) : value;
    return Number.isFinite(n) ? n : 0;
}

function itemAmount(item: ItemFormData): number {
    const qty = toNumber(item.quantity);
    const price = toNumber(item.unit_price);
    const discount = toNumber(item.discount);
    const tax = toNumber(item.tax);
    return Math.max(0, qty * price - discount + tax);
}

function formatMoney(value: number): string {
    return value.toLocaleString(undefined, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });
}

function getInitialData(invoice: FeeInvoice | null): FormData {
    if (!invoice) return { ...EMPTY_FORM, items: [{ ...EMPTY_ITEM }] };

    const items: ItemFormData[] =
        invoice.items && invoice.items.length > 0
            ? invoice.items.map((i: FeeInvoiceItem) => ({
                  description: i.description ?? "",
                  fee_category_id: i.fee_category_id
                      ? String(i.fee_category_id)
                      : "",
                  quantity: String(i.quantity ?? 1),
                  unit_price: String(i.unit_price ?? 0),
                  discount: String(i.discount ?? 0),
                  tax: String(i.tax ?? 0),
              }))
            : [{ ...EMPTY_ITEM }];

    return {
        student_id: invoice.student_id ? String(invoice.student_id) : "",
        academic_year_id: invoice.academic_year_id
            ? String(invoice.academic_year_id)
            : "",
        academic_period_id: invoice.academic_period_id
            ? String(invoice.academic_period_id)
            : "",
        invoice_date: invoice.invoice_date ?? todayIso(),
        due_date: invoice.due_date ?? "",
        notes: invoice.notes ?? "",
        items,
    };
}

/* -------------------------------------------------------------------------- */
/* Dialog                                                                     */
/* -------------------------------------------------------------------------- */

export default function FeeInvoiceDialog({
    open,
    onOpenChange,
    invoice,
    options,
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

    const isEditing = invoice !== null;
    const isDraft = !invoice || invoice.status === "draft";

    useEffect(() => {
        if (!open) {
            reset();
            clearErrors();
            return;
        }
        clearErrors();
        setData(getInitialData(invoice));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, invoice?.id]);

    /* ---------------------------------------------------------------------- */
    /* Field helpers                                                          */
    /* ---------------------------------------------------------------------- */

    const updateField = useCallback(
        <K extends keyof FormData>(field: K, value: FormData[K]) => {
            setData((prev) => ({ ...prev, [field]: value }));
            clearErrors(field);
        },
        [setData, clearErrors],
    );

    const updateItem = useCallback(
        (index: number, patch: Partial<ItemFormData>) => {
            setData((prev) => ({
                ...prev,
                items: prev.items.map((item, i) =>
                    i === index ? { ...item, ...patch } : item,
                ),
            }));
            clearErrors(`items.${index}` as never);
        },
        [setData, clearErrors],
    );

    const addItem = () => {
        setData((prev) => ({
            ...prev,
            items: [...prev.items, { ...EMPTY_ITEM }],
        }));
    };

    const removeItem = (index: number) => {
        if (data.items.length <= 1) return;
        setData((prev) => ({
            ...prev,
            items: prev.items.filter((_, i) => i !== index),
        }));
    };

    /* ---------------------------------------------------------------------- */
    /* Derived                                                                */
    /* ---------------------------------------------------------------------- */

    const subtotal = data.items.reduce(
        (sum, item) => sum + itemAmount(item),
        0,
    );

    const currency = invoice?.currency ?? "KES";

    const students: NumberOption[] = options?.students ?? [];
    const academicYears: NumberOption[] = options?.academic_years ?? [];
    const academicPeriods: NumberOption[] = options?.academic_periods ?? [];
    const feeCategories: NumberOption[] = options?.fee_categories ?? [];

    const formErrors = errors as Record<string, string | undefined>;

    const itemError = (
        index: number,
        field: keyof ItemFormData,
    ): string | undefined =>
        (errors as Record<string, string | undefined>)[
            `items.${index}.${field}`
        ];

    /* ---------------------------------------------------------------------- */
    /* Submit                                                                 */
    /* ---------------------------------------------------------------------- */

    const submit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (processing || !isDraft) return;

        transform(
            (current): Record<string, unknown> => ({
                student_id: current.student_id,
                academic_year_id: current.academic_year_id || null,
                academic_period_id: current.academic_period_id || null,
                invoice_date: current.invoice_date,
                due_date: current.due_date || null,
                notes: current.notes.trim() || null,
                items: current.items.map((item) => ({
                    description: item.description.trim(),
                    fee_category_id: item.fee_category_id || null,
                    quantity: toNumber(item.quantity),
                    unit_price: toNumber(item.unit_price),
                    discount: toNumber(item.discount),
                    tax: toNumber(item.tax),
                    amount: itemAmount(item),
                })),
            }),
        );

        const opts = {
            preserveScroll: true,
            onSuccess: () => {
                reset();
                clearErrors();
                transform((d) => d);
                onSuccess?.();
            },
        };

        if (invoice) {
            put(feeInvoices.update.url(invoice.id), opts);
            return;
        }

        post(feeInvoices.store.url(), opts);
    };

    /* ---------------------------------------------------------------------- */
    /* Render                                                                 */
    /* ---------------------------------------------------------------------- */

    return (
        <ScrollableFormDialog
            open={open}
            onOpenChange={onOpenChange}
            title={isEditing ? "Edit Invoice" : "Create Invoice"}
            description={
                isEditing
                    ? isDraft
                        ? "Update the invoice details and line items below."
                        : "This invoice is no longer a draft and cannot be edited."
                    : "Add a new draft invoice for a student."
            }
            onSubmit={submit}
            processing={processing}
            submitLabel={isEditing ? "Update Invoice" : "Create Invoice"}
            processingLabel={isEditing ? "Updating..." : "Creating..."}
            maxWidthClass="sm:max-w-3xl"
        >
            {/* Student */}
            <div className="space-y-1.5">
                <Label>
                    Student
                    <span className="ml-1 text-destructive">*</span>
                </Label>
                <Select
                    value={data.student_id || NONE}
                    onValueChange={(v) =>
                        updateField("student_id", v === NONE ? "" : v)
                    }
                    disabled={processing || !isDraft}
                >
                    <SelectTrigger
                        aria-invalid={Boolean(formErrors.student_id)}
                    >
                        <SelectValue placeholder="Select student" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value={NONE}>Select student</SelectItem>
                        {students.map((s) => (
                            <SelectItem key={s.value} value={String(s.value)}>
                                {s.label}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
                {formErrors.student_id && (
                    <p className="text-xs text-destructive">
                        {formErrors.student_id}
                    </p>
                )}
            </div>

            {/* Dates */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                    <Label htmlFor="invoice_date">
                        Invoice Date
                        <span className="ml-1 text-destructive">*</span>
                    </Label>
                    <Input
                        id="invoice_date"
                        type="date"
                        value={data.invoice_date}
                        onChange={(e) =>
                            updateField("invoice_date", e.target.value)
                        }
                        disabled={processing || !isDraft}
                        required
                        aria-invalid={Boolean(formErrors.invoice_date)}
                    />
                    {formErrors.invoice_date && (
                        <p className="text-xs text-destructive">
                            {formErrors.invoice_date}
                        </p>
                    )}
                </div>

                <div className="space-y-1.5">
                    <Label htmlFor="due_date">Due Date</Label>
                    <Input
                        id="due_date"
                        type="date"
                        min={data.invoice_date || undefined}
                        value={data.due_date}
                        onChange={(e) =>
                            updateField("due_date", e.target.value)
                        }
                        disabled={processing || !isDraft}
                        aria-invalid={Boolean(formErrors.due_date)}
                    />
                    {formErrors.due_date && (
                        <p className="text-xs text-destructive">
                            {formErrors.due_date}
                        </p>
                    )}
                </div>
            </div>

            {/* Academic scope */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                    <Label>Academic Year</Label>
                    <Select
                        value={data.academic_year_id || NONE}
                        onValueChange={(v) =>
                            updateField("academic_year_id", v === NONE ? "" : v)
                        }
                        disabled={processing || !isDraft}
                    >
                        <SelectTrigger
                            aria-invalid={Boolean(formErrors.academic_year_id)}
                        >
                            <SelectValue placeholder="Any year" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value={NONE}>Any year</SelectItem>
                            {academicYears.map((y) => (
                                <SelectItem
                                    key={y.value}
                                    value={String(y.value)}
                                >
                                    {y.label}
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
                    <Label>Academic Period</Label>
                    <Select
                        value={data.academic_period_id || NONE}
                        onValueChange={(v) =>
                            updateField(
                                "academic_period_id",
                                v === NONE ? "" : v,
                            )
                        }
                        disabled={processing || !isDraft}
                    >
                        <SelectTrigger
                            aria-invalid={Boolean(
                                formErrors.academic_period_id,
                            )}
                        >
                            <SelectValue placeholder="Any period" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value={NONE}>Any period</SelectItem>
                            {academicPeriods.map((p) => (
                                <SelectItem
                                    key={p.value}
                                    value={String(p.value)}
                                >
                                    {p.label}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                    {formErrors.academic_period_id && (
                        <p className="text-xs text-destructive">
                            {formErrors.academic_period_id}
                        </p>
                    )}
                </div>
            </div>

            {/* Items */}
            <div className="space-y-3">
                <div className="flex items-center justify-between">
                    <div>
                        <Label className="text-sm font-semibold">
                            Line Items
                        </Label>
                        <p className="text-xs text-muted-foreground">
                            Charges included in this invoice.
                        </p>
                    </div>
                    {isDraft && (
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={addItem}
                            disabled={processing}
                        >
                            <Plus className="mr-1 h-3.5 w-3.5" />
                            Add Item
                        </Button>
                    )}
                </div>

                {formErrors.items && (
                    <p className="text-xs text-destructive">
                        {formErrors.items}
                    </p>
                )}

                <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
                    {data.items.map((item, index) => (
                        <div
                            key={index}
                            className="rounded-lg border bg-muted/30 p-3 space-y-2"
                        >
                            <div className="grid grid-cols-12 gap-2">
                                <div className="col-span-12 space-y-1 sm:col-span-6">
                                    <Label className="text-[11px] text-muted-foreground">
                                        Description
                                        <span className="ml-1 text-destructive">
                                            *
                                        </span>
                                    </Label>
                                    <Input
                                        value={item.description}
                                        onChange={(e) =>
                                            updateItem(index, {
                                                description: e.target.value,
                                            })
                                        }
                                        placeholder="e.g. Tuition"
                                        disabled={processing || !isDraft}
                                        aria-invalid={Boolean(
                                            itemError(index, "description"),
                                        )}
                                    />
                                    {itemError(index, "description") && (
                                        <p className="text-[11px] text-destructive">
                                            {itemError(index, "description")}
                                        </p>
                                    )}
                                </div>

                                <div className="col-span-12 space-y-1 sm:col-span-6">
                                    <Label className="text-[11px] text-muted-foreground">
                                        Category
                                    </Label>
                                    <Select
                                        value={item.fee_category_id || NONE}
                                        onValueChange={(v) =>
                                            updateItem(index, {
                                                fee_category_id:
                                                    v === NONE ? "" : v,
                                            })
                                        }
                                        disabled={processing || !isDraft}
                                    >
                                        <SelectTrigger className="h-9">
                                            <SelectValue placeholder="None" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value={NONE}>
                                                None
                                            </SelectItem>
                                            {feeCategories.map((c) => (
                                                <SelectItem
                                                    key={c.value}
                                                    value={String(c.value)}
                                                >
                                                    {c.label}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>

                            <div className="grid grid-cols-12 gap-2">
                                <div className="col-span-3 space-y-1">
                                    <Label className="text-[11px] text-muted-foreground">
                                        Qty
                                    </Label>
                                    <Input
                                        type="number"
                                        step="0.01"
                                        min="0"
                                        inputMode="decimal"
                                        className="h-9 text-right tabular-nums"
                                        value={item.quantity}
                                        onChange={(e) =>
                                            updateItem(index, {
                                                quantity: e.target.value,
                                            })
                                        }
                                        disabled={processing || !isDraft}
                                        aria-invalid={Boolean(
                                            itemError(index, "quantity"),
                                        )}
                                    />
                                    {itemError(index, "quantity") && (
                                        <p className="text-[11px] text-destructive">
                                            {itemError(index, "quantity")}
                                        </p>
                                    )}
                                </div>

                                <div className="col-span-3 space-y-1">
                                    <Label className="text-[11px] text-muted-foreground">
                                        Unit Price
                                    </Label>
                                    <Input
                                        type="number"
                                        step="0.01"
                                        min="0"
                                        inputMode="decimal"
                                        className="h-9 text-right tabular-nums"
                                        value={item.unit_price}
                                        onChange={(e) =>
                                            updateItem(index, {
                                                unit_price: e.target.value,
                                            })
                                        }
                                        disabled={processing || !isDraft}
                                        aria-invalid={Boolean(
                                            itemError(index, "unit_price"),
                                        )}
                                    />
                                    {itemError(index, "unit_price") && (
                                        <p className="text-[11px] text-destructive">
                                            {itemError(index, "unit_price")}
                                        </p>
                                    )}
                                </div>

                                <div className="col-span-3 space-y-1">
                                    <Label className="text-[11px] text-muted-foreground">
                                        Discount
                                    </Label>
                                    <Input
                                        type="number"
                                        step="0.01"
                                        min="0"
                                        inputMode="decimal"
                                        className="h-9 text-right tabular-nums"
                                        value={item.discount}
                                        onChange={(e) =>
                                            updateItem(index, {
                                                discount: e.target.value,
                                            })
                                        }
                                        disabled={processing || !isDraft}
                                    />
                                </div>

                                <div className="col-span-3 space-y-1">
                                    <Label className="text-[11px] text-muted-foreground">
                                        Tax
                                    </Label>
                                    <Input
                                        type="number"
                                        step="0.01"
                                        min="0"
                                        inputMode="decimal"
                                        className="h-9 text-right tabular-nums"
                                        value={item.tax}
                                        onChange={(e) =>
                                            updateItem(index, {
                                                tax: e.target.value,
                                            })
                                        }
                                        disabled={processing || !isDraft}
                                    />
                                </div>
                            </div>

                            <div className="flex items-center justify-between gap-2 pt-1">
                                <div className="text-xs text-muted-foreground">
                                    Line amount:{" "}
                                    <span className="font-mono font-semibold tabular-nums text-foreground">
                                        {currency}{" "}
                                        {formatMoney(itemAmount(item))}
                                    </span>
                                </div>
                                {isDraft && (
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon"
                                        className="h-7 w-7 text-muted-foreground hover:text-destructive"
                                        onClick={() => removeItem(index)}
                                        disabled={
                                            processing || data.items.length <= 1
                                        }
                                        aria-label="Remove item"
                                    >
                                        <Trash2 className="h-3.5 w-3.5" />
                                    </Button>
                                )}
                            </div>
                        </div>
                    ))}
                </div>

                <div className="flex items-center justify-between rounded-lg border bg-muted/40 px-3 py-2 text-sm">
                    <span className="text-muted-foreground">Subtotal</span>
                    <span className="font-mono font-semibold tabular-nums text-foreground">
                        {currency} {formatMoney(subtotal)}
                    </span>
                </div>
            </div>

            {/* Notes */}
            <div className="space-y-1.5">
                <Label htmlFor="notes">Notes</Label>
                <Textarea
                    id="notes"
                    value={data.notes}
                    onChange={(e) => updateField("notes", e.target.value)}
                    placeholder="Optional notes shown to finance staff…"
                    disabled={processing || !isDraft}
                    rows={3}
                    maxLength={1000}
                    aria-invalid={Boolean(formErrors.notes)}
                />
                {formErrors.notes && (
                    <p className="text-xs text-destructive">
                        {formErrors.notes}
                    </p>
                )}
            </div>
        </ScrollableFormDialog>
    );
}
