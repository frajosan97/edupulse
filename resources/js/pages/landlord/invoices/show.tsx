// resources/js/pages/landlord/invoices/show.tsx

import { Head, Link, router, usePage } from "@inertiajs/react";
import { useEffect, useState } from "react";
import type { ComponentType, ReactNode } from "react";
import { motion } from "framer-motion";
import {
    AlertCircle,
    Calendar,
    CalendarDays,
    CheckCircle2,
    CircleDollarSign,
    Clock,
    Copy,
    FileText,
    Info,
    Layers,
    Loader2,
    Pencil,
    Receipt,
    Trash2,
    TrendingUp,
    User,
    Wallet,
    XCircle,
} from "lucide-react";
import { toast } from "sonner";

import { PageHeader } from "@/components/page-header";
import { StatsCards, type StatCardData } from "@/components/stats-cards";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from "@/components/ui/tooltip";

import { cn, formatCurrency, todayISO } from "@/lib/utils";

import {
    index as invoicesIndex,
    edit as invoicesEdit,
    destroy as invoicesDestroy,
} from "@/routes/invoices";

import type { Invoice, InvoiceItem } from "@/types/invoice";
import type { InvoiceStatus } from "@/types/enums";
import type { Payment } from "@/types/payment";

/* -------------------------------------------------------------------------- */
/*                                   Types                                    */
/* -------------------------------------------------------------------------- */

interface Props {
    invoice: Invoice;
}

type InvoiceDisplayStatus = InvoiceStatus | "overdue";
type Tab = "overview" | "items" | "payments";

interface StatusConfig {
    label: string;
    className: string;
    icon: ComponentType<{ className?: string }>;
}

const easeOut = [0.16, 1, 0.3, 1] as const;

/* -------------------------------------------------------------------------- */
/*                            Status configuration                           */
/* -------------------------------------------------------------------------- */

const STATUS_MAP: Record<InvoiceDisplayStatus, StatusConfig> = {
    draft: {
        label: "Draft",
        className: "bg-slate-500 text-white",
        icon: FileText,
    },
    issued: {
        label: "Issued",
        className: "bg-blue-600 text-white",
        icon: Clock,
    },
    partially_paid: {
        label: "Partially paid",
        className: "bg-amber-500 text-white",
        icon: Wallet,
    },
    paid: {
        label: "Paid",
        className: "bg-emerald-600 text-white",
        icon: CheckCircle2,
    },
    overdue: {
        label: "Overdue",
        className: "bg-red-600 text-white",
        icon: AlertCircle,
    },
    cancelled: {
        label: "Cancelled",
        className: "bg-slate-400 text-white",
        icon: XCircle,
    },
};

function getInvoiceDisplayStatus(invoice: Invoice): InvoiceDisplayStatus {
    const canBeOverdue =
        invoice.status === "issued" || invoice.status === "partially_paid";

    const isOverdue =
        canBeOverdue &&
        Boolean(invoice.due_date) &&
        invoice.due_date!.slice(0, 10) < todayISO();

    return isOverdue ? "overdue" : invoice.status;
}

function StatusBadge({ status }: { status: InvoiceDisplayStatus }) {
    const config = STATUS_MAP[status];
    const Icon = config.icon;

    return (
        <Badge
            className={cn(
                "rounded-full border-none px-3 py-1 font-semibold",
                config.className,
            )}
        >
            <Icon className="mr-1.5 h-3.5 w-3.5" />
            {config.label}
        </Badge>
    );
}

/* -------------------------------------------------------------------------- */
/*                                   Helpers                                  */
/* -------------------------------------------------------------------------- */

function amount(value: number | string | null | undefined): number {
    const parsed = Number(value ?? 0);
    return Number.isFinite(parsed) ? parsed : 0;
}

function money(
    value: number | string | null | undefined,
    currency: string,
): string {
    return formatCurrency(amount(value), currency);
}

function formatDate(date: string | null | undefined): string {
    if (!date) {
        return "—";
    }

    const datePart = date.slice(0, 10);
    const parsed = new Date(`${datePart}T00:00:00`);

    if (Number.isNaN(parsed.getTime())) {
        return "—";
    }

    return new Intl.DateTimeFormat("en-KE", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    }).format(parsed);
}

