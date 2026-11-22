// resources/js/components/payments/payment-form.tsx
import { useForm } from "@inertiajs/react";
import React, { useEffect, useMemo, useRef } from "react";
import { toast } from "sonner";
import { AlertCircle, CheckCircle2, Info, Loader2, Save } from "lucide-react";

import { Field } from "@/components/input-form-field";
import { Button } from "@/components/ui/button";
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
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

// Wayfinder route helpers
import {
    store as paymentsStore,
    update as paymentsUpdate,
} from "@/routes/payments";

import {
    currency,
    findInvoice,
    PAYMENT_STATUSES,
    SETTING_FIELDS,
    toDate,
    today,
} from "@/lib/payment-form";

import type {
    InvoiceRef,
    Payment,
    PaymentFormData,
    PaymentMethodRef,
    PaymentSettings,
    PaymentSettingsValue,
    PaymentStatus,
} from "@/types/payment";

/* -------------------------------------------------------------------------- */
/*                                   Props                                    */
/* -------------------------------------------------------------------------- */

interface Props {
    payment?: Payment;
    mode: "create" | "edit";
    invoices?: InvoiceRef[];
    paymentMethods?: PaymentMethodRef[];
    defaultInvoiceId?: number;
    onSuccess?: () => void;
    onCancel?: () => void;
}

/* -------------------------------------------------------------------------- */
/*                                 Component                                  */
/* -------------------------------------------------------------------------- */

