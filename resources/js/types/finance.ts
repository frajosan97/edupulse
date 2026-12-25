// resources/js/types/finance.ts

/* ------------------------------------------------------------------ */
/*  Shared primitives                                                  */
/* ------------------------------------------------------------------ */

export interface SelectOption<V extends string | number = string | number> {
    value: V;
    label: string;
}

/** Generic option alias — prefer the narrowed variants below. */
export type Option<V extends string | number = string | number> =
    SelectOption<V>;

export type NumberOption = SelectOption<number>;
export type StringOption = SelectOption<string>;

export interface Timestamps {
    created_at: string;
    updated_at?: string;
}

/** Base for simple named + coded entities (categories, aid types, …). */
export interface NamedCodeEntity extends Timestamps {
    id: number;
    name: string;
    code: string;
    description: string | null;
    is_active: boolean;
}

/* ------------------------------------------------------------------ */
/*  Shared filters                                                     */
/* ------------------------------------------------------------------ */

export type TrashedFilter = "" | "only" | "with";
export type SortDir = "asc" | "desc";

export interface BaseFilters {
    search: string;
    sort: string;
    dir: SortDir;
    per_page: number;
}

/** Filter-props shape controllers actually send via `$request->only(...)`. */
export type FilterProps<T extends BaseFilters> = Partial<T>;

/** Shared "active" filter shape used by list endpoints. */
export type ActiveFilter = boolean | string | null;

/* ------------------------------------------------------------------ */
/*  Enums / unions (mirror backend validation + policies)              */
/* ------------------------------------------------------------------ */

export type AccountType =
    | "asset"
    | "liability"
    | "equity"
    | "income"
    | "expense";

export type FinancialAccountType = "cash" | "bank" | "mobile_money";

export type ExpenseStatus =
    | "draft"
    | "pending"
    | "approved"
    | "partially_paid"
    | "paid"
    | "cancelled";

export type JournalEntryStatus = "draft" | "posted" | "reversed";

export type FeeStructureStatus = "draft" | "active" | "inactive";

export type FeeInvoiceStatus =
    | "draft"
    | "issued"
    | "partially_paid"
    | "paid"
    | "cancelled";

export type PaymentStatus = "pending" | "completed" | "failed" | "reversed";

export type StudentCreditStatus =
    | "available"
    | "partially_used"
    | "used"
    | "partially_refunded"
    | "refunded"
    | "cancelled";

export type StudentCreditSourceType =
    | "manual"
    | "payment"
    | "overpayment"
    | "adjustment";

export type RefundStatus =
    | "pending"
    | "approved"
    | "rejected"
    | "processed"
    | "cancelled";

export type RefundMethod =
    | "cash"
    | "bank_transfer"
    | "cheque"
    | "mpesa"
    | "card"
    | "other";

export type BillingBasis =
    | "fixed"
    | "per_student"
    | "per_unit"
    | "per_credit_hour";

export type InstitutionLevel =
    | "primary"
    | "secondary"
    | "college"
    | "university";

/* ------------------------------------------------------------------ */
/*  Payment methods (tenant-defined)                                   */
/* ------------------------------------------------------------------ */

/**
 * Canonical method-type slugs the platform understands.
 * Tenants can create any number of methods, each tagged with one of these
 * `type` values, and the UI adapts fields based on the slug.
 *
 * Keep this union in sync with `config/payment_methods.php` on the backend.
 * If a tenant creates a method with a type not listed here, treat it as
 * an opaque string (the backend still stores/validates it).
 */
export type PaymentMethodType =
    | "mpesa_paybill"
    | "mpesa_till"
    | "bank_manual"
    | "pesapal"
    | "card"
    | "cash"
    | "cheque"
    | "other";

/**
 * A single tenant-configured payment method, as returned to the frontend
 * via `options.payment_methods`. Credentials are never sent to the client.
 */