/** Sum of completed payments attached to the invoice. */
function sumCompletedPayments(payments: Payment[] | undefined): number {
    return (payments ?? [])
        .filter((payment) => payment.status === "completed")
        .reduce((sum, payment) => sum + amount(payment.amount), 0);
}

/* -------------------------------------------------------------------------- */
/*                                  Detail row                                */
/* -------------------------------------------------------------------------- */

function DetailRow({
    icon: Icon,
    label,
    children,
}: {
    icon: ComponentType<{ className?: string }>;
    label: string;
    children: ReactNode;
}) {
    return (
        <div className="flex items-start gap-3 py-3.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                <Icon className="h-3.5 w-3.5" />
            </div>

            <div className="min-w-0 flex-1">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    {label}
                </div>

                <div className="mt-1 text-sm text-foreground">{children}</div>
            </div>
        </div>
    );
}

/* -------------------------------------------------------------------------- */
/*                                  Copy chip                                 */
/* -------------------------------------------------------------------------- */

function CopyChip({ value }: { value: string }) {
    const copy = async () => {
        try {
            await navigator.clipboard.writeText(value);
            toast.success("Copied to clipboard");
        } catch {
            toast.error("Failed to copy");
        }
    };

    return (
        <TooltipProvider delayDuration={200}>
            <Tooltip>
                <TooltipTrigger asChild>
                    <button
                        type="button"
                        onClick={copy}
                        className="group inline-flex items-center gap-1.5 rounded-md bg-muted px-2 py-1 font-mono text-xs text-foreground transition-colors hover:bg-muted/70"
                    >
                        {value}
                        <Copy className="h-3 w-3 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
                    </button>
                </TooltipTrigger>

                <TooltipContent>Click to copy</TooltipContent>
            </Tooltip>
        </TooltipProvider>
    );
}

/* -------------------------------------------------------------------------- */
/*                                  Line items                                */
/* -------------------------------------------------------------------------- */

