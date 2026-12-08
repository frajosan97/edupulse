
export type TenantStatus =
    | "pending"
    | "active"
    | "suspended"
    | "cancelled";

export type InstitutionType =
    | "primary"
    | "secondary"
    | "college"
    | "university";

export type BillingCycle =
    | "monthly"
    | "termly"
    | "quarterly"
    | "yearly";

export type TenantModuleStatus =
    | "pending"
    | "active"
    | "inactive"
    | "suspended"
    | "expired";

export type DomainStatus =
    | "pending"
    | "active"
    | "inactive";

export type InvoiceStatus =
    | "draft"
    | "issued"
    | "partially_paid"
    | "paid"
    | "overdue"
    | "cancelled";

export type PaymentStatus =
    | "pending"
    | "completed"
    | "failed"
    | "refunded";

export type ExamStatus =
    | "draft"
    | "scheduled"
    | "in_progress"
    | "published"
    | "archived";

export type StatusColor =
    | "primary"
    | "secondary"
    | "success"
    | "warning"
    | "danger";

export const INVOICE_STATUSES: ReadonlyArray<{
    value: InvoiceStatus;
    label: string;
}> = [
        { value: "draft", label: "Draft" },
        { value: "issued", label: "Issued" },
        { value: "partially_paid", label: "Partially paid" },
        { value: "paid", label: "Paid" },
        { value: "overdue", label: "Overdue" },
        { value: "cancelled", label: "Cancelled" },
    ];