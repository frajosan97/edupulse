// resources/js/components/modals/tenant/finance/apply-credit-dialog.tsx
import { useForm } from "@inertiajs/react";
import { useCallback, useEffect, useMemo } from "react";
import type { FormEvent } from "react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollableFormDialog } from "@/components/ui/scrollable-form-dialog";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";

import studentCredits from "@/routes/student-credits";
import type { OpenInvoiceRef, StudentCredit } from "@/types/finance";

interface Props {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    credit: StudentCredit;
    openInvoices: OpenInvoiceRef[];
    onSuccess?: () => void;
}

interface FormData {
    fee_invoice_id: string;
    amount: string;
}

function formatMoney(value: number | string | null | undefined): string {
    if (value === null || value === undefined) return "0.00";
    const n = typeof value === "string" ? Number(value) : value;
    if (Number.isNaN(n)) return "0.00";
    return n.toLocaleString(undefined, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });
}

export default function ApplyCreditDialog({
    open,
    onOpenChange,
    credit,
    openInvoices,
    onSuccess,
}: Props) {
    const { data, setData, post, processing, errors, reset, clearErrors } =
        useForm<FormData>({
            fee_invoice_id: "",
            amount: String(credit.balance),
        });

    useEffect(() => {
        if (!open) {
            reset();
            clearErrors();
            return;
        }
        clearErrors();
        setData({
            fee_invoice_id: "",
            amount: String(credit.balance),
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, credit.id]);

    const selectedInvoice = useMemo(
        () => openInvoices.find((i) => String(i.id) === data.fee_invoice_id),
        [data.fee_invoice_id, openInvoices],
    );

    const maxApply = useMemo(() => {
        const creditBalance = Number(credit.balance) || 0;
        const invoiceBalance = selectedInvoice
            ? Number(selectedInvoice.balance) || 0
            : creditBalance;
        return Math.min(creditBalance, invoiceBalance);
    }, [credit.balance, selectedInvoice]);

    const submit = useCallback(
        (event: FormEvent) => {
            event.preventDefault();
            if (processing) return;

            post(studentCredits.apply.url(credit.id), {
                preserveScroll: true,
                onSuccess: () => {
                    reset();
                    clearErrors();
                    onSuccess?.();
                },
            });
        },
        [credit.id, processing, post, reset, clearErrors, onSuccess],
    );

    const errs = errors as Record<string, string | undefined>;

    return (
        <ScrollableFormDialog
            open={open}
            onOpenChange={onOpenChange}
            title="Apply credit to invoice"
            description={`Apply up to ${credit.currency} ${formatMoney(credit.balance)} from credit ${credit.credit_number}.`}
            onSubmit={submit}
            processing={processing}
            submitLabel="Apply Credit"
            processingLabel="Applying..."
            maxWidthClass="sm:max-w-lg"
        >
            <div className="space-y-1.5">
                <Label>
                    Invoice
                    <span className="ml-1 text-destructive">*</span>
                </Label>
                <Select
                    value={data.fee_invoice_id}
                    onValueChange={(v) =>
                        setData((prev) => ({
                            ...prev,
                            fee_invoice_id: v,
                            amount: String(
                                Math.min(
                                    Number(credit.balance),
                                    openInvoices.find((i) => String(i.id) === v)
                                        ?.balance ?? Number(credit.balance),
                                ),
                            ),
                        }))
                    }
                    disabled={processing}
                >
                    <SelectTrigger aria-invalid={Boolean(errs.fee_invoice_id)}>
                        <SelectValue placeholder="Select invoice" />
                    </SelectTrigger>
                    <SelectContent>
                        {openInvoices.length === 0 ? (
                            <div className="px-2 py-1.5 text-sm text-muted-foreground">
                                No open invoices for this student.
                            </div>
                        ) : (
                            openInvoices.map((inv) => (
                                <SelectItem key={inv.id} value={String(inv.id)}>
                                    {inv.invoice_number} —{" "}
                                    {formatMoney(inv.balance)} due
                                </SelectItem>
                            ))
                        )}
                    </SelectContent>
                </Select>
                {errs.fee_invoice_id && (
                    <p className="text-xs text-destructive">
                        {errs.fee_invoice_id}
                    </p>
                )}
            </div>

            <div className="space-y-1.5">
                <Label htmlFor="amount">
                    Amount
                    <span className="ml-1 text-destructive">*</span>
                </Label>
                <Input
                    id="amount"
                    type="number"
                    step="0.01"
                    min="0.01"
                    max={maxApply || undefined}
                    value={data.amount}
                    onChange={(e) => setData("amount", e.target.value)}
                    disabled={processing}
                    aria-invalid={Boolean(errs.amount)}
                />
                {errs.amount && (
                    <p className="text-xs text-destructive">{errs.amount}</p>
                )}
                <p className="text-xs text-muted-foreground">
                    Max applicable: {credit.currency} {formatMoney(maxApply)}
                </p>
            </div>
        </ScrollableFormDialog>
    );
}
