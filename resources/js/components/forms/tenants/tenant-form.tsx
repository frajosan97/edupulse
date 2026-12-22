// resources/js/components/tenants/tenant-form.tsx
import { Head, Link, useForm, usePage } from "@inertiajs/react";
import {
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
    type FormEvent,
} from "react";
import { toast } from "sonner";
import {
    Building2,
    Globe,
    Layers,
    Loader2,
    MapPin,
    Save,
    UserRound,
    X,
} from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { FormErrors } from "@/components/form-errors";
import { Button } from "@/components/ui/button";
import {
    FormFooter,
    TabbedForm,
    useTabbedForm,
    type FormTab,
} from "@/components/forms";

import {
    index as tenantsIndex,
    store as tenantsStore,
    update as tenantsUpdate,
} from "@/routes/tenants";

import { BasicTab } from "./form-tabs/basic-tab";
import { DomainsTab } from "./form-tabs/domains-tab";
import { LocationTab } from "./form-tabs/location-tab";
import { ModulesTab } from "./form-tabs/modules-tab";

import type { InstitutionType, TenantStatus } from "@/types/enums";
import type { Module, Tenant } from "@/types";

import type {
    LocationRef,
    TenantDomain,
    TenantFormPayload,
    TenantModuleSelection,
} from "@/types/tenant";

/* -------------------------------------------------------------------------- */
/*                                   Types                                    */
/* -------------------------------------------------------------------------- */

export type TabKey = "basic" | "domains" | "location" | "modules";

export interface LocationOption extends LocationRef {
    county_id?: number;
    constituency_id?: number;
}

export interface InstitutionTypeOption {
    value: InstitutionType;
    label: string;
}

interface Props {
    tenant?: Tenant;
    mode?: "create" | "edit";
    modules?: Module[];
    counties?: LocationOption[];
    constituencies?: LocationOption[];
    wards?: LocationOption[];
    institutionTypes?: InstitutionTypeOption[];
    moduleDependencies?: Record<string, string[]>;
    coreModuleCodes?: string[];
    flash?: {
        success?: string | null;
        error?: string | null;
    };
}

/* -------------------------------------------------------------------------- */
/*                                  Helpers                                   */
/* -------------------------------------------------------------------------- */

function toNumber(value: number | string | null | undefined): number {
    const number = Number(value);

    return Number.isFinite(number) ? Math.max(0, number) : 0;
}

function getInitialModules(tenant?: Tenant): TenantModuleSelection[] {
    return (tenant?.modules ?? [])
        .filter((assignment) => Boolean(assignment?.module_id))
        .map((assignment) => ({
            module_id: Number(assignment.module_id),
            student_count: toNumber(
                assignment.student_count ?? tenant?.student_count ?? 0,
            ),
            billing_cycle: assignment.billing_cycle ?? "yearly",
            custom_amount: toNumber(assignment.custom_amount),
            custom_per_student_price: toNumber(
                assignment.custom_per_student_price,
            ),
        }));
}

function getInitialDomains(tenant?: Tenant): TenantDomain[] {
    return (tenant?.domains ?? []).map((domain) => ({
        id: domain.id,
        domain: domain.domain,
        is_primary: Boolean(domain.is_primary),
        status: domain.status,
    }));
}

function getInitialStatus(tenant?: Tenant): TenantStatus {
    const status = tenant?.status;

    return status === "active" ||
        status === "suspended" ||
        status === "cancelled" ||
        status === "pending"
        ? status
        : "pending";
}

function getInitialInstitutionType(tenant?: Tenant): InstitutionType | "" {
    const type = tenant?.institution_type;

    return type === "primary" ||
        type === "secondary" ||
        type === "college" ||
        type === "university"
        ? type
        : "";
}

function tabForError(field: string): TabKey | null {
    if (
        [
            "name",
            "institution_type",
            "contact_name",
            "email",
            "billing_email",
            "phone",
            "address",
            "status",
        ].includes(field)
    ) {
        return "basic";
    }

    if (field === "domains" || field.startsWith("domains.")) {
        return "domains";
    }

    if (["county_id", "constituency_id", "ward_id"].includes(field)) {
        return "location";
    }

    if (field === "modules" || field.startsWith("modules.")) {
        return "modules";
    }

    return null;
}

/* -------------------------------------------------------------------------- */
/*                                 Component                                  */
/* -------------------------------------------------------------------------- */

