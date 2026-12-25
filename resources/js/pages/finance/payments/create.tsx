// resources/js/Pages/tenant/finance/payments/create.tsx
import { Head, Link, useForm } from "@inertiajs/react";
import { useMemo, useState } from "react";
import type { ComponentType, FormEvent } from "react";
import {
    ArrowLeft,
    Banknote,
    CheckCircle2,
    ChevronDown,
    CreditCard,
    FileText,
    Loader2,
    ReceiptText,
    Search,
    Smartphone,
    User,
    X,
    Zap,
} from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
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
    index as paymentsIndex,
    store as paymentsStore,
} from "@/routes/payments";

import type {
    OpenInvoiceRef,
    PaymentFormOptions,
    PaymentMethodOption,
} from "@/types/finance";

/* -------------------------------------------------------------------------- */
/* Props / Types                                                              */
/* -------------------------------------------------------------------------- */

interface Prefill {
    student_id?: string | number;
    invoice_id?: string | number;
    amount?: string | number;
}

interface Props {
    options: PaymentFormOptions;
    prefill?: Prefill;
}

interface FormData {
    student_id: string;
    financial_account_id: string;
    payment_method_id: string;
    reference_number: string;
    amount: string;
    paid_at: string;
    notes: string;
    phone: string;
    branch: string;
    account_number: string;
    cheque_number: string;
    use_stk_push: boolean;
    allocation_mode: "auto" | "manual";
    allocations: Array<{ fee_invoice_id: number; amount: string }>;
}

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function methodMeta(type: string): {
    icon: ComponentType<{ className?: string }>;
    isMpesa: boolean;
    needsPhone: boolean;
    needsBank: boolean;
    needsCheque: boolean;
    needsReference: boolean;
} {
    const t = type.toLowerCase();

    if (t.startsWith("mpesa")) {
        return {
            icon: Smartphone,
            isMpesa: true,
            needsPhone: true,
            needsBank: false,
            needsCheque: false,
            needsReference: true,
        };
    }

    if (t.startsWith("bank")) {
        return {
            icon: CreditCard,
            isMpesa: false,
            needsPhone: false,
            needsBank: true,
            needsCheque: false,
            needsReference: true,
        };
    }

    if (t === "cheque") {
        return {
            icon: FileText,
            isMpesa: false,
            needsPhone: false,
            needsBank: false,
            needsCheque: true,
            needsReference: true,
        };
    }

    if (t === "cash") {
        return {
            icon: Banknote,
            isMpesa: false,
            needsPhone: false,
            needsBank: false,
            needsCheque: false,
            needsReference: false,
        };
    }

    return {
        icon: CreditCard,
        isMpesa: false,
        needsPhone: false,
        needsBank: false,
        needsCheque: false,
        needsReference: true,
    };
}

function formatMoney(value: number | string | null | undefined): string {
    const n = typeof value === "string" ? Number(value) : Number(value ?? 0);
    if (!Number.isFinite(n)) return "0.00";
    return n.toLocaleString(undefined, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });
}

