// resources/js/Pages/tenant/finance/fee-invoices/generate.tsx
import { Head, Link, useForm } from "@inertiajs/react";
import { useMemo, useState } from "react";
import type { ComponentType, FormEvent } from "react";
import {
    AlertCircle,
    ArrowLeft,
    CalendarDays,
    CheckCircle2,
    ChevronDown,
    FileSpreadsheet,
    GraduationCap,
    Layers,
    Loader2,
    Search,
    Users,
    X,
} from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

import {
    index as invoicesIndex,
    generate as invoicesGenerate,
} from "@/routes/fee-invoices";

import type { NumberOption } from "@/types/finance";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

interface Options {
    institution_level: string;
    is_school_level: boolean;
    is_tertiary_level: boolean;
    students: NumberOption[];
    programmes: NumberOption[];
    classes: NumberOption[];
    academic_years: NumberOption[];
    academic_periods: NumberOption[];
}

interface Props {
    options: Options;
}

type Mode = "all" | "programme" | "class" | "student";
type SelectionKey = "student_ids" | "programme_ids" | "class_ids";

interface FormData {
    mode: Mode;
    student_ids: number[];
    programme_ids: number[];
    class_ids: number[];
    academic_year_id: string;
    academic_period_id: string;
    invoice_date: string;
    due_date: string;
    notes: string;
}

interface ModeConfig {
    label: string;
    description: string;
    icon: ComponentType<{ className?: string }>;
}

/* -------------------------------------------------------------------------- */
/* Constants & Helpers                                                        */
/* -------------------------------------------------------------------------- */

const MODE_CONFIG: Record<Mode, ModeConfig> = {
    all: {
        label: "All students",
        description: "Every eligible student with an active fee structure",
        icon: Users,
    },
    programme: {
        label: "By programme",
        description: "Students enrolled in selected programme(s)",
        icon: GraduationCap,
    },
    class: {
        label: "By class",
        description: "Students placed in selected class(es)",
        icon: Layers,
    },
    student: {
        label: "Specific student(s)",
        description: "Hand-pick one or more students to invoice",
        icon: CheckCircle2,
    },
};

function todayLocalIso(): string {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    const d = String(now.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
}

function formatReadableDate(iso: string): string {
    if (!iso) return "Not set";
    const parts = iso.split("-").map(Number);
    if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n)))
        return iso;
    const d = new Date(parts[0], parts[1] - 1, parts[2]);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleDateString(undefined, {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });
}

function daysBetween(startIso: string, endIso: string): number | null {
    if (!startIso || !endIso) return null;
    const s = startIso.split("-").map(Number);
    const e = endIso.split("-").map(Number);
    if (s.length !== 3 || e.length !== 3) return null;
    const startMs = new Date(s[0], s[1] - 1, s[2]).getTime();
    const endMs = new Date(e[0], e[1] - 1, e[2]).getTime();
    if (!Number.isFinite(startMs) || !Number.isFinite(endMs)) return null;
    return Math.round((endMs - startMs) / (1000 * 60 * 60 * 24));
}

function FieldError({ message }: { message?: string }) {
    if (!message) return null;
    return (
        <p className="text-xs font-medium text-destructive" role="alert">
            {message}
        </p>
    );
}

/* -------------------------------------------------------------------------- */
/* Searchable Multi-Select Checklist                                          */
/* -------------------------------------------------------------------------- */