export interface PaymentMethodOption {
    /** `payment_methods.id` — use as `payment_method_id` on submission. */
    value: number;
    /** Tenant-defined display name, e.g. "M-Pesa Paybill 123456". */
    label: string;
    /** Canonical slug the UI uses to decide which fields to render. */
    type: PaymentMethodType | string;
    /** Whether the tenant marked this as the default method. */
    is_default?: boolean;
}

/**
 * Full tenant payment method record (admin list / edit views).
 * Credentials live server-side only and are not exposed here.
 */
export interface PaymentMethod extends Timestamps {
    id: number;
    type: PaymentMethodType | string;
    name: string;
    is_active: boolean;
    is_default: boolean;
    instructions: string | null;
    sort_order: number;
    /** Present when eager-loaded by admin endpoints. */
    credentials?: Array<{
        id: number;
        key: string;
        is_sensitive?: boolean;
    }>;
}

/** Reference to a `PaymentMethod` embedded in payment entities. */
export interface PaymentMethodRef {
    id: number;
    type: PaymentMethodType | string;
    name: string;
}

/* ------------------------------------------------------------------ */
/*  Shared references                                                  */
/* ------------------------------------------------------------------ */

export interface FinanceStudentRef {
    id: number;
    admission_number: string;
    full_name: string | null;
}

export interface IdNameRef {
    id: number;
    name: string;
}

/** Reference to a `FinancialAccount` embedded in other entities. */
export interface AccountRef {
    id: number;
    name: string;
    account_type: FinancialAccountType;
}

/** Reference to a `ChartOfAccount` embedded in journal lines etc. */
export interface ChartAccountRef {
    id: number;
    account_code?: string;
    code?: string; // some endpoints use `code`, others `account_code`
    name: string;
    account_type?: AccountType;
    type?: AccountType; // journal lines use `type`
}

/* ------------------------------------------------------------------ */
/*  Fee invoices                                                       */
/* ------------------------------------------------------------------ */

export interface FeeInvoiceItem {
    id: number;
    fee_invoice_id?: number;
    fee_structure_item_id?: number | null;
    fee_category_id?: number | null;
    category?: IdNameRef | null;
    description: string;
    quantity: number;
    unit_price: number;
    discount: number;
    tax: number;
    amount: number;
}

export interface FeeInvoiceAdjustment {
    id: number;
    fee_invoice_id?: number;
    student_financial_aid_id?: number | null;
    adjustment_type: string;
    description: string | null;
    amount: number;
    approved_by: number | null;
    approver?: IdNameRef | null;
    approved_at: string | null;
}

export interface FeeInvoice extends Timestamps {
    id: number;
    student_id: number;
    student_fee_assignment_id: number | null;
    academic_year_id: number | null;
    academic_period_id: number | null;
    journal_entry_id?: number | null;
    invoice_number: string;
    invoice_date: string;
    due_date: string | null;
    currency: string;
    subtotal: number;
    discount: number;
    tax: number;
    total: number;
    amount_paid: number;
    balance: number;
    status: FeeInvoiceStatus;
    is_overdue: boolean;
    notes: string | null;
    created_by?: number | null;
    issued_at: string | null;

    // Eager-loaded relations
    student: FinanceStudentRef | null;
    academic_year?: { id: number; name: string; code: string } | null;
    academic_period?: IdNameRef | null;
    items?: FeeInvoiceItem[];
    adjustments?: FeeInvoiceAdjustment[];
}

export interface FeeInvoiceFilters extends BaseFilters {
    status: FeeInvoiceStatus | "overdue" | "";
    student_id: number | null;
    academic_year_id: number | null;
    academic_period_id: number | null;
    trashed: TrashedFilter;
}

export interface FeeInvoiceFormOptions {
    students: NumberOption[];
    fee_structures: NumberOption[];
    academic_years: NumberOption[];
    academic_periods: NumberOption[];
    currencies: StringOption[];
    fee_categories: NumberOption[];
}

/* ------------------------------------------------------------------ */
/*  Payments                                                           */
/* ------------------------------------------------------------------ */

