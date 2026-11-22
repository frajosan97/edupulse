// resources/js/lib/invoice-form.ts
import type { InvoiceLineInput, InvoiceStatus } from "@/types/invoice";

/** KES currency formatter shared by invoice UI. */
export const currency = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "KES",
    maximumFractionDigits: 2,
});

/* -------------------------------------------------------------------------- */
/*                            Keys                                            */
/* -------------------------------------------------------------------------- */

let __lineKey = 0;

/** Generate a stable, unique client-side key for a form line item. */
export function nextLineKey(): string {
    __lineKey += 1;
    return `line-${Date.now()}-${__lineKey}`;
}

/* -------------------------------------------------------------------------- */
/*                            Dates                                           */
/* -------------------------------------------------------------------------- */

/** Format a `Date` to `YYYY-MM-DD` using **local** time. */
function formatDate(d: Date): string {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
}

/** Today's date as `YYYY-MM-DD` (local). */
export function today(): string {
    return formatDate(new Date());
}

/** `n` days from today as `YYYY-MM-DD` (local). Negative values go back. */
export function inDays(n: number): string {
    const d = new Date();
    d.setDate(d.getDate() + n);
    return formatDate(d);
}

/**
 * Coerce any date-ish value to `YYYY-MM-DD`, or return `null`.
 *
 * Handles:
 * - `"2024-05-01"`        → `"2024-05-01"`
 * - `"2024-05-01T12:34Z"` → `"2024-05-01"`
 * - `null` / `undefined`  → `null`
 * - invalid strings       → `null`
 */
export function toDate(value: string | null | undefined): string | null {
    if (!value) return null;

    // Already in YYYY-MM-DD?
    if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;

    // ISO datetime — take the date portion (avoids TZ shifting for naive strings)
    const iso = /^(\d{4}-\d{2}-\d{2})T/.exec(value);
    if (iso) return iso[1];

    // Fallback: let JS parse it
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return null;
    return formatDate(d);
}

/* -------------------------------------------------------------------------- */
/*                            Status                                          */
/* -------------------------------------------------------------------------- */

/**
 * All invoice statuses with display labels.
 * Single source of truth for selects, badges, and validation.
 */
export const INVOICE_STATUSES: ReadonlyArray<{
    value: InvoiceStatus;
    label: string;
}> = [
    { value: "draft", label: "Draft" },
    { value: "issued", label: "Issued" },
    { value: "partially_paid", label: "Partially Paid" },
    { value: "paid", label: "Paid" },
    { value: "overdue", label: "Overdue" },
    { value: "cancelled", label: "Cancelled" },
] as const;

/** Fast membership check for `normalizeStatus`. */
const VALID_STATUSES: readonly InvoiceStatus[] = INVOICE_STATUSES.map(
    (s) => s.value,
);

/**
 * Normalize an arbitrary status value to a valid `InvoiceStatus`.
 * Falls back to `"draft"` for anything unrecognized (including null/undefined).
 */
export function normalizeStatus(
    status: InvoiceStatus | string | null | undefined,
): InvoiceStatus {
    return VALID_STATUSES.includes(status as InvoiceStatus)
        ? (status as InvoiceStatus)
        : "draft";
}

/* -------------------------------------------------------------------------- */
/*                            Line items                                      */
/* -------------------------------------------------------------------------- */

/** Create an empty editable line item with a fresh key. */
export function emptyLine(): InvoiceLineInput {
    return {
        key: nextLineKey(),
        description: "",
        module_id: null,
        quantity: 1,
        unit_price: 0,
        discount_amount: 0,
        tax_rate: 0,
    };
}

/**
 * Map an API `InvoiceItem` to an editable `InvoiceLineInput`.
 * Accepts only the fields needed for editing — safe to pass the full model.
 */
export function lineFromModel(item: {
    description: string;
    module_id: number | null;
    quantity: number;
    unit_price: number;
    discount_amount: number;
    tax_rate: number;
}): InvoiceLineInput {
    return {
        key: nextLineKey(),
        description: item.description ?? "",
        module_id: item.module_id ?? null,
        quantity: item.quantity ?? 1,
        unit_price: item.unit_price ?? 0,
        discount_amount: item.discount_amount ?? 0,
        tax_rate: item.tax_rate ?? 0,
    };
}

/* -------------------------------------------------------------------------- */
/*                            Totals                                          */
/* -------------------------------------------------------------------------- */

/**
 * Compute line-item totals mirroring the backend.
 *
 * Order of operations:
 *   1. `subtotal = quantity * unit_price`
 *   2. `discountable = subtotal - discount_amount`
 *   3. `tax = discountable * (tax_rate / 100)`
 *   4. `total = discountable + tax`
 */
export function computeLineTotals(line: InvoiceLineInput): {
    subtotal: number;
    discountable: number;
    tax_amount: number;
    total: number;
} {
    const subtotal = (line.quantity || 0) * (line.unit_price || 0);
    const discountable = Math.max(0, subtotal - (line.discount_amount || 0));
    const tax_amount = discountable * ((line.tax_rate || 0) / 100);
    const total = discountable + tax_amount;

    return { subtotal, discountable, tax_amount, total };
}

export type LineTotals = ReturnType<typeof computeLineTotals>;
export type InvoiceTotalsResult = ReturnType<typeof computeInvoiceTotals>;

/** Sum aggregate totals across all line items. */
export function computeInvoiceTotals(lines: InvoiceLineInput[]): {
    subtotal: number;
    discount_total: number;
    tax_total: number;
    total: number;
} {
    let subtotal = 0;
    let discount_total = 0;
    let tax_total = 0;

    for (const line of lines) {
        const t = computeLineTotals(line);
        subtotal += t.subtotal;
        discount_total += line.discount_amount || 0;
        tax_total += t.tax_amount;
    }

    const total = subtotal - discount_total + tax_total;
    return { subtotal, discount_total, tax_total, total };
}