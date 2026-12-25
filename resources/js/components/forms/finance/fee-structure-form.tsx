// resources/js/components/forms/finance/fee-structure-form.tsx
import { useForm } from "@inertiajs/react";
import {
    ClipboardList,
    Layers,
    Plus,
    Trash2,
    AlertCircle,
    Calculator,
} from "lucide-react";
import { useCallback, useMemo, useRef, type FormEvent } from "react";

import {
    FormFooter,
    TabbedForm,
    useTabbedForm,
    type FormTab,
} from "@/components/forms";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

import {
    index as structuresIndex,
    store as structuresStore,
    update as structuresUpdate,
} from "@/routes/fee-structures";

import type { FeeStructure, FeeStructureFormOptions } from "@/types/finance";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

type TabKey = "details" | "items";

interface ItemFormData {
    fee_category_id: string;
    description: string;
    billing_basis: string;
    amount: string;
    is_mandatory: boolean;
}

interface FormValues {
    academic_year_id: string;
    academic_period_id: string;
    programme_id: string;
    course_id: string;
    class_id: string;
    class_stream_id: string;
    name: string;
    code: string;
    status: string;
    description: string;
    currency: string;
    items: ItemFormData[];
}

const EMPTY_ITEM: ItemFormData = {
    fee_category_id: "",
    description: "",
    billing_basis: "fixed",
    amount: "0",
    is_mandatory: true,
};

function defaultsFrom(structure?: FeeStructure | null): FormValues {
    if (!structure) {
        return {
            academic_year_id: "",
            academic_period_id: "",
            programme_id: "",
            course_id: "",
            class_id: "",
            class_stream_id: "",
            name: "",
            code: "",
            status: "draft",
            description: "",
            currency: "KES",
            items: [{ ...EMPTY_ITEM }],
        };
    }

    return {
        academic_year_id: String(structure.academic_year_id ?? ""),
        academic_period_id: structure.academic_period_id
            ? String(structure.academic_period_id)
            : "",
        programme_id: structure.programme_id
            ? String(structure.programme_id)
            : "",
        course_id: structure.course_id ? String(structure.course_id) : "",
        class_id: structure.class_id ? String(structure.class_id) : "",
        class_stream_id: structure.class_stream_id
            ? String(structure.class_stream_id)
            : "",
        name: structure.name ?? "",
        code: structure.code ?? "",
        status: structure.status ?? "draft",
        description: structure.description ?? "",
        currency: structure.currency ?? "KES",
        items:
            structure.items && structure.items.length > 0
                ? structure.items.map((i) => ({
                      fee_category_id: i.fee_category_id
                          ? String(i.fee_category_id)
                          : "",
                      description: i.description ?? "",
                      billing_basis: i.billing_basis ?? "fixed",
                      amount: String(i.amount ?? 0),
                      is_mandatory: i.is_mandatory ?? true,
                  }))
                : [{ ...EMPTY_ITEM }],
    };
}

/* -------------------------------------------------------------------------- */
/* Props                                                                      */
/* -------------------------------------------------------------------------- */

export interface FeeStructureFormProps {
    structure: FeeStructure | null;
    options: FeeStructureFormOptions;
}

/* -------------------------------------------------------------------------- */
/* Small helpers                                                              */
/* -------------------------------------------------------------------------- */

function toNumber(value: string): number {
    const n = Number(value);
    return Number.isFinite(n) ? n : 0;
}

const CURRENCY_LOCALES: Record<string, string> = {
    KES: "en-KE",
    USD: "en-US",
    EUR: "de-DE",
    GBP: "en-GB",
    UGX: "en-UG",
    TZS: "en-TZ",
    NGN: "en-NG",
    ZAR: "en-ZA",
};

function formatMoney(value: number, currency: string): string {
    const locale = CURRENCY_LOCALES[currency] ?? "en-US";
    try {
        return new Intl.NumberFormat(locale, {
            style: "currency",
            currency,
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        }).format(value);
    } catch {
        return `${currency} ${value.toFixed(2)}`;
    }
}

/* -------------------------------------------------------------------------- */
/* Item row                                                                   */
/* -------------------------------------------------------------------------- */

