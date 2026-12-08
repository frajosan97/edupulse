// resources/js/components/invoices/invoice-form.tsx
import { Head, Link, useForm } from "@inertiajs/react";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { toast } from "sonner";
import {
    CalendarClock,
    FileText,
    Loader2,
    Package,
    Save,
    User,
    X,
} from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { FormErrors } from "@/components/form-errors";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import {
    emptyLine,
    inDays,
    lineFromModel,
    normalizeStatus,
    toDate,
    today,
} from "@/lib/utils";

import {
    index as invoicesIndex,
    store as invoicesStore,
    update as invoicesUpdate,
} from "@/routes/invoices";

import { DetailsTab } from "./form-tabs/details-tab";
import { TenantTab } from "./form-tabs/tenant-tab";
import { ItemsTab } from "./form-tabs/items-tab";
import { NotesTab } from "./form-tabs/notes-tab";

import type {
    Invoice,
    InvoiceFormData,
    InvoiceLineInput,
} from "@/types/invoice";
import type { Tenant } from "@/types/tenant";

/* -------------------------------------------------------------------------- */
/*                                   Types                                    */
/* -------------------------------------------------------------------------- */

type TabKey = "details" | "tenant" | "items" | "notes";

interface ModuleOption {
    id: number;
    name: string;
    base_price?: number | null;
}

interface Props {
    invoice?: Invoice;
    mode?: "create" | "edit";
    tenants?: Tenant[];
    modules?: ModuleOption[];
    defaultTenantId?: string;
}

type InvoiceLinePayload = Omit<InvoiceLineInput, "key">;
type InvoicePayload = Omit<InvoiceFormData, "items"> & {
    items: InvoiceLinePayload[];
};

/* -------------------------------------------------------------------------- */
/*                                 Constants                                  */
/* -------------------------------------------------------------------------- */

const easeOut = [0.16, 1, 0.3, 1] as const;

const TABS = [
    { key: "details", label: "Details", icon: CalendarClock },
    { key: "tenant", label: "Bill To", icon: User },
    { key: "items", label: "Items", icon: Package },
    { key: "notes", label: "Notes", icon: FileText },
] as const;

/* -------------------------------------------------------------------------- */
/*                                  Helpers                                   */
/* -------------------------------------------------------------------------- */

function tabForError(field: string): TabKey | null {
    if (
        [
            "invoice_number",
            "status",
            "invoice_date",
            "due_date",
            "currency",
        ].includes(field)
    ) {
        return "details";
    }
    if (field === "tenant_id") {
        return "tenant";
    }
    if (field === "items" || field.startsWith("items.")) {
        return "items";
    }
    if (["period_start", "period_end", "description"].includes(field)) {
        return "notes";
    }
    return null;
}

/* -------------------------------------------------------------------------- */
/*                                 Component                                  */
/* -------------------------------------------------------------------------- */

