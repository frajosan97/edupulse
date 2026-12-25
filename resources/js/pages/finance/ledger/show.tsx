// resources/js/Pages/tenant/finance/ledger/show.tsx
import { Head, Link } from "@inertiajs/react";
import { useMemo } from "react";
import { ArrowLeft, BookOpen, Landmark } from "lucide-react";

import { DataTable } from "@/components/data-table";
import type { DataTableColumn } from "@/types/data-table";
import { PageHeader } from "@/components/page-header";
import { StatsCards } from "@/components/stats-card";
import { Button } from "@/components/ui/button";

import { index as ledgerIndex } from "@/routes/ledger";

interface Entry {
    id: number;
    journal_entry_id: number;
    entry_number: string | null;
    entry_date: string | null;
    description: string | null;
    debit: number;
    credit: number;
    balance: number;
    posted_by: string | null;
}

interface Props {
    result: {
        account: { id: number; code: string; name: string; type: string };
        opening_balance: number;
        closing_balance: number;
        entries: Entry[];
    };
    filters: { from?: string; to?: string };
    can: { export: boolean };
}

function formatMoney(value: number): string {
    return value.toLocaleString(undefined, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });
}

export default function LedgerShow({ result }: Props) {
    const { account, opening_balance, closing_balance, entries } = result;

    const stats = useMemo(
        () => [
            {
                id: "opening",
                title: "Opening balance",
                icon: Landmark,
                value: `KES ${formatMoney(Math.abs(opening_balance))}`,
                hint:
                    opening_balance < 0
                        ? "Credit"
                        : opening_balance > 0
                          ? "Debit"
                          : undefined,
            },
            {
                id: "debit",
                title: "Total debits",
                icon: BookOpen,
                value: `KES ${formatMoney(entries.reduce((s, e) => s + e.debit, 0))}`,
            },
            {
                id: "credit",
                title: "Total credits",
                icon: BookOpen,
                value: `KES ${formatMoney(entries.reduce((s, e) => s + e.credit, 0))}`,
            },
            {
                id: "closing",
                title: "Closing balance",
                icon: Landmark,
                value: `KES ${formatMoney(Math.abs(closing_balance))}`,
                hint:
                    closing_balance < 0
                        ? "Credit"
                        : closing_balance > 0
                          ? "Debit"
                          : undefined,
                accent: true,
            },
        ],
        [opening_balance, closing_balance, entries],
    );

    const columns: DataTableColumn<Entry>[] = useMemo(
        () => [
            {
                key: "entry_date",
                label: "Date",
                cell: (e) => (
                    <span className="text-xs text-muted-foreground tabular-nums">
                        {e.entry_date ?? "—"}
                    </span>
                ),
            },
            {
                key: "entry_number",
                label: "Entry",
                cell: (e) => (
                    <Link
                        href={`/journal-entries/${e.journal_entry_id}`}
                        className="font-mono text-xs font-medium text-primary hover:underline"
                    >
                        {e.entry_number ?? `#${e.journal_entry_id}`}
                    </Link>
                ),
            },
            {
                key: "description",
                label: "Description",
                cell: (e) => (
                    <span className="text-sm">{e.description ?? "—"}</span>
                ),
            },
            {
                key: "debit",
                label: "Debit",
                align: "right",
                headerClassName: "text-right",
                className: "text-right",
                cell: (e) => (
                    <span className="tabular-nums text-sm">
                        {e.debit > 0 ? formatMoney(e.debit) : "—"}
                    </span>
                ),
            },
            {
                key: "credit",
                label: "Credit",
                align: "right",
                headerClassName: "text-right",
                className: "text-right",
                cell: (e) => (
                    <span className="tabular-nums text-sm">
                        {e.credit > 0 ? formatMoney(e.credit) : "—"}
                    </span>
                ),
            },
            {
                key: "balance",
                label: "Balance",
                align: "right",
                headerClassName: "text-right",
                className: "text-right",
                cell: (e) => (
                    <span className="tabular-nums text-sm font-semibold">
                        {formatMoney(Math.abs(e.balance))}
                        {e.balance < 0 ? " Cr" : e.balance > 0 ? " Dr" : ""}
                    </span>
                ),
            },
        ],
        [],
    );

    const paginator = useMemo(
        () => ({
            data: entries,
            current_page: 1,
            last_page: 1,
            per_page: entries.length || 1,
            total: entries.length,
            from: entries.length ? 1 : null,
            to: entries.length || null,
            links: [],
        }),
        [entries],
    );

    return (
        <>
            <Head title={`Ledger — ${account.name}`} />
            <div className="mx-auto w-full max-w-6xl space-y-5 p-4 md:p-6">
                <PageHeader
                    title={account.name}
                    icon={
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                            <BookOpen className="h-5 w-5" />
                        </div>
                    }
                    meta={
                        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                            <span className="font-mono font-medium text-foreground">
                                {account.code}
                            </span>
                            <span>·</span>
                            <span className="capitalize">{account.type}</span>
                        </div>
                    }
                    actions={
                        <Button variant="outline" size="sm" asChild>
                            <Link href={ledgerIndex().url}>
                                <ArrowLeft className="mr-1.5 h-3.5 w-3.5" />
                                Back
                            </Link>
                        </Button>
                    }
                />

                <StatsCards data={stats} cols={4} />

                <div className="overflow-hidden rounded-xl border bg-card">
                    <DataTable<Entry, Record<string, unknown>>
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
                        rowKey={(e) => e.id}
                        showSearch={false}
                        showFilters={false}
                        showDensityToggle={false}
                        emptyIcon={BookOpen}
                        emptyTitle="No entries in range"
                        emptyDescription="No posted journal lines for this account in the selected period."
                    />
                </div>
            </div>
        </>
    );
}

LedgerShow.layout = {
    breadcrumbs: [
        { title: "General Ledger", href: "/ledger" },
        { title: "Account", href: "#" },
    ],
};