export interface PaymentAllocation {
    id: number;
    fee_invoice_id: number;
    amount: number;
    allocated_at: string | null;
    invoice?: {
        id: number;
        invoice_number: string;
        total: number;
        balance: number;
        status: string;
        due_date?: string | null;
    } | null;
}

export interface Payment extends Timestamps {
    id: number;
    receipt_number: string;
    /** Tenant-configured method this payment went through (null for legacy/manual records). */
    payment_method_id: number | null;
    payment_method: PaymentMethodRef | null;
    reference_number: string | null;
    amount: number;
    allocated_amount: number;
    unallocated_amount: number;
    currency: string;
    status: PaymentStatus;
    paid_at: string | null;
    notes?: string | null;
    student: FinanceStudentRef | null;
    financial_account: AccountRef | null;
    allocations?: PaymentAllocation[];
    credits?: Array<{
        id: number;
        credit_number: string;
        amount: number;
        balance: number;
        currency: string;
    }>;
}

export interface PaymentFilters extends BaseFilters {
    status: PaymentStatus | "";
    payment_method_id: number | null;
    student_id: number | null;
    financial_account_id: number | null;
}

export interface OpenInvoiceRef {
    id: number;
    invoice_number: string;
    balance: number;
    due_date: string | null;
}

export interface PaymentFormOptions {
    students: NumberOption[];
    financial_accounts: NumberOption[];
    /** Tenant-defined methods only. Empty array = tenant hasn't configured any. */
    payment_methods: PaymentMethodOption[];
    currencies: StringOption[];
    /** Keyed by student id (as string, from JSON). */
    open_invoices_by_student: Record<string, OpenInvoiceRef[]>;
}

/* ------------------------------------------------------------------ */
/*  Expenses                                                           */
/* ------------------------------------------------------------------ */

export interface ExpensePaymentRef {
    id: number;
    payment_number: string;
    amount: number;
    paid_at: string | null;
    status: string;
}

export interface Expense extends Timestamps {
    id: number;
    expense_number: string;
    description: string;
    reference_number: string | null;
    expense_date: string;
    subtotal: number;
    tax: number;
    total: number;
    amount_paid: number;
    balance: number;
    currency: string;
    status: ExpenseStatus;
    category: IdNameRef | null;
    vendor: IdNameRef | null;
    payments?: ExpensePaymentRef[];
}

export interface ExpenseFilters extends BaseFilters {
    status: string;
    expense_category_id: number | null;
    vendor_id: number | null;
}

export interface ExpenseFormOptions {
    expense_categories: NumberOption[];
    vendors: NumberOption[];
    currencies: StringOption[];
}

/* ------------------------------------------------------------------ */
/*  Expense categories                                                 */
/* ------------------------------------------------------------------ */

export interface ExpenseCategory extends NamedCodeEntity {
    chart_account_id: number;
    /** Present when the controller eager-loads `chartAccount:id,account_code,name`. */
    chart_account?: {
        id: number;
        account_code: string;
        name: string;
    } | null;
}

export interface ExpenseCategoryFilters extends BaseFilters {
    is_active: ActiveFilter;
}

export interface ExpenseCategoryFormOptions {
    chart_accounts: NumberOption[];
}

/* ------------------------------------------------------------------ */
/*  Fee categories                                                     */
/* ------------------------------------------------------------------ */

export type FeeCategory = NamedCodeEntity;

export interface FeeCategoryFilters extends BaseFilters {
    is_active: ActiveFilter;
}

/* ------------------------------------------------------------------ */
/*  Fee structures                                                     */
/* ------------------------------------------------------------------ */

export interface FeeStructureItem {
    id: number;
    fee_category_id: number | null;
    category: IdNameRef | null;
    description: string;
    billing_basis: BillingBasis;
    amount: number;
    is_mandatory: boolean;
    display_order: number;
}

