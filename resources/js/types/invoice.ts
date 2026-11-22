// resources/js/types/invoice.ts

import { InertiaFormProps } from "@inertiajs/react";

import type { Payment } from "./payment";

/* =========================================================================
 * Payments
 * -------------------------------------------------------------------------
 * The canonical payment types live in `./payment`. Re-export them here so
 * existing `import { Payment } from "@/types/invoice"` calls keep working,
 * and so `Invoice.payments` uses the same shape as the `/payments` pages.
 *
 * No circular import: `payment.ts` does not import from `invoice.ts`
 * (`InvoiceRef` there is a self-contained interface).
 * ========================================================================= */

export type {
    Payment,
    PaymentStatus,
    PaymentMethodRef as PaymentMethod,
} from "./payment";

/* =========================================================================
 * Invoice status
 * ========================================================================= */

export type InvoiceStatus =
    | "draft"
    | "issued"
    | "partially_paid"
    | "paid"
    | "overdue"
    | "cancelled";

/* =========================================================================
 * Invoice line item (as returned by the API / Inertia props)
 * ========================================================================= */

export interface InvoiceItemModuleRef {
    id: number;
    name: string;
    code: string;
}

export interface InvoiceItem {
    id: number;
    description: string;
    module_id: number | null;
    quantity: number;
    unit_price: number;
    subtotal: number;
    discount_amount: number;
    tax_rate: number;
    tax_amount: number;
    total: number;
    module?: InvoiceItemModuleRef | null;
    created_at: string | null;
    updated_at: string | null;
}

/* =========================================================================
 * Invoice
 * ========================================================================= */

export interface InvoiceTenantRef {
    id: string;
    name: string;
}

export interface Invoice {
    id: number;
    invoice_number: string;
    status: InvoiceStatus;
    description: string | null;
    currency: string;

    invoice_date: string | null;
    due_date: string | null;
    period_start: string | null;
    period_end: string | null;

    formatted_invoice_date: string | null;
    formatted_due_date: string | null;
    formatted_period: string | null;

    subtotal: number;
    discount_total: number;
    tax_total: number;
    total: number;
    amount_paid: number;
    amount_due: number;

    issued_at: string | null;
    paid_at: string | null;
    cancelled_at: string | null;

    tenant?: InvoiceTenantRef | null;
    items?: InvoiceItem[];
    payments?: Payment[];

    created_at: string | null;
    updated_at: string | null;
    deleted_at: string | null;
}

/* =========================================================================
 * Form types (used by components/invoices/invoice-form.tsx + sections/*)
 * ========================================================================= */

/**
 * A single line item in the form state.
 *
 * - `key` is a client-only React list key; it is stripped before submit.
 * - `module_id` is a string in the form (empty string for "none") but may
 *   be a number from the server — callers normalize via `String(...)`.
 */
export interface InvoiceLineInput {
    key: string;
    description: string;
    module_id: string | number | null;
    quantity: number;
    unit_price: number;
    discount_amount: number;
    tax_rate: number;
}

/**
 * Shape of the useForm<InvoiceFormData> payload in InvoiceForm.
 * Note the API expects `items` without the `key` field — see the form's
 * submit handler where `key` is stripped.
 */
export interface InvoiceFormData {
    tenant_id: string | number;
    invoice_number: string;
    invoice_date: string;
    due_date: string;
    period_start: string | null;
    period_end: string | null;
    currency: string;
    description: string | null;
    status: InvoiceStatus;
    items: InvoiceLineInput[];
}

/**
 * Curried `setData` matching Inertia's `useForm().setData` signature.
 * Supports both `setData("field", value)` and `setData({ ...partial })`.
 */
export type SetDataFn<T extends Record<string, any> = InvoiceFormData> =
    InertiaFormProps<T>["setData"];

/* =========================================================================
 * Re-exports for convenience
 * ========================================================================= */

export type { Tenant } from "./tenant";
export type { Module } from "./module";