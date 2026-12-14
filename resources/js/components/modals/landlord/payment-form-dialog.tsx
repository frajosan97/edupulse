import { useCallback, useEffect, useMemo, useState } from "react";
import { useForm } from "@inertiajs/react";
import type { FormEvent } from "react";
import { FileText } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ScrollableFormDialog } from "@/components/ui/scrollable-form-dialog";

import type {
    InvoiceRef,
    Payment,
    PaymentDetails,
    PaymentFormData,
    PaymentMethodField,
    PaymentMethodRef,
} from "@/types/payment";
import { findInvoice, toDate, today } from "@/lib/utils";

import {
    store as paymentsStore,
    update as paymentsUpdate,
} from "@/routes/payments";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

type PaymentFormDialogProps = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    mode: "create" | "edit";
    payment?: Payment;
    invoices: InvoiceRef[];
    paymentMethods: PaymentMethodRef[];
    onSuccess: () => void;
    onCancel: () => void;
    defaultInvoiceId?: number | null;
};

type FormData = PaymentFormData;

/* -------------------------------------------------------------------------- */
/* Constants                                                                  */
/* -------------------------------------------------------------------------- */

const PAYMENT_STATUSES = [
    { value: "pending", label: "Pending" },
    { value: "completed", label: "Completed" },
    { value: "failed", label: "Failed" },
    { value: "refunded", label: "Refunded" },
] as const;

const inputClass =
    "flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50";

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function emptyDetails(fields: PaymentMethodField[]): PaymentDetails {
    const out: PaymentDetails = {};

    for (const field of fields) {
        out[field.key] = "";
    }

    return out;
}

function buildInitialForm(
    payment: Payment | undefined,
    defaultInvoiceId: number | null,
): PaymentFormData {
    return {
        invoice_id:
            payment?.invoice_id ??
            payment?.invoice?.id ??
            defaultInvoiceId ??
            null,
        payment_method_id: payment?.payment_method_id ?? null,
        amount: Number(payment?.amount ?? 0),
        payment_date: toDate(payment?.payment_date) ?? today(),
        status: payment?.status ?? "pending",
        payment_details: payment?.payment_details ?? {},
        notes: payment?.notes ?? null,
    };
}

/* -------------------------------------------------------------------------- */
/* Component                                                                  */
/* -------------------------------------------------------------------------- */