export function PaymentForm({
    payment,
    mode,
    invoices = [],
    paymentMethods = [],
    defaultInvoiceId,
    onSuccess,
    onCancel,
}: Props) {
    const isEdit = mode === "edit" && !!payment;

    const { data, setData, post, put, processing, errors, reset } =
        useForm<PaymentFormData>({
            invoice_id: payment?.invoice_id ?? defaultInvoiceId ?? null,
            payment_method_id: payment?.payment_method_id ?? null,

            provider: payment?.provider ?? null,
            provider_transaction_id: payment?.provider_transaction_id ?? null,
            reference: payment?.reference ?? null,
            payer_name: payment?.payer_name ?? null,
            payer_phone: payment?.payer_phone ?? null,

            currency: payment?.currency ?? "KES",
            amount: payment?.amount ?? 0,
            payment_date: toDate(payment?.payment_date) ?? today(),
            status: payment?.status ?? "completed",

            notes: payment?.notes ?? null,
            settings: payment?.settings ?? {},
        });

    /* ---------------------------- derived state --------------------------- */

    const errorCount = Object.keys(errors).length;

    const selectedInvoice = useMemo(
        () => findInvoice(invoices, data.invoice_id),
        [invoices, data.invoice_id],
    );

    const selectedMethod = useMemo(
        () =>
            data.payment_method_id
                ? (paymentMethods.find(
                      (m) => m.id === data.payment_method_id,
                  ) ?? null)
                : null,
        [paymentMethods, data.payment_method_id],
    );

    const methodSettingsKeys = useMemo(() => {
        if (!selectedMethod?.settings) return [];
        return Object.keys(selectedMethod.settings).filter(
            (k) => SETTING_FIELDS[k],
        );
    }, [selectedMethod]);

    /* Auto-fill amount from invoice (create mode only). */
    const lastInvoiceRef = useRef<number | null>(null);
    useEffect(() => {
        if (isEdit) return;
        if (data.invoice_id === lastInvoiceRef.current) return;
        lastInvoiceRef.current = data.invoice_id;
        if (selectedInvoice && data.amount === 0) {
            setData("amount", selectedInvoice.amount_due);
        }
    }, [data.invoice_id, selectedInvoice, isEdit, setData, data.amount]);

    /* Single toast when the error set changes. */
    const sig = JSON.stringify(errors);
    const lastSig = useRef("");
    useEffect(() => {
        if (sig === lastSig.current) return;
        lastSig.current = sig;
        if (errorCount === 0) return;
        toast.error(
            errorCount === 1
                ? "Please fix 1 field before submitting."
                : `Please fix ${errorCount} fields before submitting.`,
            {
                description: Object.values(errors).slice(0, 3).join("\n"),
            },
        );
    }, [sig, errorCount, errors]);

    /* ---------------------------- mutators -------------------------------- */

    /**
     * Update one key in `settings`, preserving the rest.
     *
     * Uses mutate-a-copy instead of `{ ...data.settings, [key]: value }`
     * because a computed string key in a spread widens the resulting
     * index signature to `unknown` — which is not assignable to
     * `PaymentSettings`.
     */
    const updateSetting = (key: string, value: PaymentSettingsValue) => {
        const next: PaymentSettings = { ...data.settings };
        next[key] = value;
        setData("settings", next);
    };

    /** Select a method and reset its settings in one update. */
    const selectMethod = (id: number) => {
        setData((current) => ({
            ...current,
            payment_method_id: id,
            settings: {},
        }));
    };

    /* ------------------------------ submit -------------------------------- */

    const submit = (e: React.FormEvent) => {
        e.preventDefault();

        if (!data.invoice_id) {
            toast.error("Please select an invoice.");
            return;
        }
        if (!data.payment_method_id) {
            toast.error("Please select a payment method.");
            return;
        }
        if (data.amount <= 0) {
            toast.error("Amount must be greater than zero.");
            return;
        }

        const missing = methodSettingsKeys.filter((key) => {
            const meta = SETTING_FIELDS[key];
            return meta?.required && !data.settings[key];
        });

        if (missing.length > 0) {
            toast.error("Missing required fields for this method.", {
                description: missing
                    .map((f) => SETTING_FIELDS[f]?.label ?? f)
                    .join(", "),
            });
            return;
        }

        const opts = {
            preserveScroll: true,
            onSuccess: () => {
                reset();
                toast.success(
                    isEdit ? "Payment updated." : "Payment recorded.",
                );
                onSuccess?.();
            },
            onError: (serverErrors: Record<string, string>) =>
                toast.error("Please fix the highlighted fields.", {
                    description: Object.values(serverErrors)
                        .slice(0, 3)
                        .join("\n"),
                }),
        };

        if (isEdit && payment) {
            put(paymentsUpdate(payment.id).url, opts);
        } else {
            post(paymentsStore().url, opts);
        }
    };

    /* ------------------------------ render -------------------------------- */

    return (
        <form onSubmit={submit} className="w-full min-w-0 space-y-8">
            {errorCount > 0 && (
                <div
                    role="alert"
                    className="flex items-start gap-2 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-sm text-rose-700 dark:text-rose-300"
                >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <div className="min-w-0">
                        <strong className="block">
                            Please fix {errorCount} field
                            {errorCount === 1 ? "" : "s"}:
                        </strong>
                        <ul className="mt-1 list-disc pl-5">
                            {Object.entries(errors).map(([field, msg]) => (
                                <li key={field}>
                                    <span className="font-mono text-xs">
                                        {field}
                                    </span>
                                    : {msg}
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>
            )}

            {/* STEP 1 — INVOICE */}
            <Step
                number={1}
                title="Select invoice"
                description="Which invoice is this payment settling?"
                done={!!data.invoice_id}
            >
                <div className="space-y-3">
                    <div className="max-w-xl">
                        <Label className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                            Invoice
                        </Label>
                        <Select
                            value={data.invoice_id?.toString() ?? ""}
                            onValueChange={(v) => {
                                const id = Number(v);
                                const inv = invoices.find((i) => i.id === id);
                                setData("invoice_id", id);
                                if (inv && data.amount === 0) {
                                    setData("amount", inv.amount_due);
                                }
                            }}
                            disabled={isEdit}
                        >
                            <SelectTrigger className="mt-1 h-10 w-full bg-white">
                                <SelectValue placeholder="Select an outstanding invoice…" />
                            </SelectTrigger>
                            <SelectContent>
                                {invoices.length === 0 ? (
                                    <div className="px-3 py-2 text-xs text-muted-foreground">
                                        No outstanding invoices
                                    </div>
                                ) : (
                                    invoices.map((inv) => (
                                        <SelectItem
                                            key={inv.id}
                                            value={inv.id.toString()}
                                        >
                                            {inv.invoice_number} —{" "}
                                            {currency.format(inv.amount_due)}{" "}
                                            due
                                        </SelectItem>
                                    ))
                                )}
                            </SelectContent>
                        </Select>
                        {errors.invoice_id && (
                            <p className="mt-1 text-xs text-destructive">
                                {errors.invoice_id}
                            </p>
                        )}
                    </div>

                    {selectedInvoice && (
                        <div className="max-w-xl rounded-lg border bg-muted/40 p-4">
                            <div className="grid grid-cols-3 gap-4 text-sm">
                                <div>
                                    <p className="text-xs text-muted-foreground">
                                        Total
                                    </p>
                                    <p className="font-medium">
                                        {currency.format(selectedInvoice.total)}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-xs text-muted-foreground">
                                        Paid
                                    </p>
                                    <p className="font-medium">
                                        {currency.format(
                                            selectedInvoice.amount_paid,
                                        )}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-xs text-muted-foreground">
                                        Due
                                    </p>
                                    <p className="font-semibold text-primary">
                                        {currency.format(
                                            selectedInvoice.amount_due,
                                        )}
                                    </p>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </Step>

            {/* STEP 2 — METHOD + AMOUNT */}
            <Step
                number={2}
                title="Payment method & amount"
                description="How the funds were collected."
                done={!!data.payment_method_id && data.amount > 0}
            >
                <div className="space-y-4">
                    <div>
                        <Label className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                            Payment Method
                        </Label>
                        <div className="mt-1.5 flex flex-wrap gap-2">
                            {paymentMethods.map((m) => {
                                const active = data.payment_method_id === m.id;
                                return (
                                    <button
                                        key={m.id}
                                        type="button"
                                        onClick={() => selectMethod(m.id)}
                                        className={cn(
                                            "flex items-center gap-2 rounded-lg border px-4 py-3 text-left transition-colors",
                                            active
                                                ? "border-primary bg-primary/5 ring-1 ring-primary/30"
                                                : "border-input bg-background hover:bg-muted/50",
                                        )}
                                    >
                                        {m.icon && (
                                            <span className="text-lg leading-none">
                                                {m.icon}
                                            </span>
                                        )}
                                        <span className="whitespace-nowrap text-sm font-medium text-foreground">
                                            {m.name}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>
                        {errors.payment_method_id && (
                            <p className="mt-1 text-xs text-destructive">
                                {errors.payment_method_id}
                            </p>
                        )}
                    </div>

                    <div className="grid grid-cols-1 gap-4 rounded-lg border bg-muted/20 p-4 sm:grid-cols-3">
                        <Field label="Amount" error={errors.amount}>
                            <Input
                                type="number"
                                step="0.01"
                                min={0}
                                value={data.amount}
                                onChange={(e) =>
                                    setData(
                                        "amount",
                                        parseFloat(e.target.value) || 0,
                                    )
                                }
                                disabled={isEdit}
                                className="h-10 bg-white"
                            />
                            {selectedInvoice && (
                                <p className="mt-1 text-xs text-muted-foreground">
                                    Max:{" "}
                                    {currency.format(
                                        selectedInvoice.amount_due,
                                    )}{" "}
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setData(
                                                "amount",
                                                selectedInvoice.amount_due,
                                            )
                                        }
                                        className="font-medium text-primary hover:underline"
                                    >
                                        (Pay full)
                                    </button>
                                </p>
                            )}
                        </Field>
                        <Field label="Payment Date" error={errors.payment_date}>
                            <Input
                                type="date"
                                value={data.payment_date}
                                onChange={(e) =>
                                    setData("payment_date", e.target.value)
                                }
                                className="h-10 bg-white"
                            />
                        </Field>
                        <div>
                            <Label className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                                Status
                            </Label>
                            <Select
                                value={data.status}
                                onValueChange={(v) =>
                                    setData("status", v as PaymentStatus)
                                }
                            >
                                <SelectTrigger className="mt-1 h-10 bg-white">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {PAYMENT_STATUSES.map((s) => (
                                        <SelectItem
                                            key={s.value}
                                            value={s.value}
                                        >
                                            {s.label}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            {errors.status && (
                                <p className="mt-1 text-xs text-destructive">
                                    {errors.status}
                                </p>
                            )}
                        </div>
                    </div>
                </div>
            </Step>

            {/* STEP 3 — METHOD-SPECIFIC DETAILS */}
            {selectedMethod && methodSettingsKeys.length > 0 && (
                <Step
                    number={3}
                    title={`${selectedMethod.name} details`}
                    description={`Enter the ${selectedMethod.name} reference details below.`}
                    done={methodSettingsKeys.every(
                        (k) =>
                            !SETTING_FIELDS[k]?.required || !!data.settings[k],
                    )}
                >
                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                            {methodSettingsKeys.map((key) => {
                                const meta = SETTING_FIELDS[key];
                                const fieldError =
                                    errors[
                                        `settings.${key}` as keyof typeof errors
                                    ];
                                return (
                                    <Field
                                        key={key}
                                        label={
                                            meta.label +
                                            (meta.required ? " *" : "")
                                        }
                                        error={fieldError}
                                    >
                                        <Input
                                            type={meta.type ?? "text"}
                                            value={String(
                                                data.settings[key] ?? "",
                                            )}
                                            onChange={(e) =>
                                                updateSetting(
                                                    key,
                                                    meta.type === "number"
                                                        ? Number(
                                                              e.target.value,
                                                          ) || 0
                                                        : e.target.value,
                                                )
                                            }
                                            placeholder={meta.placeholder}
                                            className={cn(
                                                "bg-white",
                                                meta.mono && "font-mono",
                                            )}
                                        />
                                    </Field>
                                );
                            })}
                        </div>
                    </div>
                </Step>
            )}

            {/* STEP 4 — PAYER + NOTES */}
            <Step
                number={selectedMethod && methodSettingsKeys.length > 0 ? 4 : 3}
                title="Payer & notes"
                description="Who paid, and any internal notes for the ledger."
            >
                <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Payer name" error={errors.payer_name}>
                        <Input
                            value={data.payer_name ?? ""}
                            onChange={(e) =>
                                setData("payer_name", e.target.value || null)
                            }
                            placeholder="Name on the payment"
                            className="bg-white"
                        />
                    </Field>
                    <Field label="Payer phone" error={errors.payer_phone}>
                        <Input
                            type="tel"
                            value={data.payer_phone ?? ""}
                            onChange={(e) =>
                                setData("payer_phone", e.target.value || null)
                            }
                            placeholder="+254 7XX XXX XXX"
                            className="bg-white"
                        />
                    </Field>
                    <div className="sm:col-span-2">
                        <Label className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                            Notes
                        </Label>
                        <Textarea
                            value={data.notes ?? ""}
                            onChange={(e) =>
                                setData("notes", e.target.value || null)
                            }
                            rows={3}
                            placeholder="Internal notes — reconciliation reference, follow-up, etc."
                            className="mt-1 resize-none bg-white"
                        />
                        {errors.notes && (
                            <p className="mt-1 text-xs text-destructive">
                                {errors.notes}
                            </p>
                        )}
                    </div>
                </div>
            </Step>

            {/* SUMMARY */}
            {selectedInvoice && data.amount > 0 && (
                <div className="flex items-start gap-2 rounded-lg border bg-muted/40 p-3 text-sm">
                    <Info className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                    <div className="min-w-0 flex-1">
                        <div className="font-medium text-foreground">
                            {currency.format(data.amount)} against{" "}
                            {selectedInvoice.invoice_number}
                        </div>
                        <div className="text-xs text-muted-foreground">
                            {selectedInvoice.amount_due - data.amount > 0
                                ? `${currency.format(selectedInvoice.amount_due - data.amount)} will remain outstanding.`
                                : data.amount > selectedInvoice.amount_due
                                  ? `Overpayment of ${currency.format(data.amount - selectedInvoice.amount_due)} — confirm this is intended.`
                                  : "This settles the invoice in full."}
                        </div>
                    </div>
                    {data.amount >= selectedInvoice.amount_due && (
                        <Badge
                            variant="default"
                            className="shrink-0 gap-1 bg-emerald-600 hover:bg-emerald-600"
                        >
                            <CheckCircle2 className="h-3 w-3" />
                            Settles
                        </Badge>
                    )}
                </div>
            )}

            {/* ACTIONS */}
            <div className="flex flex-col-reverse gap-2 border-t pt-4 sm:flex-row sm:items-center sm:justify-between">
                <Button
                    type="button"
                    variant="outline"
                    onClick={onCancel}
                    disabled={processing}
                >
                    Cancel
                </Button>
                <div className="flex flex-col-reverse gap-2 sm:flex-row">
                    <Button
                        type="button"
                        variant="ghost"
                        onClick={() => {
                            reset();
                            toast.info("Form reset.");
                        }}
                        disabled={processing}
                    >
                        Reset
                    </Button>
                    <Button type="submit" disabled={processing}>
                        {processing ? (
                            <>
                                <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
                                Saving…
                            </>
                        ) : (
                            <>
                                <Save className="mr-1.5 h-4 w-4" />
                                {isEdit
                                    ? "Save changes"
                                    : `Record ${currency.format(data.amount)}`}
                            </>
                        )}
                    </Button>
                </div>
            </div>
        </form>
    );
}

/* -------------------------------------------------------------------------- */
/*                                Sub-component                               */
/* -------------------------------------------------------------------------- */

function Step({
    number,
    title,
    description,
    done,
    children,
}: {
    number: number;
    title: string;
    description: string;
    done?: boolean;
    children: React.ReactNode;
}) {
    return (
        <div className="relative">
            <div className="mb-3 flex items-start gap-3">
                <div
                    className={cn(
                        "flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold shadow-sm",
                        done
                            ? "bg-emerald-600 text-white"
                            : "border bg-muted text-muted-foreground",
                    )}
                >
                    {done ? <CheckCircle2 className="h-4 w-4" /> : number}
                </div>
                <div className="min-w-0 flex-1 pt-0.5">
                    <h3 className="text-sm font-semibold text-foreground">
                        {title}
                    </h3>
                    <p className="text-xs text-muted-foreground">
                        {description}
                    </p>
                </div>
            </div>
            <div className="ml-3.5 border-l-2 border-muted pb-2 pl-10">
                {children}
            </div>
        </div>
    );
}
