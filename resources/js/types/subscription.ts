// resources/js/types/subscription.ts
import type { BillingCycle, SubscriptionStatus } from "./enums";
import type { Invoice } from "./invoice";
import type { Plan } from "./plan";
import type { Tenant } from "./tenant";
import type { TenantModuleAssignment } from "./tenant-module";

/** Mirrors `App\Models\Subscription::CURRENCIES`. */
export type SubscriptionCurrency = "KES" | "USD" | "EUR" | "GBP";

export interface Subscription {
    id: number;
    tenant_id: string;
    plan_id: number | null;
    reference: string;

    status: SubscriptionStatus;
    billing_cycle: BillingCycle;
    currency: SubscriptionCurrency | string;

    // Pricing snapshot — decimal:2 → string in JSON
    subtotal: string;
    discount_total: string;
    tax_total: string;
    total: string;

    // Lifecycle
    starts_at: string | null;
    ends_at: string | null;

    // Trial
    trial_starts_at: string | null;
    trial_ends_at: string | null;

    // Grace
    grace_period_ends_at: string | null;

    // Renewal
    auto_renew: boolean;

    // Cancellation
    cancelled_at: string | null;
    ended_at: string | null;
    cancellation_reason: string | null;

    // Free-form
    metadata: Record<string, unknown> | null;

    // Timestamps
    created_at: string | null;
    updated_at: string | null;
    deleted_at: string | null;

    // Relations (optional — populated when eager-loaded)
    tenant?: Tenant;
    plan?: Plan | null;
    invoices?: Invoice[];
    module_assignments?: TenantModuleAssignment[];
}