function MultiSelectChecklist({
    label,
    items,
    selectedIds,
    onToggle,
    onSelectMany,
    onClear,
    emptyText,
    error,
}: {
    label: string;
    items: NumberOption[];
    selectedIds: number[];
    onToggle: (id: number) => void;
    onSelectMany: (ids: number[]) => void;
    onClear: () => void;
    emptyText: string;
    error?: string;
}) {
    const [query, setQuery] = useState("");
    const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);

    const filtered = useMemo(() => {
        const q = query.trim().toLowerCase();
        if (!q) return items;
        return items.filter((item) => item.label.toLowerCase().includes(q));
    }, [items, query]);

    if (items.length === 0) {
        return (
            <div className="rounded-lg border border-dashed border-border px-4 py-6 text-center text-xs text-muted-foreground">
                {emptyText}
            </div>
        );
    }

    const visibleIds = filtered.map((item) => item.value);
    const allVisibleSelected =
        visibleIds.length > 0 && visibleIds.every((id) => selectedSet.has(id));

    return (
        <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-medium text-muted-foreground tabular-nums">
                    {selectedIds.length} of {items.length} selected
                </span>
                <div className="flex items-center gap-3">
                    {!allVisibleSelected && filtered.length > 0 && (
                        <button
                            type="button"
                            onClick={() => {
                                const merged = new Set([
                                    ...selectedIds,
                                    ...visibleIds,
                                ]);
                                onSelectMany(Array.from(merged));
                            }}
                            className="font-medium text-primary hover:underline underline-offset-2"
                        >
                            {query.trim() ? "Select matching" : "Select all"}
                        </button>
                    )}
                    {selectedIds.length > 0 && (
                        <button
                            type="button"
                            onClick={onClear}
                            className="font-medium text-muted-foreground hover:text-foreground hover:underline underline-offset-2"
                        >
                            Clear
                        </button>
                    )}
                </div>
            </div>

            {items.length > 6 && (
                <div className="relative">
                    <Search
                        className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
                        aria-hidden="true"
                    />
                    <Input
                        type="search"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder={`Filter ${label.toLowerCase()}...`}
                        aria-label={`Filter ${label.toLowerCase()}`}
                        className="h-9 pl-9 pr-8 text-xs"
                    />
                    {query.length > 0 && (
                        <button
                            type="button"
                            onClick={() => setQuery("")}
                            aria-label="Clear filter"
                            className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                        >
                            <X className="h-3.5 w-3.5" />
                        </button>
                    )}
                </div>
            )}

            {filtered.length === 0 ? (
                <div className="rounded-lg border border-dashed border-border px-4 py-5 text-center text-xs text-muted-foreground">
                    No {label.toLowerCase()} match &ldquo;{query.trim()}&rdquo;.
                </div>
            ) : (
                <div className="grid max-h-72 grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
                    {filtered.map((item) => {
                        const checked = selectedSet.has(item.value);
                        return (
                            <label
                                key={item.value}
                                className={cn(
                                    "flex cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2 text-xs transition-colors",
                                    checked
                                        ? "border-primary/50 bg-primary/[0.05] text-foreground"
                                        : "border-border bg-card text-foreground hover:bg-muted/50",
                                )}
                            >
                                <input
                                    type="checkbox"
                                    checked={checked}
                                    onChange={() => onToggle(item.value)}
                                    className="h-3.5 w-3.5 shrink-0 rounded border-border accent-primary"
                                />
                                <span className="truncate font-medium">
                                    {item.label}
                                </span>
                            </label>
                        );
                    })}
                </div>
            )}

            <FieldError message={error} />
        </div>
    );
}

/* -------------------------------------------------------------------------- */
/* Page Component                                                             */
/* -------------------------------------------------------------------------- */

