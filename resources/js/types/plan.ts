// resources/js/types/plan.ts
import type { BillingCycle, InstitutionType } from "./tenant";

export interface PlanModulePivot {
    id: number;
    plan_id: number;
    module_id: number;
    is_included: boolean;
    price_override: string | null;
    created_at: string | null;
    updated_at: string | null;
}

export interface PlanModule
    extends Pick<
        import("./module").Module,
        | "id"
        | "name"
        | "slug"
        | "code"
        | "icon"
        | "description"
        | "base_price"
        | "included_students"
        | "per_student_price"
        | "min_bill_amount"
        | "max_bill_amount"
        | "period"
        | "featured"
        | "is_active"
    > {
    pivot: PlanModulePivot;
}

export interface Plan {
    id: number;
    name: string;
    slug: string;
    code: string;
    description: string | null;
    institution_type: InstitutionType | null;
    base_price: string;
    included_students: number;
    per_student_price: string;
    min_bill_amount: string | null;
    max_bill_amount: string | null;
    billing_cycle: BillingCycle;
    trial_days: number;
    is_featured: boolean;
    is_active: boolean;
    features: string[] | Record<string, unknown> | null;
    limits: Record<string, unknown> | null;
    created_at: string | null;
    updated_at: string | null;
    deleted_at: string | null;
    modules?: PlanModule[];
    included_modules?: PlanModule[];
    subscriptions?: import("./subscription").Subscription[];
}