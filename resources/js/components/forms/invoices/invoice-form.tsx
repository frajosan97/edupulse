// resources/js/components/invoices/invoice-form.tsx
import { Head, Link, useForm } from "@inertiajs/react";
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
import {
    FormFooter,
    TabbedForm,
    useTabbedForm,
    type FormTab,
} from "@/components/forms";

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

export interface ModuleOption {
    id: number;
    name: string;
    base_price?: string | number | null;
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
            status: normalizeStatus(
                invoice?.status,
            ) as InvoiceFormData["status"],
            items:
                invoice?.items && invoice.items.length > 0
                    ? invoice.items.map(lineFromModel)
                    : [emptyLine()],
        });

    const submittedOnce = useRef(false);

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
    /*                                 Tabs                                   */
    /* ---------------------------------------------------------------------- */

    const tabs = useMemo<FormTab<TabKey>[]>(
        () => [
            {
                key: "details",
                label: "Details",
                description: "Number, dates & currency",
                icon: CalendarClock,
            },
            {
                key: "tenant",
                label: "Bill To",
                description: "Select the tenant",
                icon: User,
            },
            {
                key: "items",
                label: "Items",
                description: "Line items & pricing",
                icon: Package,
            },
            {
                key: "notes",
                label: "Notes",
                description: "Period & description",
                icon: FileText,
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
    /*                       Validation tab navigation                        */
    /* ---------------------------------------------------------------------- */

    const errorMap = useMemo<Partial<Record<TabKey, boolean>>>(() => {
        const keys = Object.keys(err);
        const has = (fields: string[]) =>
            fields.some((field) => keys.includes(field));

        return {
            details: has([
                "invoice_number",
                "status",
                "invoice_date",
                "due_date",
                "currency",
            ]),
            tenant: has(["tenant_id"]),
            items: keys.some(
                (key) => key === "items" || key.startsWith("items."),
            ),
            notes: has(["period_start", "period_end", "description"]),
        };
    }, [err]);

    const [activeTab, setActiveTab] = useTabbedForm(
        tabs,
        "details",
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

            if (!data.tenant_id) {
                setActiveTab("tenant");
                toast.error("Please select a tenant.");
                return;
            }

            const hasValid = data.items.some(
                (i) => i.description.trim() && i.quantity > 0,
            );
            if (!hasValid) {
                setActiveTab("items");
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
                    }
                },
            };

            if (isEdit && invoice) {
                put(invoicesUpdate(invoice.id).url, options as never);
            } else {
                post(invoicesStore().url, options as never);
            }
        },
        [processing, data, isEdit, invoice, put, post, reset, setActiveTab],
    );

    /* ---------------------------------------------------------------------- */
    /*                                  Reset                                 */
    /* ---------------------------------------------------------------------- */

    const resetForm = useCallback(() => {
        if (processing) return;

        reset();
        setActiveTab("details");
        toast.info("Form reset.");
    }, [processing, reset, setActiveTab]);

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
                                <Link href={invoicesIndex().url}>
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
                                        <Loader2 className="mr-1.5 size-4 animate-spin" />
                                        Saving…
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
                        </FormFooter>
                    }
                >
                    {activeTab === "details" && renderTabContent("details")}
                    {activeTab === "tenant" && renderTabContent("tenant")}
                    {activeTab === "items" && renderTabContent("items")}
                    {activeTab === "notes" && renderTabContent("notes")}
                </TabbedForm>
            </div>
        </>
    );
}
