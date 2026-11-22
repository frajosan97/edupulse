// resources/js/types/payment.ts

export type PaymentStatus =
    | "pending"
    | "completed"
    | "paid"
    | "failed"
    | "refunded"
    | "cancelled";

export type PaymentSettingsValue = string | number | boolean | null;
export type PaymentSettings = Record<string, PaymentSettingsValue>;

/* -------------------------------------------------------------------------- */
/*                                   Refs                                     */
/* -------------------------------------------------------------------------- */

export interface PaymentMethodRef {
    id: number;
    name: string;
    code: string;
    icon?: string | null;
    /** Arbitrary per-method settings keys the backend expects. */
    settings?: PaymentSettings | null;
}

export interface InvoiceRef {
    id: number;
    invoice_number: string;
    total: number;
    amount_paid: number;
    amount_due: number;
    status: string; // InvoiceStatus — kept loose to avoid circular import
    tenant?: { id: string; name: string } | null;
}

/* -------------------------------------------------------------------------- */
/*                                  Payment                                   */
/* -------------------------------------------------------------------------- */

export interface Payment {
    id: number;
    invoice_id: number | null;
    payment_method_id: number | null;

    provider: string | null;
    provider_transaction_id: string | null;
    reference: string | null;

    payer_name: string | null;
    payer_phone: string | null;

    currency: string;
    amount: number;
    payment_date: string | null;
    formatted_payment_date?: string | null;
    status: PaymentStatus;

    notes: string | null;
    /** Method-specific key/value data (phone, txn id, etc). */
    settings: PaymentSettings;

    payment_method?: PaymentMethodRef | null;
    invoice?: InvoiceRef | null;

    created_at: string | null;
    updated_at: string | null;

    // --- Optional lifecycle timestamps (used in audit trail) ---
    confirmed_at?: string | null;
    processed_at?: string | null;
    cancelled_at?: string | null;
    failed_at?: string | null;
    refunded_at?: string | null;
}

/* -------------------------------------------------------------------------- */
/*                                Form shape                                  */
/* -------------------------------------------------------------------------- */

/** Local form shape for `useForm`. */
export interface PaymentFormData {
    invoice_id: number | null;
    payment_method_id: number | null;

    provider: string | null;
    provider_transaction_id: string | null;
    reference: string | null;
    payer_name: string | null;
    payer_phone: string | null;

    currency: string;
    amount: number;
    payment_date: string;
    status: PaymentStatus;

    notes: string | null;
    settings: PaymentSettings;
}

/* -------------------------------------------------------------------------- */
/*                              Settings meta                                 */
/* -------------------------------------------------------------------------- */

/** Metadata for a single method-specific settings field. */
export interface SettingFieldMeta {
    label: string;
    required?: boolean;
    type?: "text" | "number" | "tel" | "email" | "url";
    placeholder?: string;
    mono?: boolean;
}

/** Map of settings key → field meta, used by the show page + form. */
export type SettingFields = Record<string, SettingFieldMeta>;

/* -------------------------------------------------------------------------- */
/*                                   Stats                                    */
/* -------------------------------------------------------------------------- */

/** Aggregate stats returned by the payments index controller. */
export interface PaymentStats {
    total_collected?: number;
    total_pending?: number;
    completed_count?: number;
    failed_count?: number;
    refunded_count?: number;
    total_count?: number;
}