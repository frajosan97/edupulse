import { Head, useForm, usePage } from "@inertiajs/react";
import {
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
    type FormEvent,
} from "react";
import { toast } from "sonner";
import { CircleDollarSign, Info, Save, Sparkles, Star } from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { FormErrors } from "@/components/form-errors";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
    FormFooter,
    TabbedForm,
    useTabbedForm,
    type FormTab,
} from "@/components/forms";

import {
    index as modulesIndex,
    store as modulesStore,
    update as modulesUpdate,
} from "@/routes/modules";

import { IdentityTab } from "./form-tabs/identity-tab";
import { PricingTab } from "./form-tabs/pricing-tab";
import { FeaturesTab } from "./form-tabs/features-tab";
import { VisibilityTab } from "./form-tabs/visibility-tab";

import {
    EMPTY_MODULE_FORM,
    formToModulePayload,
    moduleToForm,
    type Module,
    type ModuleForm as ModuleFormValues,
} from "@/types/module";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

type TabKey = "identity" | "pricing" | "features" | "visibility";

interface Props {
    module?: Module;
    mode?: "create" | "edit";
    flash?: {
        success?: string | null;
        error?: string | null;
    };
}

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

export function normalizeModuleIcon(icon?: string | null): string {
    const value = icon?.trim();
    if (!value) return "bi-question-circle";
    return value.startsWith("bi-") ? value : `bi-${value}`;
}

function tabForError(field: string): TabKey | null {
    if (
        ["name", "code", "icon", "description", "order_number"].includes(field)
    ) {
        return "identity";
    }

    if (
        [
            "base_price",
            "included_students",
            "per_student_price",
            "max_bill_amount",
        ].includes(field)
    ) {
        return "pricing";
    }

    if (field === "features" || field.startsWith("features.")) {
        return "features";
    }

    if (["featured", "is_active"].includes(field)) {
        return "visibility";
    }

    return null;
}

/* -------------------------------------------------------------------------- */
/* Form                                                                       */
/* -------------------------------------------------------------------------- */

