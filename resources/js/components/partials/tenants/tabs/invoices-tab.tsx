import { motion } from "framer-motion";
import { FileText } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { formatMoney } from "@/lib/utils";
import type { Invoice, InvoiceStatus } from "@/types";

interface Props {
    invoices: Invoice[];
}

const easeOut = [0.16, 1, 0.3, 1] as const;

const invoiceStatusConfig: Record<
    InvoiceStatus,
    {
        label: string;
        variant: "default" | "destructive" | "outline" | "secondary";
    }
> = {
    draft: {
        label: "Draft",
        variant: "secondary",
    },
    issued: {
        label: "Issued",
        variant: "outline",
    },
    partially_paid: {
        label: "Partially Paid",
        variant: "outline",
    },
    overdue: {
        label: "Overdue",
        variant: "destructive",
    },
    paid: {
        label: "Paid",
        variant: "default",
    },
    cancelled: {
        label: "Cancelled",
        variant: "destructive",
    },
};

export function InvoicesTab({ invoices = [] }: Props) {
    if (invoices.length === 0) {
        return (
            <div className="rounded-lg border border-dashed bg-background/50 p-10 text-center">
                <FileText className="mx-auto mb-3 h-7 w-7 text-muted-foreground" />

                <p className="text-sm font-medium">No invoices yet</p>

                <p className="mt-1 text-xs text-muted-foreground">
                    Invoices will appear here once generated.
                </p>
            </div>
        );
    }

    return (
        <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: easeOut }}
        >
            <ul className="overflow-hidden rounded-lg border bg-card">
                {invoices.map((invoice, index) => {
                    const balance = Number(invoice.amount_due ?? 0);
                    const total = Number(invoice.total ?? 0);
                    const status = invoiceStatusConfig[invoice.status];

                    return (
                        <li
                            key={invoice.id}
                            className={`flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-start sm:justify-between ${
                                index > 0 ? "border-t" : ""
                            }`}
                        >
                            <div className="flex min-w-0 items-start gap-3">
                                <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                    <FileText className="h-4 w-4" />
                                </div>

                                <div className="min-w-0">
                                    <p className="truncate text-sm font-semibold text-foreground">
                                        {invoice.invoice_number}
                                    </p>

                                    <p className="mt-0.5 text-xs text-muted-foreground">
                                        Issued:{" "}
                                        {invoice.formatted_invoice_date ?? "—"}
                                    </p>

                                    <p className="text-xs text-muted-foreground">
                                        Due: {invoice.formatted_due_date ?? "—"}
                                    </p>

                                    {balance > 0 &&
                                        invoice.status !== "cancelled" && (
                                            <p className="mt-1 text-xs text-muted-foreground">
                                                Outstanding:{" "}
                                                {formatMoney(balance)}
                                            </p>
                                        )}
                                </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-3 sm:flex-col sm:items-end sm:gap-1.5">
                                <span className="font-semibold text-foreground">
                                    {formatMoney(total)}
                                </span>

                                <Badge
                                    variant={status.variant}
                                    className="rounded-full capitalize"
                                >
                                    {status.label}
                                </Badge>
                            </div>
                        </li>
                    );
                })}
            </ul>
        </motion.div>
    );
}
