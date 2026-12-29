// resources/js/components/forms/finance/fee-structure-form.tsx
import { Link, useForm } from "@inertiajs/react";
import {
    AlertCircle,
    ArrowLeft,
    Calculator,
    ClipboardList,
    Copy,
    FileText,
    GraduationCap,
    Layers,
    Plus,
    Trash2,
} from "lucide-react";
import { useCallback, useMemo, useRef, type FormEvent } from "react";

import {
    FormFooter,
    FormGrid,
    FormSection,
    ReviewRow,
    TabbedForm,
    useTabbedForm,
    type FormTab,
} from "@/components/forms/components";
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

const SELECT_TRIGGER_CLASS =
    "h-9 w-full min-w-0 bg-background [&>span]:min-w-0 [&>span]:truncate";
const SELECT_CONTENT_CLASS =
    "max-h-72 max-w-[calc(100vw-2rem)] space-y-1 p-1.5";
const SELECT_ITEM_CLASS = "rounded-lg py-2 leading-snug";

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

function findLabel(
    list: Array<{ value: string | number; label: string }>,
    value: string,
    fallback = "Not selected",
): string {
    if (!value) return fallback;
    return list.find((o) => String(o.value) === value)?.label ?? fallback;
}

function FieldError({ message }: { message?: string }) {
    if (!message) return null;
    return (
        <p className="text-[11px] font-medium text-destructive">{message}</p>
    );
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

    const amountNumber = toNumber(item.amount);
    const amountInvalid =
        item.amount !== "" &&
        (amountNumber < 0 || !Number.isFinite(amountNumber));

    const hasError = Boolean(
        err("fee_category_id") ||
        err("description") ||
        err("billing_basis") ||
        err("amount") ||
        amountInvalid,
    );

    return (
        <div
            className={cn(
                "group relative w-full min-w-0 rounded-xl border bg-muted/15 p-3.5 transition-all sm:p-4",
                hasError
                    ? "border-destructive/60 bg-destructive/[0.03]"
                    : "border-border/75 hover:border-border hover:bg-muted/25",
            )}
        >
            {/* Row header */}
            <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2 border-b border-border/50 pb-2.5">
                <div className="flex flex-wrap items-center gap-2.5">
                    <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-md border border-border/70 bg-background px-1.5 text-[11px] font-semibold tabular-nums text-foreground">
                        {String(index + 1).padStart(2, "0")}
                    </span>

                    <div className="flex items-center gap-2 rounded-lg border border-border/60 bg-background px-2 py-1">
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
                            className="cursor-pointer text-xs font-medium text-foreground"
                        >
                            {item.is_mandatory ? "Mandatory" : "Optional"}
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

                <div className="flex items-center gap-1">
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 rounded-lg text-muted-foreground hover:bg-background hover:text-foreground"
                        onClick={() => onDuplicate(index)}
                        disabled={processing}
                        title="Duplicate item"
                        aria-label="Duplicate item"
                    >
                        <Copy className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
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

            {/* Responsive field grid */}
            <div className="grid w-full min-w-0 grid-cols-1 gap-3.5 sm:grid-cols-2 sm:gap-4 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1.6fr)_minmax(0,0.9fr)_minmax(0,1fr)]">
                {/* Category */}
                <div className="min-w-0 space-y-1.5">
                    <Label className="block truncate text-[11px] font-medium text-muted-foreground">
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
                            aria-invalid={Boolean(err("fee_category_id"))}
                            className={cn(
                                SELECT_TRIGGER_CLASS,
                                err("fee_category_id") && "border-destructive",
                            )}
                        >
                            <SelectValue placeholder="Select category" />
                        </SelectTrigger>
                        <SelectContent
                            position="popper"
                            sideOffset={6}
                            className={SELECT_CONTENT_CLASS}
                        >
                            <SelectItem
                                value="__none__"
                                className={SELECT_ITEM_CLASS}
                            >
                                None
                            </SelectItem>
                            {options.fee_categories.map((c) => (
                                <SelectItem
                                    key={String(c.value)}
                                    value={String(c.value)}
                                    className={SELECT_ITEM_CLASS}
                                >
                                    {c.label}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                    <FieldError message={err("fee_category_id")} />
                </div>

                {/* Description */}
                <div className="min-w-0 space-y-1.5">
                    <Label className="block truncate text-[11px] font-medium text-muted-foreground">
                        Description <span className="text-destructive">*</span>
                    </Label>
                    <Input
                        aria-invalid={Boolean(err("description"))}
                        className={cn(
                            "h-9 w-full bg-background",
                            err("description") && "border-destructive",
                        )}
                        value={item.description}
                        onChange={(e) =>
                            onChange(index, { description: e.target.value })
                        }
                        placeholder="e.g. Tuition — Term 1"
                        disabled={processing}
                    />
                    <FieldError message={err("description")} />
                </div>

                {/* Billing basis */}
                <div className="min-w-0 space-y-1.5">
                    <Label className="block truncate text-[11px] font-medium text-muted-foreground">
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
                            aria-invalid={Boolean(err("billing_basis"))}
                            className={cn(
                                SELECT_TRIGGER_CLASS,
                                err("billing_basis") && "border-destructive",
                            )}
                        >
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent
                            position="popper"
                            sideOffset={6}
                            className={SELECT_CONTENT_CLASS}
                        >
                            {options.billing_bases.map((b) => (
                                <SelectItem
                                    key={String(b.value)}
                                    value={String(b.value)}
                                    className={SELECT_ITEM_CLASS}
                                >
                                    {b.label}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                    <FieldError message={err("billing_basis")} />
                </div>

                {/* Amount */}
                <div className="min-w-0 space-y-1.5">
                    <Label className="block truncate text-[11px] font-medium text-muted-foreground">
                        Amount ({currency})
                    </Label>
                    <Input
                        type="number"
                        step="0.01"
                        min="0"
                        inputMode="decimal"
                        aria-invalid={Boolean(err("amount") || amountInvalid)}
                        className={cn(
                            "h-9 w-full bg-background text-right font-medium tabular-nums",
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
                    <FieldError
                        message={
                            err("amount") ??
                            (amountInvalid
                                ? "Enter a non-negative amount"
                                : undefined)
                        }
                    />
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
    /* Totals                                                                 */
    /* ---------------------------------------------------------------------- */

    const totals = useMemo(() => {
        let mandatory = 0;
        let optional = 0;
        let mandatoryCount = 0;
        let optionalCount = 0;

        for (const item of data.items) {
            const n = Math.max(0, toNumber(item.amount));
            if (item.is_mandatory) {
                mandatory += n;
                mandatoryCount += 1;
            } else {
                optional += n;
                optionalCount += 1;
            }
        }

        const total = mandatory + optional;
        const mandatoryRatio = total > 0 ? (mandatory / total) * 100 : 100;

        return {
            mandatory,
            optional,
            total,
            mandatoryCount,
            optionalCount,
            mandatoryRatio,
        };
    }, [data.items]);

    /* ---------------------------------------------------------------------- */
    /* Tabs, errors & completion                                              */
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
                description: `${data.items.length} line item${
                    data.items.length === 1 ? "" : "s"
                }`,
                icon: ClipboardList,
            },
        ],
        [data.items.length],
    );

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

    const completedMap = useMemo<Partial<Record<TabKey, boolean>>>(
        () => ({
            details: Boolean(
                data.name.trim() &&
                data.code.trim() &&
                data.academic_year_id &&
                data.currency &&
                (!isSchool || data.class_id) &&
                (!isTertiary || data.programme_id),
            ),
            items:
                data.items.length > 0 &&
                data.items.every(
                    (i) =>
                        i.description.trim().length > 0 &&
                        toNumber(i.amount) >= 0,
                ),
        }),
        [data, isSchool, isTertiary],
    );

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
    /* Live Inspector Summary (aside)                                         */
    /* ---------------------------------------------------------------------- */

    const targetLabel = useMemo(() => {
        if (isSchool) {
            const cls = findLabel(options.classes, data.class_id, "—");
            const stream = data.class_stream_id
                ? findLabel(options.streams, data.class_stream_id, "")
                : "";
            return stream ? `${cls} • ${stream}` : cls;
        }
        if (isTertiary) {
            const prog = findLabel(options.programmes, data.programme_id, "—");
            const course = data.course_id
                ? findLabel(options.courses, data.course_id, "")
                : "";
            return course ? `${prog} • ${course}` : prog;
        }
        return "General";
    }, [data, isSchool, isTertiary, options]);

    const inspectorAside = (
        <div className="space-y-3 rounded-2xl border border-border/80 bg-card/95 p-3.5 shadow-[0_1px_2px_0_rgb(0_0_0_/_0.03)]">
            <div className="flex items-center justify-between px-0.5">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/80">
                    Live summary
                </span>
                <Badge variant="outline" className="h-5 px-1.5 text-[10px]">
                    {findLabel(options.statuses, data.status, data.status)}
                </Badge>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1">
                <ReviewRow
                    label="Structure"
                    value={
                        data.name.trim() ? (
                            <span>
                                {data.name}
                                {data.code.trim() && (
                                    <span className="ml-1.5 text-xs font-normal text-muted-foreground">
                                        ({data.code})
                                    </span>
                                )}
                            </span>
                        ) : (
                            <span className="text-muted-foreground">
                                Untitled structure
                            </span>
                        )
                    }
                />

                <ReviewRow
                    label="Academic & Target"
                    value={`${findLabel(options.academic_years, data.academic_year_id, "—")} • ${targetLabel}`}
                />

                <ReviewRow
                    label={`Total (${data.items.length} item${data.items.length === 1 ? "" : "s"})`}
                    value={
                        <span className="text-base font-semibold tabular-nums text-foreground">
                            {formatMoney(totals.total, data.currency)}
                        </span>
                    }
                />
            </div>

            <Button
                asChild
                variant="ghost"
                size="sm"
                className="w-full justify-start rounded-xl text-xs text-muted-foreground hover:text-foreground"
            >
                <Link href={cancelHref}>
                    <ArrowLeft className="mr-1.5 h-3.5 w-3.5" />
                    Back to fee structures
                </Link>
            </Button>
        </div>
    );

    /* ---------------------------------------------------------------------- */
    /* Render                                                                 */
    /* ---------------------------------------------------------------------- */

    return (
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
                <>
                    <FormSection
                        title="General information"
                        description="Identify this fee structure, its currency, and lifecycle status."
                        icon={FileText}
                        columns={1}
                    >
                        <FormGrid sm={2} xl={3} className="gap-4 sm:gap-5">
                            <div className="min-w-0 space-y-1.5 sm:col-span-2">
                                <Label htmlFor="name">
                                    Name{" "}
                                    <span className="text-destructive">*</span>
                                </Label>
                                <Input
                                    id="name"
                                    aria-invalid={Boolean(errs.name)}
                                    className={cn(
                                        "w-full",
                                        errs.name && "border-destructive",
                                    )}
                                    value={data.name}
                                    onChange={(e) =>
                                        setField("name", e.target.value)
                                    }
                                    placeholder="e.g. Form 1 — Term 1 2026"
                                    disabled={processing}
                                    required
                                />
                                <FieldError message={errs.name} />
                            </div>

                            <div className="min-w-0 space-y-1.5">
                                <Label htmlFor="code">
                                    Code{" "}
                                    <span className="text-destructive">*</span>
                                </Label>
                                <Input
                                    id="code"
                                    aria-invalid={Boolean(errs.code)}
                                    className={cn(
                                        "w-full font-mono text-sm uppercase placeholder:font-sans placeholder:normal-case",
                                        errs.code && "border-destructive",
                                    )}
                                    value={data.code}
                                    onChange={(e) =>
                                        setField("code", e.target.value)
                                    }
                                    placeholder="e.g. F1-T1-2026"
                                    disabled={processing}
                                    required
                                />
                                <FieldError message={errs.code} />
                            </div>

                            <div className="min-w-0 space-y-1.5">
                                <Label>Status</Label>
                                <Select
                                    value={data.status}
                                    onValueChange={(v) => setField("status", v)}
                                    disabled={processing}
                                >
                                    <SelectTrigger
                                        aria-invalid={Boolean(errs.status)}
                                        className={cn(
                                            SELECT_TRIGGER_CLASS,
                                            errs.status && "border-destructive",
                                        )}
                                    >
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent
                                        position="popper"
                                        sideOffset={6}
                                        className={SELECT_CONTENT_CLASS}
                                    >
                                        {options.statuses.map((s) => (
                                            <SelectItem
                                                key={String(s.value)}
                                                value={String(s.value)}
                                                className={SELECT_ITEM_CLASS}
                                            >
                                                {s.label}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                <FieldError message={errs.status} />
                            </div>

                            <div className="min-w-0 space-y-1.5">
                                <Label>
                                    Currency{" "}
                                    <span className="text-destructive">*</span>
                                </Label>
                                <Select
                                    value={data.currency}
                                    onValueChange={(v) =>
                                        setField("currency", v)
                                    }
                                    disabled={processing}
                                >
                                    <SelectTrigger
                                        aria-invalid={Boolean(errs.currency)}
                                        className={cn(
                                            SELECT_TRIGGER_CLASS,
                                            errs.currency &&
                                                "border-destructive",
                                        )}
                                    >
                                        <SelectValue placeholder="Select currency" />
                                    </SelectTrigger>
                                    <SelectContent
                                        position="popper"
                                        sideOffset={6}
                                        className={SELECT_CONTENT_CLASS}
                                    >
                                        {options.currencies.map((c) => (
                                            <SelectItem
                                                key={String(c.value)}
                                                value={String(c.value)}
                                                className={SELECT_ITEM_CLASS}
                                            >
                                                {c.label}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                <FieldError message={errs.currency} />
                            </div>

                            <div className="min-w-0 space-y-1.5 sm:col-span-2 xl:col-span-3">
                                <Label htmlFor="description">Description</Label>
                                <Textarea
                                    id="description"
                                    aria-invalid={Boolean(errs.description)}
                                    className={cn(
                                        "w-full",
                                        errs.description &&
                                            "border-destructive",
                                    )}
                                    value={data.description}
                                    onChange={(e) =>
                                        setField("description", e.target.value)
                                    }
                                    rows={3}
                                    maxLength={1000}
                                    disabled={processing}
                                    placeholder="Optional notes shown to finance staff…"
                                />
                                <FieldError message={errs.description} />
                            </div>
                        </FormGrid>
                    </FormSection>

                    <FormSection
                        title="Academic & target scope"
                        description="Choose the academic period and student group this structure applies to."
                        icon={GraduationCap}
                        columns={1}
                    >
                        <FormGrid sm={2} xl={2} className="gap-4 sm:gap-5">
                            <div className="min-w-0 space-y-1.5">
                                <Label>
                                    Academic Year{" "}
                                    <span className="text-destructive">*</span>
                                </Label>
                                <Select
                                    value={data.academic_year_id}
                                    onValueChange={(v) =>
                                        setField("academic_year_id", v)
                                    }
                                    disabled={processing}
                                >
                                    <SelectTrigger
                                        aria-invalid={Boolean(
                                            errs.academic_year_id,
                                        )}
                                        className={cn(
                                            SELECT_TRIGGER_CLASS,
                                            errs.academic_year_id &&
                                                "border-destructive",
                                        )}
                                    >
                                        <SelectValue placeholder="Select year" />
                                    </SelectTrigger>
                                    <SelectContent
                                        position="popper"
                                        sideOffset={6}
                                        className={SELECT_CONTENT_CLASS}
                                    >
                                        {options.academic_years.map((y) => (
                                            <SelectItem
                                                key={String(y.value)}
                                                value={String(y.value)}
                                                className={SELECT_ITEM_CLASS}
                                            >
                                                {y.label}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                <FieldError message={errs.academic_year_id} />
                            </div>

                            <div className="min-w-0 space-y-1.5">
                                <Label>Academic Period</Label>
                                <Select
                                    value={
                                        data.academic_period_id || "__none__"
                                    }
                                    onValueChange={(v) =>
                                        setField(
                                            "academic_period_id",
                                            v === "__none__" ? "" : v,
                                        )
                                    }
                                    disabled={processing}
                                >
                                    <SelectTrigger
                                        aria-invalid={Boolean(
                                            errs.academic_period_id,
                                        )}
                                        className={cn(
                                            SELECT_TRIGGER_CLASS,
                                            errs.academic_period_id &&
                                                "border-destructive",
                                        )}
                                    >
                                        <SelectValue placeholder="Any period" />
                                    </SelectTrigger>
                                    <SelectContent
                                        position="popper"
                                        sideOffset={6}
                                        className={SELECT_CONTENT_CLASS}
                                    >
                                        <SelectItem
                                            value="__none__"
                                            className={SELECT_ITEM_CLASS}
                                        >
                                            Any
                                        </SelectItem>
                                        {options.academic_periods.map((p) => (
                                            <SelectItem
                                                key={String(p.value)}
                                                value={String(p.value)}
                                                className={SELECT_ITEM_CLASS}
                                            >
                                                {p.label}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                <FieldError message={errs.academic_period_id} />
                            </div>

                            {isSchool && (
                                <>
                                    <div className="min-w-0 space-y-1.5">
                                        <Label>
                                            Class{" "}
                                            <span className="text-destructive">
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
                                            <SelectTrigger
                                                aria-invalid={Boolean(
                                                    errs.class_id,
                                                )}
                                                className={cn(
                                                    SELECT_TRIGGER_CLASS,
                                                    errs.class_id &&
                                                        "border-destructive",
                                                )}
                                            >
                                                <SelectValue placeholder="Select class" />
                                            </SelectTrigger>
                                            <SelectContent
                                                position="popper"
                                                sideOffset={6}
                                                className={SELECT_CONTENT_CLASS}
                                            >
                                                {options.classes.map((c) => (
                                                    <SelectItem
                                                        key={String(c.value)}
                                                        value={String(c.value)}
                                                        className={
                                                            SELECT_ITEM_CLASS
                                                        }
                                                    >
                                                        {c.label}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                        <FieldError message={errs.class_id} />
                                    </div>

                                    <div className="min-w-0 space-y-1.5">
                                        <Label>Stream</Label>
                                        <Select
                                            value={
                                                data.class_stream_id ||
                                                "__none__"
                                            }
                                            onValueChange={(v) =>
                                                setField(
                                                    "class_stream_id",
                                                    v === "__none__" ? "" : v,
                                                )
                                            }
                                            disabled={processing}
                                        >
                                            <SelectTrigger
                                                aria-invalid={Boolean(
                                                    errs.class_stream_id,
                                                )}
                                                className={cn(
                                                    SELECT_TRIGGER_CLASS,
                                                    errs.class_stream_id &&
                                                        "border-destructive",
                                                )}
                                            >
                                                <SelectValue placeholder="Any stream" />
                                            </SelectTrigger>
                                            <SelectContent
                                                position="popper"
                                                sideOffset={6}
                                                className={SELECT_CONTENT_CLASS}
                                            >
                                                <SelectItem
                                                    value="__none__"
                                                    className={
                                                        SELECT_ITEM_CLASS
                                                    }
                                                >
                                                    Any
                                                </SelectItem>
                                                {options.streams.map((s) => (
                                                    <SelectItem
                                                        key={String(s.value)}
                                                        value={String(s.value)}
                                                        className={
                                                            SELECT_ITEM_CLASS
                                                        }
                                                    >
                                                        {s.label}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                        <FieldError
                                            message={errs.class_stream_id}
                                        />
                                    </div>
                                </>
                            )}

                            {isTertiary && (
                                <>
                                    <div className="min-w-0 space-y-1.5">
                                        <Label>
                                            Programme{" "}
                                            <span className="text-destructive">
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
                                            <SelectTrigger
                                                aria-invalid={Boolean(
                                                    errs.programme_id,
                                                )}
                                                className={cn(
                                                    SELECT_TRIGGER_CLASS,
                                                    errs.programme_id &&
                                                        "border-destructive",
                                                )}
                                            >
                                                <SelectValue placeholder="Select programme" />
                                            </SelectTrigger>
                                            <SelectContent
                                                position="popper"
                                                sideOffset={6}
                                                className={SELECT_CONTENT_CLASS}
                                            >
                                                {options.programmes.map((p) => (
                                                    <SelectItem
                                                        key={String(p.value)}
                                                        value={String(p.value)}
                                                        className={
                                                            SELECT_ITEM_CLASS
                                                        }
                                                    >
                                                        {p.label}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                        <FieldError
                                            message={errs.programme_id}
                                        />
                                    </div>

                                    <div className="min-w-0 space-y-1.5">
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
                                            <SelectTrigger
                                                aria-invalid={Boolean(
                                                    errs.course_id,
                                                )}
                                                className={cn(
                                                    SELECT_TRIGGER_CLASS,
                                                    errs.course_id &&
                                                        "border-destructive",
                                                )}
                                            >
                                                <SelectValue placeholder="Any course" />
                                            </SelectTrigger>
                                            <SelectContent
                                                position="popper"
                                                sideOffset={6}
                                                className={SELECT_CONTENT_CLASS}
                                            >
                                                <SelectItem
                                                    value="__none__"
                                                    className={
                                                        SELECT_ITEM_CLASS
                                                    }
                                                >
                                                    Any
                                                </SelectItem>
                                                {options.courses.map((c) => (
                                                    <SelectItem
                                                        key={String(c.value)}
                                                        value={String(c.value)}
                                                        className={
                                                            SELECT_ITEM_CLASS
                                                        }
                                                    >
                                                        {c.label}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                        <FieldError message={errs.course_id} />
                                    </div>
                                </>
                            )}
                        </FormGrid>
                    </FormSection>
                </>
            )}

            {tab === "items" && (
                <>
                    <FormSection
                        title="Fee items"
                        description={`Define each charge in ${data.currency}. Mandatory items are billed automatically; optional items can be toggled per student.`}
                        icon={ClipboardList}
                        columns={1}
                        actions={
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="h-8 rounded-xl"
                                onClick={addItem}
                                disabled={processing}
                            >
                                <Plus className="mr-1.5 h-3.5 w-3.5" />
                                Add item
                            </Button>
                        }
                    >
                        {errs.items && (
                            <div className="flex items-start gap-2 rounded-xl border border-destructive/40 bg-destructive/5 px-3.5 py-2.5 text-xs text-destructive">
                                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                                <span>{errs.items}</span>
                            </div>
                        )}

                        <div className="w-full min-w-0 space-y-3">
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
                    </FormSection>

                    {/* Visual Fee Summary */}
                    <FormSection
                        title="Fee breakdown"
                        description="Live calculation across mandatory and optional charges."
                        icon={Calculator}
                        columns={1}
                    >
                        <div className="space-y-2">
                            <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                                <div
                                    className="h-full rounded-full bg-primary transition-all duration-300"
                                    style={{
                                        width: `${totals.mandatoryRatio}%`,
                                    }}
                                />
                            </div>
                            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
                                <span className="flex items-center gap-1.5">
                                    <span className="h-2 w-2 rounded-full bg-primary" />
                                    Mandatory ({totals.mandatoryCount})
                                </span>
                                <span className="flex items-center gap-1.5">
                                    <span className="h-2 w-2 rounded-full bg-muted-foreground/35" />
                                    Optional ({totals.optionalCount})
                                </span>
                            </div>
                        </div>

                        <FormGrid sm={3} xl={3}>
                            <ReviewRow
                                label={`Mandatory (${totals.mandatoryCount})`}
                                value={
                                    <span className="tabular-nums">
                                        {formatMoney(
                                            totals.mandatory,
                                            data.currency,
                                        )}
                                    </span>
                                }
                            />
                            <ReviewRow
                                label={`Optional (${totals.optionalCount})`}
                                value={
                                    <span className="tabular-nums">
                                        {formatMoney(
                                            totals.optional,
                                            data.currency,
                                        )}
                                    </span>
                                }
                            />
                            <ReviewRow
                                label="Grand total"
                                className="border-primary/25 bg-primary/[0.04]"
                                value={
                                    <span className="text-base font-semibold tabular-nums text-foreground">
                                        {formatMoney(
                                            totals.total,
                                            data.currency,
                                        )}
                                    </span>
                                }
                            />
                        </FormGrid>
                    </FormSection>
                </>
            )}
        </TabbedForm>
    );
}