export function ModuleForm({
    module,
    mode = module ? "edit" : "create",
    flash,
}: Props) {
    const isEdit = mode === "edit" && Boolean(module);

    const pageProps = usePage().props as {
        flash?: {
            success?: string | null;
            error?: string | null;
        };
    };

    const effectiveFlash = flash ?? pageProps.flash;

    const initialValues: ModuleFormValues = module
        ? moduleToForm(module)
        : { ...EMPTY_MODULE_FORM };

    const { data, setData, post, put, processing, errors, reset, transform } =
        useForm<ModuleFormValues>(initialValues);

    const submittedOnce = useRef(false);

    const [tab, setTab] = useState<TabKey>("identity");

    /* ---------------------------------------------------------------------- */
    /* Flash toasts                                                           */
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
    /* Validation error toast                                                 */
    /* ---------------------------------------------------------------------- */

    useEffect(() => {
        const messages = Object.values(errors).filter(Boolean);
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

    /* ---------------------------------------------------------------------- */
    /* Tabs                                                                   */
    /* ---------------------------------------------------------------------- */

    const tabs = useMemo<FormTab<TabKey>[]>(
        () => [
            {
                key: "identity",
                label: "Identity",
                description: "Name, code, icon & description",
                icon: Info,
            },
            {
                key: "pricing",
                label: "Pricing",
                description: "Base price & per-student rates",
                icon: CircleDollarSign,
            },
            {
                key: "features",
                label: "Features",
                description: "What the module includes",
                icon: Sparkles,
            },
            {
                key: "visibility",
                label: "Visibility",
                description: "Featured & active flags",
                icon: Star,
            },
        ],
        [],
    );

    /* ---------------------------------------------------------------------- */
    /* Validation errors → per-tab flags                                      */
    /* ---------------------------------------------------------------------- */

    const errorMap = useMemo<Partial<Record<TabKey, boolean>>>(() => {
        const keys = Object.keys(errors as Record<string, unknown>);

        const has = (fields: string[]) =>
            fields.some((field) => keys.includes(field));

        return {
            identity: has([
                "name",
                "code",
                "icon",
                "description",
                "order_number",
            ]),
            pricing: has([
                "base_price",
                "included_students",
                "per_student_price",
                "max_bill_amount",
            ]),
            features: keys.some(
                (key) => key === "features" || key.startsWith("features."),
            ),
            visibility: has(["featured", "is_active"]),
        };
    }, [errors]);

    const [activeTab, setActiveTab] = useTabbedForm(
        tabs,
        "identity",
        errorMap,
        processing,
        submittedOnce,
    );

    // Keep the local `tab` state in sync with the hook (the hook drives
    // auto-switching on validation errors; local state is used by the
    // manual tablist in this file if you ever need it — we use `activeTab`
    // everywhere below so the hook is the single source of truth).
    useEffect(() => {
        setTab(activeTab);
    }, [activeTab]);

    /* ---------------------------------------------------------------------- */
    /* Submit                                                                 */
    /* ---------------------------------------------------------------------- */

    const submit = useCallback(
        (event: FormEvent<HTMLFormElement>) => {
            event.preventDefault();
            if (processing) return;

            submittedOnce.current = true;
            transform((formData) => formToModulePayload(formData));

            const options = {
                preserveScroll: true,
                onSuccess: () => {
                    if (!isEdit) {
                        reset();
                    }
                },
            };

            if (isEdit && module) {
                put(modulesUpdate(module.id).url, options);
            } else {
                post(modulesStore().url, options);
            }
        },
        [processing, transform, isEdit, module, put, post, reset],
    );

    const resetForm = useCallback(() => {
        if (processing) return;
        reset();
        toast.info("Form reset.");
    }, [processing, reset]);

    /* ---------------------------------------------------------------------- */
    /* Shared tab props (kept identical to the old ModuleForm contract)       */
    /* ---------------------------------------------------------------------- */

    const renderTabContent = (key: TabKey) => {
        switch (key) {
            case "identity":
                return (
                    <IdentityTab
                        data={data}
                        errors={errors as Record<string, string | undefined>}
                        setData={setData}
                        module={module}
                        isEdit={isEdit}
                    />
                );

            case "pricing":
                return (
                    <PricingTab
                        data={data}
                        errors={errors as Record<string, string | undefined>}
                        setData={setData}
                    />
                );

            case "features":
                return (
                    <FeaturesTab
                        features={data.features}
                        errors={errors as Record<string, string | undefined>}
                        setFeatures={(rows) => setData("features", rows)}
                    />
                );

            case "visibility":
                return (
                    <VisibilityTab
                        featured={data.featured}
                        is_active={data.is_active}
                        onFeaturedChange={(value) => setData("featured", value)}
                        onActiveChange={(value) => setData("is_active", value)}
                    />
                );

            default:
                return null;
        }
    };

    /* ---------------------------------------------------------------------- */
    /* Render                                                                 */
    /* ---------------------------------------------------------------------- */

    const normalizedIcon = normalizeModuleIcon(data.icon);

    return (
        <>
            <Head
                title={
                    isEdit
                        ? `Edit ${module?.name ?? "Module"}`
                        : "Create Module"
                }
            />

            <div className="mx-auto w-full max-w-5xl space-y-5 p-4 md:p-6">
                <PageHeader
                    title={isEdit ? "Edit Module" : "Create Module"}
                    icon={
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary ring-1 ring-primary/20">
                            <i
                                className={cn(
                                    "bi",
                                    normalizedIcon,
                                    "text-2xl leading-none",
                                )}
                                aria-hidden="true"
                            />
                        </div>
                    }
                    meta={
                        <p className="text-sm text-muted-foreground">
                            {isEdit
                                ? `Updating ${module?.name ?? "module"}. Review your changes before saving.`
                                : "Add a module to your catalogue and configure its annual pricing, features and visibility."}
                        </p>
                    }
                    backHref={modulesIndex().url}
                />

                <FormErrors
                    errors={errors as Record<string, string | undefined>}
                />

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
                            <Button
                                type="button"
                                variant="outline"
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
                                <Save className="mr-2 h-4 w-4" />
                                {processing
                                    ? "Saving…"
                                    : isEdit
                                      ? "Save changes"
                                      : "Create module"}
                            </Button>
                        </FormFooter>
                    }
                >
                    {activeTab === "identity" && renderTabContent("identity")}
                    {activeTab === "pricing" && renderTabContent("pricing")}
                    {activeTab === "features" && renderTabContent("features")}
                    {activeTab === "visibility" &&
                        renderTabContent("visibility")}
                </TabbedForm>
            </div>
        </>
    );
}
