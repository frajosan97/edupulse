// resources/js/components/modules/module-form.tsx
import { Head, useForm, usePage } from "@inertiajs/react";
import {
    CircleDollarSign,
    Info,
    RotateCcw,
    Sparkles,
    Star,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, type FormEvent } from "react";
import { toast } from "sonner";

import { FormErrors } from "@/components/form-errors";
import {
    FormFooter,
    ReviewRow,
    TabbedForm,
    useTabbedForm,
    type FormTab,
} from "@/components/forms/components";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import {
    index as modulesIndex,
    store as modulesStore,
    update as modulesUpdate,
} from "@/routes/modules";

import { FeaturesTab } from "./tabs/features-tab";
import { IdentityTab } from "./tabs/identity-tab";
import { PricingTab } from "./tabs/pricing-tab";
import { VisibilityTab } from "./tabs/visibility-tab";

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

    const err = useMemo(
        () => (errors as Record<string, string | undefined>) || {},
        [errors],
    );

    /* ---------------------------------------------------------------------- */
    /* Helpers exposed to child tabs                                          */
    /* ---------------------------------------------------------------------- */

    const setField = useCallback(
        <K extends keyof ModuleFormValues>(
            field: K,
            value: ModuleFormValues[K],
        ) => {
            setData(field, value as Parameters<typeof setData<K>>[1]);
        },
        [setData],
    );

    const patchFields = useCallback(
        (
            patch:
                | Partial<ModuleFormValues>
                | ((prev: ModuleFormValues) => Partial<ModuleFormValues>),
        ) => {
            setData((prev) => {
                const delta = typeof patch === "function" ? patch(prev) : patch;
                return { ...prev, ...delta };
            });
        },
        [setData],
    );

    /* ---------------------------------------------------------------------- */
    /* Tabs                                                                   */
    /* ---------------------------------------------------------------------- */

    const featureCount = Array.isArray(data.features)
        ? data.features.length
        : 0;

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
                description: `${featureCount} item${featureCount === 1 ? "" : "s"} included`,
                icon: Sparkles,
            },
            {
                key: "visibility",
                label: "Visibility",
                description: "Featured & active flags",
                icon: Star,
            },
        ],
        [featureCount],
    );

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
    /* Validation errors & completion → per-tab flags                         */
    /* ---------------------------------------------------------------------- */

    const errorMap = useMemo<Partial<Record<TabKey, boolean>>>(() => {
        const keys = Object.keys(err);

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
    }, [err]);

    const completedMap = useMemo<Partial<Record<TabKey, boolean>>>(
        () => ({
            identity: Boolean(
                String(data.name ?? "").trim() &&
                String(data.code ?? "").trim(),
            ),
            pricing: data.base_price !== null && data.base_price !== undefined,
            features: featureCount > 0,
            visibility: Boolean(data.is_active || data.featured),
        }),
        [
            data.name,
            data.code,
            data.base_price,
            data.is_active,
            data.featured,
            featureCount,
        ],
    );

    const [rawTab, setTab] = useTabbedForm(
        tabs,
        "identity",
        errorMap,
        processing,
        submittedOnce,
    );

    const tab: TabKey = rawTab ?? "identity";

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
    /* Submit                                                                 */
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

            transform((formData) => formToModulePayload(formData));

            const opts = {
                preserveScroll: true,
                onSuccess: () => {
                    if (intent === "create-another") {
                        reset();
                        setTab("identity");
                    }
                },
            };

            if (isEdit && module) put(modulesUpdate(module.id).url, opts);
            else post(modulesStore().url, opts);
        },
        [processing, transform, isEdit, module, put, post, reset, setTab],
    );

    /* ---------------------------------------------------------------------- */
    /* Reset                                                                  */
    /* ---------------------------------------------------------------------- */

    const resetForm = useCallback(() => {
        if (processing) return;

        reset();
        submittedOnce.current = false;
        setTab("identity");
        toast.info("Form reset.");
    }, [processing, reset, setTab]);

    /* ---------------------------------------------------------------------- */
    /* Shared tab props                                                       */
    /* ---------------------------------------------------------------------- */

    const shared = {
        data,
        errors: err,
        setData: setField,
        patch: patchFields,
    };

    /* ---------------------------------------------------------------------- */
    /* Live Inspector Summary (aside)                                         */
    /* ---------------------------------------------------------------------- */

    const normalizedIcon = normalizeModuleIcon(data.icon);

    const inspectorAside = (
        <div className="space-y-3 rounded-2xl border border-border/80 bg-card/95 p-3.5 shadow-[0_1px_2px_0_rgb(0_0_0_/_0.03)]">
            <div className="flex items-center justify-between gap-2 px-0.5">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/80">
                    Module summary
                </span>
                <div className="flex items-center gap-1">
                    {data.featured && (
                        <Badge
                            variant="secondary"
                            className="h-5 px-1.5 text-[10px]"
                        >
                            Featured
                        </Badge>
                    )}
                    <Badge
                        variant={data.is_active ? "default" : "outline"}
                        className="h-5 px-1.5 text-[10px]"
                    >
                        {data.is_active ? "Active" : "Inactive"}
                    </Badge>
                </div>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1">
                <ReviewRow
                    label="Module"
                    value={
                        String(data.name ?? "").trim() ? (
                            <span className="flex items-center gap-2">
                                <i
                                    className={cn(
                                        "bi",
                                        normalizedIcon,
                                        "text-sm text-primary",
                                    )}
                                    aria-hidden="true"
                                />
                                <span className="min-w-0 truncate">
                                    {data.name}
                                </span>
                                {String(data.code ?? "").trim() && (
                                    <span className="shrink-0 font-mono text-[11px] font-normal text-muted-foreground">
                                        ({data.code})
                                    </span>
                                )}
                            </span>
                        ) : (
                            <span className="text-muted-foreground">
                                Untitled module
                            </span>
                        )
                    }
                />

                <ReviewRow
                    label="Pricing"
                    value={
                        <span className="tabular-nums">
                            Base: {data.base_price || "0"} •{" "}
                            {data.included_students || "0"} students
                        </span>
                    }
                />

                <ReviewRow
                    label="Features"
                    value={
                        <span className="tabular-nums">
                            {featureCount} feature
                            {featureCount === 1 ? "" : "s"} configured
                        </span>
                    }
                />
            </div>

            <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={resetForm}
                disabled={processing}
                className="w-full justify-start rounded-xl text-xs text-muted-foreground hover:text-foreground"
            >
                <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
                Reset form
            </Button>
        </div>
    );

    /* ---------------------------------------------------------------------- */
    /* Render                                                                 */
    /* ---------------------------------------------------------------------- */

    return (
        <>
            <Head
                title={
                    isEdit
                        ? `Edit ${module?.name ?? "Module"}`
                        : "Create Module"
                }
            />

            <div className="mx-auto w-full max-w-6xl space-y-5 p-4 sm:p-6">
                <PageHeader
                    title={isEdit ? "Edit Module" : "Create Module"}
                    icon={
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary ring-1 ring-primary/20 sm:h-14 sm:w-14">
                            <i
                                className={cn(
                                    "bi",
                                    normalizedIcon,
                                    "text-xl leading-none sm:text-2xl",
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

                <FormErrors errors={err} />

                <TabbedForm
                    tabs={tabs}
                    active={tab}
                    onSelect={setTab}
                    errorMap={errorMap}
                    completedMap={completedMap}
                    aside={inspectorAside}
                    onSubmit={handleSubmit}
                    footer={
                        <FormFooter
                            currentIndex={currentIndex}
                            totalTabs={tabs.length}
                            isFirst={isFirst}
                            isLast={isLast}
                            processing={processing}
                            submitLabel={
                                isEdit ? "Save changes" : "Create module"
                            }
                            processingLabel="Saving…"
                            onPrevious={goPrevious}
                            onNext={goNext}
                            onSubmit={() => handleSubmit()}
                        />
                    }
                >
                    {tab === "identity" && (
                        <IdentityTab
                            {...shared}
                            module={module}
                            isEdit={isEdit}
                        />
                    )}

                    {tab === "pricing" && <PricingTab {...shared} />}

                    {tab === "features" && (
                        <FeaturesTab
                            features={data.features}
                            errors={err}
                            setFeatures={(rows) => setField("features", rows)}
                        />
                    )}

                    {tab === "visibility" && (
                        <VisibilityTab
                            featured={data.featured}
                            is_active={data.is_active}
                            onFeaturedChange={(value) =>
                                setField("featured", value)
                            }
                            onActiveChange={(value) =>
                                setField("is_active", value)
                            }
                        />
                    )}
                </TabbedForm>
            </div>
        </>
    );
}