interface ItemRowProps {
    item: ItemFormData;
    index: number;
    total: number;
    processing: boolean;
    options: FeeStructureFormOptions;
    errors: Record<string, string | undefined>;
    currency: string;
    onChange: (index: number, patch: Partial<ItemFormData>) => void;
    onRemove: (index: number) => void;
    onDuplicate: (index: number) => void;
}

function ItemRow({
    item,
    index,
    total,
    processing,
    options,
    errors,
    currency,
    onChange,
    onRemove,
    onDuplicate,
}: ItemRowProps) {
    const prefix = `items.${index}`;
    const err = (field: string) => errors[`${prefix}.${field}`];

    const hasError = Boolean(
        err("fee_category_id") ||
        err("description") ||
        err("billing_basis") ||
        err("amount"),
    );

    const amountNumber = toNumber(item.amount);
    const amountInvalid =
        item.amount !== "" &&
        (amountNumber < 0 || !Number.isFinite(amountNumber));

    return (
        <div
            className={cn(
                "rounded-lg border bg-card p-3 transition-colors",
                hasError
                    ? "border-destructive/60 bg-destructive/5"
                    : "border-border",
            )}
        >
            {/* Row header: index + mandatory + actions */}
            <div className="mb-2 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-muted text-[11px] font-semibold tabular-nums text-muted-foreground">
                        {index + 1}
                    </span>
                    <div className="flex items-center gap-1.5">
                        <Switch
                            id={`mandatory-${index}`}
                            checked={item.is_mandatory}
                            onCheckedChange={(checked) =>
                                onChange(index, { is_mandatory: checked })
                            }
                            disabled={processing}
                        />
                        <Label
                            htmlFor={`mandatory-${index}`}
                            className="cursor-pointer text-xs font-normal text-muted-foreground"
                        >
                            Mandatory
                        </Label>
                    </div>
                    {hasError && (
                        <Badge
                            variant="destructive"
                            className="h-5 gap-1 px-1.5 text-[10px]"
                        >
                            <AlertCircle className="h-3 w-3" />
                            Check fields
                        </Badge>
                    )}
                </div>

                <div className="flex items-center gap-0.5">
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-muted-foreground hover:text-foreground"
                        onClick={() => onDuplicate(index)}
                        disabled={processing}
                        title="Duplicate item"
                        aria-label="Duplicate item"
                    >
                        <ClipboardList className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-muted-foreground hover:text-destructive"
                        onClick={() => onRemove(index)}
                        disabled={processing || total <= 1}
                        title={
                            total <= 1
                                ? "At least one item is required"
                                : "Remove item"
                        }
                        aria-label="Remove item"
                    >
                        <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                </div>
            </div>

            {/* Main grid */}
            <div className="grid grid-cols-12 gap-2">
                {/* Category */}
                <div className="col-span-12 space-y-1 sm:col-span-3">
                    <Label className="text-[11px] text-muted-foreground">
                        Category
                    </Label>
                    <Select
                        value={item.fee_category_id || "__none__"}
                        onValueChange={(v) =>
                            onChange(index, {
                                fee_category_id: v === "__none__" ? "" : v,
                            })
                        }
                        disabled={processing}
                    >
                        <SelectTrigger
                            className={cn(
                                "h-9",
                                err("fee_category_id") && "border-destructive",
                            )}
                        >
                            <SelectValue placeholder="Select category" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="__none__">None</SelectItem>
                            {options.fee_categories.map((c) => (
                                <SelectItem
                                    key={String(c.value)}
                                    value={String(c.value)}
                                >
                                    {c.label}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                    {err("fee_category_id") && (
                        <p className="text-[11px] text-destructive">
                            {err("fee_category_id")}
                        </p>
                    )}
                </div>

                {/* Description */}
                <div className="col-span-12 space-y-1 sm:col-span-4">
                    <Label className="text-[11px] text-muted-foreground">
                        Description
                    </Label>
                    <Input
                        className={cn(
                            "h-9",
                            err("description") && "border-destructive",
                        )}
                        value={item.description}
                        onChange={(e) =>
                            onChange(index, { description: e.target.value })
                        }
                        placeholder="e.g. Tuition — Term 1"
                        disabled={processing}
                    />
                    {err("description") && (
                        <p className="text-[11px] text-destructive">
                            {err("description")}
                        </p>
                    )}
                </div>

                {/* Billing basis */}
                <div className="col-span-6 space-y-1 sm:col-span-2">
                    <Label className="text-[11px] text-muted-foreground">
                        Basis
                    </Label>
                    <Select
                        value={item.billing_basis}
                        onValueChange={(v) =>
                            onChange(index, { billing_basis: v })
                        }
                        disabled={processing}
                    >
                        <SelectTrigger
                            className={cn(
                                "h-9",
                                err("billing_basis") && "border-destructive",
                            )}
                        >
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            {options.billing_bases.map((b) => (
                                <SelectItem
                                    key={String(b.value)}
                                    value={String(b.value)}
                                >
                                    {b.label}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                    {err("billing_basis") && (
                        <p className="text-[11px] text-destructive">
                            {err("billing_basis")}
                        </p>
                    )}
                </div>

                {/* Amount */}
                <div className="col-span-6 space-y-1 sm:col-span-3">
                    <Label className="text-[11px] text-muted-foreground">
                        Amount ({currency})
                    </Label>
                    <Input
                        type="number"
                        step="0.01"
                        min="0"
                        inputMode="decimal"
                        className={cn(
                            "h-9 text-right tabular-nums",
                            (err("amount") || amountInvalid) &&
                                "border-destructive",
                        )}
                        value={item.amount}
                        onChange={(e) =>
                            onChange(index, { amount: e.target.value })
                        }
                        onFocus={(e) => e.target.select()}
                        placeholder="0.00"
                        disabled={processing}
                    />
                    {(err("amount") || amountInvalid) && (
                        <p className="text-[11px] text-destructive">
                            {err("amount") ??
                                (amountInvalid
                                    ? "Enter a non-negative amount"
                                    : "")}
                        </p>
                    )}
                </div>
            </div>
        </div>
    );
}

/* -------------------------------------------------------------------------- */
/* Form                                                                       */
/* -------------------------------------------------------------------------- */

export default function FeeStructureForm({
    structure,
    options,
}: FeeStructureFormProps) {
    const isEdit = structure !== null;
    const isSchool = options.is_school_level;
    const isTertiary = options.is_tertiary_level;

    const { data, setData, post, put, transform, processing, errors, reset } =
        useForm<FormValues>(defaultsFrom(structure));

    const submittedOnce = useRef(false);
    const cancelHref = structuresIndex().url;
    const submitUrl = isEdit
        ? structuresUpdate.url(structure.id)
        : structuresStore.url();

    /* ---------------------------------------------------------------------- */
    /* Field helpers                                                          */
    /* ---------------------------------------------------------------------- */

    const setField = useCallback(
        <K extends keyof FormValues>(field: K, value: FormValues[K]) => {
            setData((prev) => ({ ...prev, [field]: value }));
        },
        [setData],
    );

    const patchFields = useCallback(
        (
            patch:
                | Partial<FormValues>
                | ((prev: FormValues) => Partial<FormValues>),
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

    const tabs = useMemo<FormTab<TabKey>[]>(
        () => [
            {
                key: "details",
                label: "Details",
                description: "Name, code, year & target",
                icon: Layers,
            },
            {
                key: "items",
                label: "Fee items",
                description: `${data.items.length} item${
                    data.items.length === 1 ? "" : "s"
                }`,
                icon: ClipboardList,
            },
        ],
        [data.items.length],
    );

    /* ---------------------------------------------------------------------- */
    /* Error mapping                                                          */
    /* ---------------------------------------------------------------------- */

    const errorMap = useMemo<Partial<Record<TabKey, boolean>>>(() => {
        const keys = Object.keys(errors as Record<string, unknown>);
        const has = (fields: string[]) =>
            fields.some((field) => keys.includes(field));

        return {
            details: has([
                "name",
                "code",
                "status",
                "description",
                "currency",
                "academic_year_id",
                "academic_period_id",
                "class_id",
                "class_stream_id",
                "programme_id",
                "course_id",
            ]),
            items: keys.some(
                (key) => key === "items" || key.startsWith("items."),
            ),
        };
    }, [errors]);

    const [tab, setTab] = useTabbedForm(
        tabs,
        "details",
        errorMap,
        processing,
        submittedOnce,
    );

    const currentIndex = useMemo(
        () => tabs.findIndex((t) => t.key === tab),
        [tabs, tab],
    );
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
            submittedOnce.current = true;

            transform(
                (current): Record<string, unknown> => ({
                    academic_year_id: current.academic_year_id,
                    academic_period_id: current.academic_period_id || null,
                    class_id: isSchool ? current.class_id || null : null,
                    class_stream_id: isSchool
                        ? current.class_stream_id || null
                        : null,
                    programme_id: isTertiary
                        ? current.programme_id || null
                        : null,
                    course_id: isTertiary ? current.course_id || null : null,
                    name: current.name.trim(),
                    code: current.code.trim(),
                    status: current.status,
                    description: current.description.trim() || null,
                    currency: current.currency,
                    items: current.items.map((item) => ({
                        fee_category_id: item.fee_category_id || null,
                        description: item.description.trim(),
                        billing_basis: item.billing_basis,
                        amount: Number(item.amount) || 0,
                        is_mandatory: item.is_mandatory,
                    })),
                }),
            );

            const opts = {
                preserveScroll: true,
                onSuccess: () => {
                    if (!isEdit) reset();
                },
            };

            if (isEdit) {
                put(submitUrl, opts);
            } else {
                post(submitUrl, opts);
            }
        },
        [isEdit, submitUrl, post, put, transform, reset, isSchool, isTertiary],
    );

    /* ---------------------------------------------------------------------- */
    /* Items helpers                                                          */
    /* ---------------------------------------------------------------------- */

    const errs = errors as Record<string, string | undefined>;

    const addItem = useCallback(
        () =>
            patchFields((prev) => ({
                items: [...prev.items, { ...EMPTY_ITEM }],
            })),
        [patchFields],
    );

    const updateItem = useCallback(
        (index: number, patch: Partial<ItemFormData>) =>
            patchFields((prev) => ({
                items: prev.items.map((item, i) =>
                    i === index ? { ...item, ...patch } : item,
                ),
            })),
        [patchFields],
    );

    const removeItem = useCallback(
        (index: number) =>
            patchFields((prev) => ({
                items:
                    prev.items.length <= 1
                        ? prev.items
                        : prev.items.filter((_, i) => i !== index),
            })),
        [patchFields],
    );

    const duplicateItem = useCallback(
        (index: number) =>
            patchFields((prev) => {
                const source = prev.items[index];
                if (!source) return {};
                const clone = { ...source };
                const next = [...prev.items];
                next.splice(index + 1, 0, clone);
                return { items: next };
            }),
        [patchFields],
    );

    /* ---------------------------------------------------------------------- */
    /* Totals                                                                 */
    /* ---------------------------------------------------------------------- */

    const totals = useMemo(() => {
        let mandatory = 0;
        let optional = 0;
        for (const item of data.items) {
            const n = toNumber(item.amount);
            if (item.is_mandatory) mandatory += n;
            else optional += n;
        }
        return {
            mandatory,
            optional,
            total: mandatory + optional,
        };
    }, [data.items]);

    /* ---------------------------------------------------------------------- */
    /* Render                                                                 */
    /* ---------------------------------------------------------------------- */

    return (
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
                        isEdit ? "Save changes" : "Create fee structure"
                    }
                    processingLabel="Saving…"
                    submitIcon={isEdit ? undefined : Layers}
                    onPrevious={goPrevious}
                    onNext={goNext}
                    onSubmit={() => handleSubmit()}
                />
            }
        >
            {tab === "details" && (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    <div className="space-y-1.5 sm:col-span-2">
                        <Label htmlFor="name">
                            Name{" "}
                            <span className="ml-1 text-destructive">*</span>
                        </Label>
                        <Input
                            id="name"
                            value={data.name}
                            onChange={(e) => setField("name", e.target.value)}
                            placeholder="e.g. Form 1 — Term 1 2026"
                            disabled={processing}
                            required
                        />
                        {errs.name && (
                            <p className="text-xs text-destructive">
                                {errs.name}
                            </p>
                        )}
                    </div>

                    <div className="space-y-1.5">
                        <Label htmlFor="code">
                            Code{" "}
                            <span className="ml-1 text-destructive">*</span>
                        </Label>
                        <Input
                            id="code"
                            value={data.code}
                            onChange={(e) => setField("code", e.target.value)}
                            placeholder="e.g. F1-T1-2026"
                            disabled={processing}
                            required
                        />
                        {errs.code && (
                            <p className="text-xs text-destructive">
                                {errs.code}
                            </p>
                        )}
                    </div>

                    <div className="space-y-1.5">
                        <Label>Status</Label>
                        <Select
                            value={data.status}
                            onValueChange={(v) => setField("status", v)}
                            disabled={processing}
                        >
                            <SelectTrigger>
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                {options.statuses.map((s) => (
                                    <SelectItem
                                        key={String(s.value)}
                                        value={String(s.value)}
                                    >
                                        {s.label}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="space-y-1.5">
                        <Label>
                            Currency{" "}
                            <span className="ml-1 text-destructive">*</span>
                        </Label>
                        <Select
                            value={data.currency}
                            onValueChange={(v) => setField("currency", v)}
                            disabled={processing}
                        >
                            <SelectTrigger>
                                <SelectValue placeholder="Select currency" />
                            </SelectTrigger>
                            <SelectContent>
                                {options.currencies.map((c) => (
                                    <SelectItem
                                        key={String(c.value)}
                                        value={String(c.value)}
                                    >
                                        {c.label}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        {errs.currency && (
                            <p className="text-xs text-destructive">
                                {errs.currency}
                            </p>
                        )}
                    </div>

                    <div className="space-y-1.5">
                        <Label>
                            Academic Year{" "}
                            <span className="ml-1 text-destructive">*</span>
                        </Label>
                        <Select
                            value={data.academic_year_id}
                            onValueChange={(v) =>
                                setField("academic_year_id", v)
                            }
                            disabled={processing}
                        >
                            <SelectTrigger>
                                <SelectValue placeholder="Select year" />
                            </SelectTrigger>
                            <SelectContent>
                                {options.academic_years.map((y) => (
                                    <SelectItem
                                        key={String(y.value)}
                                        value={String(y.value)}
                                    >
                                        {y.label}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        {errs.academic_year_id && (
                            <p className="text-xs text-destructive">
                                {errs.academic_year_id}
                            </p>
                        )}
                    </div>

                    <div className="space-y-1.5">
                        <Label>Academic Period</Label>
                        <Select
                            value={data.academic_period_id || "__none__"}
                            onValueChange={(v) =>
                                setField(
                                    "academic_period_id",
                                    v === "__none__" ? "" : v,
                                )
                            }
                            disabled={processing}
                        >
                            <SelectTrigger>
                                <SelectValue placeholder="Any period" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="__none__">Any</SelectItem>
                                {options.academic_periods.map((p) => (
                                    <SelectItem
                                        key={String(p.value)}
                                        value={String(p.value)}
                                    >
                                        {p.label}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    {isSchool && (
                        <>
                            <div className="space-y-1.5">
                                <Label>
                                    Class{" "}
                                    <span className="ml-1 text-destructive">
                                        *
                                    </span>
                                </Label>
                                <Select
                                    value={data.class_id}
                                    onValueChange={(v) =>
                                        setField("class_id", v)
                                    }
                                    disabled={processing}
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder="Select class" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {options.classes.map((c) => (
                                            <SelectItem
                                                key={String(c.value)}
                                                value={String(c.value)}
                                            >
                                                {c.label}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                {errs.class_id && (
                                    <p className="text-xs text-destructive">
                                        {errs.class_id}
                                    </p>
                                )}
                            </div>

                            <div className="space-y-1.5">
                                <Label>Stream</Label>
                                <Select
                                    value={data.class_stream_id || "__none__"}
                                    onValueChange={(v) =>
                                        setField(
                                            "class_stream_id",
                                            v === "__none__" ? "" : v,
                                        )
                                    }
                                    disabled={processing}
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder="Any stream" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="__none__">
                                            Any
                                        </SelectItem>
                                        {options.streams.map((s) => (
                                            <SelectItem
                                                key={String(s.value)}
                                                value={String(s.value)}
                                            >
                                                {s.label}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        </>
                    )}

                    {isTertiary && (
                        <>
                            <div className="space-y-1.5">
                                <Label>
                                    Programme{" "}
                                    <span className="ml-1 text-destructive">
                                        *
                                    </span>
                                </Label>
                                <Select
                                    value={data.programme_id}
                                    onValueChange={(v) =>
                                        setField("programme_id", v)
                                    }
                                    disabled={processing}
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder="Select programme" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {options.programmes.map((p) => (
                                            <SelectItem
                                                key={String(p.value)}
                                                value={String(p.value)}
                                            >
                                                {p.label}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                {errs.programme_id && (
                                    <p className="text-xs text-destructive">
                                        {errs.programme_id}
                                    </p>
                                )}
                            </div>

                            <div className="space-y-1.5">
                                <Label>Course</Label>
                                <Select
                                    value={data.course_id || "__none__"}
                                    onValueChange={(v) =>
                                        setField(
                                            "course_id",
                                            v === "__none__" ? "" : v,
                                        )
                                    }
                                    disabled={processing}
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder="Any course" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="__none__">
                                            Any
                                        </SelectItem>
                                        {options.courses.map((c) => (
                                            <SelectItem
                                                key={String(c.value)}
                                                value={String(c.value)}
                                            >
                                                {c.label}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        </>
                    )}

                    <div className="space-y-1.5 sm:col-span-2 lg:col-span-3">
                        <Label htmlFor="description">Description</Label>
                        <Textarea
                            id="description"
                            value={data.description}
                            onChange={(e) =>
                                setField("description", e.target.value)
                            }
                            rows={3}
                            maxLength={1000}
                            disabled={processing}
                            placeholder="Optional notes shown to finance staff…"
                        />
                    </div>
                </div>
            )}

            {tab === "items" && (
                <div className="space-y-3">
                    {/* Toolbar */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                            <Label className="text-sm font-semibold">
                                Fee items
                            </Label>
                            <p className="text-xs text-muted-foreground">
                                Define each charge in {data.currency}. Mandatory
                                items are billed automatically; optional items
                                can be selected per student.
                            </p>
                        </div>
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={addItem}
                            disabled={processing}
                        >
                            <Plus className="mr-1 h-3.5 w-3.5" />
                            Add item
                        </Button>
                    </div>

                    {errs.items && (
                        <div className="flex items-start gap-2 rounded-md border border-destructive/40 bg-destructive/5 px-3 py-2 text-xs text-destructive">
                            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                            <span>{errs.items}</span>
                        </div>
                    )}

                    {/* Rows */}
                    <div className="space-y-2">
                        {data.items.map((item, index) => (
                            <ItemRow
                                key={index}
                                item={item}
                                index={index}
                                total={data.items.length}
                                processing={processing}
                                options={options}
                                errors={errs}
                                currency={data.currency}
                                onChange={updateItem}
                                onRemove={removeItem}
                                onDuplicate={duplicateItem}
                            />
                        ))}
                    </div>

                    {/* Totals bar */}
                    <div className="sticky bottom-0 z-10 rounded-lg border border-border bg-card/95 p-3 shadow-sm backdrop-blur">
                        <div className="flex items-center justify-between gap-3">
                            <div className="flex items-center gap-2 text-sm font-medium text-foreground">
                                <Calculator className="h-4 w-4 text-muted-foreground" />
                                Summary
                            </div>
                            <div className="grid grid-cols-1 gap-x-6 gap-y-1 text-xs sm:grid-cols-3 sm:text-right">
                                <div>
                                    <div className="text-muted-foreground">
                                        Mandatory
                                    </div>
                                    <div className="font-medium tabular-nums">
                                        {formatMoney(
                                            totals.mandatory,
                                            data.currency,
                                        )}
                                    </div>
                                </div>
                                <div>
                                    <div className="text-muted-foreground">
                                        Optional
                                    </div>
                                    <div className="font-medium tabular-nums">
                                        {formatMoney(
                                            totals.optional,
                                            data.currency,
                                        )}
                                    </div>
                                </div>
                                <div>
                                    <div className="text-muted-foreground">
                                        Total
                                    </div>
                                    <div className="font-semibold tabular-nums text-foreground">
                                        {formatMoney(
                                            totals.total,
                                            data.currency,
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </TabbedForm>
    );
}