export default function FeeInvoiceGenerate({ options }: Props) {
    const isSchool = options.is_school_level;
    const isTertiary = options.is_tertiary_level;

    const availableModes: Mode[] = isSchool
        ? ["all", "class", "student"]
        : isTertiary
          ? ["all", "programme", "student"]
          : ["all", "student"];

    const { data, setData, post, processing, errors } = useForm<FormData>({
        mode: "all",
        student_ids: [],
        programme_ids: [],
        class_ids: [],
        academic_year_id: "",
        academic_period_id: "",
        invoice_date: todayLocalIso(),
        due_date: "",
        notes: "",
    });

    const [notesOpen, setNotesOpen] = useState(false);

    const handleModeChange = (nextMode: Mode) => {
        setData((prev) => ({
            ...prev,
            mode: nextMode,
            student_ids: nextMode === "student" ? prev.student_ids : [],
            programme_ids: nextMode === "programme" ? prev.programme_ids : [],
            class_ids: nextMode === "class" ? prev.class_ids : [],
        }));
    };

    const toggleId = (key: SelectionKey, id: number) => {
        setData(
            key,
            data[key].includes(id)
                ? data[key].filter((x) => x !== id)
                : [...data[key], id],
        );
    };

    const errorsMap = errors as Record<string, string | undefined>;
    const knownErrorKeys = new Set([
        "mode",
        "student_ids",
        "programme_ids",
        "class_ids",
        "academic_year_id",
        "academic_period_id",
        "invoice_date",
        "due_date",
        "notes",
    ]);
    const generalErrors = Object.entries(errorsMap)
        .filter(([k, v]) => !knownErrorKeys.has(k) && Boolean(v))
        .map(([, v]) => v as string);

    const activeSelectionCount =
        data.mode === "student"
            ? data.student_ids.length
            : data.mode === "programme"
              ? data.programme_ids.length
              : data.mode === "class"
                ? data.class_ids.length
                : options.students.length;

    const selectionReady = data.mode === "all" || activeSelectionCount > 0;

    const termDays = daysBetween(data.invoice_date, data.due_date);
    const hasInvalidDateRange = termDays !== null && termDays < 0;
    const canSubmit = selectionReady && !hasInvalidDateRange && !processing;

    const selectedYearLabel = useMemo(
        () =>
            options.academic_years.find(
                (y) => String(y.value) === data.academic_year_id,
            )?.label ?? "Any year",
        [options.academic_years, data.academic_year_id],
    );

    const selectedPeriodLabel = useMemo(
        () =>
            options.academic_periods.find(
                (p) => String(p.value) === data.academic_period_id,
            )?.label ?? "Any period",
        [options.academic_periods, data.academic_period_id],
    );

    const selectedPreviewNames = useMemo(() => {
        if (data.mode === "all") return [];
        const source =
            data.mode === "student"
                ? options.students
                : data.mode === "programme"
                  ? options.programmes
                  : options.classes;
        const chosen = new Set(
            data.mode === "student"
                ? data.student_ids
                : data.mode === "programme"
                  ? data.programme_ids
                  : data.class_ids,
        );
        return source
            .filter((item) => chosen.has(item.value))
            .map((item) => item.label);
    }, [
        data.mode,
        data.student_ids,
        data.programme_ids,
        data.class_ids,
        options.students,
        options.programmes,
        options.classes,
    ]);

    const submit = (event: FormEvent) => {
        event.preventDefault();
        if (!canSubmit) return;
        post(invoicesGenerate.url(), { preserveScroll: true });
    };

    const audienceStepLabel =
        data.mode === "programme"
            ? "Select programmes"
            : data.mode === "class"
              ? "Select classes"
              : "Select students";

    return (
        <>
            <Head title="Generate Invoices" />

            <div className="mx-auto w-full max-w-6xl space-y-6 p-4 md:p-6">
                <PageHeader
                    title="Generate Invoices"
                    icon={
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                            <FileSpreadsheet className="h-5 w-5" />
                        </div>
                    }
                    meta={
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted-foreground">
                            <span className="inline-flex items-center gap-1.5 font-medium text-amber-700 dark:text-amber-400">
                                <span
                                    className="h-1.5 w-1.5 rounded-full bg-amber-500"
                                    aria-hidden="true"
                                />
                                Draft batch
                            </span>
                            <span className="text-border" aria-hidden="true">
                                |
                            </span>
                            <span>
                                Bulk-generate draft invoices using each
                                student&apos;s active fee structure.
                            </span>
                        </div>
                    }
                    actions={
                        <Button variant="outline" size="sm" asChild>
                            <Link href={invoicesIndex().url}>
                                <ArrowLeft className="mr-1.5 h-3.5 w-3.5" />
                                Back
                            </Link>
                        </Button>
                    }
                />

                <form
                    onSubmit={submit}
                    className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12"
                >
                    {/* LEFT: Guided 3-step batch configuration */}
                    <div className="space-y-5 lg:col-span-7">
                        {/* Step 1: Audience Mode */}
                        <section className="space-y-4 rounded-xl border border-border bg-card p-5">
                            <div className="flex items-center gap-2.5">
                                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 font-mono text-xs font-semibold text-primary">
                                    1
                                </span>
                                <h2 className="text-sm font-semibold text-foreground">
                                    Who to invoice
                                </h2>
                            </div>

                            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                                {availableModes.map((mode) => {
                                    const cfg = MODE_CONFIG[mode];
                                    const Icon = cfg.icon;
                                    const active = data.mode === mode;

                                    return (
                                        <button
                                            key={mode}
                                            type="button"
                                            onClick={() =>
                                                handleModeChange(mode)
                                            }
                                            aria-pressed={active}
                                            className={cn(
                                                "flex items-start gap-3 rounded-lg border p-3.5 text-left transition-colors",
                                                active
                                                    ? "border-primary bg-primary/[0.05]"
                                                    : "border-border bg-card hover:bg-muted/50",
                                            )}
                                        >
                                            <Icon
                                                className={cn(
                                                    "mt-0.5 h-4 w-4 shrink-0",
                                                    active
                                                        ? "text-primary"
                                                        : "text-muted-foreground",
                                                )}
                                            />
                                            <div className="min-w-0 flex-1">
                                                <div className="text-sm font-medium text-foreground">
                                                    {cfg.label}
                                                </div>
                                                <div className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                                                    {cfg.description}
                                                </div>
                                            </div>
                                        </button>
                                    );
                                })}
                            </div>
                            <FieldError message={errorsMap.mode} />
                        </section>

                        {/* Conditional Step 2: Specific Audience Selection */}
                        {data.mode !== "all" && (
                            <section className="space-y-4 rounded-xl border border-border bg-card p-5">
                                <div className="flex items-center gap-2.5">
                                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 font-mono text-xs font-semibold text-primary">
                                        2
                                    </span>
                                    <h2 className="text-sm font-semibold text-foreground">
                                        {audienceStepLabel}
                                    </h2>
                                </div>

                                {data.mode === "programme" && (
                                    <MultiSelectChecklist
                                        label="Programmes"
                                        items={options.programmes}
                                        selectedIds={data.programme_ids}
                                        onToggle={(id) =>
                                            toggleId("programme_ids", id)
                                        }
                                        onSelectMany={(ids) =>
                                            setData("programme_ids", ids)
                                        }
                                        onClear={() =>
                                            setData("programme_ids", [])
                                        }
                                        emptyText="No programmes available."
                                        error={errorsMap.programme_ids}
                                    />
                                )}

                                {data.mode === "class" && (
                                    <MultiSelectChecklist
                                        label="Classes"
                                        items={options.classes}
                                        selectedIds={data.class_ids}
                                        onToggle={(id) =>
                                            toggleId("class_ids", id)
                                        }
                                        onSelectMany={(ids) =>
                                            setData("class_ids", ids)
                                        }
                                        onClear={() => setData("class_ids", [])}
                                        emptyText="No classes available."
                                        error={errorsMap.class_ids}
                                    />
                                )}

                                {data.mode === "student" && (
                                    <MultiSelectChecklist
                                        label="Students"
                                        items={options.students}
                                        selectedIds={data.student_ids}
                                        onToggle={(id) =>
                                            toggleId("student_ids", id)
                                        }
                                        onSelectMany={(ids) =>
                                            setData("student_ids", ids)
                                        }
                                        onClear={() =>
                                            setData("student_ids", [])
                                        }
                                        emptyText="No students available."
                                        error={errorsMap.student_ids}
                                    />
                                )}
                            </section>
                        )}

                        {/* Step 2/3: Scope, Dates & Optional Notes */}
                        <section className="space-y-4 rounded-xl border border-border bg-card p-5">
                            <div className="flex items-center gap-2.5">
                                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 font-mono text-xs font-semibold text-primary">
                                    {data.mode === "all" ? "2" : "3"}
                                </span>
                                <h2 className="text-sm font-semibold text-foreground">
                                    Scope & dates
                                </h2>
                            </div>

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div className="space-y-1.5">
                                    <Label className="flex items-center gap-1.5 text-xs">
                                        <CalendarDays className="h-3.5 w-3.5 text-muted-foreground" />
                                        Academic Year
                                    </Label>
                                    <Select
                                        value={
                                            data.academic_year_id || "__none__"
                                        }
                                        onValueChange={(v) =>
                                            setData(
                                                "academic_year_id",
                                                v === "__none__" ? "" : v,
                                            )
                                        }
                                    >
                                        <SelectTrigger>
                                            <SelectValue placeholder="Any year" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="__none__">
                                                Any year
                                            </SelectItem>
                                            {options.academic_years.map((y) => (
                                                <SelectItem
                                                    key={y.value}
                                                    value={String(y.value)}
                                                >
                                                    {y.label}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <p className="text-[11px] text-muted-foreground">
                                        Filters to students enrolled in the
                                        selected year.
                                    </p>
                                    <FieldError
                                        message={errorsMap.academic_year_id}
                                    />
                                </div>

                                <div className="space-y-1.5">
                                    <Label className="text-xs">
                                        Academic Period
                                    </Label>
                                    <Select
                                        value={
                                            data.academic_period_id ||
                                            "__none__"
                                        }
                                        onValueChange={(v) =>
                                            setData(
                                                "academic_period_id",
                                                v === "__none__" ? "" : v,
                                            )
                                        }
                                    >
                                        <SelectTrigger>
                                            <SelectValue placeholder="Any period" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="__none__">
                                                Any period
                                            </SelectItem>
                                            {options.academic_periods.map(
                                                (p) => (
                                                    <SelectItem
                                                        key={p.value}
                                                        value={String(p.value)}
                                                    >
                                                        {p.label}
                                                    </SelectItem>
                                                ),
                                            )}
                                        </SelectContent>
                                    </Select>
                                    <FieldError
                                        message={errorsMap.academic_period_id}
                                    />
                                </div>

                                <div className="space-y-1.5">
                                    <Label
                                        htmlFor="invoice_date"
                                        className="text-xs"
                                    >
                                        Invoice Date
                                    </Label>
                                    <Input
                                        id="invoice_date"
                                        type="date"
                                        value={data.invoice_date}
                                        onChange={(e) =>
                                            setData(
                                                "invoice_date",
                                                e.target.value,
                                            )
                                        }
                                    />
                                    <FieldError
                                        message={errorsMap.invoice_date}
                                    />
                                </div>

                                <div className="space-y-1.5">
                                    <Label
                                        htmlFor="due_date"
                                        className="text-xs"
                                    >
                                        Due Date
                                    </Label>
                                    <Input
                                        id="due_date"
                                        type="date"
                                        min={data.invoice_date || undefined}
                                        value={data.due_date}
                                        onChange={(e) =>
                                            setData("due_date", e.target.value)
                                        }
                                    />
                                    {hasInvalidDateRange ? (
                                        <FieldError message="Due date cannot be earlier than the invoice date." />
                                    ) : (
                                        <FieldError
                                            message={errorsMap.due_date}
                                        />
                                    )}
                                </div>
                            </div>

                            {/* Collapsible Optional Notes */}
                            <div className="border-t border-border pt-3">
                                <button
                                    type="button"
                                    onClick={() =>
                                        setNotesOpen((prev) => !prev)
                                    }
                                    aria-expanded={notesOpen}
                                    className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
                                >
                                    <ChevronDown
                                        className={cn(
                                            "h-3.5 w-3.5 transition-transform",
                                            notesOpen && "rotate-180",
                                        )}
                                    />
                                    {notesOpen
                                        ? "Hide batch notes"
                                        : "Add optional batch notes"}
                                </button>

                                {notesOpen && (
                                    <div className="mt-3 space-y-1.5">
                                        <div className="flex items-center justify-between gap-2">
                                            <Label
                                                htmlFor="notes"
                                                className="text-xs"
                                            >
                                                Notes
                                            </Label>
                                            <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
                                                {data.notes.length}/1000
                                            </span>
                                        </div>
                                        <Textarea
                                            id="notes"
                                            value={data.notes}
                                            onChange={(e) =>
                                                setData("notes", e.target.value)
                                            }
                                            rows={2}
                                            maxLength={1000}
                                            placeholder="Optional notes attached to every generated draft invoice"
                                        />
                                        <FieldError message={errorsMap.notes} />
                                    </div>
                                )}
                            </div>
                        </section>
                    </div>

                    {/* RIGHT: Sticky Batch Summary & Submit */}
                    <aside className="space-y-4 lg:col-span-5 lg:sticky lg:top-6">
                        <div className="overflow-hidden rounded-xl border border-border bg-card">
                            <div className="border-b border-border px-5 py-4">
                                <h2 className="text-sm font-semibold text-foreground">
                                    Batch summary
                                </h2>
                                <p className="mt-0.5 text-xs text-muted-foreground">
                                    Review parameters before generating draft
                                    invoices.
                                </p>
                            </div>

                            <dl className="divide-y divide-border/70 text-xs">
                                <div className="flex items-center justify-between gap-3 px-5 py-3">
                                    <dt className="text-muted-foreground">
                                        Audience mode
                                    </dt>
                                    <dd className="font-medium text-foreground">
                                        {MODE_CONFIG[data.mode].label}
                                    </dd>
                                </div>

                                <div className="flex items-center justify-between gap-3 px-5 py-3">
                                    <dt className="text-muted-foreground">
                                        {data.mode === "all"
                                            ? "Active students pool"
                                            : data.mode === "programme"
                                              ? "Selected programmes"
                                              : data.mode === "class"
                                                ? "Selected classes"
                                                : "Selected students"}
                                    </dt>
                                    <dd
                                        className={cn(
                                            "font-mono font-semibold tabular-nums",
                                            selectionReady
                                                ? "text-primary"
                                                : "text-amber-700 dark:text-amber-400",
                                        )}
                                    >
                                        {data.mode === "all"
                                            ? options.students.length
                                            : activeSelectionCount}
                                    </dd>
                                </div>

                                {selectedPreviewNames.length > 0 && (
                                    <div className="px-5 py-3">
                                        <dt className="text-muted-foreground">
                                            Included
                                        </dt>
                                        <dd className="mt-1 text-xs leading-relaxed text-foreground">
                                            {selectedPreviewNames
                                                .slice(0, 4)
                                                .join(", ")}
                                            {selectedPreviewNames.length > 4
                                                ? ` + ${selectedPreviewNames.length - 4} more`
                                                : ""}
                                        </dd>
                                    </div>
                                )}

                                <div className="flex items-center justify-between gap-3 px-5 py-3">
                                    <dt className="text-muted-foreground">
                                        Academic year
                                    </dt>
                                    <dd className="font-medium text-foreground">
                                        {selectedYearLabel}
                                    </dd>
                                </div>

                                <div className="flex items-center justify-between gap-3 px-5 py-3">
                                    <dt className="text-muted-foreground">
                                        Academic period
                                    </dt>
                                    <dd className="font-medium text-foreground">
                                        {selectedPeriodLabel}
                                    </dd>
                                </div>

                                <div className="flex items-center justify-between gap-3 px-5 py-3">
                                    <dt className="text-muted-foreground">
                                        Invoice date
                                    </dt>
                                    <dd className="font-mono tabular-nums text-foreground">
                                        {formatReadableDate(data.invoice_date)}
                                    </dd>
                                </div>

                                <div className="flex items-center justify-between gap-3 px-5 py-3">
                                    <dt className="text-muted-foreground">
                                        Due date
                                    </dt>
                                    <dd className="text-right font-mono tabular-nums text-foreground">
                                        <span>
                                            {formatReadableDate(data.due_date)}
                                        </span>
                                        {termDays !== null && termDays >= 0 && (
                                            <span className="ml-1.5 text-[11px] text-muted-foreground">
                                                ({termDays}d)
                                            </span>
                                        )}
                                    </dd>
                                </div>
                            </dl>

                            {generalErrors.length > 0 && (
                                <div className="border-t border-destructive/20 bg-destructive/10 px-5 py-3 text-xs text-destructive">
                                    {generalErrors.map((msg, i) => (
                                        <div
                                            key={i}
                                            className="flex items-start gap-2"
                                        >
                                            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                                            <span>{msg}</span>
                                        </div>
                                    ))}
                                </div>
                            )}

                            <div className="space-y-3 border-t border-border bg-muted/30 px-5 py-4">
                                {!selectionReady && (
                                    <p className="text-xs font-medium text-amber-700 dark:text-amber-400">
                                        Select at least one{" "}
                                        {data.mode === "programme"
                                            ? "programme"
                                            : data.mode === "class"
                                              ? "class"
                                              : "student"}{" "}
                                        to continue.
                                    </p>
                                )}

                                <p className="text-[11px] leading-relaxed text-muted-foreground">
                                    Invoices are created in{" "}
                                    <span className="font-medium text-foreground">
                                        draft
                                    </span>{" "}
                                    status so you can review totals before
                                    issuing them.
                                </p>

                                <div className="flex flex-col gap-2 sm:flex-row">
                                    <Button
                                        type="submit"
                                        disabled={!canSubmit}
                                        className="flex-1"
                                    >
                                        {processing ? (
                                            <>
                                                <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                                                Generating...
                                            </>
                                        ) : (
                                            "Generate Draft Invoices"
                                        )}
                                    </Button>
                                    <Button variant="outline" asChild>
                                        <Link href={invoicesIndex().url}>
                                            Cancel
                                        </Link>
                                    </Button>
                                </div>
                            </div>
                        </div>
                    </aside>
                </form>
            </div>
        </>
    );
}

FeeInvoiceGenerate.layout = {
    breadcrumbs: [
        { title: "Fee Invoices", href: "/fee-invoices" },
        { title: "Generate", href: "#" },
    ],
};