function LineItemsTable({
    items,
    currency,
}: {
    items: InvoiceItem[];
    currency: string;
}) {
    if (items.length === 0) {
        return (
            <div className="rounded-lg border border-dashed py-10 text-center">
                <Layers className="mx-auto h-7 w-7 text-muted-foreground" />

                <p className="mt-2 text-sm text-muted-foreground">
                    No line items on this invoice.
                </p>
            </div>
        );
    }

    return (
        <div className="overflow-x-auto rounded-lg border">
            <table className="w-full text-sm">
                <thead className="bg-muted/40 text-left text-[11px] uppercase tracking-wider text-muted-foreground">
                    <tr>
                        <th className="px-3 py-2 font-semibold">Description</th>
                        <th className="px-3 py-2 text-right font-semibold">
                            Quantity
                        </th>
                        <th className="px-3 py-2 text-right font-semibold">
                            Unit price
                        </th>
                        <th className="px-3 py-2 text-right font-semibold">
                            Total
                        </th>
                    </tr>
                </thead>

                <tbody className="divide-y divide-border">
                    {items.map((item) => (
                        <tr key={item.id} className="align-top">
                            <td className="px-3 py-2.5">
                                <div className="font-medium text-foreground">
                                    {item.description}
                                </div>

                                {item.module?.name && (
                                    <div className="mt-0.5 text-xs text-muted-foreground">
                                        Module: {item.module.name}
                                    </div>
                                )}
                            </td>

                            <td className="px-3 py-2.5 text-right text-foreground">
                                {item.quantity}
                            </td>

                            <td className="px-3 py-2.5 text-right text-foreground">
                                {money(item.unit_price, currency)}
                            </td>

                            <td className="px-3 py-2.5 text-right font-semibold text-foreground">
                                {money(item.total, currency)}
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

/* -------------------------------------------------------------------------- */
/*                                 Payment row                                */
/* -------------------------------------------------------------------------- */

function PaymentRow({
    payment,
    currency,
}: {
    payment: Payment;
    currency: string;
}) {
    const completed = payment.status === "completed";

    return (
        <div className="flex items-start justify-between gap-3 rounded-lg border bg-card px-3 py-2.5">
            <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium text-foreground">
                        {money(payment.amount, currency)}
                    </span>

                    <Badge
                        variant={completed ? "default" : "secondary"}
                        className="rounded-full text-[10px]"
                    >
                        {payment.status?.replace(/_/g, " ") ?? "unknown"}
                    </Badge>
                </div>

                <div className="mt-0.5 text-xs text-muted-foreground">
                    {formatDate(payment.payment_date)}
                </div>
            </div>

            {payment.payment_method_id != null && (
                <span className="shrink-0 font-mono text-xs text-muted-foreground">
                    #{payment.payment_method_id}
                </span>
            )}
        </div>
    );
}

/* -------------------------------------------------------------------------- */
/*                                    Page                                    */
/* -------------------------------------------------------------------------- */

export default function InvoiceShow({ invoice }: Props) {
    const { flash } = usePage<{
        flash?: {
            success?: string;
            error?: string;
        };
    }>().props;

    const [deleteOpen, setDeleteOpen] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [tab, setTab] = useState<Tab>("overview");
    const [isRefreshing, setIsRefreshing] = useState(false);

    const items = invoice.items ?? [];
    const payments = invoice.payments ?? [];

    const itemCount = items.length;
    const paymentCount = payments.length;

    const displayStatus = getInvoiceDisplayStatus(invoice);
    const canDelete = invoice.status === "draft";

    // Prefer backend aggregates when present, otherwise derive from payments.
    const paidAmount =
        invoice.amount_paid != null
            ? amount(invoice.amount_paid)
            : sumCompletedPayments(payments);

    const dueAmount =
        invoice.amount_due != null
            ? amount(invoice.amount_due)
            : Math.max(0, amount(invoice.total) - paidAmount);

    useEffect(() => {
        if (flash?.success) {
            toast.success(flash.success);
        }

        if (flash?.error) {
            toast.error(flash.error);
        }
    }, [flash?.success, flash?.error]);

    const confirmDelete = () => {
        if (deleting || !canDelete) return;

        setDeleting(true);

        router.delete(invoicesDestroy(invoice.id).url, {
            preserveScroll: true,
            onSuccess: () => {
                toast.success("Invoice deleted.");
            },
            onError: () => {
                toast.error("Failed to delete invoice.");
            },
            onFinish: () => {
                setDeleting(false);
                setDeleteOpen(false);
            },
        });
    };

    const handleRefresh = () => {
        if (isRefreshing) return;

        setIsRefreshing(true);

        router.reload({
            onFinish: () => setIsRefreshing(false),
        });
    };

    const tabs: {
        id: Tab;
        label: string;
        icon: ComponentType<{ className?: string }>;
        badge?: number;
    }[] = [
        {
            id: "overview",
            label: "Overview",
            icon: Info,
        },
        {
            id: "items",
            label: "Line items",
            icon: Layers,
            badge: itemCount,
        },
        {
            id: "payments",
            label: "Payments",
            icon: CircleDollarSign,
            badge: paymentCount,
        },
    ];

    const statCards: StatCardData[] = [
        {
            id: "total",
            label: "Total",
            value: money(invoice.total, invoice.currency),
            icon: CircleDollarSign,
            accent: true,
        },
        {
            id: "paid",
            label: "Paid",
            value: money(paidAmount, invoice.currency),
            icon: Wallet,
            tone: "success",
        },
        {
            id: "outstanding",
            label: "Outstanding",
            value: money(dueAmount, invoice.currency),
            icon: TrendingUp,
            tone: dueAmount > 0 ? "warning" : "success",
        },
        {
            id: "balance",
            label: "Balance",
            value:
                dueAmount > 0 ? money(dueAmount, invoice.currency) : "Settled",
            hint:
                dueAmount > 0 ? "Remaining to collect" : "No balance remaining",
            icon: dueAmount > 0 ? Clock : CheckCircle2,
            tone: dueAmount > 0 ? "warning" : "success",
        },
    ];

    return (
        <>
            <Head title={`Invoice ${invoice.invoice_number}`} />

            <div className="mx-auto w-full max-w-5xl space-y-4 p-4 md:p-6">
                <PageHeader
                    title={`Invoice ${invoice.invoice_number}`}
                    icon={
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground ring-1 ring-primary/20">
                            <Receipt className="h-6 w-6" />
                        </div>
                    }
                    meta={
                        <>
                            <span>
                                Tenant:{" "}
                                <span className="font-medium text-foreground">
                                    {invoice.tenant?.name ?? "—"}
                                </span>
                            </span>

                            <span className="mx-2">•</span>
                            <span>{itemCount} line items</span>

                            <span className="mx-2">•</span>
                            <span>{paymentCount} payments</span>
                        </>
                    }
                    statuses={
                        <>
                            <StatusBadge status={displayStatus} />

                            {invoice.invoice_date && (
                                <Badge
                                    variant="outline"
                                    className="rounded-full px-3 py-1 font-semibold"
                                >
                                    <Calendar className="mr-1.5 h-3.5 w-3.5" />
                                    Invoiced {formatDate(invoice.invoice_date)}
                                </Badge>
                            )}

                            {invoice.due_date && (
                                <Badge
                                    variant="outline"
                                    className={cn(
                                        "rounded-full px-3 py-1 font-semibold",
                                        displayStatus === "overdue" &&
                                            "border-red-200 text-red-600",
                                    )}
                                >
                                    <Clock className="mr-1.5 h-3.5 w-3.5" />
                                    Due {formatDate(invoice.due_date)}
                                </Badge>
                            )}
                        </>
                    }
                    backHref={invoicesIndex.url()}
                    onRefresh={handleRefresh}
                    isRefreshing={isRefreshing}
                    actions={
                        <>
                            <Button
                                asChild
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-muted-foreground"
                            >
                                <Link href={invoicesEdit.url(invoice.id)}>
                                    <Pencil className="h-4 w-4" />
                                </Link>
                            </Button>

                            <Button
                                variant="ghost"
                                size="icon"
                                disabled={!canDelete}
                                title={
                                    canDelete
                                        ? "Delete invoice"
                                        : "Only draft invoices can be deleted"
                                }
                                className="h-8 w-8 text-muted-foreground hover:bg-destructive/10 hover:text-destructive disabled:opacity-40"
                                onClick={() => setDeleteOpen(true)}
                            >
                                <Trash2 className="h-4 w-4" />
                            </Button>
                        </>
                    }
                />

                <StatsCards data={statCards} />

                {/* Tabs */}
                <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                        duration: 0.4,
                        delay: 0.2,
                        ease: easeOut,
                    }}
                    className="rounded-xl border bg-card shadow-sm"
                >
                    <div className="flex items-center gap-1 overflow-x-auto overflow-y-hidden border-b px-3 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
                        {tabs.map((item) => {
                            const Icon = item.icon;
                            const active = tab === item.id;

                            return (
                                <button
                                    key={item.id}
                                    type="button"
                                    onClick={() => setTab(item.id)}
                                    aria-current={active ? "page" : undefined}
                                    className={cn(
                                        "relative flex shrink-0 items-center gap-1.5 px-3 py-3 text-sm font-medium transition-colors",
                                        active
                                            ? "text-foreground"
                                            : "text-muted-foreground hover:text-foreground",
                                    )}
                                >
                                    <Icon className="h-3.5 w-3.5" />
                                    {item.label}

                                    {item.badge !== undefined &&
                                        item.badge > 0 && (
                                            <span className="ml-0.5 rounded-full bg-muted px-1.5 text-[10px] font-semibold text-muted-foreground">
                                                {item.badge}
                                            </span>
                                        )}

                                    {active && (
                                        <motion.div
                                            layoutId="invoice-tab-underline"
                                            className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-primary"
                                            transition={{
                                                type: "spring",
                                                stiffness: 380,
                                                damping: 30,
                                            }}
                                        />
                                    )}
                                </button>
                            );
                        })}
                    </div>

                    <div className="p-4 md:p-5">
                        {/* Overview */}
                        {tab === "overview" && (
                            <div className="divide-y divide-border">
                                <DetailRow
                                    icon={Receipt}
                                    label="Invoice number"
                                >
                                    <CopyChip value={invoice.invoice_number} />
                                </DetailRow>

                                <DetailRow icon={User} label="Tenant">
                                    {invoice.tenant?.name ?? (
                                        <span className="text-muted-foreground">
                                            —
                                        </span>
                                    )}
                                </DetailRow>

                                <DetailRow
                                    icon={CalendarDays}
                                    label="Invoice date"
                                >
                                    {formatDate(invoice.invoice_date)}
                                </DetailRow>

                                <DetailRow icon={Calendar} label="Due date">
                                    {formatDate(invoice.due_date)}
                                </DetailRow>

                                <DetailRow icon={FileText} label="Notes">
                                    {invoice.notes || (
                                        <span className="text-muted-foreground">
                                            No notes provided
                                        </span>
                                    )}
                                </DetailRow>
                            </div>
                        )}

                        {/* Line items */}
                        {tab === "items" && (
                            <div className="space-y-4">
                                <LineItemsTable
                                    items={items}
                                    currency={invoice.currency}
                                />

                                <div className="space-y-2 rounded-lg border bg-muted/30 p-4 text-sm">
                                    <div className="flex items-center justify-between">
                                        <span className="text-muted-foreground">
                                            Subtotal
                                        </span>
                                        <span className="font-medium">
                                            {money(
                                                invoice.subtotal,
                                                invoice.currency,
                                            )}
                                        </span>
                                    </div>

                                    {amount(invoice.discount) > 0 && (
                                        <div className="flex items-center justify-between">
                                            <span className="text-muted-foreground">
                                                Discount
                                            </span>
                                            <span className="font-medium">
                                                -{" "}
                                                {money(
                                                    invoice.discount,
                                                    invoice.currency,
                                                )}
                                            </span>
                                        </div>
                                    )}

                                    {amount(invoice.tax) > 0 && (
                                        <div className="flex items-center justify-between">
                                            <span className="text-muted-foreground">
                                                Tax
                                            </span>
                                            <span className="font-medium">
                                                {money(
                                                    invoice.tax,
                                                    invoice.currency,
                                                )}
                                            </span>
                                        </div>
                                    )}

                                    <Separator />

                                    <div className="flex items-center justify-between text-base">
                                        <span className="font-semibold">
                                            Total
                                        </span>
                                        <span className="font-semibold">
                                            {money(
                                                invoice.total,
                                                invoice.currency,
                                            )}
                                        </span>
                                    </div>

                                    <div className="flex items-center justify-between">
                                        <span className="text-muted-foreground">
                                            Amount paid
                                        </span>
                                        <span className="font-medium text-emerald-600">
                                            {money(
                                                paidAmount,
                                                invoice.currency,
                                            )}
                                        </span>
                                    </div>

                                    <div className="flex items-center justify-between text-base">
                                        <span className="font-semibold">
                                            Amount due
                                        </span>
                                        <span
                                            className={cn(
                                                "font-semibold",
                                                dueAmount > 0
                                                    ? "text-amber-600"
                                                    : "text-emerald-600",
                                            )}
                                        >
                                            {money(dueAmount, invoice.currency)}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Payments */}
                        {tab === "payments" && (
                            <div>
                                {paymentCount === 0 ? (
                                    <div className="flex flex-col items-center gap-3 py-12 text-center">
                                        <div className="rounded-2xl bg-muted p-4">
                                            <CircleDollarSign className="h-6 w-6 text-muted-foreground" />
                                        </div>

                                        <div>
                                            <p className="font-medium text-foreground">
                                                No payments recorded
                                            </p>
                                            <p className="text-sm text-muted-foreground">
                                                Payments will appear here once
                                                received.
                                            </p>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="space-y-2">
                                        {payments.map((payment) => (
                                            <PaymentRow
                                                key={payment.id}
                                                payment={payment}
                                                currency={invoice.currency}
                                            />
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </motion.div>
            </div>

            {/* Delete confirmation */}
            <AlertDialog
                open={deleteOpen}
                onOpenChange={(open) => {
                    if (!deleting) {
                        setDeleteOpen(open);
                    }
                }}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Delete invoice?</AlertDialogTitle>

                        <AlertDialogDescription>
                            This will delete invoice{" "}
                            <strong>{invoice.invoice_number}</strong> and its
                            line items. This action is only available for draft
                            invoices.
                        </AlertDialogDescription>
                    </AlertDialogHeader>

                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={deleting}>
                            Cancel
                        </AlertDialogCancel>

                        <AlertDialogAction
                            onClick={(event) => {
                                event.preventDefault();
                                confirmDelete();
                            }}
                            disabled={deleting || !canDelete}
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                        >
                            {deleting ? (
                                <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    Deleting…
                                </>
                            ) : (
                                "Delete invoice"
                            )}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
}

/* -------------------------------------------------------------------------- */
/*                                   Layout                                   */
/* -------------------------------------------------------------------------- */

InvoiceShow.layout = (props: Props) => ({
    breadcrumbs: [
        {
            title: "Invoices",
            href: invoicesIndex.url(),
        },
        {
            title: props.invoice?.invoice_number ?? "Invoice",
            href: invoicesIndex.url(),
        },
    ],
});
