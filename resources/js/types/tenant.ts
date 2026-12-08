
import type {
    BillingCycle,
    DomainStatus,
    InstitutionType,
    TenantModuleStatus,
    TenantStatus,
} from "./enums";

import type { Invoice } from "./invoice";
import type { Module } from "./module";
import type { Payment } from "./payment";
import type { TenantModuleAssignment } from "./tenant-module";

/* -------------------------------------------------------------------------- */
/*                                Shared Types                                */
/* -------------------------------------------------------------------------- */

export interface LocationRef {
    id: number;
    name: string;
}

export interface TenantDomain {
    id?: number;
    domain: string;
    is_primary: boolean;
    status?: DomainStatus;
    created_at?: string | null;
    updated_at?: string | null;
    auto_generated?: boolean;
    dismissed?: boolean;
}

/* -------------------------------------------------------------------------- */
/*                              Tenant Form Types                             */
/* -------------------------------------------------------------------------- */

export interface TenantModuleSelection {
    module_id: number;
    student_count: number;
    billing_cycle: BillingCycle;
    custom_amount: number | string;
    custom_per_student_price: number | string;
}

export interface TenantFormPayload {
    name: string;
    institution_type: InstitutionType | "";

    contact_name: string;
    email: string;
    billing_email: string;
    phone: string;
    address: string;

    county_id: number | null;
    constituency_id: number | null;
    ward_id: number | null;

    status: TenantStatus;

    domains: TenantDomain[];
    modules: TenantModuleSelection[];
}

/* -------------------------------------------------------------------------- */
/*                            Tenant Module Types                             */
/* -------------------------------------------------------------------------- */

export interface TenantModuleRef
    extends Pick<
        Module,
        | "id"
        | "name"
        | "slug"
        | "code"
        | "icon"
        | "description"
        | "base_price"
        | "included_students"
        | "per_student_price"
        | "max_bill_amount"
    > { }

export interface TenantModule {
    id: number;
    tenant_id: string;
    module_id: number;

    status: TenantModuleStatus;
    student_count: number;
    billing_cycle: BillingCycle;

    custom_amount: number | string;
    custom_per_student_price: number | string;

    activated_at: string | null;
    expires_at: string | null;
    billing_start_date: string | null;
    billing_end_date: string | null;

    module: TenantModuleRef | null;

    created_at: string | null;
    updated_at: string | null;
}

/* -------------------------------------------------------------------------- */
/*                              Billing Summary                               */
/* -------------------------------------------------------------------------- */

export interface BillingBreakdownRow {
    module_id: number;
    module_name: string;
    student_count: number;
    base_price: number | string;
    final_price: number | string;
}

export interface TenantBillingStatus {
    total: number | string;
    breakdown: BillingBreakdownRow[];
}

/* -------------------------------------------------------------------------- */
/*                                Tenant Type                                 */
/* -------------------------------------------------------------------------- */


export interface Tenant {
    id: string;
    name: string;
    institution_type: InstitutionType;

    contact_name: string | null;
    email: string;
    billing_email: string | null;
    phone: string | null;
    address: string | null;
    logo: string | null;

    timezone: string;
    currency: string;

    county_id: number | null;
    constituency_id: number | null;
    ward_id: number | null;

    county?: LocationRef | null;
    constituency?: LocationRef | null;
    ward?: LocationRef | null;

    status: TenantStatus;
    is_active: boolean;
    student_count: number;

    activated_at: string | null;
    suspended_at: string | null;
    cancelled_at: string | null;
    trial_starts_at: string | null;
    trial_ends_at: string | null;

    tenancy_db_connection: string | null;
    tenancy_db_name: string | null;
    tenancy_db_host: string | null;
    tenancy_db_port: number | null;

    created_by: string | null;

    domains?: TenantDomain[];
    modules?: TenantModuleAssignment[];

    invoices?: Invoice[];
    payments?: Payment[];

    billing_status?: TenantBillingStatus;
    modules_count?: number;

    created_at: string | null;
    updated_at: string | null;
    deleted_at: string | null;
}

/* -------------------------------------------------------------------------- */
/*                           Tenant Catalogue Types                           */
/* -------------------------------------------------------------------------- */

export interface ConstituencyRef extends LocationRef {
    county_id: number;
}

export interface WardRef extends LocationRef {
    constituency_id: number;
}

export interface InstitutionTypeOption {
    value: InstitutionType;
    label: string;
}

export interface TenantCatalogue {
    counties: LocationRef[];
    constituencies: ConstituencyRef[];
    wards: WardRef[];
    institutionTypes: InstitutionTypeOption[];
    modules: Module[];
    moduleDependencies: Record<string, string[]>;
    coreModuleCodes: string[];
}