export interface FeeStructure extends Timestamps {
    id: number;
    academic_year_id: number;
    academic_period_id: number | null;
    programme_id: number | null;
    /** School only — tertiary structures leave this null. */
    class_id: number | null;
    /** School only — optional stream. */
    class_stream_id?: number | null;
    /** Tertiary only — optional course. */
    course_id?: number | null;
    name: string;
    code: string;
    currency: string;
    status: FeeStructureStatus;
    description: string | null;
    total_amount: number;
    items_count?: number;
    academic_year?: { id: number; name: string; code: string };
    academic_period?: IdNameRef;
    class?: IdNameRef;
    programme?: IdNameRef;
    items?: FeeStructureItem[];
}

export interface FeeStructureFilters extends BaseFilters {
    status: FeeStructureStatus | "";
    academic_year_id: number | null;
}

export interface FeeStructureFormOptions {
    institution_level: InstitutionLevel;
    is_school_level: boolean;
    is_tertiary_level: boolean;

    academic_years: NumberOption[];
    academic_periods: NumberOption[];

    // School branch
    classes: Array<NumberOption & { curriculum_code?: string | null }>;
    streams: NumberOption[];

    // Tertiary branch
    programmes: NumberOption[];
    courses: NumberOption[];

    // Shared
    fee_categories: NumberOption[];
    currencies: StringOption[];
    statuses: StringOption[];
    billing_bases: StringOption[];
}

/* ------------------------------------------------------------------ */
/*  Journal entries                                                    */
/* ------------------------------------------------------------------ */

export interface JournalEntryLine {
    id: number;
    description: string;
    debit: number;
    credit: number;
    chart_account: {
        id: number;
        code: string;
        name: string;
        type: AccountType;
    } | null;
}

export interface JournalEntry extends Timestamps {
    id: number;
    entry_number: string;
    entry_date: string;
    description: string;
    source_type: string;
    source_id: number | null;
    status: JournalEntryStatus;
    total_debit: number;
    total_credit: number;
    is_balanced: boolean;
    posted_by: IdNameRef | null;
    posted_at: string | null;
    lines?: JournalEntryLine[];
}

export interface JournalEntryFormOptions {
    chart_accounts: NumberOption[];
    source_types: StringOption[];
}

/* ------------------------------------------------------------------ */
/*  Student credits                                                    */
/* ------------------------------------------------------------------ */

export interface StudentCreditApplication {
    id: number;
    student_credit_id?: number;
    fee_invoice_id: number;
    amount: number;
    applied_at: string | null;
    applied_by?: number | null;
    invoice: {
        id: number;
        invoice_number: string;
        total?: number;
        balance?: number;
        status?: string;
    } | null;
}

export interface StudentCredit extends Timestamps {
    id: number;
    credit_number: string;
    amount: number;
    amount_used: number;
    amount_refunded: number;
    balance: number;
    currency: string;
    source_type: StudentCreditSourceType;
    source_id: number | null;
    status: StudentCreditStatus;
    notes: string | null;
    student: FinanceStudentRef | null;
    payment: {
        id: number;
        receipt_number: string;
        amount: number;
        paid_at?: string | null;
    } | null;
    applications?: StudentCreditApplication[];
    refunds?: Array<{
        id: number;
        refund_number: string;
        amount: number;
        status: string;
    }>;
}

export interface StudentCreditFilters extends BaseFilters {
    status: StudentCreditStatus | "";
    student_id: number | null;
    currency: string | null;
}

export interface StudentCreditFormOptions {
    students: NumberOption[];
    currencies: StringOption[];
    statuses: StringOption[];
    source_types: StringOption[];
}

/* ------------------------------------------------------------------ */
/*  Refunds                                                            */
/* ------------------------------------------------------------------ */

