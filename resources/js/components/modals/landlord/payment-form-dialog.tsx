import { useEffect, useMemo, useState } from "react";
import { useForm } from "@inertiajs/react";
import {
    FileText,
    Info,
    Loader2,
    Save,
    StickyNote,
    Wallet,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";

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
        useForm<PaymentFormData>(buildInitialForm(payment, defaultInvoiceId));

    /**
     * Details are kept as local state (not inside `data`) so we can
     * render dynamic fields from the method schema without fighting
     * Inertia's typed `setData`. They are merged into `data` at submit.
     */
    const [details, setDetails] = useState<PaymentDetails>(
        payment?.payment_details ?? {},
    );

    const selectedMethod = useMemo<PaymentMethodRef | undefined>(
        () => paymentMethods.find((m) => m.id === data.payment_method_id),
        [paymentMethods, data.payment_method_id],
    );

    const methodFields = useMemo<PaymentMethodField[]>(
        () => selectedMethod?.config?.fields ?? [],
        [selectedMethod],
    );

    // Reset details whenever the selected method changes (create mode only).
    useEffect(() => {
        if (!open || isEdit) return;

        setDetails(emptyDetails(methodFields));
    }, [open, isEdit, selectedMethod?.id]); // eslint-disable-line react-hooks/exhaustive-deps

    // Re-hydrate the form whenever the dialog opens.
    useEffect(() => {
        if (!open) return;

        setData(buildInitialForm(payment, defaultInvoiceId));
        setDetails(payment?.payment_details ?? {});
        clearErrors();
    }, [open, payment?.id, mode, defaultInvoiceId, setData, clearErrors]);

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

    const handleClose = (nextOpen: boolean) => {
        if (!nextOpen) {
            onCancel();
            return;
        }

        onOpenChange(true);
    };

    const handleReset = () => {
        setData(buildInitialForm(payment, defaultInvoiceId));
        setDetails(payment?.payment_details ?? {});
        clearErrors();
    };

    const setDetail = (key: string, value: string) => {
        setDetails((prev) => ({
            ...prev,
            [key]: value === "" ? null : value,
        }));
    };

    const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        const options = {
            preserveScroll: true,
            onSuccess: () => {
                toast.success(
                    isEdit
                        ? "Payment updated successfully."
                        : "Payment recorded successfully.",
                );

                onSuccess();
            },
            onError: () => {
                toast.error("Please check the form for errors.");
            },
        };

        // Sync dynamic details into the form payload right before sending.
        setData("payment_details", details);

        if (isEdit && payment) {
            put(paymentsUpdate(payment.id).url, options);
        } else {
            post(paymentsStore().url, options);
        }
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
                        />
                    );
            }
        })();

        return (
            <div className="space-y-2" key={field.key}>
                <Label htmlFor={id}>
                    {label}
                    {field.required && (
                        <span className="text-destructive"> *</span>
                    )}
                </Label>

                {control}

                {error && (
                    <p className="text-sm text-destructive">{String(error)}</p>
                )}
            </div>
        );
    };

    return (
        <Dialog open={open} onOpenChange={handleClose}>
            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
                <DialogHeader>
                    <DialogTitle>
                        {isEdit ? "Edit Payment" : "Record Payment"}
                    </DialogTitle>

                    <DialogDescription>
                        {isEdit
                            ? "Update the payment details below."
                            : "Record a payment against an invoice."}
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-6">
                    <Tabs defaultValue="invoice" className="w-full">
                        <TabsList className="grid w-full grid-cols-3">
                            <TabsTrigger value="invoice">
                                <FileText className="mr-2 h-4 w-4" />
                                Invoice
                            </TabsTrigger>

                            <TabsTrigger value="payment">
                                <Wallet className="mr-2 h-4 w-4" />
                                Payment
                            </TabsTrigger>

                            <TabsTrigger value="status">
                                <StickyNote className="mr-2 h-4 w-4" />
                                Status & Notes
                            </TabsTrigger>
                        </TabsList>

                        {/* ------------------------------------------------ */}
                        {/* Tab 1 — Invoice (select, summary, amount, date)  */}
                        {/* ------------------------------------------------ */}
                        <TabsContent value="invoice" className="space-y-4 pt-4">
                            <div className="space-y-2">
                                <Label htmlFor="invoice_id">
                                    Invoice{" "}
                                    <span className="text-destructive">*</span>
                                </Label>

                                <Select
                                    value={
                                        data.invoice_id !== null
                                            ? String(data.invoice_id)
                                            : undefined
                                    }
                                    onValueChange={(value) =>
                                        setData("invoice_id", Number(value))
                                    }
                                    disabled={isEdit}
                                >
                                    <SelectTrigger id="invoice_id">
                                        <SelectValue placeholder="Select an invoice" />
                                    </SelectTrigger>

                                    <SelectContent>
                                        {invoiceOptions.length === 0 ? (
                                            <SelectItem
                                                value="no-invoices"
                                                disabled
                                            >
                                                No invoices available
                                            </SelectItem>
                                        ) : (
                                            invoiceOptions.map((invoice) => (
                                                <SelectItem
                                                    key={invoice.id}
                                                    value={String(invoice.id)}
                                                >
                                                    {invoice.invoice_number}
                                                </SelectItem>
                                            ))
                                        )}
                                    </SelectContent>
                                </Select>

                                {errors.invoice_id && (
                                    <p className="text-sm text-destructive">
                                        {errors.invoice_id}
                                    </p>
                                )}

                                {isEdit && (
                                    <p className="text-xs text-muted-foreground">
                                        The invoice linked to this payment
                                        cannot be changed.
                                    </p>
                                )}
                            </div>

                            {selectedInvoice && (
                                <div className="rounded-lg border p-4">
                                    <div className="mb-3 flex items-center gap-2">
                                        <FileText className="h-4 w-4 text-muted-foreground" />
                                        <h3 className="font-medium">
                                            Invoice Summary
                                        </h3>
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

                            <div className="grid gap-4 sm:grid-cols-2">
                                <div className="space-y-2">
                                    <Label htmlFor="amount">
                                        Amount{" "}
                                        <span className="text-destructive">
                                            *
                                        </span>
                                    </Label>

                                    <Input
                                        id="amount"
                                        type="number"
                                        min="0.01"
                                        step="0.01"
                                        value={data.amount}
                                        onChange={(e) =>
                                            setData(
                                                "amount",
                                                Number(e.target.value),
                                            )
                                        }
                                        placeholder="Enter amount"
                                    />

                                    {errors.amount && (
                                        <p className="text-sm text-destructive">
                                            {errors.amount}
                                        </p>
                                    )}
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="payment_date">
                                        Payment Date{" "}
                                        <span className="text-destructive">
                                            *
                                        </span>
                                    </Label>

                                    <Input
                                        id="payment_date"
                                        type="date"
                                        value={data.payment_date ?? ""}
                                        onChange={(e) =>
                                            setData(
                                                "payment_date",
                                                e.target.value,
                                            )
                                        }
                                    />

                                    {errors.payment_date && (
                                        <p className="text-sm text-destructive">
                                            {errors.payment_date}
                                        </p>
                                    )}
                                </div>
                            </div>
                        </TabsContent>

                        {/* ------------------------------------------------ */}
                        {/* Tab 2 — Payment method + dynamic config fields   */}
                        {/* ------------------------------------------------ */}
                        <TabsContent value="payment" className="space-y-4 pt-4">
                            <div className="space-y-2">
                                <Label htmlFor="payment_method_id">
                                    Payment Method{" "}
                                    <span className="text-destructive">*</span>
                                </Label>

                                <Select
                                    value={
                                        data.payment_method_id !== null
                                            ? String(data.payment_method_id)
                                            : undefined
                                    }
                                    onValueChange={(value) =>
                                        setData(
                                            "payment_method_id",
                                            Number(value),
                                        )
                                    }
                                    disabled={isEdit}
                                >
                                    <SelectTrigger id="payment_method_id">
                                        <SelectValue placeholder="Select payment method" />
                                    </SelectTrigger>

                                    <SelectContent>
                                        {paymentMethods.map((method) => (
                                            <SelectItem
                                                key={method.id}
                                                value={String(method.id)}
                                            >
                                                {method.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>

                                {errors.payment_method_id && (
                                    <p className="text-sm text-destructive">
                                        {errors.payment_method_id}
                                    </p>
                                )}

                                {isEdit && (
                                    <p className="text-xs text-muted-foreground">
                                        The payment method cannot be changed
                                        after creation.
                                    </p>
                                )}
                            </div>

                            {!selectedMethod ? (
                                <div className="flex items-start gap-2 rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
                                    <Info className="mt-0.5 h-4 w-4 shrink-0" />
                                    Select a payment method to see its required
                                    details.
                                </div>
                            ) : methodFields.length === 0 ? (
                                <div className="flex items-start gap-2 rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
                                    <Info className="mt-0.5 h-4 w-4 shrink-0" />
                                    This payment method does not require
                                    additional details.
                                </div>
                            ) : (
                                <div className="grid gap-4 sm:grid-cols-2">
                                    {methodFields.map(renderDetailField)}
                                </div>
                            )}
                        </TabsContent>

                        {/* ------------------------------------------------ */}
                        {/* Tab 3 — Status & Notes                          */}
                        {/* ------------------------------------------------ */}
                        <TabsContent value="status" className="space-y-4 pt-4">
                            <div className="space-y-2">
                                <Label htmlFor="status">Status</Label>

                                <Select
                                    value={data.status}
                                    onValueChange={(value) =>
                                        setData(
                                            "status",
                                            value as PaymentFormData["status"],
                                        )
                                    }
                                >
                                    <SelectTrigger id="status">
                                        <SelectValue placeholder="Select status" />
                                    </SelectTrigger>

                                    <SelectContent>
                                        <SelectItem value="pending">
                                            Pending
                                        </SelectItem>
                                        <SelectItem value="completed">
                                            Completed
                                        </SelectItem>
                                        <SelectItem value="failed">
                                            Failed
                                        </SelectItem>
                                        <SelectItem value="refunded">
                                            Refunded
                                        </SelectItem>
                                    </SelectContent>
                                </Select>

                                {errors.status && (
                                    <p className="text-sm text-destructive">
                                        {errors.status}
                                    </p>
                                )}

                                <p className="text-xs text-muted-foreground">
                                    New payments start as <em>pending</em> and
                                    can be completed once the payment has
                                    cleared.
                                </p>
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="notes">Notes</Label>

                                <Textarea
                                    id="notes"
                                    value={data.notes ?? ""}
                                    onChange={(e) =>
                                        setData("notes", e.target.value || null)
                                    }
                                    placeholder="Additional payment notes..."
                                    rows={5}
                                />

                                {errors.notes && (
                                    <p className="text-sm text-destructive">
                                        {errors.notes}
                                    </p>
                                )}
                            </div>
                        </TabsContent>
                    </Tabs>

                    <DialogFooter className="gap-2 sm:gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={handleReset}
                            disabled={processing}
                        >
                            Reset
                        </Button>

                        <Button
                            type="button"
                            variant="ghost"
                            onClick={onCancel}
                            disabled={processing}
                        >
                            Cancel
                        </Button>

                        <Button type="submit" disabled={processing}>
                            {processing ? (
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            ) : (
                                <Save className="mr-2 h-4 w-4" />
                            )}

                            {isEdit ? "Update Payment" : "Save Payment"}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