export function PaymentFormDialog({
    open,
    onOpenChange,
    mode,
    payment,
    invoices,
    paymentMethods,
    onSuccess,
    onCancel,
    defaultInvoiceId = null,
}: PaymentFormDialogProps) {
    const isEdit = mode === "edit";

    const { data, setData, post, put, processing, errors, clearErrors } =
        useForm<FormData>(buildInitialForm(payment, defaultInvoiceId));

    /**
     * Details are kept as local state (not inside `data`) so we can
     * render dynamic fields from the method schema without fighting
     * Inertia's typed `setData`. They are merged into `data` at submit.
     */
    const [details, setDetails] = useState<PaymentDetails>(
        payment?.payment_details ?? {},
    );

    /* ----------------------------- Derived state ---------------------------- */

    const selectedMethod = useMemo<PaymentMethodRef | undefined>(
        () => paymentMethods.find((m) => m.id === data.payment_method_id),
        [paymentMethods, data.payment_method_id],
    );

    const methodFields = useMemo<PaymentMethodField[]>(
        () => selectedMethod?.config?.fields ?? [],
        [selectedMethod],
    );

    const invoiceOptions = useMemo<InvoiceRef[]>(() => {
        const currentInvoice = payment?.invoice;

        if (!currentInvoice) return invoices;

        const alreadyExists = invoices.some(
            (invoice) => Number(invoice.id) === Number(currentInvoice.id),
        );

        if (alreadyExists) return invoices;

        const total = Number(currentInvoice.total ?? 0);
        const amountPaid = Number(currentInvoice.amount_paid ?? 0);

        const amountDue =
            currentInvoice.amount_due !== undefined &&
            currentInvoice.amount_due !== null
                ? Number(currentInvoice.amount_due)
                : Math.max(0, total - amountPaid);

        return [
            {
                ...currentInvoice,
                id: currentInvoice.id,
                invoice_number: currentInvoice.invoice_number,
                total,
                amount_paid: amountPaid,
                amount_due: amountDue,
            } as InvoiceRef,
            ...invoices,
        ];
    }, [invoices, payment?.invoice]);

    const selectedInvoice = useMemo(
        () => findInvoice(invoiceOptions, data.invoice_id),
        [invoiceOptions, data.invoice_id],
    );

    const amountDue = Number(selectedInvoice?.amount_due ?? 0);
    const invoiceTotal = Number(selectedInvoice?.total ?? 0);
    const amountPaid = Number(selectedInvoice?.amount_paid ?? 0);

    const hasInvoices = invoiceOptions.length > 0;
    const hasPaymentMethods = paymentMethods.length > 0;
    const canSubmit = hasInvoices && hasPaymentMethods;

    /* ------------------------------ Lifecycle ------------------------------- */

    // Reset details whenever the selected method changes (create mode only).
    useEffect(() => {
        if (!open || isEdit) return;

        setDetails(emptyDetails(methodFields));
    }, [open, isEdit, selectedMethod?.id]); // eslint-disable-line react-hooks/exhaustive-deps

    // Re-hydrate the form whenever the dialog opens.
    useEffect(() => {
        if (!open) {
            clearErrors();
            return;
        }

        clearErrors();
        setData(buildInitialForm(payment, defaultInvoiceId));
        setDetails(payment?.payment_details ?? {});
    }, [open, payment?.id, mode, defaultInvoiceId]); // eslint-disable-line react-hooks/exhaustive-deps

    /* ------------------------------- Handlers ------------------------------- */

    const updateField = useCallback(
        (field: keyof FormData, value: FormData[keyof FormData]) => {
            setData(field, value as never);
            clearErrors(field);
        },
        [setData, clearErrors],
    );

    const setDetail = useCallback(
        (key: string, value: string) => {
            setDetails((prev) => ({
                ...prev,
                [key]: value === "" ? null : value,
            }));

            clearErrors(); // ✅ no cast — matches AcademicPeriod skeleton
        },
        [clearErrors],
    );

    const handleReset = () => {
        setData(buildInitialForm(payment, defaultInvoiceId));
        setDetails(payment?.payment_details ?? {});
        clearErrors();
    };

    const submit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (processing || !canSubmit) return;

        // Sync dynamic details into the form payload right before sending.
        setData("payment_details", details);

        const options = {
            preserveScroll: true,
            onSuccess: () => {
                onSuccess();
            },
            onError: () => {
                // Errors are surfaced inline via `errors`; no toast here.
            },
        };

        if (isEdit && payment) {
            put(paymentsUpdate(payment.id).url, options);
            return;
        }

        post(paymentsStore().url, options);
    };

    const renderDetailField = (field: PaymentMethodField) => {
        const id = `payment_details.${field.key}`;
        const label = field.label ?? field.key;
        const value = (details[field.key] ?? "") as string;
        const error =
            errors[`payment_details.${field.key}` as keyof typeof errors];

        const control = (() => {
            switch (field.type) {
                case "date":
                    return (
                        <Input
                            id={id}
                            type="date"
                            value={value}
                            onChange={(e) =>
                                setDetail(field.key, e.target.value)
                            }
                            disabled={processing}
                        />
                    );

                case "integer":
                case "number":
                case "numeric":
                    return (
                        <Input
                            id={id}
                            type="number"
                            step={field.type === "integer" ? "1" : "any"}
                            value={value}
                            onChange={(e) =>
                                setDetail(field.key, e.target.value)
                            }
                            disabled={processing}
                        />
                    );

                case "email":
                    return (
                        <Input
                            id={id}
                            type="email"
                            value={value}
                            onChange={(e) =>
                                setDetail(field.key, e.target.value)
                            }
                            disabled={processing}
                        />
                    );

                default:
                    return (
                        <Input
                            id={id}
                            value={value}
                            placeholder={field.placeholder ?? label}
                            onChange={(e) =>
                                setDetail(field.key, e.target.value)
                            }
                            disabled={processing}
                        />
                    );
            }
        })();

        return (
            <div className="space-y-1.5" key={field.key}>
                <Label htmlFor={id}>
                    {label}
                    {field.required && (
                        <span className="ml-1 text-destructive">*</span>
                    )}
                </Label>

                {control}

                {error && (
                    <p className="text-xs text-destructive">{String(error)}</p>
                )}
            </div>
        );
    };

    return (
        <ScrollableFormDialog
            open={open}
            onOpenChange={(next) => {
                if (!next) {
                    onCancel();
                    return;
                }
                onOpenChange(true);
            }}
            title={isEdit ? "Edit Payment" : "Record Payment"}
            description={
                isEdit
                    ? "Update the payment details below."
                    : "Record a payment against an invoice."
            }
            onSubmit={submit}
            processing={processing}
            disabled={!canSubmit}
            submitLabel={isEdit ? "Update Payment" : "Save Payment"}
            processingLabel={isEdit ? "Updating..." : "Saving..."}
            maxWidthClass="sm:max-w-2xl"
        >
            {/* Invoice */}
            <div className="space-y-1.5">
                <Label htmlFor="invoice_id">
                    Invoice
                    <span className="ml-1 text-destructive">*</span>
                </Label>

                <select
                    id="invoice_id"
                    value={
                        data.invoice_id !== null ? String(data.invoice_id) : ""
                    }
                    onChange={(event) =>
                        updateField(
                            "invoice_id",
                            event.target.value
                                ? Number(event.target.value)
                                : null,
                        )
                    }
                    disabled={processing || isEdit || !hasInvoices}
                    required
                    aria-invalid={Boolean(errors.invoice_id)}
                    className={inputClass}
                >
                    <option value="" disabled>
                        Select an invoice
                    </option>

                    {invoiceOptions.map((invoice) => (
                        <option key={invoice.id} value={invoice.id}>
                            {invoice.invoice_number}
                        </option>
                    ))}
                </select>

                {!hasInvoices && (
                    <p className="text-xs text-muted-foreground">
                        No invoices available to record a payment against.
                    </p>
                )}

                {isEdit && (
                    <p className="text-xs text-muted-foreground">
                        The invoice linked to this payment cannot be changed.
                    </p>
                )}

                {errors.invoice_id && (
                    <p className="text-xs text-destructive">
                        {errors.invoice_id}
                    </p>
                )}
            </div>

            {/* Invoice summary */}
            {selectedInvoice && (
                <div className="rounded-lg border p-4">
                    <div className="mb-3 flex items-center gap-2">
                        <FileText className="h-4 w-4 text-muted-foreground" />
                        <h3 className="font-medium">Invoice Summary</h3>
                    </div>

                    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                        <div>
                            <p className="text-xs text-muted-foreground">
                                Invoice Total
                            </p>
                            <p className="font-semibold">
                                {invoiceTotal.toLocaleString()}
                            </p>
                        </div>

                        <div>
                            <p className="text-xs text-muted-foreground">
                                Amount Paid
                            </p>
                            <p className="font-semibold">
                                {amountPaid.toLocaleString()}
                            </p>
                        </div>

                        <div>
                            <p className="text-xs text-muted-foreground">
                                Amount Due
                            </p>
                            <p className="font-semibold">
                                {amountDue.toLocaleString()}
                            </p>
                        </div>
                    </div>
                </div>
            )}

            {/* Amount + Date */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                    <Label htmlFor="amount">
                        Amount
                        <span className="ml-1 text-destructive">*</span>
                    </Label>

                    <Input
                        id="amount"
                        type="number"
                        min="0.01"
                        step="0.01"
                        value={data.amount}
                        onChange={(e) =>
                            updateField("amount", Number(e.target.value))
                        }
                        placeholder="Enter amount"
                        disabled={processing}
                        required
                        aria-invalid={Boolean(errors.amount)}
                    />

                    {errors.amount && (
                        <p className="text-xs text-destructive">
                            {errors.amount}
                        </p>
                    )}
                </div>

                <div className="space-y-1.5">
                    <Label htmlFor="payment_date">
                        Payment Date
                        <span className="ml-1 text-destructive">*</span>
                    </Label>

                    <Input
                        id="payment_date"
                        type="date"
                        value={data.payment_date ?? ""}
                        onChange={(e) =>
                            updateField("payment_date", e.target.value)
                        }
                        disabled={processing}
                        required
                        aria-invalid={Boolean(errors.payment_date)}
                    />

                    {errors.payment_date && (
                        <p className="text-xs text-destructive">
                            {errors.payment_date}
                        </p>
                    )}
                </div>
            </div>

            {/* Payment method */}
            <div className="space-y-1.5">
                <Label htmlFor="payment_method_id">
                    Payment Method
                    <span className="ml-1 text-destructive">*</span>
                </Label>

                <select
                    id="payment_method_id"
                    value={
                        data.payment_method_id !== null
                            ? String(data.payment_method_id)
                            : ""
                    }
                    onChange={(event) =>
                        updateField(
                            "payment_method_id",
                            event.target.value
                                ? Number(event.target.value)
                                : null,
                        )
                    }
                    disabled={processing || isEdit || !hasPaymentMethods}
                    required
                    aria-invalid={Boolean(errors.payment_method_id)}
                    className={inputClass}
                >
                    <option value="" disabled>
                        Select payment method
                    </option>

                    {paymentMethods.map((method) => (
                        <option key={method.id} value={method.id}>
                            {method.name}
                        </option>
                    ))}
                </select>

                {!hasPaymentMethods && (
                    <p className="text-xs text-muted-foreground">
                        No payment methods configured.
                    </p>
                )}

                {isEdit && (
                    <p className="text-xs text-muted-foreground">
                        The payment method cannot be changed after creation.
                    </p>
                )}

                {errors.payment_method_id && (
                    <p className="text-xs text-destructive">
                        {errors.payment_method_id}
                    </p>
                )}
            </div>

            {/* Dynamic method detail fields */}
            {selectedMethod && methodFields.length > 0 && (
                <div className="space-y-3">
                    <div>
                        <p className="text-sm font-medium">
                            {selectedMethod.name} Details
                        </p>
                        <p className="text-xs text-muted-foreground">
                            Provide the details required for this payment
                            method.
                        </p>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        {methodFields.map(renderDetailField)}
                    </div>
                </div>
            )}

            {selectedMethod && methodFields.length === 0 && (
                <p className="text-xs text-muted-foreground">
                    This payment method does not require additional details.
                </p>
            )}

            {/* Status */}
            <div className="space-y-1.5">
                <Label htmlFor="status">Status</Label>

                <select
                    id="status"
                    value={data.status}
                    onChange={(event) =>
                        updateField(
                            "status",
                            event.target.value as FormData["status"],
                        )
                    }
                    disabled={processing}
                    aria-invalid={Boolean(errors.status)}
                    className={inputClass}
                >
                    {PAYMENT_STATUSES.map((status) => (
                        <option key={status.value} value={status.value}>
                            {status.label}
                        </option>
                    ))}
                </select>

                {errors.status && (
                    <p className="text-xs text-destructive">{errors.status}</p>
                )}

                <p className="text-xs text-muted-foreground">
                    New payments start as <em>pending</em> and can be completed
                    once the payment has cleared.
                </p>
            </div>

            {/* Notes */}
            <div className="space-y-1.5">
                <Label htmlFor="notes">Notes</Label>

                <Textarea
                    id="notes"
                    value={data.notes ?? ""}
                    onChange={(e) =>
                        updateField("notes", e.target.value || null)
                    }
                    placeholder="Additional payment notes..."
                    rows={4}
                    disabled={processing}
                />

                {errors.notes && (
                    <p className="text-xs text-destructive">{errors.notes}</p>
                )}
            </div>
        </ScrollableFormDialog>
    );
}
