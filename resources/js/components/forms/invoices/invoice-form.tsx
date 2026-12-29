// resources/js/components/invoices/invoice-form.tsx
import { Head, useForm } from "@inertiajs/react";
import {
    CalendarClock,
    FileText,
    Package,
    RotateCcw,
    User,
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

import { DetailsTab } from "./tabs/details-tab";
import { ItemsTab } from "./tabs/items-tab";
import { NotesTab } from "./tabs/notes-tab";
import { TenantTab } from "./tabs/tenant-tab";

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

    const { data, setData, post, put, transform, processing, errors, reset } =
        useForm<InvoiceFormData>(defaultsFrom(invoice, defaultTenantId));

    const submittedOnce = useRef(false);

    const err = useMemo(
        () => (errors as Record<string, string | undefined>) || {},
        [errors],
    );

    /* ---------------------------------------------------------------------- */
    /* Helpers exposed to child tabs                                          */
    /* ---------------------------------------------------------------------- */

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

    const validItemCount = useMemo(
        () =>
            data.items.filter(
                (i) => i.description.trim().length > 0 && i.quantity > 0,
            ).length,
        [data.items],
    );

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
                description: selectedTenant?.name ?? "Select the tenant",
                icon: User,
            },
            {
                key: "items",
                label: "Items",
                description: `${data.items.length} line item${
                    data.items.length === 1 ? "" : "s"
                }`,
                icon: Package,
            },
            {
                key: "notes",
                label: "Notes",
                description: "Period & description",
                icon: FileText,
            },
        ],
        [selectedTenant?.name, data.items.length],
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
    /* Validation errors & completion → per-tab flags                         */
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

    const completedMap = useMemo<Partial<Record<TabKey, boolean>>>(
        () => ({
            details: Boolean(
                data.invoice_date && data.due_date && data.currency,
            ),
            tenant: Boolean(data.tenant_id),
            items: validItemCount > 0,
            notes: Boolean(
                data.period_start ||
                data.period_end ||
                data.description?.trim(),
            ),
        }),
        [
            data.invoice_date,
            data.due_date,
            data.currency,
            data.tenant_id,
            data.period_start,
            data.period_end,
            data.description,
            validItemCount,
        ],
    );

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

            if (validItemCount === 0) {
                setTab("items");
                toast.error("Add at least one valid line item.");
                return;
            }

            const submitter =
                event &&
                ((event.nativeEvent as SubmitEvent)
                    .submitter as HTMLButtonElement | null);
            const intent = submitter?.value;

            transform(
                (current): InvoicePayload => ({
                    ...current,
                    items: current.items.map(({ key, ...rest }) => rest),
                }),
            );

            const opts = {
                preserveScroll: true,
                onSuccess: () => {
                    if (intent === "create-another") {
                        reset();
                        setTab("details");
                    }
                },
            };

            if (isEdit && invoice) {
                put(invoicesUpdate(invoice.id).url, opts);
            } else {
                post(invoicesStore().url, opts);
            }
        },
        [
            processing,
            data.tenant_id,
            validItemCount,
            transform,
            isEdit,
            invoice,
            put,
            post,
            reset,
            setTab,
        ],
    );

    /* ---------------------------------------------------------------------- */
    /* Reset                                                                  */
    /* ---------------------------------------------------------------------- */

    const resetForm = useCallback(() => {
        if (processing) return;

        reset();
        submittedOnce.current = false;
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
    /* Live Inspector Summary (aside)                                         */
    /* ---------------------------------------------------------------------- */

    const inspectorAside = (
        <div className="space-y-3 rounded-2xl border border-border/80 bg-card/95 p-3.5 shadow-[0_1px_2px_0_rgb(0_0_0_/_0.03)]">
            <div className="flex items-center justify-between px-0.5">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/80">
                    Invoice summary
                </span>
                <Badge
                    variant="outline"
                    className="h-5 px-1.5 text-[10px] capitalize"
                >
                    {data.status || "draft"}
                </Badge>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1">
                <ReviewRow
                    label="Invoice #"
                    value={
                        data.invoice_number?.trim() ? (
                            <span className="font-mono text-xs">
                                {data.invoice_number}
                            </span>
                        ) : (
                            <span className="text-muted-foreground">
                                Auto-generated
                            </span>
                        )
                    }
                />

                <ReviewRow
                    label="Bill To"
                    value={
                        selectedTenant ? (
                            selectedTenant.name
                        ) : (
                            <span className="text-muted-foreground">
                                No tenant selected
                            </span>
                        )
                    }
                />

                <ReviewRow
                    label="Dates"
                    value={
                        <span className="tabular-nums">
                            {data.invoice_date || "—"} → {data.due_date || "—"}
                        </span>
                    }
                />

                <ReviewRow
                    label="Line items"
                    value={
                        <span className="tabular-nums">
                            {validItemCount} of {data.items.length} ready (
                            {data.currency})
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
                        ? `Edit ${invoice!.invoice_number}`
                        : "Create Invoice"
                }
            />

            <div className="mx-auto w-full max-w-6xl space-y-5 p-4 sm:p-6">
                <PageHeader
                    title={isEdit ? "Edit Invoice" : "Create Invoice"}
                    icon={
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary ring-1 ring-primary/20 sm:h-14 sm:w-14">
                            <FileText className="h-6 w-6 sm:h-7 sm:w-7" />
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