function todayIso(): string {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    const d = String(now.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
}

/* -------------------------------------------------------------------------- */
/* Page                                                                       */
/* -------------------------------------------------------------------------- */

export default function PaymentCreate({ options, prefill }: Props) {
    const students = useMemo(() => options.students ?? [], [options.students]);
    const financialAccounts = useMemo(
        () => options.financial_accounts ?? [],
        [options.financial_accounts],
    );
    const paymentMethods = useMemo<PaymentMethodOption[]>(
        () => options.payment_methods ?? [],
        [options.payment_methods],
    );
    const currencies = useMemo(
        () => options.currencies ?? [],
        [options.currencies],
    );

    /**
     * System is Kenya-based. Currency is always KES; read from backend
     * options first so a future multi-currency backend won't break the UI.
     * Never submitted — the backend column defaults to KES.
     */
    const currency = useMemo(
        () => (currencies.length > 0 ? String(currencies[0].value) : "KES"),
        [currencies],
    );

    const defaultAccountId =
        financialAccounts.length === 1
            ? String(financialAccounts[0].value)
            : "";

    const defaultMethodId = useMemo(() => {
        if (paymentMethods.length === 0) return "";
        const def = paymentMethods.find((m) => m.is_default);
        return String((def ?? paymentMethods[0]).value);
    }, [paymentMethods]);

    const initialStudentId = prefill?.student_id
        ? String(prefill.student_id)
        : "";
    const initialInvoiceId = prefill?.invoice_id
        ? Number(prefill.invoice_id)
        : null;
    const initialAmount = prefill?.amount ? String(prefill.amount) : "";
    const initialManualAllocations =
        initialInvoiceId && initialAmount
            ? [{ fee_invoice_id: initialInvoiceId, amount: initialAmount }]
            : [];

    const { data, setData, post, processing, errors, transform } =
        useForm<FormData>({
            student_id: initialStudentId,
            financial_account_id: defaultAccountId,
            payment_method_id: defaultMethodId,
            reference_number: "",
            amount: initialAmount,
            paid_at: todayIso(),
            notes: "",
            phone: "",
            branch: "",
            account_number: "",
            cheque_number: "",
            use_stk_push: false,
            allocation_mode: initialInvoiceId ? "manual" : "auto",
            allocations: initialManualAllocations,
        });

    const [studentQuery, setStudentQuery] = useState("");
    const [showNotes, setShowNotes] = useState(false);

    /* ---------- Fast student filtering ---------- */

    const filteredStudents = useMemo(() => {
        const q = studentQuery.trim().toLowerCase();
        if (!q) return students;
        return students.filter(
            (s) =>
                s.label.toLowerCase().includes(q) ||
                String(s.value) === data.student_id,
        );
    }, [students, studentQuery, data.student_id]);

    const selectedStudent = useMemo(
        () => students.find((s) => String(s.value) === data.student_id) ?? null,
        [students, data.student_id],
    );

    const selectedAccount = useMemo(
        () =>
            financialAccounts.find(
                (a) => String(a.value) === data.financial_account_id,
            ) ?? null,
        [financialAccounts, data.financial_account_id],
    );

    const selectedMethod = useMemo<PaymentMethodOption | null>(() => {
        if (!data.payment_method_id) return null;
        return (
            paymentMethods.find(
                (m) => String(m.value) === data.payment_method_id,
            ) ?? null
        );
    }, [paymentMethods, data.payment_method_id]);

    const selectedMethodMeta = useMemo(
        () => methodMeta(selectedMethod?.type ?? "other"),
        [selectedMethod],
    );

    const openInvoices: OpenInvoiceRef[] = useMemo(() => {
        if (!data.student_id) return [];
        return options.open_invoices_by_student?.[data.student_id] ?? [];
    }, [data.student_id, options.open_invoices_by_student]);

    const totalOpenBalance = useMemo(
        () =>
            openInvoices.reduce(
                (sum, inv) => sum + (Number(inv.balance) || 0),
                0,
            ),
        [openInvoices],
    );

    /* ---------- Live FIFO Allocation Preview ---------- */

    const enteredAmount = useMemo(() => {
        const n = Number(data.amount);
        return Number.isFinite(n) && n > 0 ? n : 0;
    }, [data.amount]);

    const manualMap = useMemo(() => {
        const map = new Map<number, string>();
        for (const row of data.allocations) {
            map.set(row.fee_invoice_id, row.amount);
        }
        return map;
    }, [data.allocations]);

    const setInvoiceAllocation = (invoiceId: number, rawAmount: string) => {
        const next = data.allocations.filter(
            (r) => r.fee_invoice_id !== invoiceId,
        );
        if (rawAmount !== "") {
            next.push({ fee_invoice_id: invoiceId, amount: rawAmount });
        }
        setData("allocations", next);
    };

    const handleStudentChange = (nextStudentId: string) => {
        setData((prev) => ({
            ...prev,
            student_id: nextStudentId,
            allocations: [],
        }));
    };

    const fillManualFromFifo = () => {
        let remaining = enteredAmount;
        const next: Array<{ fee_invoice_id: number; amount: string }> = [];
        for (const inv of openInvoices) {
            if (remaining <= 0) break;
            const bal = Math.max(0, Number(inv.balance) || 0);
            const apply = Math.min(remaining, bal);
            if (apply > 0) {
                next.push({ fee_invoice_id: inv.id, amount: apply.toFixed(2) });
                remaining = Math.max(0, remaining - apply);
            }
        }
        setData("allocations", next);
    };

    const manualTotalAllocated = useMemo(
        () =>
            data.allocations.reduce((sum, r) => {
                const n = Number(r.amount);
                return sum + (Number.isFinite(n) && n > 0 ? n : 0);
            }, 0),
        [data.allocations],
    );

    const allocationExceedsPayment =
        data.allocation_mode === "manual" &&
        manualTotalAllocated > enteredAmount + 0.009;

    const hasInvoiceBalanceError = useMemo(() => {
        if (data.allocation_mode !== "manual") return false;
        return openInvoices.some((inv) => {
            const bal = Math.max(0, Number(inv.balance) || 0);
            const raw = Number(manualMap.get(inv.id) ?? 0);
            return Number.isFinite(raw) && raw > bal + 0.009;
        });
    }, [data.allocation_mode, openInvoices, manualMap]);

    const allocationPreview = useMemo(() => {
        if (data.allocation_mode === "manual") {
            const rows = openInvoices.map((inv) => {
                const bal = Math.max(0, Number(inv.balance) || 0);
                const raw = Number(manualMap.get(inv.id) ?? 0);
                const applied = Number.isFinite(raw) && raw > 0 ? raw : 0;
                const after = Math.max(0, bal - applied);
                return {
                    id: inv.id,
                    invoice_number: inv.invoice_number,
                    balance: bal,
                    applied,
                    after,
                    status:
                        applied <= 0
                            ? ("untouched" as const)
                            : after <= 0.009
                              ? ("paid" as const)
                              : ("partial" as const),
                };
            });
            return {
                rows,
                credit: Math.max(0, enteredAmount - manualTotalAllocated),
            };
        }

        let remaining = enteredAmount;
        const rows = openInvoices.map((inv) => {
            const bal = Math.max(0, Number(inv.balance) || 0);
            const applied = Math.min(remaining, bal);
            remaining = Math.max(0, remaining - applied);
            const after = Math.max(0, bal - applied);
            return {
                id: inv.id,
                invoice_number: inv.invoice_number,
                balance: bal,
                applied,
                after,
                status:
                    applied === 0
                        ? ("untouched" as const)
                        : after <= 0.009
                          ? ("paid" as const)
                          : ("partial" as const),
            };
        });
        return { rows, credit: remaining };
    }, [
        openInvoices,
        enteredAmount,
        data.allocation_mode,
        manualMap,
        manualTotalAllocated,
    ]);

    /* ---------- STK push side-effects ---------- */

    const isStkPushActive = selectedMethodMeta.isMpesa && data.use_stk_push;

    const handleStkToggle = (checked: boolean) => {
        setData((prev) => ({
            ...prev,
            use_stk_push: checked,
            paid_at: checked ? todayIso() : prev.paid_at,
            reference_number: checked ? "" : prev.reference_number,
        }));
    };

    const handleMethodChange = (value: string) => {
        const next = paymentMethods.find((m) => String(m.value) === value);
        const meta = methodMeta(next?.type ?? "other");
        setData((prev) => ({
            ...prev,
            payment_method_id: value,
            use_stk_push: meta.isMpesa ? prev.use_stk_push : false,
        }));
    };

    /* ---------- Submit ---------- */

    const submit = (event: FormEvent) => {
        event.preventDefault();
        if (allocationExceedsPayment || hasInvoiceBalanceError) return;

        transform((current) => ({
            ...current,
            reference_number: current.use_stk_push
                ? ""
                : current.reference_number.trim() || null,
            paid_at: current.use_stk_push ? todayIso() : current.paid_at,
            allocations:
                current.allocation_mode === "manual"
                    ? current.allocations.filter((r) => {
                          const n = Number(r.amount);
                          return Number.isFinite(n) && n > 0;
                      })
                    : [],
        }));

        post(paymentsStore.url(), { preserveScroll: true });
    };

    const errs = errors as Record<string, string | undefined>;
    const canSubmit =
        Boolean(data.student_id) &&
        Boolean(data.financial_account_id) &&
        Boolean(data.payment_method_id) &&
        enteredAmount > 0 &&
        (!isStkPushActive || data.phone.trim().length > 0) &&
        !allocationExceedsPayment &&
        !hasInvoiceBalanceError &&
        !processing;

    /* ---------- Render ---------- */

    return (
        <>
            <Head title="Record Payment" />

            <div className="mx-auto w-full max-w-6xl space-y-5 p-4 md:p-6">
                <PageHeader
                    title="Record Payment"
                    icon={
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                            <CreditCard className="h-5 w-5" />
                        </div>
                    }
                    meta={
                        <p className="text-xs text-muted-foreground">
                            Pick a student, tap a method, enter the amount, and
                            confirm. Open invoices are settled oldest-first
                            (FIFO).
                        </p>
                    }
                    actions={
                        <Button variant="outline" size="sm" asChild>
                            <Link href={paymentsIndex().url}>
                                <ArrowLeft className="mr-1.5 h-4 w-4" />
                                Back
                            </Link>
                        </Button>
                    }
                />

                <form
                    onSubmit={submit}
                    className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start"
                >
                    {/* LEFT */}
                    <div className="space-y-5 lg:col-span-7">
                        {/* Step 1: Student & Open Invoices */}
                        <section className="rounded-xl border border-border bg-card p-5 space-y-4">
                            <div className="flex items-center justify-between gap-3">
                                <div className="flex items-center gap-2.5">
                                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 font-mono text-xs font-semibold text-primary">
                                        1
                                    </span>
                                    <h2 className="text-sm font-semibold text-foreground">
                                        Select student
                                    </h2>
                                </div>
                                {openInvoices.length > 0 && (
                                    <span className="font-mono text-xs font-medium text-muted-foreground tabular-nums">
                                        Due: {currency}{" "}
                                        {formatMoney(totalOpenBalance)}
                                    </span>
                                )}
                            </div>

                            <div className="space-y-2.5">
                                {students.length > 8 && (
                                    <div className="relative">
                                        <Search
                                            className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
                                            aria-hidden="true"
                                        />
                                        <Input
                                            type="search"
                                            value={studentQuery}
                                            onChange={(e) =>
                                                setStudentQuery(e.target.value)
                                            }
                                            placeholder="Filter student by name or admission #…"
                                            className="h-9 pl-8 pr-8 text-xs"
                                            disabled={processing}
                                        />
                                        {studentQuery && (
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setStudentQuery("")
                                                }
                                                className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                                                aria-label="Clear student filter"
                                            >
                                                <X className="h-3 w-3" />
                                            </button>
                                        )}
                                    </div>
                                )}

                                <div className="space-y-1.5">
                                    <Label
                                        htmlFor="student-select"
                                        className="sr-only"
                                    >
                                        Student
                                    </Label>
                                    <Select
                                        value={data.student_id}
                                        onValueChange={handleStudentChange}
                                        disabled={processing}
                                    >
                                        <SelectTrigger
                                            id="student-select"
                                            aria-invalid={Boolean(
                                                errs.student_id,
                                            )}
                                        >
                                            <SelectValue placeholder="Choose a student…" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {filteredStudents.length === 0 ? (
                                                <div className="px-3 py-4 text-center text-xs text-muted-foreground">
                                                    No students match "
                                                    {studentQuery}".
                                                </div>
                                            ) : (
                                                filteredStudents.map((s) => (
                                                    <SelectItem
                                                        key={s.value}
                                                        value={String(s.value)}
                                                    >
                                                        {s.label}
                                                    </SelectItem>
                                                ))
                                            )}
                                        </SelectContent>
                                    </Select>
                                    {errs.student_id && (
                                        <p className="text-xs text-destructive">
                                            {errs.student_id}
                                        </p>
                                    )}
                                </div>
                            </div>

                            {data.student_id && openInvoices.length > 0 && (
                                <div className="space-y-3 rounded-lg border border-border bg-muted/30 p-3">
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <span className="text-xs font-medium text-muted-foreground">
                                            Open invoices ({openInvoices.length}
                                            )
                                        </span>

                                        <div
                                            className="inline-flex rounded-md border border-border bg-background p-0.5"
                                            role="group"
                                            aria-label="Allocation mode"
                                        >
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setData(
                                                        "allocation_mode",
                                                        "auto",
                                                    )
                                                }
                                                className={cn(
                                                    "rounded px-2 py-1 text-[11px] font-medium transition-colors",
                                                    data.allocation_mode ===
                                                        "auto"
                                                        ? "bg-primary text-primary-foreground"
                                                        : "text-muted-foreground hover:text-foreground",
                                                )}
                                            >
                                                Auto (FIFO)
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setData(
                                                        "allocation_mode",
                                                        "manual",
                                                    )
                                                }
                                                className={cn(
                                                    "rounded px-2 py-1 text-[11px] font-medium transition-colors",
                                                    data.allocation_mode ===
                                                        "manual"
                                                        ? "bg-primary text-primary-foreground"
                                                        : "text-muted-foreground hover:text-foreground",
                                                )}
                                            >
                                                Pick invoices
                                            </button>
                                        </div>
                                    </div>

                                    {data.allocation_mode === "auto" ? (
                                        <>
                                            <div className="flex items-center justify-between gap-2 text-xs">
                                                <span className="text-[11px] text-muted-foreground">
                                                    Tap an invoice to fill the
                                                    amount received
                                                </span>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setData(
                                                            "amount",
                                                            totalOpenBalance.toFixed(
                                                                2,
                                                            ),
                                                        )
                                                    }
                                                    className="font-medium text-primary hover:underline whitespace-nowrap"
                                                >
                                                    Pay all ({currency}{" "}
                                                    {formatMoney(
                                                        totalOpenBalance,
                                                    )}
                                                    )
                                                </button>
                                            </div>
                                            <div className="divide-y divide-border/70">
                                                {openInvoices.map((inv) => {
                                                    const bal =
                                                        Number(inv.balance) ||
                                                        0;
                                                    return (
                                                        <button
                                                            key={inv.id}
                                                            type="button"
                                                            onClick={() =>
                                                                setData(
                                                                    "amount",
                                                                    bal.toFixed(
                                                                        2,
                                                                    ),
                                                                )
                                                            }
                                                            className="flex w-full items-center justify-between gap-3 rounded-md px-2 py-2 text-left text-xs transition-colors hover:bg-background"
                                                        >
                                                            <span className="font-mono font-medium text-foreground">
                                                                {
                                                                    inv.invoice_number
                                                                }
                                                            </span>
                                                            <span className="font-mono font-semibold tabular-nums text-foreground">
                                                                {currency}{" "}
                                                                {formatMoney(
                                                                    bal,
                                                                )}
                                                            </span>
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        </>
                                    ) : (
                                        <div className="space-y-2">
                                            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                                                <span className="text-muted-foreground">
                                                    Enter the amount to apply to
                                                    each invoice
                                                </span>
                                                <div className="flex items-center gap-3">
                                                    <button
                                                        type="button"
                                                        onClick={
                                                            fillManualFromFifo
                                                        }
                                                        disabled={
                                                            enteredAmount <= 0
                                                        }
                                                        className="font-medium text-primary hover:underline disabled:opacity-40"
                                                    >
                                                        Split FIFO
                                                    </button>
                                                    {data.allocations.length >
                                                        0 && (
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                setData(
                                                                    "allocations",
                                                                    [],
                                                                )
                                                            }
                                                            className="text-muted-foreground hover:text-foreground"
                                                        >
                                                            Clear
                                                        </button>
                                                    )}
                                                </div>
                                            </div>

                                            <div className="divide-y divide-border/70">
                                                {openInvoices.map((inv) => {
                                                    const bal = Math.max(
                                                        0,
                                                        Number(inv.balance) ||
                                                            0,
                                                    );
                                                    const val =
                                                        manualMap.get(inv.id) ??
                                                        "";
                                                    const parsed = Number(val);
                                                    const exceedsInv =
                                                        Number.isFinite(
                                                            parsed,
                                                        ) &&
                                                        parsed > bal + 0.009;
                                                    return (
                                                        <div
                                                            key={inv.id}
                                                            className="flex items-center justify-between gap-3 py-2"
                                                        >
                                                            <div className="min-w-0">
                                                                <div className="font-mono text-xs font-medium text-foreground">
                                                                    {
                                                                        inv.invoice_number
                                                                    }
                                                                </div>
                                                                <div className="font-mono text-[11px] tabular-nums text-muted-foreground">
                                                                    Bal:{" "}
                                                                    {currency}{" "}
                                                                    {formatMoney(
                                                                        bal,
                                                                    )}
                                                                </div>
                                                            </div>

                                                            <div className="flex items-center gap-1.5 shrink-0">
                                                                <Input
                                                                    type="number"
                                                                    step="0.01"
                                                                    min="0"
                                                                    max={bal}
                                                                    placeholder="0.00"
                                                                    value={val}
                                                                    onChange={(
                                                                        e,
                                                                    ) =>
                                                                        setInvoiceAllocation(
                                                                            inv.id,
                                                                            e
                                                                                .target
                                                                                .value,
                                                                        )
                                                                    }
                                                                    disabled={
                                                                        processing
                                                                    }
                                                                    aria-invalid={
                                                                        exceedsInv
                                                                    }
                                                                    className="h-8 w-28 font-mono text-xs text-right tabular-nums"
                                                                />
                                                                <button
                                                                    type="button"
                                                                    onClick={() => {
                                                                        const target =
                                                                            bal.toFixed(
                                                                                2,
                                                                            );
                                                                        setData(
                                                                            (
                                                                                prev,
                                                                            ) => {
                                                                                const nextAlloc =
                                                                                    [
                                                                                        ...prev.allocations.filter(
                                                                                            (
                                                                                                r,
                                                                                            ) =>
                                                                                                r.fee_invoice_id !==
                                                                                                inv.id,
                                                                                        ),
                                                                                        {
                                                                                            fee_invoice_id:
                                                                                                inv.id,
                                                                                            amount: target,
                                                                                        },
                                                                                    ];
                                                                                const prevAmt =
                                                                                    Number(
                                                                                        prev.amount,
                                                                                    );
                                                                                return {
                                                                                    ...prev,
                                                                                    allocations:
                                                                                        nextAlloc,
                                                                                    amount:
                                                                                        !Number.isFinite(
                                                                                            prevAmt,
                                                                                        ) ||
                                                                                        prevAmt <=
                                                                                            0
                                                                                            ? target
                                                                                            : prev.amount,
                                                                                };
                                                                            },
                                                                        );
                                                                    }}
                                                                    className="rounded px-2 py-1 text-[11px] font-medium text-primary hover:bg-background"
                                                                >
                                                                    Full
                                                                </button>
                                                            </div>
                                                        </div>
                                                    );
                                                })}
                                            </div>

                                            <div className="flex items-center justify-between border-t border-border pt-2 text-xs">
                                                <span className="text-muted-foreground">
                                                    Allocated total
                                                </span>
                                                <span
                                                    className={cn(
                                                        "font-mono font-semibold tabular-nums",
                                                        allocationExceedsPayment
                                                            ? "text-destructive"
                                                            : "text-foreground",
                                                    )}
                                                >
                                                    {currency}{" "}
                                                    {formatMoney(
                                                        manualTotalAllocated,
                                                    )}{" "}
                                                    /{" "}
                                                    {formatMoney(enteredAmount)}
                                                </span>
                                            </div>

                                            {allocationExceedsPayment && (
                                                <p className="text-xs text-destructive">
                                                    Allocated total exceeds the
                                                    amount received.
                                                </p>
                                            )}
                                            {errs.allocations && (
                                                <p className="text-xs text-destructive">
                                                    {errs.allocations}
                                                </p>
                                            )}
                                        </div>
                                    )}
                                </div>
                            )}

                            {data.student_id && openInvoices.length === 0 && (
                                <p className="flex items-center gap-2 rounded-lg border border-border bg-muted/20 px-3 py-2 text-xs text-muted-foreground">
                                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                                    No open invoices — any payment recorded will
                                    be stored as student credit.
                                </p>
                            )}
                        </section>

                        {/* Step 2: Payment Method & Amount */}
                        <section className="rounded-xl border border-border bg-card p-5 space-y-4">
                            <div className="flex items-center gap-2.5">
                                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 font-mono text-xs font-semibold text-primary">
                                    2
                                </span>
                                <h2 className="text-sm font-semibold text-foreground">
                                    Method & amount
                                </h2>
                            </div>

                            <div className="space-y-1.5">
                                <Label className="text-xs text-muted-foreground">
                                    Payment method
                                </Label>

                                {paymentMethods.length === 0 ? (
                                    <p className="rounded-lg border border-dashed border-border bg-muted/20 px-3 py-3 text-xs text-muted-foreground">
                                        No payment methods have been configured.
                                        Ask an administrator to add one under
                                        Settings → Payments.
                                    </p>
                                ) : (
                                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                                        {paymentMethods.map((m) => {
                                            const value = String(m.value);
                                            const meta = methodMeta(m.type);
                                            const Icon = meta.icon;
                                            const isSelected =
                                                data.payment_method_id ===
                                                value;
                                            return (
                                                <button
                                                    key={value}
                                                    type="button"
                                                    disabled={processing}
                                                    onClick={() =>
                                                        handleMethodChange(
                                                            value,
                                                        )
                                                    }
                                                    aria-pressed={isSelected}
                                                    className={cn(
                                                        "flex items-center gap-2 rounded-lg border px-3 py-2.5 text-xs font-medium transition-colors text-left",
                                                        isSelected
                                                            ? "border-primary bg-primary/5 text-primary ring-1 ring-primary/20"
                                                            : "border-border bg-background text-foreground hover:border-primary/40 hover:bg-muted/40",
                                                    )}
                                                >
                                                    <Icon className="h-4 w-4 shrink-0" />
                                                    <span className="truncate">
                                                        {m.label}
                                                    </span>
                                                </button>
                                            );
                                        })}
                                    </div>
                                )}

                                {errs.payment_method_id && (
                                    <p className="text-xs text-destructive">
                                        {errs.payment_method_id}
                                    </p>
                                )}
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="amount">
                                    Amount received
                                    <span className="ml-1 text-destructive">
                                        *
                                    </span>
                                </Label>
                                <Input
                                    id="amount"
                                    type="number"
                                    step="0.01"
                                    min="0.01"
                                    placeholder="0.00"
                                    value={data.amount}
                                    onChange={(e) =>
                                        setData("amount", e.target.value)
                                    }
                                    disabled={processing}
                                    aria-invalid={Boolean(errs.amount)}
                                    className="h-11 font-mono text-lg font-semibold tabular-nums"
                                />
                                <p className="text-[11px] text-muted-foreground">
                                    Entered in {currency}.
                                </p>
                                {errs.amount && (
                                    <p className="text-xs text-destructive">
                                        {errs.amount}
                                    </p>
                                )}
                            </div>

                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                <div className="space-y-1.5">
                                    <Label htmlFor="financial_account_id">
                                        Deposit account
                                        <span className="ml-1 text-destructive">
                                            *
                                        </span>
                                    </Label>
                                    <Select
                                        value={data.financial_account_id}
                                        onValueChange={(v) =>
                                            setData("financial_account_id", v)
                                        }
                                        disabled={processing}
                                    >
                                        <SelectTrigger
                                            id="financial_account_id"
                                            aria-invalid={Boolean(
                                                errs.financial_account_id,
                                            )}
                                        >
                                            <SelectValue placeholder="Select account" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {financialAccounts.map((a) => (
                                                <SelectItem
                                                    key={a.value}
                                                    value={String(a.value)}
                                                >
                                                    {a.label}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    {errs.financial_account_id && (
                                        <p className="text-xs text-destructive">
                                            {errs.financial_account_id}
                                        </p>
                                    )}
                                </div>

                                <div className="space-y-1.5">
                                    <Label htmlFor="paid_at">
                                        Payment date
                                    </Label>
                                    <Input
                                        id="paid_at"
                                        type="date"
                                        value={data.paid_at}
                                        onChange={(e) =>
                                            setData("paid_at", e.target.value)
                                        }
                                        disabled={processing || isStkPushActive}
                                        aria-invalid={Boolean(errs.paid_at)}
                                    />
                                    {isStkPushActive && (
                                        <p className="text-[11px] text-muted-foreground">
                                            STK push is sent immediately — the
                                            date is locked to today.
                                        </p>
                                    )}
                                    {errs.paid_at && (
                                        <p className="text-xs text-destructive">
                                            {errs.paid_at}
                                        </p>
                                    )}
                                </div>
                            </div>
                        </section>

                        {/* Step 3: Method Details + Optional Notes */}
                        <section className="rounded-xl border border-border bg-card p-5 space-y-4">
                            <div className="flex items-center justify-between gap-3">
                                <div className="flex items-center gap-2.5">
                                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 font-mono text-xs font-semibold text-primary">
                                        3
                                    </span>
                                    <h2 className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                                        {selectedMethod ? (
                                            <>
                                                <selectedMethodMeta.icon className="h-4 w-4 text-primary" />
                                                {selectedMethod.label} details
                                            </>
                                        ) : (
                                            "Payment details"
                                        )}
                                    </h2>
                                </div>

                                <button
                                    type="button"
                                    onClick={() => setShowNotes((v) => !v)}
                                    className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground"
                                >
                                    <span>
                                        {showNotes ? "Hide note" : "Add note"}
                                    </span>
                                    <ChevronDown
                                        className={cn(
                                            "h-3.5 w-3.5 transition-transform",
                                            showNotes && "rotate-180",
                                        )}
                                    />
                                </button>
                            </div>

                            {!selectedMethod && (
                                <p className="text-xs text-muted-foreground">
                                    Pick a payment method above to see what
                                    details are needed.
                                </p>
                            )}

                            {/* STK Push toggle — M-Pesa methods only */}
                            {selectedMethod && selectedMethodMeta.isMpesa && (
                                <div className="flex items-start justify-between gap-3 rounded-lg border border-border bg-muted/20 p-3">
                                    <div className="min-w-0">
                                        <Label
                                            htmlFor="use_stk_push"
                                            className="flex cursor-pointer items-center gap-1.5 text-sm font-medium"
                                        >
                                            <Zap className="h-3.5 w-3.5 text-primary" />
                                            Send STK push to phone
                                        </Label>
                                        <p className="mt-0.5 text-xs text-muted-foreground">
                                            We send an M-Pesa prompt to the
                                            payer&apos;s phone to authorise the
                                            payment. No manual confirmation code
                                            is needed.
                                        </p>
                                    </div>
                                    <Switch
                                        id="use_stk_push"
                                        checked={data.use_stk_push}
                                        onCheckedChange={handleStkToggle}
                                        disabled={processing}
                                    />
                                </div>
                            )}

                            {selectedMethod &&
                                !isStkPushActive &&
                                !selectedMethodMeta.needsPhone &&
                                !selectedMethodMeta.needsBank &&
                                !selectedMethodMeta.needsCheque &&
                                !selectedMethodMeta.needsReference && (
                                    <p className="text-xs text-muted-foreground">
                                        No extra reference is required for{" "}
                                        {selectedMethod.label.toLowerCase()}{" "}
                                        payments. You can submit right away or
                                        add an optional note.
                                    </p>
                                )}

                            {selectedMethod &&
                                selectedMethodMeta.needsPhone && (
                                    <div className="space-y-1.5">
                                        <Label htmlFor="phone">
                                            {selectedMethod.label} phone number
                                            <span className="ml-1 text-destructive">
                                                *
                                            </span>
                                        </Label>
                                        <Input
                                            id="phone"
                                            value={data.phone}
                                            onChange={(e) =>
                                                setData("phone", e.target.value)
                                            }
                                            placeholder="e.g. 254712345678"
                                            disabled={processing}
                                            aria-invalid={Boolean(errs.phone)}
                                        />
                                        {isStkPushActive && (
                                            <p className="text-[11px] text-muted-foreground">
                                                The STK prompt will be sent to
                                                this number.
                                            </p>
                                        )}
                                        {errs.phone && (
                                            <p className="text-xs text-destructive">
                                                {errs.phone}
                                            </p>
                                        )}
                                    </div>
                                )}

                            {selectedMethod && selectedMethodMeta.needsBank && (
                                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                    <div className="space-y-1.5">
                                        <Label htmlFor="branch">Branch</Label>
                                        <Input
                                            id="branch"
                                            value={data.branch}
                                            onChange={(e) =>
                                                setData(
                                                    "branch",
                                                    e.target.value,
                                                )
                                            }
                                            placeholder="e.g. Nairobi CBD"
                                            disabled={processing}
                                        />
                                        {errs.branch && (
                                            <p className="text-xs text-destructive">
                                                {errs.branch}
                                            </p>
                                        )}
                                    </div>
                                    <div className="space-y-1.5">
                                        <Label htmlFor="account_number">
                                            Account number
                                        </Label>
                                        <Input
                                            id="account_number"
                                            value={data.account_number}
                                            onChange={(e) =>
                                                setData(
                                                    "account_number",
                                                    e.target.value,
                                                )
                                            }
                                            placeholder="School bank account"
                                            disabled={processing}
                                        />
                                        {errs.account_number && (
                                            <p className="text-xs text-destructive">
                                                {errs.account_number}
                                            </p>
                                        )}
                                    </div>
                                </div>
                            )}

                            {selectedMethod &&
                                selectedMethodMeta.needsCheque && (
                                    <div className="space-y-1.5">
                                        <Label htmlFor="cheque_number">
                                            Cheque number
                                        </Label>
                                        <Input
                                            id="cheque_number"
                                            value={data.cheque_number}
                                            onChange={(e) =>
                                                setData(
                                                    "cheque_number",
                                                    e.target.value,
                                                )
                                            }
                                            placeholder="e.g. 000123"
                                            disabled={processing}
                                        />
                                        {errs.cheque_number && (
                                            <p className="text-xs text-destructive">
                                                {errs.cheque_number}
                                            </p>
                                        )}
                                    </div>
                                )}

                            {/* Reference — hidden when STK is active */}
                            {selectedMethod &&
                                selectedMethodMeta.needsReference &&
                                !isStkPushActive && (
                                    <div className="space-y-1.5">
                                        <Label htmlFor="reference_number">
                                            {selectedMethodMeta.needsPhone
                                                ? "M-Pesa confirmation code"
                                                : "Reference number"}
                                            {selectedMethodMeta.needsPhone ||
                                            selectedMethodMeta.needsBank ||
                                            selectedMethodMeta.needsCheque ? null : (
                                                <span className="ml-1 text-destructive">
                                                    *
                                                </span>
                                            )}
                                        </Label>
                                        <Input
                                            id="reference_number"
                                            value={data.reference_number}
                                            onChange={(e) =>
                                                setData(
                                                    "reference_number",
                                                    e.target.value,
                                                )
                                            }
                                            placeholder={
                                                selectedMethodMeta.needsPhone
                                                    ? "e.g. SFC7K9XYZ"
                                                    : "Transaction reference"
                                            }
                                            disabled={processing}
                                            className="font-mono"
                                        />
                                        {errs.reference_number && (
                                            <p className="text-xs text-destructive">
                                                {errs.reference_number}
                                            </p>
                                        )}
                                    </div>
                                )}

                            {isStkPushActive && (
                                <div className="flex items-start gap-2 rounded-lg border border-sky-200 bg-sky-50/60 px-3 py-2.5 text-xs dark:border-sky-900/50 dark:bg-sky-950/30">
                                    <Zap className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sky-700 dark:text-sky-400" />
                                    <div className="text-sky-900 dark:text-sky-300">
                                        <div className="font-medium">
                                            STK push will be sent on submit
                                        </div>
                                        <p className="mt-0.5 text-sky-800/80 dark:text-sky-300/80">
                                            An M-Pesa prompt will be triggered
                                            for{" "}
                                            <span className="font-mono">
                                                {currency}{" "}
                                                {formatMoney(enteredAmount)}
                                            </span>{" "}
                                            to{" "}
                                            <span className="font-mono">
                                                {data.phone ||
                                                    "the phone number above"}
                                            </span>
                                            . The payment will move to{" "}
                                            <em>pending</em> until the payer
                                            authorises it.
                                        </p>
                                    </div>
                                </div>
                            )}

                            {(showNotes ||
                                Boolean(data.notes) ||
                                Boolean(errs.notes)) && (
                                <div className="space-y-1.5 pt-1">
                                    <Label htmlFor="notes">
                                        Notes (optional)
                                    </Label>
                                    <Textarea
                                        id="notes"
                                        value={data.notes}
                                        onChange={(e) =>
                                            setData("notes", e.target.value)
                                        }
                                        placeholder="Any cashier remarks or payer details"
                                        rows={2}
                                        maxLength={1000}
                                        disabled={processing}
                                    />
                                    {errs.notes && (
                                        <p className="text-xs text-destructive">
                                            {errs.notes}
                                        </p>
                                    )}
                                </div>
                            )}
                        </section>
                    </div>

                    {/* RIGHT: Sticky Receipt + Allocation Preview */}
                    <aside className="lg:col-span-5 lg:sticky lg:top-6 space-y-4">
                        <div className="overflow-hidden rounded-xl border border-border bg-card">
                            <div className="border-b border-border bg-muted/40 px-5 py-4">
                                <div className="flex items-center justify-between gap-2">
                                    <span className="flex items-center gap-2 text-xs font-semibold text-foreground">
                                        <ReceiptText className="h-4 w-4 text-primary" />
                                        Receipt preview
                                    </span>
                                    <span className="font-mono text-xs text-muted-foreground">
                                        {isStkPushActive
                                            ? "Today"
                                            : data.paid_at || "Today"}
                                    </span>
                                </div>
                                <div className="mt-3 font-mono text-3xl font-semibold tracking-tight tabular-nums text-foreground">
                                    {currency} {formatMoney(enteredAmount)}
                                </div>
                                <p className="mt-1 text-xs text-muted-foreground">
                                    via {selectedMethod?.label ?? "—"}
                                    {selectedAccount
                                        ? ` → ${selectedAccount.label}`
                                        : ""}
                                </p>
                                {isStkPushActive && (
                                    <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-sky-700 dark:text-sky-400">
                                        <Zap className="h-3 w-3" />
                                        STK push
                                    </p>
                                )}
                            </div>

                            <div className="space-y-4 p-5">
                                <div className="flex items-start gap-2.5 text-xs">
                                    <User className="mt-0.5 h-3.5 w-3.5 text-muted-foreground shrink-0" />
                                    <div className="min-w-0">
                                        <div className="text-muted-foreground">
                                            Received from
                                        </div>
                                        <div className="mt-0.5 truncate font-medium text-foreground">
                                            {selectedStudent?.label ??
                                                "No student selected"}
                                        </div>
                                    </div>
                                </div>

                                {data.student_id &&
                                    allocationPreview.rows.length > 0 && (
                                        <div className="space-y-2 border-t border-border pt-4">
                                            <div className="flex items-center justify-between text-xs">
                                                <span className="font-medium text-muted-foreground">
                                                    {data.allocation_mode ===
                                                    "manual"
                                                        ? "Selected invoice allocations"
                                                        : "How this will apply (FIFO)"}
                                                </span>
                                                <span className="font-mono text-[11px] text-muted-foreground">
                                                    {
                                                        allocationPreview.rows
                                                            .length
                                                    }{" "}
                                                    open
                                                </span>
                                            </div>

                                            <ul className="space-y-1.5 text-xs">
                                                {allocationPreview.rows.map(
                                                    (row) => (
                                                        <li
                                                            key={row.id}
                                                            className="flex items-center justify-between gap-2 rounded-lg bg-muted/40 px-2.5 py-2"
                                                        >
                                                            <div className="min-w-0">
                                                                <div className="font-mono font-medium text-foreground">
                                                                    {
                                                                        row.invoice_number
                                                                    }
                                                                </div>
                                                                <div
                                                                    className={cn(
                                                                        "text-[11px]",
                                                                        row.status ===
                                                                            "paid"
                                                                            ? "font-medium text-emerald-700 dark:text-emerald-400"
                                                                            : row.status ===
                                                                                "partial"
                                                                              ? "font-medium text-amber-700 dark:text-amber-400"
                                                                              : "text-muted-foreground",
                                                                    )}
                                                                >
                                                                    {row.status ===
                                                                    "paid"
                                                                        ? "Cleared in full"
                                                                        : row.status ===
                                                                            "partial"
                                                                          ? `Remaining ${currency} ${formatMoney(row.after)}`
                                                                          : `Due ${currency} ${formatMoney(row.balance)}`}
                                                                </div>
                                                            </div>
                                                            <span className="font-mono font-semibold tabular-nums text-foreground shrink-0">
                                                                {row.applied > 0
                                                                    ? `-${formatMoney(row.applied)}`
                                                                    : "—"}
                                                            </span>
                                                        </li>
                                                    ),
                                                )}
                                            </ul>
                                        </div>
                                    )}

                                {enteredAmount > 0 &&
                                    allocationPreview.credit > 0.009 && (
                                        <div className="flex items-center justify-between rounded-lg border border-amber-200 bg-amber-50/70 px-3 py-2 text-xs dark:border-amber-900/50 dark:bg-amber-950/30">
                                            <span className="font-medium text-amber-800 dark:text-amber-300">
                                                Excess saved as credit
                                            </span>
                                            <span className="font-mono font-semibold tabular-nums text-amber-800 dark:text-amber-300">
                                                +{currency}{" "}
                                                {formatMoney(
                                                    allocationPreview.credit,
                                                )}
                                            </span>
                                        </div>
                                    )}

                                <div className="space-y-2 border-t border-border pt-4">
                                    <Button
                                        type="submit"
                                        className="w-full"
                                        disabled={!canSubmit}
                                    >
                                        {processing && (
                                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                        )}
                                        {processing
                                            ? isStkPushActive
                                                ? "Sending STK push…"
                                                : "Recording payment…"
                                            : isStkPushActive
                                              ? enteredAmount > 0
                                                  ? `Send STK push · ${currency} ${formatMoney(enteredAmount)}`
                                                  : "Send STK push"
                                              : enteredAmount > 0
                                                ? `Record ${currency} ${formatMoney(enteredAmount)}`
                                                : "Record Payment"}
                                    </Button>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        className="w-full"
                                        asChild
                                    >
                                        <Link href={paymentsIndex().url}>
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

PaymentCreate.layout = {
    breadcrumbs: [
        { title: "Payments", href: "/payments" },
        { title: "Record", href: "#" },
    ],
};
