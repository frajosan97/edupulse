// resources/js/lib/utils.ts
import type { InertiaLinkProps } from '@inertiajs/react';
import { clsx } from 'clsx';
import type { ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

import type {
    InvoiceItem,
    InvoiceLineInput,
} from '@/types/invoice';

export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}

export function toUrl(url: NonNullable<InertiaLinkProps['href']>): string {
    return typeof url === 'string' ? url : url.url;
}

export function computeModuleAmount(
    module: {
        base_price: string | number;
        included_students: number;
        per_student_price: string | number;
        min_bill_amount?: string | number | null;
        max_bill_amount?: string | number | null;
    },
    studentCount: number,
    priceOverride?: number | null,
): number {
    if (priceOverride != null) {
        return Math.round(Number(priceOverride) * 100) / 100;
    }

    const base = Number(module.base_price);
    const included = Number(module.included_students);
    const perStudent = Number(module.per_student_price);

    const extra = Math.max(0, studentCount - included);
    let amount = base + extra * perStudent;

    if (module.min_bill_amount != null) {
        amount = Math.max(amount, Number(module.min_bill_amount));
    }

    if (module.max_bill_amount != null) {
        amount = Math.min(amount, Number(module.max_bill_amount));
    }

    return Math.round(amount * 100) / 100;
}

export function pluralize(count: number, singular: string, plural: string): string {
    return count === 1 ? singular : plural;
}

export function formatDate(value?: string | null): string {
    if (!value) return "—";
    return new Date(value).toLocaleDateString("en-GB").replace(/\//g, "-");
}

export function formatDateTime(value: string | null): string {
    if (!value) return "—";
    return new Date(value).toLocaleString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
}

export function formatTime(value?: string | null): string {
    if (!value?.trim()) return "—";

    const input = value.trim();

    // Handle database TIME values (HH:mm or HH:mm:ss).
    const timeMatch = input.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/);

    if (timeMatch) {
        const hours = Number(timeMatch[1]);
        const minutes = Number(timeMatch[2]);
        const seconds = Number(timeMatch[3] ?? 0);

        if (
            hours > 23 ||
            minutes > 59 ||
            seconds > 59
        ) {
            return "—";
        }

        const date = new Date(2000, 0, 1, hours, minutes, seconds);

        return date.toLocaleTimeString(undefined, {
            hour: "2-digit",
            minute: "2-digit",
            hour12: true,
        });
    }

    // Handle datetime values, extracting their time.
    const date = new Date(input);

    if (Number.isNaN(date.getTime())) return "—";

    return date.toLocaleTimeString(undefined, {
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
    });
}

export function toNumber(value: string | number | null | undefined): number {
    if (value === null || value === undefined || value === "") return 0;
    const n = typeof value === "number" ? value : Number(value);
    return Number.isFinite(n) ? n : 0;
}

export function formatCurrency(
    amount: string | number | null | undefined,
    currency = "KES",
): string {
    if (amount === null || amount === undefined || amount === "") return "—";
    return new Intl.NumberFormat(undefined, {
        style: "currency",
        currency,
        maximumFractionDigits: 2,
        minimumFractionDigits: 2,
    }).format(toNumber(amount));
}

export function formatMoney(
    amount: number | string | null | undefined,
): string {
    return formatCurrency(amount);
}

export function formatNumber(
    value: string | number | null | undefined,
    decimals = 0,
): string {
    if (value === null || value === undefined || value === "") return "—";
    return new Intl.NumberFormat(undefined, {
        maximumFractionDigits: decimals,
        minimumFractionDigits: decimals,
    }).format(toNumber(value));
}

export function stringToHue(str: string): number {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
        hash = str.charCodeAt(i) + ((hash << 5) - hash);
    }
    return Math.abs(hash) % 360;
}

export function initialsOf(name: string): string {
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return "?";
    if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
    return (
        parts[0].charAt(0) + parts[parts.length - 1].charAt(0)
    ).toUpperCase();
}