export function TenantForm({
    tenant,
    mode = tenant ? "edit" : "create",
    modules = [],
    counties = [],
    constituencies = [],
    wards = [],
    flash,
}: Props) {
    const isEdit = mode === "edit" && Boolean(tenant);

    const pageProps = usePage().props as {
        flash?: {
            success?: string | null;
            error?: string | null;
        };
    };

    const effectiveFlash = flash ?? pageProps.flash;

    const { data, setData, post, put, processing, errors, reset, transform } =
        useForm<TenantFormPayload>({
            name: tenant?.name ?? "",
            institution_type: getInitialInstitutionType(tenant),

            contact_name: tenant?.contact_name ?? "",
            email: tenant?.email ?? "",
            billing_email: tenant?.billing_email ?? "",
            phone: tenant?.phone ?? "",
            address: tenant?.address ?? "",

            county_id: tenant?.county_id ?? null,
            constituency_id: tenant?.constituency_id ?? null,
            ward_id: tenant?.ward_id ?? null,

            status: getInitialStatus(tenant),

            domains: getInitialDomains(tenant),
            modules: getInitialModules(tenant),
        });

    const submittedOnce = useRef(false);

    const [tab, setTab] = useState<TabKey>("basic");

    const err = useMemo(
        () => (errors as Record<string, string | undefined>) || {},
        [errors],
    );

    /* ---------------------------------------------------------------------- */
    /*                                 Tabs                                   */
    /* ---------------------------------------------------------------------- */

    const tabs = useMemo<FormTab<TabKey>[]>(
        () => [
            {
                key: "basic",
                label: "Basic Info",
                description: "Name, type & contact",
                icon: UserRound,
            },
            {
                key: "domains",
                label: "Domains",
                description: "Custom domains & primary",
                icon: Globe,
            },
            {
                key: "location",
                label: "Location",
                description: "County, constituency & ward",
                icon: MapPin,
            },
            {
                key: "modules",
                label: "Modules",
                description: "Enabled modules & billing",
                icon: Layers,
            },
        ],
        [],
    );

    /* ---------------------------------------------------------------------- */
    /*                         Validation notifications                       */
    /* ---------------------------------------------------------------------- */

    useEffect(() => {
        const messages = Object.values(err).filter(Boolean);
        if (messages.length === 0) return;

        toast.error(
            messages.length === 1
                ? "Please fix 1 field before submitting."
                : `Please fix ${messages.length} fields before submitting.`,
            { description: messages.slice(0, 3).join("\n") },
        );
    }, [err]);

    /* ---------------------------------------------------------------------- */
    /*                         Flash notifications                            */
    /* ---------------------------------------------------------------------- */

    useEffect(() => {
        if (effectiveFlash?.success) {
            toast.success(effectiveFlash.success);
        }

        if (effectiveFlash?.error) {
            toast.error(effectiveFlash.error);
        }
    }, [effectiveFlash?.success, effectiveFlash?.error]);

    /* ---------------------------------------------------------------------- */
    /*                       Validation tab navigation                        */
    /* ---------------------------------------------------------------------- */

    const errorMap = useMemo<Partial<Record<TabKey, boolean>>>(() => {
        const keys = Object.keys(err);

        const has = (fields: string[]) =>
            fields.some((field) => keys.includes(field));

        return {
            basic: has([
                "name",
                "institution_type",
                "contact_name",
                "email",
                "billing_email",
                "phone",
                "address",
                "status",
            ]),
            domains: keys.some(
                (key) => key === "domains" || key.startsWith("domains."),
            ),
            location: has(["county_id", "constituency_id", "ward_id"]),
            modules: keys.some(
                (key) => key === "modules" || key.startsWith("modules."),
            ),
        };
    }, [err]);

    const [activeTab, setActiveTab] = useTabbedForm(
        tabs,
        "basic",
        errorMap,
        processing,
        submittedOnce,
    );

    useEffect(() => {
        setTab(activeTab);
    }, [activeTab]);

    /* ---------------------------------------------------------------------- */
    /*                                 Submit                                 */
    /* ---------------------------------------------------------------------- */

    const submit = useCallback(
        (event: FormEvent<HTMLFormElement>) => {
            event.preventDefault();
            if (processing) return;

            submittedOnce.current = true;

            transform((formData) => {
                const domains = formData.domains
                    .map((domain) => ({
                        ...(domain.id !== undefined ? { id: domain.id } : {}),
                        domain: domain.domain.trim().toLowerCase(),
                        is_primary: Boolean(domain.is_primary),
                    }))
                    .filter((domain) => domain.domain.length > 0);

                const primaryIndex = domains.findIndex(
                    (domain) => domain.is_primary,
                );

                domains.forEach((domain, index) => {
                    domain.is_primary =
                        primaryIndex >= 0
                            ? index === primaryIndex
                            : index === 0;
                });

                const selectedModules: TenantModuleSelection[] =
                    formData.modules.map((selection) => ({
                        module_id: Number(selection.module_id),
                        student_count: Math.max(
                            0,
                            Math.floor(toNumber(selection.student_count)),
                        ),
                        billing_cycle: selection.billing_cycle ?? "yearly",
                        custom_amount: toNumber(selection.custom_amount),
                        custom_per_student_price: toNumber(
                            selection.custom_per_student_price,
                        ),
                    }));

                return {
                    ...formData,
                    domains,
                    modules: selectedModules,
                };
            });

            const options = {
                preserveScroll: true,
                onSuccess: () => {
                    if (!isEdit) {
                        reset();
                    }
                },
            };

            if (isEdit && tenant) {
                put(tenantsUpdate(tenant.id).url, options);
            } else {
                post(tenantsStore().url, options);
            }
        },
        [processing, transform, isEdit, tenant, put, post, reset],
    );

    /* ---------------------------------------------------------------------- */
    /*                                  Reset                                 */
    /* ---------------------------------------------------------------------- */

    const resetForm = useCallback(() => {
        if (processing) return;

        reset();
        setActiveTab("basic");
        toast.info("Form reset.");
    }, [processing, reset, setActiveTab]);

    /* ---------------------------------------------------------------------- */
    /*                              Tab Content                               */
    /* ---------------------------------------------------------------------- */

    const renderTabContent = (key: TabKey) => {
        switch (key) {
            case "basic":
                return <BasicTab data={data} errors={err} setData={setData} />;

            case "domains":
                return (
                    <DomainsTab
                        domains={data.domains}
                        domainErrors={
                            (
                                errors as unknown as {
                                    domains?: Array<{
                                        domain?: string;
                                    }>;
                                }
                            ).domains
                        }
                        setDomains={(rows) => setData("domains", rows)}
                    />
                );

            case "location":
                return (
                    <LocationTab
                        data={data}
                        errors={errors}
                        setData={setData}
                        counties={counties}
                        constituencies={constituencies}
                        wards={wards}
                    />
                );

            case "modules":
                return (
                    <ModulesTab
                        selections={data.modules}
                        modules={modules}
                        moduleError={errors.modules}
                        setSelections={(rows) => setData("modules", rows)}
                    />
                );

            default:
                return null;
        }
    };

    /* ---------------------------------------------------------------------- */
    /*                                   UI                                   */
    /* ---------------------------------------------------------------------- */

    return (
        <>
            <Head
                title={
                    isEdit
                        ? `Edit ${tenant?.name ?? "Tenant"}`
                        : "Create Tenant"
                }
            />

            <div className="mx-auto w-full max-w-5xl space-y-5 p-4 md:p-6">
                <PageHeader
                    title={isEdit ? "Edit Tenant" : "Create Tenant"}
                    icon={
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary ring-1 ring-primary/20">
                            <Building2 className="h-6 w-6" />
                        </div>
                    }
                    meta={
                        <p className="text-sm text-muted-foreground">
                            {isEdit
                                ? `Updating ${tenant?.name ?? "tenant"}. Review your changes before saving.`
                                : "Register a school or organisation, configure its domains, location and modules."}
                        </p>
                    }
                    backHref={tenantsIndex().url}
                />

                <FormErrors errors={err} />

                <TabbedForm
                    tabs={tabs}
                    active={activeTab}
                    onSelect={setActiveTab}
                    errorMap={errorMap}
                    onSubmit={submit}
                    footer={
                        <FormFooter
                            leftSlot={
                                <>
                                    Section{" "}
                                    <span className="font-medium text-foreground">
                                        {tabs.findIndex(
                                            (t) => t.key === activeTab,
                                        ) + 1}
                                    </span>{" "}
                                    of {tabs.length}
                                </>
                            }
                        >
                            <Button variant="outline" size="sm" asChild>
                                <Link href={tenantsIndex().url}>
                                    <X className="mr-2 h-4 w-4" />
                                    Cancel
                                </Link>
                            </Button>

                            <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={resetForm}
                                disabled={processing}
                            >
                                Reset form
                            </Button>

                            <Button
                                type="submit"
                                size="sm"
                                disabled={processing}
                                className="min-w-[150px]"
                            >
                                {processing ? (
                                    <>
                                        <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
                                        Saving…
                                    </>
                                ) : (
                                    <>
                                        <Save className="mr-1.5 h-4 w-4" />
                                        {isEdit
                                            ? "Save changes"
                                            : "Create tenant"}
                                    </>
                                )}
                            </Button>
                        </FormFooter>
                    }
                >
                    {activeTab === "basic" && renderTabContent("basic")}
                    {activeTab === "domains" && renderTabContent("domains")}
                    {activeTab === "location" && renderTabContent("location")}
                    {activeTab === "modules" && renderTabContent("modules")}
                </TabbedForm>
            </div>
        </>
    );
}