export interface Refund extends Timestamps {
    id: number;
    refund_number: string;
    /** String enum on `refunds.refund_method` — no FK to payment_methods. */
    refund_method: RefundMethod | string;
    reference_number: string | null;
    amount: number;
    currency: string;
    reason: string;
    status: RefundStatus;
    notes: string | null;
    approved_at: string | null;
    processed_at: string | null;
    student: FinanceStudentRef | null;
    financial_account: AccountRef | null;
    credit: {
        id: number;
        credit_number: string;
        balance: number;
        amount?: number;
        currency?: string;
        status?: string;
    } | null;
    journal_entry: {
        id: number;
        entry_number: string;
        status: string;
    } | null;
}

export interface RefundFilters extends BaseFilters {
    status: RefundStatus | "";
    refund_method: string;
    student_id: number | null;
}

export interface RefundFormOptions {
    students: NumberOption[];
    financial_accounts: NumberOption[];
    /** Static string-enum list — values: cash, bank_transfer, cheque, mpesa, card, other. */
    refund_methods: StringOption[];
    currencies: StringOption[];
    credits_by_student: Record<string, RefundCreditOption[]>;
    credit?: {
        id: number;
        credit_number: string;
        balance: number;
        currency: string;
        student_id: number;
        student_label: string | null;
    };
}

export interface RefundCreditOption extends StringOption {
    balance: number;
    currency: string;
    credit_number: string;
}

/* ------------------------------------------------------------------ */
/*  Student fee assignments                                            */
/* ------------------------------------------------------------------ */

export interface StudentFeeAssignmentInvoiceRef {
    id: number;
    invoice_number: string;
    invoice_date: string;
    total: number;
    balance: number;
    status: string;
}

export interface StudentFeeAssignment extends Timestamps {
    id: number;
    academic_year_id: number;
    academic_period_id: number | null;
    status: string;
    assigned_at: string;
    remarks: string | null;
    student: FinanceStudentRef | null;
    fee_structure: {
        id: number;
        name: string;
        code: string;
        currency: string;
        status: string;
    } | null;
    academic_year?: { id: number; name: string; code: string } | null;
    academic_period?: IdNameRef | null;
    invoices?: StudentFeeAssignmentInvoiceRef[];
}

/* ------------------------------------------------------------------ */
/*  Vendors / aid types                                                */
/* ------------------------------------------------------------------ */

export interface FinanceVendor extends NamedCodeEntity {
    contact_person: string | null;
    email: string | null;
    phone: string | null;
    tax_number: string | null;
    address: string | null;
}

export type FinancialAidType = NamedCodeEntity;

/* ------------------------------------------------------------------ */
/*  Chart of accounts                                                  */
/* ------------------------------------------------------------------ */

export interface ChartOfAccount extends Timestamps {
    id: number;
    parent_id: number | null;
    account_code: string;
    name: string;
    account_type: AccountType;
    description: string | null;
    is_system_account: boolean;
    is_active: boolean;
}

export interface ChartOfAccountFilters extends BaseFilters {
    account_type: AccountType | "";
    is_active: ActiveFilter;
}

export interface ChartOfAccountFormOptions {
    parent_accounts: NumberOption[];
}

/* ------------------------------------------------------------------ */
/*  Financial accounts                                                 */
/* ------------------------------------------------------------------ */

export interface FinancialAccount extends Timestamps {
    id: number;
    chart_account_id: number;
    name: string;
    account_type: FinancialAccountType;
    provider: string | null;
    account_number: string | null;
    branch: string | null;
    currency: string;
    is_default: boolean;
    is_active: boolean;
    description: string | null;
}

export interface FinancialAccountFilters extends BaseFilters {
    account_type: FinancialAccountType | "";
    is_active: ActiveFilter;
}

export interface FinancialAccountFormOptions {
    chart_accounts: NumberOption[];
    currencies: StringOption[];
    account_types: StringOption[];
}

/* ------------------------------------------------------------------ */
/*  Misc option refs                                                   */
/* ------------------------------------------------------------------ */

export interface FeeInvoiceOption {
    id: number;
    invoice_number: string;
    balance: number;
    due_date: string | null;
}