export function todayISO(): string {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function isBlank(v: string | null | undefined): boolean {
    return v === null || v === undefined || v.trim() === "";
}

export function nullable(v: string | null | undefined): string | null {
    const t = v?.trim();
    return t ? t : null;
}

export function nullableNum(
    v: string | number | null | undefined,
): number | null {
    if (v === null || v === undefined || String(v).trim() === "") return null;
    const n = Number(v);
    return Number.isFinite(n) ? n : null;
}

export function nullableInt(
    v: string | number | null | undefined,
): number | null {
    const n = nullableNum(v);
    return n !== null && Number.isInteger(n) ? n : null;
}

export function emailDomain(
    email: string | null | undefined,
    fallback = "school.ac.ke",
): string {
    const at = email?.lastIndexOf("@") ?? -1;
    if (at < 0) return fallback;
    const domain = email!.slice(at + 1).trim().toLowerCase();
    return domain || fallback;
}

export function emailLocalPart(input: string | null | undefined): string {
    return (input ?? "").trim().toLowerCase().replace(/[^a-z0-9._-]/g, "");
}

export function buildEmail(
    admissionNumber: string | null | undefined,
    domain: string,
): string {
    const local = emailLocalPart(admissionNumber);
    return local ? `${local}@${domain}` : "";
}

export function humanize(input: string): string {
    return input
        .replace(/[_-]+/g, " ")
        .replace(/\s+/g, " ")
        .trim()
        .replace(/\b\w/g, (c) => c.toUpperCase());
}

/**
 * Return a `YYYY-MM-DD` string for today's date.
 */
export function today(): string {
    return todayISO();
}

/**
 * Return a `YYYY-MM-DD` string `days` from today.
 */
export function inDays(days: number): string {
    const d = new Date();
    d.setDate(d.getDate() + days);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/**
 * Normalize any incoming date value to a `YYYY-MM-DD` string, or `null`.
 * Accepts ISO strings, Date objects, and `YYYY-MM-DD` strings.
 */
export function toDate(
    value: string | Date | null | undefined,
): string | null {
    if (!value) return null;
    if (value instanceof Date) {
        if (Number.isNaN(value.getTime())) return null;
        return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, "0")}-${String(value.getDate()).padStart(2, "0")}`;
    }
    const s = value.trim();
    if (!s) return null;
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
    const d = new Date(s);
    if (Number.isNaN(d.getTime())) return null;
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/* -------------------------------------------------------------------------- */
/*                          Status normalization                              */
/* -------------------------------------------------------------------------- */

/**
 * Coerce any incoming status to a valid invoice status.
 * Unknown values fall back to `"draft"`.
 */
export function normalizeStatus(
    value: string | null | undefined,
): "draft" | "sent" | "paid" | "overdue" | "cancelled" {
    const s = (value ?? "").trim().toLowerCase();
    switch (s) {
        case "draft":
        case "sent":
        case "paid":
        case "overdue":
        case "cancelled":
            return s;
        default:
            return "draft";
    }
}

/* -------------------------------------------------------------------------- */
/*                              Line items                                    */
/* -------------------------------------------------------------------------- */

/** Stable client-only key for a new line. */
function newLineKey(): string {
    return `line-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Build an empty line item ready for editing.
 */
export function emptyLine(): InvoiceLineInput {
    return {
        key: newLineKey(),
        description: "",
        module_id: null,
        quantity: 1,
        unit_price: 0,
        discount_amount: 0,
        tax_rate: 0,
    };
}

/**
 * Convert a persisted `InvoiceItem` (from the model) into an `InvoiceLineInput`
 * suitable for the form.
 */
export function lineFromModel(item: InvoiceItem): InvoiceLineInput {
    return {
        key: newLineKey(),
        description: item.description ?? "",
        module_id: item.module_id ?? null,
        quantity: toNumber(item.quantity),
        unit_price: toNumber(item.unit_price),
        discount_amount: toNumber(item.discount_amount),
        tax_rate: toNumber(item.tax_rate),
    };
}

/* -------------------------------------------------------------------------- */
/*                              Line math                                     */
/* -------------------------------------------------------------------------- */

/**
 * Compute the totals for a single line:
 *   subtotal       = quantity * unit_price
 *   afterDiscount  = subtotal - discount_amount  (floored at 0)
 *   tax            = afterDiscount * (tax_rate / 100)
 *   total          = afterDiscount + tax
 */
export function computeLineTotals(line: {
    quantity: number | string;
    unit_price: number | string;
    discount_amount: number | string;
    tax_rate: number | string;
}): {
    subtotal: number;
    afterDiscount: number;
    tax: number;
    total: number;
} {
    const qty = toNumber(line.quantity);
    const price = toNumber(line.unit_price);
    const discount = toNumber(line.discount_amount);
    const taxRate = toNumber(line.tax_rate);

    const subtotal = qty * price;
    const afterDiscount = Math.max(0, subtotal - discount);
    const tax = afterDiscount * (taxRate / 100);
    const total = afterDiscount + tax;

    return {
        subtotal: round2(subtotal),
        afterDiscount: round2(afterDiscount),
        tax: round2(tax),
        total: round2(total),
    };
}

/**
 * Aggregate all line items into invoice totals.
 */
export function computeInvoiceTotals(
    items: Array<{
        quantity: number | string;
        unit_price: number | string;
        discount_amount: number | string;
        tax_rate: number | string;
    }>,
): {
    subtotal: number;
    discount_total: number;
    tax_total: number;
    total: number;
} {
    let subtotal = 0;
    let discount_total = 0;
    let tax_total = 0;
    let total = 0;

    for (const item of items) {
        const t = computeLineTotals(item);
        subtotal += t.subtotal;
        discount_total += toNumber(item.discount_amount);
        tax_total += t.tax;
        total += t.total;
    }

    return {
        subtotal: round2(subtotal),
        discount_total: round2(discount_total),
        tax_total: round2(tax_total),
        total: round2(total),
    };
}

function round2(n: number): number {
    return Math.round(n * 100) / 100;
}

export function findInvoice<T extends { id: number }>(
    invoices: readonly T[],
    id: number | null,
): T | null {
    if (!id) return null;
    return invoices.find((invoice) => invoice.id === id) ?? null;
}