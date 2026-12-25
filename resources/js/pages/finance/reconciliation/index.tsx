// resources/js/Pages/tenant/finance/reconciliation/index.tsx
import { Head } from "@inertiajs/react";
import { useMemo } from "react";
import { AlertTriangle, CheckCircle2, RefreshCcw } from "lucide-react";

import { DataTable } from "@/components/data-table";
import type { DataTableColumn } from "@/types/data-table";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface AccountRow {
    id: number;
    name: string;
    account_type: string;
    currency: string;
    payments_total: number;
    ledger_balance: number;
    difference: number;
    reconciled: boolean;
}

interface Props {
    accounts: AccountRow[];
}

function formatMoney(value: number): string {
    return value.toLocaleString(undefined, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });
}

export default function ReconciliationIndex({ accounts }: Props) {
    const columns: DataTableColumn<AccountRow>[] = useMemo(
        () => [
            {
                key: "name",
                label: "Financial Account",
                cell: (a) => (
                    <div>
                        <div className="font-medium">{a.name}</div>
                        <div className="text-xs capitalize text-muted-foreground">
                            {a.account_type}
                        </div>
                    </div>
                ),
            },
            {
                key: "payments_total",
                label: "Payments recorded",
                align: "right",
                headerClassName: "text-right",
                className: "text-right",
                cell: (a) => (
                    <span className="tabular-nums text-sm">
                        KES {formatMoney(a.payments_total)}
                    </span>
                ),
            },
            {
                key: "ledger_balance",
                label: "Ledger balance",
                align: "right",
                headerClassName: "text-right",
                className: "text-right",
                cell: (a) => (
                    <span className="tabular-nums text-sm">
                        KES {formatMoney(a.ledger_balance)}
                    </span>
                ),
            },
            {
                key: "difference",
                label: "Difference",
                align: "right",
                headerClassName: "text-right",
                className: "text-right",
                cell: (a) => (
                    <span
                        className={cn(
                            "tabular-nums text-sm font-semibold",
                            a.reconciled
                                ? "text-muted-foreground"
                                : "text-destructive",
                        )}
                    >
                        KES {formatMoney(a.difference)}
                    </span>
                ),
            },
            {
                key: "status",
                label: "Status",
                cell: (a) => (
                    <Badge
                        variant="outline"
                        className={cn(
                            "gap-1.5 font-medium",
                            a.reconciled
                                ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                                : "border-destructive/20 bg-destructive/10 text-destructive",
                        )}
                    >
                        {a.reconciled ? (
                            <CheckCircle2 className="h-3 w-3" />
                        ) : (
                            <AlertTriangle className="h-3 w-3" />
                        )}
                        {a.reconciled ? "Reconciled" : "Variance"}
                    </Badge>
                ),
            },
        ],
        [],
    );

    const paginator = useMemo(
        () => ({
            data: accounts,
            current_page: 1,
            last_page: 1,
            per_page: accounts.length || 1,
            total: accounts.length,
            from: accounts.length ? 1 : null,
            to: accounts.length || null,
            links: [],
        }),
        [accounts],
    );

    return (
        <>
            <Head title="Reconciliation" />
            <div className="mx-auto w-full max-w-7xl space-y-5 p-4 md:p-6">
                <PageHeader
                    title="Reconciliation"
                    icon={
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground ring-1 ring-primary/20">
                            <RefreshCcw className="h-6 w-6" />
                        </div>
                    }
                    meta={
                        <p className="text-sm text-muted-foreground">
                            Compare recorded payments against the posted ledger
                            balance per financial account.
                        </p>
                    }
                />

                <div className="overflow-hidden rounded-xl border bg-card">
                    <DataTable<AccountRow, Record<string, unknown>>
                        paginator={paginator}
                        filters={{
                            search: "",
                            sort: "",
                            dir: "asc",
                            per_page: 50,
                        }}
                        columns={columns}
                        routeAction={{
                            url: () =>
                                typeof window !== "undefined"
                                    ? window.location.pathname
                                    : "",
                        }}
                        rowKey={(a) => a.id}
                        showSearch={false}
                        showFilters={false}
                        showDensityToggle={false}
                        emptyIcon={RefreshCcw}
                        emptyTitle="No accounts to reconcile"
                        emptyDescription="Add financial accounts to start reconciliation."
                    />
                </div>
            </div>
        </>
    );
}

ReconciliationIndex.layout = {
    breadcrumbs: [{ title: "Reconciliation", href: "/reconciliation" }],
};