export function InvoiceForm({
    invoice,
    mode = invoice ? "edit" : "create",
    tenants = [],
    modules = [],
    defaultTenantId,
}: Props) {
    const isEdit = mode === "edit" && !!invoice;

    const { data, setData, post, put, processing, errors, reset } =
        useForm<InvoiceFormData>({
            tenant_id: invoice?.tenant?.id ?? defaultTenantId ?? "",
            invoice_number: invoice?.invoice_number ?? "",
            invoice_date: toDate(invoice?.invoice_date) ?? today(),
            due_date: toDate(invoice?.due_date) ?? inDays(30),
            period_start: toDate(invoice?.period_start),
            period_end: toDate(invoice?.period_end),
            currency: invoice?.currency ?? "KES",
            description: invoice?.description ?? null,
            status: normalizeStatus(invoice?.status),
            items:
                invoice?.items && invoice.items.length > 0
                    ? invoice.items.map(lineFromModel)
                    : [emptyLine()],
        });

    const [tab, setTab] = useState<TabKey>("details");

    const err = useMemo(
        () => (errors as Record<string, string | undefined>) || {},
        [errors],
    );

    const selectedTenant = useMemo(() => {
        const targetId = String(data.tenant_id ?? "");
        return tenants.find((t) => String(t.id) === targetId) ?? null;
    }, [tenants, data.tenant_id]);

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
    /*                       Validation tab navigation                        */
    /* ---------------------------------------------------------------------- */

    useEffect(() => {
        const keys = Object.keys(err);
        if (keys.length === 0) return;

        const firstInvalidTab = keys
            .map(tabForError)
            .find((target): target is TabKey => target !== null);

        if (firstInvalidTab) setTab(firstInvalidTab);
    }, [err]);

    /* ---------------------------------------------------------------------- */
    /*                                 Submit                                 */
    /* ---------------------------------------------------------------------- */

    const submit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (processing) return;

        if (!data.tenant_id) {
            setTab("tenant");
            toast.error("Please select a tenant.");
            return;
        }

        const hasValid = data.items.some(
            (i) => i.description.trim() && i.quantity > 0,
        );
        if (!hasValid) {
            setTab("items");
            toast.error("Add at least one valid line item.");
            return;
        }

        const payload: InvoicePayload = {
            ...data,
            items: data.items.map(({ key, ...rest }) => rest),
        };

        const options = {
            preserveScroll: true,
            data: payload as Partial<InvoiceFormData>,
            onSuccess: () => {
                if (!isEdit) {
                    reset();
                    setTab("details");
                }
            },
        };

        if (isEdit && invoice) {
            put(invoicesUpdate(invoice.id).url, options as never);
        } else {
            post(invoicesStore().url, options as never);
        }
    };

    /* ---------------------------------------------------------------------- */
    /*                                  Reset                                 */
    /* ---------------------------------------------------------------------- */

    const resetForm = () => {
        if (processing) return;

        reset();
        setTab("details");
        toast.info("Form reset.");
    };

    /* ---------------------------------------------------------------------- */
    /*                              Tab Content                               */
    /* ---------------------------------------------------------------------- */

    const renderTabContent = (key: TabKey) => {
        switch (key) {
            case "details":
                return (
                    <DetailsTab data={data} setData={setData} errors={err} />
                );
            case "tenant":
                return (
                    <TenantTab
                        tenantId={String(data.tenant_id ?? "")}
                        selectedTenant={selectedTenant}
                        tenants={tenants}
                        setData={setData}
                        error={err.tenant_id}
                    />
                );
            case "items":
                return (
                    <ItemsTab
                        data={data}
                        setData={setData}
                        modules={modules}
                        errors={err}
                        onRemoveBlocked={() =>
                            toast.warning("At least one line item is required.")
                        }
                    />
                );
            case "notes":
                return <NotesTab data={data} setData={setData} errors={err} />;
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
                        ? `Edit ${invoice!.invoice_number}`
                        : "Create Invoice"
                }
            />

            <div className="mx-auto w-full max-w-5xl space-y-5 p-4 md:p-6">
                <PageHeader
                    title={isEdit ? "Edit Invoice" : "Create Invoice"}
                    icon={
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary ring-1 ring-primary/20">
                            <FileText className="h-7 w-7" />
                        </div>
                    }
                    meta={
                        <p className="text-sm text-muted-foreground">
                            {isEdit
                                ? `Updating ${invoice!.invoice_number}. Review your changes before saving.`
                                : "Create a new invoice with tenant, line items and notes."}
                        </p>
                    }
                    backHref={invoicesIndex().url}
                />

                <form onSubmit={submit} className="space-y-4" noValidate>
                    <FormErrors errors={err} />

                    <div className="overflow-hidden rounded-xl border bg-card shadow-sm">
                        <div
                            className="flex w-full flex-wrap items-center border-b px-3 pt-1"
                            role="tablist"
                            aria-label="Invoice form sections"
                        >
                            {TABS.map((item) => {
                                const Icon = item.icon;
                                const active = tab === item.key;
                                const badgeCount =
                                    item.key === "items"
                                        ? data.items.length
                                        : undefined;

                                return (
                                    <button
                                        key={item.key}
                                        id={`invoice-form-tab-${item.key}`}
                                        type="button"
                                        role="tab"
                                        aria-selected={active}
                                        aria-controls={`invoice-form-panel-${item.key}`}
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
                                                layoutId="invoice-form-tab-underline"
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
                                    id={`invoice-form-panel-${item.key}`}
                                    role="tabpanel"
                                    aria-labelledby={`invoice-form-tab-${item.key}`}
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

                    <div className="flex flex-col gap-2 border-t pt-4 sm:flex-row sm:items-center sm:justify-between">
                        <Button variant="outline" asChild>
                            <Link href={invoicesIndex().url}>
                                <X className="mr-2 h-4 w-4" />
                                Cancel
                            </Link>
                        </Button>

                        <div className="flex flex-col-reverse gap-2 sm:flex-row">
                            <Button
                                type="button"
                                variant="ghost"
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
                                        {isEdit
                                            ? "Save changes"
                                            : "Create invoice"}
                                    </>
                                )}
                            </Button>
                        </div>
                    </div>
                </form>
            </div>
        </>
    );
}
