// resources/js/lib/payment-form.ts
import type {
    InvoiceRef,
    Payment,
    PaymentFormData,
    PaymentSettings,
    PaymentSettingsValue,
    PaymentStatus,
    SettingFieldMeta,
    SettingFields,
} from "@/types/payment";

/* -------------------------------------------------------------------------- */
/*                              Formatting                                    */
/* -------------------------------------------------------------------------- */

/**
 * Single source of truth for KES formatting.
 * Must match the formatter used in `payments/index.tsx`.
 */
export const currency = new Intl.NumberFormat("en-KE", {
    style: "currency",
    currency: "KES",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
});

/* -------------------------------------------------------------------------- */
/*                              Dates                                         */
/* -------------------------------------------------------------------------- */

function formatDate(d: Date): string {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
}

export function today(): string {
    return formatDate(new Date());
}

/** Full ISO timestamp, for datetime fields (created_at, confirmed_at…). */
export function nowIso(): string {
    return new Date().toISOString();
}

/**
 * Normalise any date-like value to `YYYY-MM-DD`.
 * Accepts ISO strings, `YYYY-MM-DD`, `YYYY-MM-DDTHH:mm:ss…`, or Date.
 */
export function toDate(value: string | Date | null | undefined): string | null {
    if (!value) return null;
    if (value instanceof Date) {
        return Number.isNaN(value.getTime()) ? null : formatDate(value);
    }
    if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
    const iso = /^(\d{4}-\d{2}-\d{2})T/.exec(value);
    if (iso) return iso[1];
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return null;
    return formatDate(d);
}

/** Human-friendly datetime for display (audit trail). */
export function formatDateTime(
    value: string | Date | null | undefined,
): string {
    if (!value) return "—";
    const d = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(d.getTime())) return "—";
    return d.toLocaleString();
}

/* -------------------------------------------------------------------------- */
/*                              Lookups                                       */
/* -------------------------------------------------------------------------- */

export function findInvoice(
    invoices: InvoiceRef[],
    id: number | null,
): InvoiceRef | null {
    if (id == null) return null;
    return invoices.find((i) => i.id === id) ?? null;
}

/** Remaining balance on an invoice, floored at 0. */
export function invoiceBalance(invoice: InvoiceRef | null | undefined): number {
    if (!invoice) return 0;
    return Math.max(0, Number(invoice.amount_due ?? 0));
}

/* -------------------------------------------------------------------------- */
/*                              Status                                        */
/* -------------------------------------------------------------------------- */

export const PAYMENT_STATUSES: ReadonlyArray<{
    value: PaymentStatus;
    label: string;
}> = [
        { value: "pending", label: "Pending" },
        { value: "completed", label: "Completed" },
        { value: "paid", label: "Paid" },
        { value: "failed", label: "Failed" },
        { value: "refunded", label: "Refunded" },
        { value: "cancelled", label: "Cancelled" },
    ];

/* -------------------------------------------------------------------------- */
/*                     Method-specific settings field map                     */
/* -------------------------------------------------------------------------- */

/**
 * Known settings keys for payment methods. Methods that return a `settings`
 * object with these keys will surface a matching input in Step 3.
 *
 * Extend this map when your backend adds new provider-specific fields.
 */
export const SETTING_FIELDS: SettingFields = {
    phone: {
        label: "Phone number",
        type: "tel",
        required: true,
        placeholder: "+254 7XX XXX XXX",
    },
    account_number: {
        label: "Account number",
        required: true,
        placeholder: "0123456789",
        mono: true,
    },
    transaction_id: {
        label: "Transaction ID",
        required: true,
        placeholder: "e.g. QKJ3XYZ9",
        mono: true,
    },
    reference: {
        label: "Reference",
        placeholder: "Optional reference",
        mono: true,
    },
    paybill: {
        label: "Paybill number",
        required: true,
        placeholder: "247247",
        mono: true,
    },
    till_number: {
        label: "Till number",
        required: true,
        placeholder: "123456",
        mono: true,
    },
    bank_name: {
        label: "Bank name",
        placeholder: "e.g. KCB",
    },
    cheque_number: {
        label: "Cheque number",
        placeholder: "e.g. 000123",
        mono: true,
    },
};

/**
 * Derive a display label for a settings key, preferring `SETTING_FIELDS`
 * metadata and falling back to a title-cased version of the raw key.
 *
 * Keeps `payments/show.tsx` and the form in sync.
 */
export function settingLabel(key: string): string {
    return (
        SETTING_FIELDS[key]?.label ??
        key.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())
    );
}

/* -------------------------------------------------------------------------- */
/*                              Form defaults                                 */
/* -------------------------------------------------------------------------- */

/** Empty default for `useForm`. */
export function emptyPaymentForm(
    defaults: Partial<PaymentFormData> = {},
): PaymentFormData {
    return {
        invoice_id: null,
        payment_method_id: null,
        provider: null,
        provider_transaction_id: null,
        reference: null,
        payer_name: null,
        payer_phone: null,
        currency: "KES",
        amount: 0,
        payment_date: today(),
        status: "completed",
        notes: null,
        settings: {},
        ...defaults,
    };
}

/**
 * Map an existing `Payment` into the editable form shape.
 * Used when `PaymentForm` is opened in `mode="edit"`.
 */
export function paymentToForm(payment: Payment): PaymentFormData {
    return {
        invoice_id: payment.invoice_id ?? null,
        payment_method_id: payment.payment_method_id ?? null,
        provider: payment.provider ?? null,
        provider_transaction_id: payment.provider_transaction_id ?? null,
        reference: payment.reference ?? null,
        payer_name: payment.payer_name ?? null,
        payer_phone: payment.payer_phone ?? null,
        currency: payment.currency ?? "KES",
        amount: Number(payment.amount ?? 0),
        payment_date: toDate(payment.payment_date) ?? today(),
        status: payment.status,
        notes: payment.notes ?? null,
        settings: (payment.settings ?? {}) as PaymentSettings,
    };
}

/* -------------------------------------------------------------------------- */
/*                              Validation                                    */
/* -------------------------------------------------------------------------- */

export type PaymentFormErrors = Partial<Record<
    keyof PaymentFormData | `settings.${string}`,
    string
>>;

/**
 * Validate the form against `SETTING_FIELDS.required` rules.
 * Returns an error map (empty when valid).
 *
 * Server-side validation still runs — this is purely for UX.
 */
export function validatePaymentForm(form: PaymentFormData): PaymentFormErrors {
    const errors: PaymentFormErrors = {};

    if (!form.payment_method_id) {
        errors.payment_method_id = "Select a payment method.";
    }
    if (!form.invoice_id) {
        errors.invoice_id = "Select an invoice.";
    }
    if (!form.amount || Number(form.amount) <= 0) {
        errors.amount = "Amount must be greater than zero.";
    }
    if (!form.payment_date) {
        errors.payment_date = "Payment date is required.";
    }

    // Required settings fields for the selected method.
    for (const [key, value] of Object.entries(form.settings ?? {})) {
        const meta = SETTING_FIELDS[key];
        if (!meta?.required) continue;
        if (value == null || value === "") {
            errors[`settings.${key}`] = `${meta.label} is required.`;
        }
    }

    return errors;
}

/** Coerce arbitrary values into a settings-safe scalar. */
export function coerceSetting(v: unknown): PaymentSettingsValue {
    if (v == null) return null;
    if (typeof v === "string" || typeof v === "number" || typeof v === "boolean") {
        return v;
    }
    return String(v);
}