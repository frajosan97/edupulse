// resources/js/components/modals/tenant/finance/refund-dialog.tsx
import { useForm } from "@inertiajs/react";
import { useCallback, useEffect, useMemo } from "react";
import type { ComponentType, FormEvent } from "react";
import { Banknote, CreditCard, FileText, Smartphone } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ScrollableFormDialog } from "@/components/ui/scrollable-form-dialog";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";

import refunds from "@/routes/refunds";
import type { Refund, RefundFormOptions } from "@/types/finance";

/* -------------------------------------------------------------------------- */
/* Props                                                                      */
/* -------------------------------------------------------------------------- */

interface Props {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    refund: Refund | null;
    options?: RefundFormOptions;
    /** Prefill when opened from a credit's show page. */
    credit?: RefundFormOptions["credit"] | null;
    onSuccess?: () => void;
}

interface FormData {
    student_credit_id: string;
    financial_account_id: string;
    refund_method: string;
    reference_number: string;
    amount: string;
    currency: string;
    reason: string;
    notes: string;
}

/* -------------------------------------------------------------------------- */
/* Constants                                                                  */
/* -------------------------------------------------------------------------- */

const EMPTY_FORM: FormData = {
    student_credit_id: "",
    financial_account_id: "",
    refund_method: "cash",
    reference_number: "",
    amount: "",
    currency: "KES",
    reason: "",
    notes: "",
};

const METHOD_ICON: Record<string, ComponentType<{ className?: string }>> = {
    cash: Banknote,
    mpesa: Smartphone,
    bank_transfer: CreditCard,
    cheque: FileText,
    card: CreditCard,
    other: FileText,
};

const FALLBACK_METHODS: Array<{ value: string; label: string }> = [
    { value: "cash", label: "Cash" },
    { value: "mpesa", label: "M-Pesa" },
    { value: "bank_transfer", label: "Bank transfer" },
    { value: "cheque", label: "Cheque" },
    { value: "card", label: "Card" },
    { value: "other", label: "Other" },
];

function iconFor(method: string): ComponentType<{ className?: string }> {
    return METHOD_ICON[method] ?? FileText;
}

function formatMoney(value: number | string | null | undefined): string {
    if (value === null || value === undefined) return "0.00";
    const n = typeof value === "string" ? Number(value) : value;
    if (!Number.isFinite(n)) return "0.00";
    return n.toLocaleString(undefined, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });
}

function toNumber(value: string): number {
    const n = Number(value);
    return Number.isFinite(n) ? n : 0;
}

/* -------------------------------------------------------------------------- */
/* Dialog                                                                     */
/* -------------------------------------------------------------------------- */

