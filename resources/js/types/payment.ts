import type { InvoiceStatus, PaymentStatus } from "./enums";

export type { PaymentStatus };

/* -------------------------------------------------------------------------- */
/* Payment method                                                             */
/* -------------------------------------------------------------------------- */

export interface PaymentMethodField {
    key: string;
    label?: string;
    type?: "string" | "number" | "numeric" | "integer" | "email" | "date";
    required?: boolean;
    placeholder?: string;
    options?: { value: string; label: string }[];
}

export interface PaymentMethodConfig {
    fields?: PaymentMethodField[];
}

export interface PaymentMethodRef {
    id: number;
    name: string;
    code: string;
    icon?: string | null;
    config?: PaymentMethodConfig | null;
}

/* -------------------------------------------------------------------------- */
/* Invoice reference                                                          */
/* -------------------------------------------------------------------------- */

export interface InvoiceRef {
    id: number;
    invoice_number: string;

    total: number;
    amount_paid: number | null;
    amount_due: number | null;

    status?: InvoiceStatus;
    currency?: string;

    tenant?: {
        id: number;
        name: string;
    } | null;
}

/* -------------------------------------------------------------------------- */
/* Payment                                                                    */
/* -------------------------------------------------------------------------- */

export type PaymentDetails = Record<string, string | number | null>;

export interface Payment {
    id: number;

    invoice_id: number | null;
    payment_method_id: number | null;

    amount: number;
    payment_date: string | null;

    status: PaymentStatus;

    payment_details: PaymentDetails | null;
    notes: string | null;

    payment_method?: PaymentMethodRef | null;
    invoice?: InvoiceRef | null;

    created_at: string | null;
    updated_at: string | null;
    deleted_at?: string | null;
}

/* -------------------------------------------------------------------------- */
/* Payment form                                                               */
/* -------------------------------------------------------------------------- */

export interface PaymentFormData {
    invoice_id: number | null;
    payment_method_id: number | null;

    amount: number;
    payment_date: string;

    status: PaymentStatus;

    payment_details: PaymentDetails;
    notes: string | null;
}

/* -------------------------------------------------------------------------- */
/* Payment statistics                                                         */
/* -------------------------------------------------------------------------- */

export interface PaymentStats {
    total_collected?: number;
    total_pending?: number;

    completed_count?: number;
    failed_count?: number;
    refunded_count?: number;

    total_count?: number;
}