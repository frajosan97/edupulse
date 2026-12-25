// resources/js/types/invoice.ts

import type { InvoiceStatus } from "./enums";
import type { Payment } from "./payment";

/* -------------------------------------------------------------------------- */
/* Payment status (derived, frontend-only)                                    */
/* -------------------------------------------------------------------------- */

export type InvoicePaymentStatus = "paid" | "partially_paid" | "unpaid";

/* -------------------------------------------------------------------------- */
/* Nested resources                                                           */
/* -------------------------------------------------------------------------- */

export interface InvoiceItemModuleRef {
    id: number;
    name: string;
    code: string;
}

export interface InvoiceItem {
    id: number;
    invoice_id: number;
    module_id: number | null;
    description: string;
    quantity: number;
    unit_price: number;
    discount_amount?: number;
    tax_rate?: number;
    total: number;
    module?: InvoiceItemModuleRef | null;
    created_at: string | null;
}

export interface InvoiceTenantRef {
    id: number;
    name: string;
    email?: string | null;
    phone?: string | null;
    address?: string | null;
}

/* -------------------------------------------------------------------------- */
/* Invoice                                                                    */
/* -------------------------------------------------------------------------- */

export interface Invoice {
    id: number;
    tenant_id: number;
    invoice_number: string;

    invoice_date: string | null;
    due_date: string | null;

    period_start: string | null;
    period_end: string | null;

    currency: string;

    subtotal: number;
    discount: number;
    tax: number;
    total: number;

    /** Only present when the backend ran a `withSum` aggregate (index page). */
    amount_paid?: number | null;
    /** Only present when the backend computed it; otherwise derive on client. */
    amount_due?: number | null;

    status: InvoiceStatus;
    notes: string | null;
    description?: string | null;

    tenant?: InvoiceTenantRef | null;
    items?: InvoiceItem[];
    payments?: Payment[];

    created_at: string | null;
    updated_at: string | null;
}

/* -------------------------------------------------------------------------- */
/* Form types                                                                 */
/* -------------------------------------------------------------------------- */

export interface InvoiceLineInput {
    key: string;
    description: string;
    module_id: string | number | null;
    quantity: number;
    unit_price: number;
    discount_amount: number;
    tax_rate: number;
}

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
 * The `setData` contract used by invoice form tabs.
 *
 * Every tab calls it as `setData(field, value)` — none use the updater
 * overload. Keeping this narrow means `InvoiceForm`'s `setField` helper is
 * directly assignable without casts or a combined setter.
 */
export type SetDataFn<T extends Record<string, any> = InvoiceFormData> = <
    K extends keyof T,
>(
    field: K,
    value: T[K],
) => void;

/* -------------------------------------------------------------------------- */
/* Shared form option types                                                   */
/* -------------------------------------------------------------------------- */

/**
 * Module option passed to the Items tab select.
 * `base_price` can arrive as a string from Laravel decimal casts.
 */
export interface ModuleOption {
    id: number;
    name: string;
    base_price?: string | number | null;
}