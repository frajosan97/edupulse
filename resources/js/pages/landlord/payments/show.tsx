// resources/js/pages/landlord/payments/show.tsx
import { Head } from "@inertiajs/react";
import type { ComponentType } from "react";

import {
    AlertCircle,
    CheckCircle2,
    Clock,
    CreditCard,
    FileText,
    Receipt,
    Wallet,
    XCircle,
} from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { StatsCards, type StatCardData } from "@/components/stats-cards";

import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";

import { DetailRow } from "@/components/ui/detail-row";
import { Separator } from "@/components/ui/separator";

import { cn, formatCurrency, formatDate } from "@/lib/utils";

import type { Payment, PaymentStatus } from "@/types";

import { index as paymentsIndex } from "@/routes/payments";

/* -------------------------------------------------------------------------- */
/*                                   Types                                    */
/* -------------------------------------------------------------------------- */

interface Props {
    payment: Payment;
}

interface StatusConfig {
    label: string;
    className: string;
    icon: ComponentType<{ className?: string }>;
}

/* -------------------------------------------------------------------------- */
/*                            Status configuration                            */
/* -------------------------------------------------------------------------- */

const STATUS_MAP: Record<PaymentStatus, StatusConfig> = {
    pending: {
        label: "Pending",
        className:
            "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300",
        icon: Clock,
    },

    completed: {
        label: "Completed",
        className:
            "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300",
        icon: CheckCircle2,
    },

    failed: {
        label: "Failed",
        className: "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300",
        icon: XCircle,
    },

    refunded: {
        label: "Refunded",
        className:
            "bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
        icon: AlertCircle,
    },
};

function StatusBadge({ status }: { status: PaymentStatus }) {
    const config = STATUS_MAP[status] ?? STATUS_MAP.pending;
    const Icon = config.icon;

    return (
        <span
            className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium",
                config.className,
            )}
        >
            <Icon className="h-3 w-3" />
            {config.label}
        </span>
    );
}

/* -------------------------------------------------------------------------- */
/*                                   Helpers                                  */
/* -------------------------------------------------------------------------- */

function formatAmount(
    amount: number | string | null | undefined,
    currency = "KES",
): string {
    if (amount === null || amount === undefined || amount === "") {
        return "—";
    }

    const numericAmount = Number(amount);

    return Number.isFinite(numericAmount)
        ? formatCurrency(numericAmount, currency)
        : "—";
}

/**
 * Convert database keys into readable labels.
 */
function formatDetailLabel(key: string): string {
    const specialLabels: Record<string, string> = {
        id: "ID",
        transaction_id: "Transaction ID",
        reference: "Reference",
        payer_phone: "Payer Phone",
        payer_name: "Payer Name",
        mpesa_receipt_number: "M-Pesa Receipt Number",
        phone_number: "Phone Number",
        email_address: "Email Address",
    };

    if (specialLabels[key.toLowerCase()]) {
        return specialLabels[key.toLowerCase()];
    }

    return key
        .replace(/([a-z])([A-Z])/g, "$1 $2")
        .replace(/[_-]+/g, " ")
        .replace(/\b\w/g, (char) => char.toUpperCase());
}

/**
 * Format values from payment_details.
 */
function formatDetailValue(value: unknown): string {
    if (value === null || value === undefined || value === "") {
        return "—";
    }

    if (typeof value === "boolean") {
        return value ? "Yes" : "No";
    }

    if (typeof value === "object") {
        return JSON.stringify(value, null, 2) ?? "—";
    }

    return String(value);
}

/**
 * Identify values that should use monospace formatting.
 */
function isMonospaceDetail(key: string): boolean {
    return /reference|transaction|receipt|code|account|phone|number|id/i.test(
        key,
    );
}

/* -------------------------------------------------------------------------- */
/*                                    Page                                    */
/* -------------------------------------------------------------------------- */

