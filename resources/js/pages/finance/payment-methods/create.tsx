// resources/js/Pages/tenant/finance/payment-methods/create.tsx
import { Head, Link, usePage } from "@inertiajs/react";
import { useEffect, useMemo, useRef } from "react";
import {
    ArrowLeft,
    CreditCard,
    KeyRound,
    Layers,
    ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";

import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { PaymentMethodForm } from "@/components/forms/finance/payment-method-form";
import {
    index as paymentMethodsIndex,
    store as paymentMethodsStore,
} from "@/routes/payment-methods";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

interface PaymentMethodKeyConfig {
    label: string;
    required?: boolean;
    sensitive?: boolean;
    options?: string[];
}

interface PaymentMethodTypeOption {
    value: string;
    label: string;
    keys: Record<string, PaymentMethodKeyConfig>;
}

interface FlashToast {
    type?: "success" | "error" | "warning" | "info";
    message?: string;
}

interface FlashPayload {
    toast?: FlashToast | null;
    success?: string | null;
    error?: string | null;
    warning?: string | null;
    info?: string | null;
}

interface Props {
    options?: {
        types?: PaymentMethodTypeOption[] | null;
    } | null;
}

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function resolveFlashToast(
    pageFlash?: FlashPayload | null,
    propsFlash?: FlashPayload | null,
): FlashToast | null {
    const sources = [pageFlash, propsFlash];
    for (const src of sources) {
        if (!src) continue;
        if (src.toast?.message) return src.toast;
        if (src.success) return { type: "success", message: src.success };
        if (src.error) return { type: "error", message: src.error };
        if (src.warning) return { type: "warning", message: src.warning };
        if (src.info) return { type: "info", message: src.info };
    }
    return null;
}

/* -------------------------------------------------------------------------- */
/* Page Component                                                             */
/* -------------------------------------------------------------------------- */

export default function PaymentMethodCreate({ options }: Props) {
    const page = usePage<{ flash?: FlashPayload | null }>();
    const lastFlashRef = useRef<string | null>(null);

    const flashToast = resolveFlashToast(
        (page as unknown as { flash?: FlashPayload | null }).flash,
        page.props.flash,
    );

    useEffect(() => {
        if (!flashToast?.message) return;
        const signature = `${flashToast.type ?? "error"}:${flashToast.message}`;
        if (lastFlashRef.current === signature) return;
        lastFlashRef.current = signature;

        switch (flashToast.type) {
            case "success":
                toast.success(flashToast.message);
                break;
            case "warning":
                toast.warning(flashToast.message);
                break;
            case "info":
                toast.info(flashToast.message);
                break;
            default:
                toast.error(flashToast.message);
        }
    }, [flashToast?.type, flashToast?.message]);

    const safeTypes = useMemo(
        () => (Array.isArray(options?.types) ? options.types : []),
        [options?.types],
    );

    const typeSummaries = useMemo(
        () =>
            safeTypes.map((type) => {
                const entries = Object.values(type.keys ?? {});
                const totalFields = entries.length;
                const requiredFields = entries.filter((f) => f.required).length;
                const sensitiveFields = entries.filter(
                    (f) => f.sensitive,
                ).length;
                return {
                    value: type.value,
                    label: type.label,
                    totalFields,
                    requiredFields,
                    sensitiveFields,
                };
            }),
        [safeTypes],
    );

    const hasSensitiveFields = useMemo(
        () => typeSummaries.some((t) => t.sensitiveFields > 0),
        [typeSummaries],
    );

    return (
        <>
            <Head title="Add Payment Method" />

            <div className="mx-auto w-full max-w-5xl space-y-5 p-4 md:p-6">
                <PageHeader
                    title="Add Payment Method"
                    icon={
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                            <CreditCard
                                className="h-5 w-5"
                                aria-hidden="true"
                            />
                        </div>
                    }
                    meta={
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted-foreground">
                            <span className="tabular-nums">
                                {safeTypes.length}{" "}
                                {safeTypes.length === 1
                                    ? "supported type"
                                    : "supported types"}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>
                                Configure account & provider credentials
                            </span>
                        </div>
                    }
                    actions={
                        <Button variant="outline" size="sm" asChild>
                            <Link href={paymentMethodsIndex().url}>
                                <ArrowLeft className="mr-1.5 h-3.5 w-3.5" />
                                Back
                            </Link>
                        </Button>
                    }
                />

                <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
                    {/* Main form surface */}
                    <section className="overflow-hidden rounded-xl border border-border bg-card lg:col-span-8">
                        <div className="border-b border-border px-6 py-4">
                            <h2 className="text-sm font-semibold text-foreground">
                                Method configuration
                            </h2>
                            <p className="mt-0.5 text-xs text-muted-foreground">
                                Choose a payment channel and fill in its
                                required credentials
                            </p>
                        </div>

                        <div className="p-6">
                            {safeTypes.length === 0 ? (
                                <div className="flex flex-col items-center justify-center py-10 text-center">
                                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                                        <CreditCard
                                            className="h-5 w-5"
                                            aria-hidden="true"
                                        />
                                    </div>
                                    <h3 className="mt-3 text-sm font-semibold text-foreground">
                                        No payment method types available
                                    </h3>
                                    <p className="mt-1 max-w-sm text-xs leading-relaxed text-muted-foreground">
                                        No payment provider configurations were
                                        supplied for this workspace.
                                    </p>
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        className="mt-4"
                                        asChild
                                    >
                                        <Link href={paymentMethodsIndex().url}>
                                            <ArrowLeft className="mr-1.5 h-3.5 w-3.5" />
                                            Back to Payment Methods
                                        </Link>
                                    </Button>
                                </div>
                            ) : (
                                <PaymentMethodForm
                                    types={safeTypes}
                                    submitUrl={paymentMethodsStore.url()}
                                    method="post"
                                    submitLabel="Create method"
                                    cancelHref={paymentMethodsIndex().url}
                                />
                            )}
                        </div>
                    </section>

                    {/* Side reference column (derived strictly from options.types) */}
                    <aside className="space-y-4 lg:col-span-4">
                        <div className="overflow-hidden rounded-xl border border-border bg-card">
                            <div className="flex items-center gap-2 border-b border-border px-5 py-3.5">
                                <Layers
                                    className="h-4 w-4 shrink-0 text-primary"
                                    aria-hidden="true"
                                />
                                <h2 className="text-sm font-semibold text-foreground">
                                    Supported providers
                                </h2>
                            </div>

                            {typeSummaries.length === 0 ? (
                                <p className="px-5 py-4 text-xs text-muted-foreground">
                                    No providers configured.
                                </p>
                            ) : (
                                <ul className="divide-y divide-border">
                                    {typeSummaries.map((item) => (
                                        <li
                                            key={item.value}
                                            className="px-5 py-3.5"
                                        >
                                            <div className="flex items-center justify-between gap-2">
                                                <span className="text-sm font-medium text-foreground">
                                                    {item.label}
                                                </span>
                                                {item.sensitiveFields > 0 && (
                                                    <span
                                                        className="inline-flex items-center gap-1 text-[11px] font-medium text-primary"
                                                        title="Contains sensitive credential fields"
                                                    >
                                                        <KeyRound
                                                            className="h-3 w-3"
                                                            aria-hidden="true"
                                                        />
                                                        Secured
                                                    </span>
                                                )}
                                            </div>
                                            <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                                                {item.totalFields === 0
                                                    ? "No extra credentials required"
                                                    : `${item.totalFields} ${item.totalFields === 1 ? "field" : "fields"}${
                                                          item.requiredFields >
                                                          0
                                                              ? ` · ${item.requiredFields} required`
                                                              : ""
                                                      }`}
                                            </p>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </div>

                        {hasSensitiveFields && (
                            <div className="flex items-start gap-2.5 rounded-xl border border-border border-l-2 border-l-primary bg-muted/40 px-4 py-3 text-xs text-muted-foreground">
                                <ShieldCheck
                                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary"
                                    aria-hidden="true"
                                />
                                <p className="leading-relaxed">
                                    Credentials marked sensitive are handled as
                                    secrets. Verify API keys, secrets, or
                                    account references before saving.
                                </p>
                            </div>
                        )}
                    </aside>
                </div>
            </div>
        </>
    );
}

PaymentMethodCreate.layout = {
    breadcrumbs: [
        { title: "Payment Methods", href: "/payment-methods" },
        { title: "Add", href: "#" },
    ],
};
