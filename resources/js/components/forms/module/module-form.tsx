import { Head, useForm, usePage } from "@inertiajs/react";
import { useEffect, useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { toast } from "sonner";
import {
    CircleDollarSign,
    Info,
    Loader2,
    Save,
    Sparkles,
    Star,
} from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { FormErrors } from "@/components/form-errors";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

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

type TabKey = "identity" | "pricing" | "features" | "visibility";

interface Props {
    module?: Module;
    mode?: "create" | "edit";
    flash?: {
        success?: string | null;
        error?: string | null;
    };
}

const easeOut = [0.16, 1, 1, 1] as const;

const TABS = [
    { key: "identity", label: "Identity", icon: Info },
    { key: "pricing", label: "Pricing", icon: CircleDollarSign },
    { key: "features", label: "Features", icon: Sparkles },
    { key: "visibility", label: "Visibility", icon: Star },
] as const;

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

    const [tab, setTab] = useState<TabKey>("identity");

    const normalizedIcon = normalizeModuleIcon(data.icon);

    useEffect(() => {
        if (effectiveFlash?.success) {
            toast.success(effectiveFlash.success);
        }

        if (effectiveFlash?.error) {
            toast.error(effectiveFlash.error);
        }
    }, [effectiveFlash?.success, effectiveFlash?.error]);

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

    useEffect(() => {
        const keys = Object.keys(errors);

        if (keys.length === 0) return;

        const firstInvalidTab = keys
            .map(tabForError)
            .find((target): target is TabKey => target !== null);

        if (firstInvalidTab) {
            setTab(firstInvalidTab);
        }
    }, [errors]);

    const submit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        if (processing) return;

        transform((formData) => formToModulePayload(formData));

        const options = {
            preserveScroll: true,
            onSuccess: () => {
                if (!isEdit) {
                    reset();
                    setTab("identity");
                }
            },
        };

        if (isEdit && module) {
            put(modulesUpdate(module.id).url, options);
        } else {
            post(modulesStore().url, options);
        }
    };

    const resetForm = () => {
        if (processing) return;

        reset();
        setTab("identity");
        toast.info("Form reset.");
    };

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

                <form onSubmit={submit} className="space-y-4" noValidate>
                    <FormErrors
                        errors={errors as Record<string, string | undefined>}
                    />

                    <div className="overflow-hidden rounded-xl border bg-card shadow-sm">
                        <div
                            className="flex w-full flex-wrap items-center border-b px-3 pt-1"
                            role="tablist"
                            aria-label="Module form sections"
                        >
                            {TABS.map((item) => {
                                const Icon = item.icon;
                                const active = tab === item.key;

                                const badgeCount =
                                    item.key === "features"
                                        ? data.features.length
                                        : undefined;

                                return (
                                    <button
                                        key={item.key}
                                        id={`module-form-tab-${item.key}`}
                                        type="button"
                                        role="tab"
                                        aria-selected={active}
                                        aria-controls={`module-form-panel-${item.key}`}
                                        tabIndex={active ? 0 : -1}
                                        onClick={() => setTab(item.key)}
                                        className={cn(
                                            "relative flex items-center gap-1.5 rounded-sm px-3 py-3 text-sm font-medium outline-none transition-colors focus-visible:bg-muted/50 focus-visible:ring-2 focus-visible:ring-primary",
                                            active
                                                ? "text-foreground"
                                                : "text-muted-foreground hover:text-foreground",
                                        )}
                                    >
                                        <Icon className="size-3.5" />
                                        {item.label}

                                        {badgeCount !== undefined &&
                                            badgeCount > 0 && (
                                                <span className="ml-0.5 rounded-full bg-muted px-1.5 text-[10px] font-semibold text-muted-foreground">
                                                    {badgeCount}
                                                </span>
                                            )}

                                        {active && (
                                            <motion.div
                                                layoutId="module-form-tab-underline"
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

                        {TABS.map((item) => {
                            const active = tab === item.key;

                            return (
                                <div
                                    key={item.key}
                                    id={`module-form-panel-${item.key}`}
                                    role="tabpanel"
                                    aria-labelledby={`module-form-tab-${item.key}`}
                                    tabIndex={active ? 0 : -1}
                                    hidden={!active}
                                    className="p-5"
                                >
                                    {active && (
                                        <AnimatePresence mode="wait">
                                            <motion.div
                                                key={item.key}
                                                initial={{ opacity: 0, y: 6 }}
                                                animate={{ opacity: 1, y: 0 }}
                                                exit={{ opacity: 0, y: -6 }}
                                                transition={{
                                                    duration: 0.15,
                                                    ease: easeOut,
                                                }}
                                            >
                                                {renderTabContent(item.key)}
                                            </motion.div>
                                        </AnimatePresence>
                                    )}
                                </div>
                            );
                        })}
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
                                    <Loader2 className="mr-1.5 size-4 animate-spin" />
                                    Saving...
                                </>
                            ) : (
                                <>
                                    <Save className="mr-1.5 size-4" />
                                    {isEdit ? "Save changes" : "Create module"}
                                </>
                            )}
                        </Button>
                    </div>
                </form>
            </div>
        </>
    );
}
