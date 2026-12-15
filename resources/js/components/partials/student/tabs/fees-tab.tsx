import {
    Banknote,
    Calendar,
    CheckCircle2,
    Clock,
    FileText,
    Info,
    Receipt,
    Wallet,
    XCircle,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { cn, formatDate } from "@/lib/utils";

import type {
    Student,
    StudentFeeInvoice,
    StudentFeePayment,
} from "@/types/student";

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function formatCurrency(
    amount: number | null | undefined,
    currency = "KES",
): string {
    if (amount == null) return "—";
    return `${currency} ${amount.toLocaleString("en-KE", {
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
    })}`;
}

function InvoiceStatusBadge({ status }: { status?: string | null }) {
    const s = status?.trim().toLowerCase() || "unknown";

    const map: Record<string, string> = {
        paid: "bg-emerald-600 text-white",
        partial: "bg-amber-500 text-white",
        unpaid: "bg-rose-600 text-white",
        overdue: "bg-rose-700 text-white",
        cancelled: "bg-slate-500 text-white",
        waived: "bg-slate-400 text-white",
    };

    const icon =
        s === "paid" ? (
            <CheckCircle2 className="mr-1 h-3 w-3" />
        ) : s === "partial" ? (
            <Clock className="mr-1 h-3 w-3" />
        ) : (
            <XCircle className="mr-1 h-3 w-3" />
        );

    return (
        <Badge
            className={cn(
                "rounded-full border-none px-2.5 py-0.5 capitalize",
                map[s] ?? "bg-slate-500 text-white",
            )}
        >
            {icon}
            {s}
        </Badge>
    );
}

function PaymentMethodBadge({ method }: { method?: string | null }) {
    if (!method) return null;

    const label = method
        .replace(/[_-]+/g, " ")
        .replace(/\b\w/g, (c) => c.toUpperCase());

    return (
        <Badge variant="outline" className="rounded-full capitalize">
            {label}
        </Badge>
    );
}

/* -------------------------------------------------------------------------- */
/* Summary card                                                               */
/* -------------------------------------------------------------------------- */

function SummaryCard({
    label,
    value,
    description,
    icon: Icon,
    accent,
}: {
    label: string;
    value: string;
    description: string;
    icon: React.ComponentType<{ className?: string }>;
    accent?: "emerald" | "rose" | null;
}) {
    return (
        <div
            className={cn(
                "rounded-lg border bg-background p-4",
                accent === "emerald" &&
                    "border-emerald-200 dark:border-emerald-500/30",
                accent === "rose" && "border-rose-200 dark:border-rose-500/30",
            )}
        >
            <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-muted-foreground">
                    {label}
                </p>
                <Icon
                    className={cn(
                        "h-4 w-4",
                        accent === "emerald"
                            ? "text-emerald-600 dark:text-emerald-400"
                            : accent === "rose"
                              ? "text-rose-600 dark:text-rose-400"
                              : "text-muted-foreground",
                    )}
                />
            </div>
            <p
                className={cn(
                    "mt-2 text-xl font-semibold tracking-tight",
                    accent === "emerald" &&
                        "text-emerald-600 dark:text-emerald-400",
                    accent === "rose" && "text-rose-600 dark:text-rose-400",
                )}
            >
                {value}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">{description}</p>
        </div>
    );
}

/* -------------------------------------------------------------------------- */
/* Invoice row                                                                */
/* -------------------------------------------------------------------------- */

function InvoiceRow({ invoice }: { invoice: StudentFeeInvoice }) {
    const balance =
        invoice.balance ??
        (invoice.amount != null && invoice.amount_paid != null
            ? invoice.amount - invoice.amount_paid
            : null);

    return (
        <div className="flex flex-wrap items-start justify-between gap-3 rounded-lg border bg-card p-3">
            <div className="flex min-w-0 items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <FileText className="h-4 w-4" />
                </div>

                <div className="min-w-0">
                    <p className="truncate text-sm font-medium">
                        {invoice.description ||
                            invoice.reference ||
                            "Fee invoice"}
                    </p>
                    <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
                        {invoice.reference && (
                            <span className="font-mono">
                                {invoice.reference}
                            </span>
                        )}
                        {invoice.due_date && (
                            <span className="inline-flex items-center gap-1">
                                <Calendar className="h-3 w-3" />
                                Due {formatDate(invoice.due_date)}
                            </span>
                        )}
                        {invoice.academic_year && (
                            <span>Year: {invoice.academic_year}</span>
                        )}
                    </p>
                </div>
            </div>

            <div className="flex flex-col items-end gap-1">
                <p className="text-sm font-semibold">
                    {formatCurrency(invoice.amount)}
                </p>
                {balance != null && (
                    <p className="text-xs text-muted-foreground">
                        Paid {formatCurrency(invoice.amount_paid)}
                        {balance > 0 && (
                            <span className="ml-1 font-medium text-rose-600 dark:text-rose-400">
                                · Balance {formatCurrency(balance)}
                            </span>
                        )}
                    </p>
                )}
                <InvoiceStatusBadge status={invoice.status} />
            </div>
        </div>
    );
}

/* -------------------------------------------------------------------------- */
/* Payment row                                                                */
/* -------------------------------------------------------------------------- */

function PaymentRow({ payment }: { payment: StudentFeePayment }) {
    return (
        <div className="flex flex-wrap items-start justify-between gap-3 rounded-lg border bg-card p-3">
            <div className="flex min-w-0 items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                    <Banknote className="h-4 w-4" />
                </div>

                <div className="min-w-0">
                    <p className="truncate text-sm font-medium">
                        {payment.reference || "Payment"}
                    </p>
                    <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
                        {payment.paid_at && (
                            <span className="inline-flex items-center gap-1">
                                <Calendar className="h-3 w-3" />
                                {formatDate(payment.paid_at)}
                            </span>
                        )}
                        {payment.receipt_number && (
                            <span className="font-mono">
                                #{payment.receipt_number}
                            </span>
                        )}
                    </p>
                </div>
            </div>

            <div className="flex flex-col items-end gap-1">
                <p className="text-sm font-semibold text-emerald-600 dark:text-emerald-400">
                    +{formatCurrency(payment.amount)}
                </p>
                <PaymentMethodBadge method={payment.method} />
            </div>
        </div>
    );
}

/* -------------------------------------------------------------------------- */
/* Main tab                                                                   */
/* -------------------------------------------------------------------------- */

export function FeesTab({ student }: { student: Student }) {
    const fees = student.fees ?? null;

    const totalFees = fees?.total_fees ?? 0;
    const totalPaid = fees?.total_paid ?? 0;
    const totalOutstanding = fees?.total_outstanding ?? 0;
    const currency = fees?.currency ?? "KES";

    const invoices = fees?.invoices ?? [];
    const payments = fees?.payments ?? [];

    const hasAnyData =
        invoices.length > 0 || payments.length > 0 || totalFees > 0;

    return (
        <div className="space-y-5">
            {/* Summary cards */}
            <div className="grid gap-3 sm:grid-cols-3">
                <SummaryCard
                    label="Total fees"
                    value={formatCurrency(totalFees, currency)}
                    description="Total fees charged"
                    icon={Wallet}
                />
                <SummaryCard
                    label="Amount paid"
                    value={formatCurrency(totalPaid, currency)}
                    description="Total payments received"
                    icon={Banknote}
                    accent={totalPaid > 0 ? "emerald" : null}
                />
                <SummaryCard
                    label="Outstanding arrears"
                    value={formatCurrency(totalOutstanding, currency)}
                    description="Unpaid balance requiring payment"
                    icon={Receipt}
                    accent={totalOutstanding > 0 ? "rose" : null}
                />
            </div>

            {!hasAnyData && (
                <div className="flex flex-col items-center justify-center gap-2 border-t py-10 text-center">
                    <Info className="h-7 w-7 text-muted-foreground/50" />
                    <p className="text-sm font-medium">No fee records</p>
                    <p className="max-w-sm text-xs text-muted-foreground">
                        Fee invoices, payments and outstanding balances will
                        appear here once financial records are available.
                    </p>
                </div>
            )}

            {invoices.length > 0 && (
                <div className="space-y-2">
                    <div className="flex items-center justify-between">
                        <p className="text-sm font-semibold">Invoices</p>
                        <p className="text-xs text-muted-foreground">
                            {invoices.length} invoice
                            {invoices.length === 1 ? "" : "s"}
                        </p>
                    </div>
                    <div className="space-y-2">
                        {invoices.map((inv) => (
                            <InvoiceRow key={inv.id} invoice={inv} />
                        ))}
                    </div>
                </div>
            )}

            {payments.length > 0 && (
                <div className="space-y-2">
                    <div className="flex items-center justify-between">
                        <p className="text-sm font-semibold">Payments</p>
                        <p className="text-xs text-muted-foreground">
                            {payments.length} payment
                            {payments.length === 1 ? "" : "s"}
                        </p>
                    </div>
                    <div className="space-y-2">
                        {payments.map((p) => (
                            <PaymentRow key={p.id} payment={p} />
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}