export default function RefundDialog({
    open,
    onOpenChange,
    refund,
    options,
    credit: prefillCredit,
    onSuccess,
}: Props) {
    const isEdit = refund !== null;

    const {
        data,
        setData,
        post,
        put,
        transform,
        processing,
        errors,
        reset,
        clearErrors,
    } = useForm<FormData>({ ...EMPTY_FORM });

    const creditsByStudent = options?.credits_by_student ?? {};
    const students = options?.students ?? [];
    const financialAccounts = options?.financial_accounts ?? [];
    const refundMethods =
        options?.refund_methods && options.refund_methods.length > 0
            ? options.refund_methods
            : FALLBACK_METHODS;
    const currencies = options?.currencies ?? [];

    /* ---------- Init ---------- */

    useEffect(() => {
        if (!open) {
            reset();
            clearErrors();
            return;
        }
        clearErrors();

        if (refund) {
            setData({
                student_credit_id: refund.credit
                    ? String(refund.credit.id)
                    : "",
                financial_account_id: refund.financial_account
                    ? String(refund.financial_account.id)
                    : "",
                refund_method: refund.refund_method ?? "cash",
                reference_number: refund.reference_number ?? "",
                amount: String(refund.amount ?? 0),
                currency: refund.currency ?? "KES",
                reason: refund.reason ?? "",
                notes: refund.notes ?? "",
            });
        } else if (prefillCredit) {
            setData({
                student_credit_id: String(prefillCredit.id),
                financial_account_id: "",
                refund_method: "cash",
                reference_number: "",
                amount: String(prefillCredit.balance),
                currency: prefillCredit.currency,
                reason: "",
                notes: "",
            });
        } else {
            setData({ ...EMPTY_FORM });
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, refund?.id, prefillCredit?.id]);

    /* ---------- Derived ---------- */

    const selectedStudentId = useMemo(() => {
        if (prefillCredit) return String(prefillCredit.student_id);
        if (refund?.student?.id) return String(refund.student.id);
        if (data.student_credit_id) {
            for (const [sid, credits] of Object.entries(creditsByStudent)) {
                if (
                    credits.some(
                        (c) => String(c.value) === data.student_credit_id,
                    )
                ) {
                    return sid;
                }
            }
        }
        return "";
    }, [prefillCredit, refund, data.student_credit_id, creditsByStudent]);

    const availableCredits = useMemo(
        () =>
            selectedStudentId
                ? (creditsByStudent[selectedStudentId] ?? [])
                : [],
        [selectedStudentId, creditsByStudent],
    );

    const selectedCredit = useMemo(
        () =>
            availableCredits.find(
                (c) => String(c.value) === data.student_credit_id,
            ),
        [availableCredits, data.student_credit_id],
    );

    // Sync amount + currency when credit changes — create mode only.
    useEffect(() => {
        if (!selectedCredit) return;
        if (isEdit) return;
        setData((prev) => ({
            ...prev,
            amount: String(selectedCredit.balance),
            currency: selectedCredit.currency,
        }));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [selectedCredit?.value]);

    /* ---------- Handlers ---------- */

    const updateField = useCallback(
        <K extends keyof FormData>(field: K, value: FormData[K]) => {
            setData((prev) => ({ ...prev, [field]: value }));
            clearErrors(field as never);
        },
        [setData, clearErrors],
    );

    const handleStudentChange = useCallback(
        (studentId: string) => {
            const credits = creditsByStudent[studentId] ?? [];
            setData((prev) => ({
                ...prev,
                student_credit_id:
                    credits.length === 1 ? String(credits[0].value) : "",
                amount: credits.length === 1 ? String(credits[0].balance) : "",
                currency:
                    credits.length === 1 ? credits[0].currency : prev.currency,
            }));
        },
        [creditsByStudent, setData],
    );

    const submit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (processing) return;

        transform(
            (current): Record<string, unknown> => ({
                student_credit_id: current.student_credit_id || null,
                financial_account_id: current.financial_account_id || null,
                refund_method: current.refund_method,
                reference_number: current.reference_number.trim() || null,
                amount: toNumber(current.amount),
                currency: current.currency,
                reason: current.reason.trim(),
                notes: current.notes.trim() || null,
            }),
        );

        const opts = {
            preserveScroll: true,
            onSuccess: () => {
                reset();
                clearErrors();
                transform((d) => d);
                onSuccess?.();
            },
        };

        if (refund) {
            put(refunds.update.url(refund.id), opts);
        } else {
            post(refunds.store.url(), opts);
        }
    };

    const errs = errors as Record<string, string | undefined>;

    const showCreditPicker = !isEdit && !prefillCredit;
    const maxAmount =
        selectedCredit?.balance ?? prefillCredit?.balance ?? undefined;

    /* ---------- Render ---------- */

    return (
        <ScrollableFormDialog
            open={open}
            onOpenChange={onOpenChange}
            title={isEdit ? "Edit Refund" : "New Refund"}
            description={
                isEdit
                    ? "Update the refund details below."
                    : "Create a refund request. A refund needs approval and processing before the money leaves the institution."
            }
            onSubmit={submit}
            processing={processing}
            submitLabel={isEdit ? "Update Refund" : "Create Refund"}
            processingLabel="Saving…"
            maxWidthClass="sm:max-w-2xl"
        >
            {/* Prefilled credit card */}
            {prefillCredit && (
                <div className="space-y-2 rounded-lg border bg-muted/30 p-3 text-sm">
                    <div className="flex items-center justify-between">
                        <span className="text-muted-foreground">Credit</span>
                        <span className="font-mono font-medium">
                            {prefillCredit.credit_number}
                        </span>
                    </div>
                    <div className="flex items-center justify-between">
                        <span className="text-muted-foreground">Student</span>
                        <span className="font-medium">
                            {prefillCredit.student_label ?? "—"}
                        </span>
                    </div>
                    <div className="flex items-center justify-between">
                        <span className="text-muted-foreground">
                            Available balance
                        </span>
                        <span className="font-medium tabular-nums">
                            {prefillCredit.currency}{" "}
                            {formatMoney(prefillCredit.balance)}
                        </span>
                    </div>
                </div>
            )}

            {/* Two-step credit picker */}
            {showCreditPicker && (
                <>
                    <div className="space-y-1.5">
                        <Label>
                            Student{" "}
                            <span className="ml-1 text-destructive">*</span>
                        </Label>
                        <Select
                            value={selectedStudentId}
                            onValueChange={handleStudentChange}
                            disabled={processing}
                        >
                            <SelectTrigger
                                aria-invalid={Boolean(errs.student_credit_id)}
                            >
                                <SelectValue placeholder="Select student" />
                            </SelectTrigger>
                            <SelectContent>
                                {students.map((s) => (
                                    <SelectItem
                                        key={s.value}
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
                            Credit{" "}
                            <span className="ml-1 text-destructive">*</span>
                        </Label>
                        <Select
                            value={data.student_credit_id}
                            onValueChange={(v) =>
                                updateField("student_credit_id", v)
                            }
                            disabled={
                                processing ||
                                !selectedStudentId ||
                                availableCredits.length === 0
                            }
                        >
                            <SelectTrigger
                                aria-invalid={Boolean(errs.student_credit_id)}
                            >
                                <SelectValue
                                    placeholder={
                                        !selectedStudentId
                                            ? "Pick a student first"
                                            : availableCredits.length === 0
                                              ? "No open credits"
                                              : "Select credit"
                                    }
                                />
                            </SelectTrigger>
                            <SelectContent>
                                {availableCredits.map((c) => (
                                    <SelectItem
                                        key={c.value}
                                        value={String(c.value)}
                                    >
                                        {c.label}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        {errs.student_credit_id && (
                            <p className="text-xs text-destructive">
                                {errs.student_credit_id}
                            </p>
                        )}
                        {selectedStudentId && availableCredits.length === 0 && (
                            <p className="text-xs text-muted-foreground">
                                This student has no open credits to refund.
                            </p>
                        )}
                    </div>
                </>
            )}

            {/* Amount + currency */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                    <Label>
                        Amount <span className="ml-1 text-destructive">*</span>
                    </Label>
                    <Input
                        type="number"
                        step="0.01"
                        min="0.01"
                        max={isEdit ? undefined : maxAmount}
                        value={data.amount}
                        onChange={(e) => updateField("amount", e.target.value)}
                        disabled={processing}
                        aria-invalid={Boolean(errs.amount)}
                    />
                    {errs.amount && (
                        <p className="text-xs text-destructive">
                            {errs.amount}
                        </p>
                    )}
                    {(selectedCredit || prefillCredit) && !isEdit && (
                        <p className="text-xs text-muted-foreground">
                            Max:{" "}
                            {selectedCredit?.currency ??
                                prefillCredit?.currency ??
                                "KES"}{" "}
                            {formatMoney(maxAmount)}
                        </p>
                    )}
                </div>

                <div className="space-y-1.5">
                    <Label>Currency</Label>
                    <Select
                        value={data.currency}
                        onValueChange={(v) => updateField("currency", v)}
                        disabled={processing}
                    >
                        <SelectTrigger>
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            {currencies.map((c) => (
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
            </div>

            {/* Account + method */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                    <Label>
                        Financial Account{" "}
                        <span className="ml-1 text-destructive">*</span>
                    </Label>
                    <Select
                        value={data.financial_account_id}
                        onValueChange={(v) =>
                            updateField("financial_account_id", v)
                        }
                        disabled={processing}
                    >
                        <SelectTrigger
                            aria-invalid={Boolean(errs.financial_account_id)}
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
                    <Label>
                        Refund Method{" "}
                        <span className="ml-1 text-destructive">*</span>
                    </Label>
                    <Select
                        value={data.refund_method}
                        onValueChange={(v) => updateField("refund_method", v)}
                        disabled={processing}
                    >
                        <SelectTrigger>
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            {refundMethods.map((m) => {
                                const Icon = iconFor(String(m.value));
                                return (
                                    <SelectItem
                                        key={String(m.value)}
                                        value={String(m.value)}
                                    >
                                        <div className="flex items-center gap-2">
                                            <Icon className="h-4 w-4" />
                                            {m.label}
                                        </div>
                                    </SelectItem>
                                );
                            })}
                        </SelectContent>
                    </Select>
                </div>
            </div>

            {/* Reference */}
            <div className="space-y-1.5">
                <Label>Reference number</Label>
                <Input
                    value={data.reference_number}
                    onChange={(e) =>
                        updateField("reference_number", e.target.value)
                    }
                    placeholder={
                        data.refund_method === "mpesa"
                            ? "e.g. SFC7K9XYZ"
                            : "Transaction reference"
                    }
                    disabled={processing}
                />
            </div>

            {/* Reason */}
            <div className="space-y-1.5">
                <Label htmlFor="reason">
                    Reason <span className="ml-1 text-destructive">*</span>
                </Label>
                <Textarea
                    id="reason"
                    value={data.reason}
                    onChange={(e) => updateField("reason", e.target.value)}
                    rows={2}
                    maxLength={1000}
                    placeholder="Why is this refund being requested?"
                    disabled={processing}
                    aria-invalid={Boolean(errs.reason)}
                />
                {errs.reason && (
                    <p className="text-xs text-destructive">{errs.reason}</p>
                )}
            </div>

            {/* Notes */}
            <div className="space-y-1.5">
                <Label htmlFor="notes">Notes</Label>
                <Textarea
                    id="notes"
                    value={data.notes}
                    onChange={(e) => updateField("notes", e.target.value)}
                    rows={2}
                    maxLength={1000}
                    placeholder="Optional internal notes"
                    disabled={processing}
                />
            </div>
        </ScrollableFormDialog>
    );
}
