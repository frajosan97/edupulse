// resources/js/components/tenants/tenant-form.tsx
import { Head, useForm, usePage } from "@inertiajs/react";
import { useCallback, useEffect, useMemo, useRef, type FormEvent } from "react";
import { toast } from "sonner";
import {
    BadgeCheck,
    Building2,
    Globe,
    Layers,
    MapPin,
    UserRound,
} from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { FormErrors } from "@/components/form-errors";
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
import { ReviewTab } from "./form-tabs/review-tab";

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

export type TabKey = "basic" | "domains" | "location" | "modules" | "review";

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

function defaultsFrom(tenant?: Tenant): TenantFormPayload {
    return {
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
    };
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
        useForm<TenantFormPayload>(defaultsFrom(tenant));

    const submittedOnce = useRef(false);

    const err = useMemo(
        () => (errors as Record<string, string | undefined>) || {},
        [errors],
    );

    /* ---------------------------------------------------------------------- */
    /* Helpers exposed to child tabs                                          */
    /* ---------------------------------------------------------------------- */

    // Combined setter: accepts (key, value) OR (updater fn) — matches the
    // prop contract used by BasicTab / LocationTab.
    const setDataCombined = useCallback(
        (
            keyOrUpdater:
                | keyof TenantFormPayload
                | ((data: TenantFormPayload) => TenantFormPayload),
            value?: TenantFormPayload[keyof TenantFormPayload],
        ) => {
            if (typeof keyOrUpdater === "function") {
                setData((prev) => keyOrUpdater(prev));
            } else {
                setData(
                    keyOrUpdater,
                    value as Parameters<typeof setData<typeof keyOrUpdater>>[1],
                );
            }
        },
        [setData],
    );

    const setField = useCallback(
        <K extends keyof TenantFormPayload>(
            field: K,
            value: TenantFormPayload[K],
        ) => {
            setData(field, value as Parameters<typeof setData<K>>[1]);
        },
        [setData],
    );

    const patchFields = useCallback(
        (
            patch:
                | Partial<TenantFormPayload>
                | ((prev: TenantFormPayload) => Partial<TenantFormPayload>),
        ) => {
            setData((prev) => {
                const delta = typeof patch === "function" ? patch(prev) : patch;
                return { ...prev, ...delta };
            });
        },
        [setData],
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
            {
                key: "review",
                label: "Review",
                description: "Confirm before saving",
                icon: BadgeCheck,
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
    /*                     Validation errors → per-tab flags                  */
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
            review: false,
        };
    }, [err]);

    // Single source of truth for the active tab — same as StudentForm.
    const [rawTab, setTab] = useTabbedForm(
        tabs,
        "basic",
        errorMap,
        processing,
        submittedOnce,
    );

    const tab: TabKey = rawTab ?? "basic";

    /* ---------------------------------------------------------------------- */
    /* Tab index + navigation                                                 */
    /* ---------------------------------------------------------------------- */

    const currentIndex = useMemo(() => {
        const index = tabs.findIndex((t) => t.key === tab);
        return index >= 0 ? index : 0;
    }, [tabs, tab]);

    const isFirst = currentIndex === 0;
    const isLast = currentIndex === tabs.length - 1;

    const goPrevious = useCallback(() => {
        if (!isFirst) setTab(tabs[currentIndex - 1].key);
    }, [isFirst, currentIndex, tabs, setTab]);

    const goNext = useCallback(() => {
        if (!isLast) setTab(tabs[currentIndex + 1].key);
    }, [isLast, currentIndex, tabs, setTab]);

    /* ---------------------------------------------------------------------- */
    /*                                 Submit                                 */
    /* ---------------------------------------------------------------------- */

    const handleSubmit = useCallback(
        (event?: FormEvent<HTMLFormElement>) => {
            event?.preventDefault();
            if (processing) return;

            submittedOnce.current = true;

            const submitter =
                event &&
                ((event.nativeEvent as SubmitEvent)
                    .submitter as HTMLButtonElement | null);
            const intent = submitter?.value;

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

            const opts = {
                preserveScroll: true,
                onSuccess: () => {
                    if (intent === "create-another") {
                        reset();
                        setTab("basic");
                    }
                },
            };

            if (isEdit && tenant) put(tenantsUpdate(tenant.id).url, opts);
            else post(tenantsStore().url, opts);
        },
        [processing, transform, isEdit, tenant, put, post, reset, setTab],
    );

    /* ---------------------------------------------------------------------- */
    /*                                  Reset                                 */
    /* ---------------------------------------------------------------------- */

    const resetForm = useCallback(() => {
        if (processing) return;

        reset();
        setTab("basic");
        toast.info("Form reset.");
    }, [processing, reset, setTab]);

    /* ---------------------------------------------------------------------- */
    /*                     Resolved location labels for review                */
    /* ---------------------------------------------------------------------- */

    const countyName = useMemo(
        () => counties.find((c) => c.id === data.county_id)?.name,
        [counties, data.county_id],
    );
    const constituencyName = useMemo(
        () => constituencies.find((c) => c.id === data.constituency_id)?.name,
        [constituencies, data.constituency_id],
    );
    const wardName = useMemo(
        () => wards.find((w) => w.id === data.ward_id)?.name,
        [wards, data.ward_id],
    );

    /* ---------------------------------------------------------------------- */
    /* Render                                                                 */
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
                    active={tab}
                    onSelect={setTab}
                    errorMap={errorMap}
                    onSubmit={handleSubmit}
                    footer={
                        <FormFooter
                            currentIndex={currentIndex}
                            totalTabs={tabs.length}
                            isFirst={isFirst}
                            isLast={isLast}
                            processing={processing}
                            submitLabel={
                                isEdit ? "Save changes" : "Create tenant"
                            }
                            processingLabel="Saving…"
                            onPrevious={goPrevious}
                            onNext={goNext}
                            onSubmit={() => handleSubmit()}
                        />
                    }
                >
                    {tab === "basic" && (
                        <BasicTab
                            data={data}
                            errors={err}
                            setData={setDataCombined}
                        />
                    )}

                    {tab === "domains" && (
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
                            setDomains={(rows) => setField("domains", rows)}
                        />
                    )}

                    {tab === "location" && (
                        <LocationTab
                            data={data}
                            errors={err}
                            setData={setDataCombined}
                            counties={counties}
                            constituencies={constituencies}
                            wards={wards}
                        />
                    )}

                    {tab === "modules" && (
                        <ModulesTab
                            selections={data.modules}
                            modules={modules}
                            moduleError={errors.modules}
                            setSelections={(rows) => setField("modules", rows)}
                        />
                    )}

                    {tab === "review" && (
                        <ReviewTab
                            data={data}
                            modules={modules}
                            countyName={countyName}
                            constituencyName={constituencyName}
                            wardName={wardName}
                        />
                    )}
                </TabbedForm>
            </div>
        </>
    );
}
