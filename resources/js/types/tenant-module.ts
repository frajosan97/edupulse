import type { BillingCycle, TenantModuleStatus } from "./enums";
import type { Module } from "./module";
import type { Tenant } from "./tenant";

export interface TenantModuleAssignment {
    id: number;
    tenant_id: string;
    module_id: number;

    student_count: number;
    status: TenantModuleStatus;
    billing_cycle: BillingCycle;

    base_price: string;
    included_students: number;
    per_student_price: string;
    amount: string;

    // ── override columns ──────────────────────────────
    custom_amount: string | null;
    custom_per_student_price: string | null;
    // ──────────────────────────────────────────────────

    activated_at: string | null;
    expires_at: string | null;
    billing_start_date: string | null;
    billing_end_date: string | null;

    created_at: string | null;
    updated_at: string | null;

    tenant?: Tenant;
    module?: Module;
}