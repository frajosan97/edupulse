import { Head, useForm, usePage } from "@inertiajs/react";
import { useEffect, useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { toast } from "sonner";
import {
    Building2,
    Globe,
    Layers,
    Loader2,
    MapPin,
    Save,
    UserRound,
} from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { FormErrors } from "@/components/form-errors";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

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

const TABS = [
    { key: "basic", label: "Basic Info", icon: UserRound },
    { key: "domains", label: "Domains", icon: Globe },
    { key: "location", label: "Location", icon: MapPin },
    { key: "modules", label: "Modules", icon: Layers },
] as const;

const easeOut = [0.16, 1, 0.3, 1] as const;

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

    const [tab, setTab] = useState<TabKey>("basic");

    useEffect(() => {
        if (effectiveFlash?.success) {
            toast.success(effectiveFlash.success);
        }

        if (effectiveFlash?.error) {
            toast.error(effectiveFlash.error);
        }
    }, [effectiveFlash?.success, effectiveFlash?.error]);

    useEffect(() => {
        const messages = Object.values(errors).filter(
            (message): message is string =>
                typeof message === "string" && message.length > 0,
        );

        if (messages.length === 0) return;

        toast.error(
            messages.length === 1
                ? "Please fix 1 field before submitting."
                : `Please fix ${messages.length} fields before submitting.`,
            {
                description: messages.slice(0, 3).join("\n"),
            },
        );
    }, [errors]);

    const submit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        if (processing) return;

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
                    primaryIndex >= 0 ? index === primaryIndex : index === 0;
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
                    setTab("basic");
                }
            },
        };

        if (isEdit && tenant) {
            put(tenantsUpdate(tenant.id).url, options);
        } else {
            post(tenantsStore().url, options);
        }
    };

    const resetForm = () => {
        if (processing) return;

        reset();
        setTab("basic");
        toast.info("Form reset.");
    };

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

                <form onSubmit={submit} className="space-y-4" noValidate>
                    <FormErrors
                        errors={errors as Record<string, string | undefined>}
                    />

                    <div className="overflow-hidden rounded-xl border bg-card shadow-sm">
                        <div
                            className="flex w-full flex-wrap items-center border-b px-3 pt-1"
                            role="tablist"
                            aria-label="Tenant form sections"
                        >
                            {TABS.map((item) => {
                                const Icon = item.icon;
                                const active = tab === item.key;

                                const badgeCount =
                                    item.key === "domains"
                                        ? data.domains.filter(
                                              (domain) =>
                                                  domain.domain.trim() !== "",
                                          ).length
                                        : item.key === "modules"
                                          ? data.modules.length
                                          : undefined;

                                return (
                                    <button
                                        key={item.key}
                                        type="button"
                                        role="tab"
                                        aria-selected={active}
                                        aria-controls={`tenant-form-panel-${item.key}`}
                                        onClick={() => setTab(item.key)}
                                        className={cn(
                                            "relative flex items-center gap-1.5 rounded-sm px-3 py-3 text-sm font-medium outline-none transition-colors focus-visible:bg-muted/50 focus-visible:ring-2 focus-visible:ring-primary",
                                            active
                                                ? "text-foreground"
                                                : "text-muted-foreground hover:text-foreground",
                                        )}
                                    >
                                        <Icon className="h-3.5 w-3.5" />
                                        {item.label}

                                        {badgeCount !== undefined &&
                                            badgeCount > 0 && (
                                                <span className="ml-0.5 rounded-full bg-muted px-1.5 text-[10px] font-semibold text-muted-foreground">
                                                    {badgeCount}
                                                </span>
                                            )}

                                        {active && (
                                            <motion.div
                                                layoutId="tenant-form-tab-underline"
                                                className="absolute inset-x-0 bottom-0 h-0.5 rounded-t-full bg-primary"
                                                transition={{
                                                    type: "spring",
                                                    stiffness: 380,
                                                    damping: 30,
                                                }}
                                            />
                                        )}
                                    </button>
                                );
                            })}
                        </div>

                        <div
                            id={`tenant-form-panel-${tab}`}
                            role="tabpanel"
                            aria-label={`${tab} section`}
                            className="p-5"
                        >
                            <AnimatePresence mode="wait">
                                <motion.div
                                    key={tab}
                                    initial={{ opacity: 0, y: 6 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -6 }}
                                    transition={{
                                        duration: 0.15,
                                        ease: easeOut,
                                    }}
                                >
                                    {tab === "basic" && (
                                        <BasicTab
                                            data={data}
                                            errors={
                                                errors as Record<
                                                    string,
                                                    string | undefined
                                                >
                                            }
                                            setData={setData}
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
                                            setDomains={(rows) =>
                                                setData("domains", rows)
                                            }
                                        />
                                    )}

                                    {tab === "location" && (
                                        <LocationTab
                                            data={data}
                                            errors={errors}
                                            setData={setData}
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
                                            setSelections={(rows) =>
                                                setData("modules", rows)
                                            }
                                        />
                                    )}
                                </motion.div>
                            </AnimatePresence>
                        </div>
                    </div>

                    <div className="flex flex-col gap-2 border-t pt-4 sm:flex-row sm:justify-end">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={resetForm}
                            disabled={processing}
                        >
                            Reset form
                        </Button>

                        <Button type="submit" disabled={processing}>
                            {processing ? (
                                <>
                                    <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
                                    Saving…
                                </>
                            ) : (
                                <>
                                    <Save className="mr-1.5 h-4 w-4" />
                                    {isEdit ? "Save changes" : "Create tenant"}
                                </>
                            )}
                        </Button>
                    </div>
                </form>
            </div>
        </>
    );
}
