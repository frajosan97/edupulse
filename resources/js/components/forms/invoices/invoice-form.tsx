// resources/js/components/invoices/invoice-form.tsx
import { Head, useForm } from "@inertiajs/react";
import { useCallback, useEffect, useMemo, useRef, type FormEvent } from "react";
import { toast } from "sonner";
import { CalendarClock, FileText, Package, User } from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { FormErrors } from "@/components/form-errors";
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

function defaultsFrom(
    invoice?: Invoice,
    defaultTenantId?: string,
): InvoiceFormData {
    return {
        tenant_id: invoice?.tenant?.id ?? defaultTenantId ?? "",
        invoice_number: invoice?.invoice_number ?? "",
        invoice_date: toDate(invoice?.invoice_date) ?? today(),
        due_date: toDate(invoice?.due_date) ?? inDays(30),
        period_start: toDate(invoice?.period_start),
        period_end: toDate(invoice?.period_end),
        currency: invoice?.currency ?? "KES",
        description: invoice?.description ?? null,
        status: normalizeStatus(invoice?.status) as InvoiceFormData["status"],
        items:
            invoice?.items && invoice.items.length > 0
                ? invoice.items.map(lineFromModel)
                : [emptyLine()],
    };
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
        useForm<InvoiceFormData>(defaultsFrom(invoice, defaultTenantId));

    const submittedOnce = useRef(false);

    const err = useMemo(
        () => (errors as Record<string, string | undefined>) || {},
        [errors],
    );

    /* ---------------------------------------------------------------------- */
    /* Helpers exposed to child tabs                                          */
    /* ---------------------------------------------------------------------- */

    // Assignable to `SetDataFn` because `SetDataFn` now only carries the
    // (key, value) overload.
    const setField = useCallback(
        <K extends keyof InvoiceFormData>(
            field: K,
            value: InvoiceFormData[K],
        ) => {
            setData(field, value as Parameters<typeof setData<K>>[1]);
        },
        [setData],
    );

    /* ---------------------------------------------------------------------- */
    /* Derived                                                                */
    /* ---------------------------------------------------------------------- */

    const selectedTenant = useMemo(() => {
        const targetId = String(data.tenant_id ?? "");
        return tenants.find((t) => String(t.id) === targetId) ?? null;
    }, [tenants, data.tenant_id]);

    /* ---------------------------------------------------------------------- */
    /* Tabs                                                                   */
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
    /* Validation notifications                                               */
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
    /* Validation errors → per-tab flags                                      */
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

    // Single source of truth for the active tab — same as StudentForm.
    const [rawTab, setTab] = useTabbedForm(
        tabs,
        "details",
        errorMap,
        processing,
        submittedOnce,
    );

    const tab: TabKey = rawTab ?? "details";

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

            const submitter =
                event &&
                ((event.nativeEvent as SubmitEvent)
                    .submitter as HTMLButtonElement | null);
            const intent = submitter?.value;

            const payload: InvoicePayload = {
                ...data,
                items: data.items.map(({ key, ...rest }) => rest),
            };

            const opts = {
                preserveScroll: true,
                data: payload as Partial<InvoiceFormData>,
                onSuccess: () => {
                    if (intent === "create-another") {
                        reset();
                        setTab("details");
                    }
                },
            };

            if (isEdit && invoice) {
                put(invoicesUpdate(invoice.id).url, opts as never);
            } else {
                post(invoicesStore().url, opts as never);
            }
        },
        [processing, data, isEdit, invoice, put, post, reset, setTab],
    );

    /* ---------------------------------------------------------------------- */
    /* Reset                                                                  */
    /* ---------------------------------------------------------------------- */

    const resetForm = useCallback(() => {
        if (processing) return;

        reset();
        setTab("details");
        toast.info("Form reset.");
    }, [processing, reset, setTab]);

    /* ---------------------------------------------------------------------- */
    /* Shared tab props                                                       */
    /* ---------------------------------------------------------------------- */

    const shared = {
        data,
        errors: err,
        setData: setField,
    };

    /* ---------------------------------------------------------------------- */
    /* Render                                                                 */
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
                                isEdit ? "Save changes" : "Create invoice"
                            }
                            processingLabel="Saving…"
                            onPrevious={goPrevious}
                            onNext={goNext}
                            onSubmit={() => handleSubmit()}
                        />
                    }
                >
                    {tab === "details" && <DetailsTab {...shared} />}

                    {tab === "tenant" && (
                        <TenantTab
                            tenantId={String(data.tenant_id ?? "")}
                            selectedTenant={selectedTenant}
                            tenants={tenants}
                            setData={setField}
                            error={err.tenant_id}
                        />
                    )}

                    {tab === "items" && (
                        <ItemsTab
                            data={data}
                            setData={setField}
                            modules={modules}
                            errors={err}
                            onRemoveBlocked={() =>
                                toast.warning(
                                    "At least one line item is required.",
                                )
                            }
                        />
                    )}

                    {tab === "notes" && <NotesTab {...shared} />}
                </TabbedForm>
            </div>
        </>
    );
}