export default function PaymentShow({ payment }: Props) {
    const invoice = payment.invoice;
    const currency = invoice?.currency ?? "KES";

    /**
     * Dynamically retrieve every payment detail.
     */
    const paymentDetails = Object.entries(
        (payment.payment_details ?? {}) as Record<string, unknown>,
    ).filter(
        ([, value]) => value !== null && value !== undefined && value !== "",
    );

    const statCards: StatCardData[] = [
        {
            id: "amount",
            label: "Amount",
            value: formatCurrency(Number(payment.amount), currency),
            icon: Wallet,
            accent: true,
        },
        {
            id: "method",
            label: "Payment method",
            value: payment.payment_method?.name ?? "—",
            icon: CreditCard,
        },
        {
            id: "invoice",
            label: "Invoice",
            value: invoice?.invoice_number ?? "—",
            icon: Receipt,
        },
    ];

    return (
        <>
            <Head title={`Payment #${payment.id}`} />

            <div className="mx-auto w-full max-w-5xl space-y-5 p-4 md:p-6">
                {/* Page header */}
                <PageHeader
                    title={`Payment #${payment.id}`}
                    icon={
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground ring-1 ring-primary/20">
                            <Wallet className="h-6 w-6" />
                        </div>
                    }
                    meta={
                        <p className="text-sm text-muted-foreground">
                            Recorded on{" "}
                            {payment.payment_date
                                ? formatDate(payment.payment_date)
                                : "—"}
                        </p>
                    }
                    statuses={<StatusBadge status={payment.status} />}
                    backHref={paymentsIndex().url}
                />

                {/* Summary cards */}
                <StatsCards data={statCards} />

                {/* Payment and invoice information */}
                <div className="grid gap-5 lg:grid-cols-2">
                    {/* Payment details */}
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-base">
                                <CreditCard className="h-4 w-4 text-muted-foreground" />
                                Payment details
                            </CardTitle>

                            <CardDescription>
                                Transaction and payment information.
                            </CardDescription>
                        </CardHeader>

                        <CardContent className="space-y-1 text-sm">
                            <DetailRow label="Payment ID">
                                <span className="font-mono">{payment.id}</span>
                            </DetailRow>

                            {paymentDetails.length > 0 && (
                                <>
                                    <Separator className="my-2" />

                                    {paymentDetails.map(([key, value]) => (
                                        <DetailRow
                                            key={key}
                                            label={formatDetailLabel(key)}
                                            icon={CheckCircle2}
                                        >
                                            <span
                                                className={cn(
                                                    "min-w-0 whitespace-pre-wrap break-words text-sm leading-relaxed text-foreground",
                                                    isMonospaceDetail(key) &&
                                                        "font-mono text-xs text-muted-foreground",
                                                )}
                                            >
                                                {formatDetailValue(value)}
                                            </span>
                                        </DetailRow>
                                    ))}
                                </>
                            )}

                            {payment.payment_method?.name && (
                                <>
                                    <Separator className="my-2" />

                                    <DetailRow label="Payment method">
                                        {payment.payment_method.name}
                                    </DetailRow>
                                </>
                            )}

                            <DetailRow label="Payment date">
                                {payment.payment_date
                                    ? formatDate(payment.payment_date)
                                    : "—"}
                            </DetailRow>

                            {paymentDetails.length === 0 &&
                                !payment.payment_method?.name && (
                                    <p className="py-2 text-sm text-muted-foreground">
                                        No additional payment details available.
                                    </p>
                                )}
                        </CardContent>
                    </Card>

                    {/* Linked invoice */}
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-base">
                                <Receipt className="h-4 w-4 text-muted-foreground" />
                                Linked invoice
                            </CardTitle>

                            <CardDescription>
                                Invoice balance and payment allocation.
                            </CardDescription>
                        </CardHeader>

                        <CardContent className="space-y-1 text-sm">
                            {invoice ? (
                                <>
                                    <DetailRow label="Invoice number">
                                        <span className="font-mono">
                                            {invoice.invoice_number ?? "—"}
                                        </span>
                                    </DetailRow>

                                    <DetailRow label="Invoice total">
                                        {formatAmount(invoice.total, currency)}
                                    </DetailRow>

                                    <DetailRow label="Amount paid">
                                        {formatAmount(
                                            invoice.amount_paid,
                                            currency,
                                        )}
                                    </DetailRow>

                                    <Separator className="my-2" />

                                    <DetailRow label="Amount due">
                                        <span className="font-semibold text-primary">
                                            {formatAmount(
                                                invoice.amount_due,
                                                currency,
                                            )}
                                        </span>
                                    </DetailRow>

                                    {invoice.status && (
                                        <DetailRow label="Invoice status">
                                            {invoice.status.replace(/_/g, " ")}
                                        </DetailRow>
                                    )}

                                    {invoice.currency && (
                                        <DetailRow label="Currency">
                                            {invoice.currency}
                                        </DetailRow>
                                    )}
                                </>
                            ) : (
                                <p className="py-2 text-sm text-muted-foreground">
                                    No invoice linked to this payment.
                                </p>
                            )}
                        </CardContent>
                    </Card>
                </div>

                {/* Notes */}
                {payment.notes && (
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-base">
                                <FileText className="h-4 w-4 text-muted-foreground" />
                                Notes
                            </CardTitle>
                        </CardHeader>

                        <CardContent>
                            <p className="whitespace-pre-line text-sm text-foreground">
                                {payment.notes}
                            </p>
                        </CardContent>
                    </Card>
                )}
            </div>
        </>
    );
}

/* -------------------------------------------------------------------------- */
/*                                   Layout                                   */
/* -------------------------------------------------------------------------- */

PaymentShow.layout = (props: Props) => ({
    breadcrumbs: [
        {
            title: "Payments",
            href: paymentsIndex().url,
        },
        {
            title: `Payment #${props.payment.id}`,
            href: `/payments/${props.payment.id}`,
        },
    ],
});
