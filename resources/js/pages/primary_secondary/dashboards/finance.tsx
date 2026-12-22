import { Head, Link } from "@inertiajs/react";
import { Wallet, TrendingUp, AlertTriangle, Clock, Lock } from "lucide-react";
import { StatCard } from "@/components/dashboard/stat-card";
import { Section } from "@/components/dashboard/section";
import { DualBarTrend } from "@/components/dashboard/trend-chart";
import { formatCurrency, formatDate } from "@/components/dashboard/currency";
import { ModuleGate } from "@/components/dashboard/module-gate";

interface Props {
    moduleDisabled: boolean;
    summary: {
        invoiced: number;
        collected: number;
        outstanding: number;
        overdue: number;
        today_collections: number;
        this_month: number;
    } | null;
    byMethod: Array<{ method: string; total: number; count: number }>;
    feeTrend: Array<{ label: string; collected: number; invoiced: number }>;
    recentInvoices: Array<{
        id: number;
        invoice_number: string;
        student: string;
        total: number;
        balance: number;
        status: string;
        due_date: string | null;
    }>;
}

export default function FinanceDashboard(props: Props) {
    const { moduleDisabled, summary, byMethod, feeTrend, recentInvoices } =
        props;

    if (moduleDisabled || !summary) {
        return (
            <>
                <Head title="Finance Dashboard" />
                <div className="flex h-full flex-1 flex-col gap-6 overflow-x-auto rounded-xl p-4">
                    <header>
                        <h1 className="text-2xl font-semibold">Finance</h1>
                    </header>
                    <ModuleGate enabled={false} moduleName="Finance">
                        <div />
                    </ModuleGate>
                </div>
            </>
        );
    }

    const methodLabels: Record<string, string> = {
        cash: "Cash",
        bank_transfer: "Bank Transfer",
        mobile_money: "Mobile Money",
        cheque: "Cheque",
        card: "Card",
        online: "Online",
    };

    return (
        <>
            <Head title="Finance Dashboard" />
            <div className="flex h-full flex-1 flex-col gap-6 overflow-x-auto rounded-xl p-4">
                <header>
                    <h1 className="text-2xl font-semibold">Finance</h1>
                    <p className="text-sm text-muted-foreground">
                        Collections, outstanding balances and cashflow
                    </p>
                </header>

                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                    <StatCard
                        title="Collected (All Time)"
                        value={formatCurrency(summary.collected)}
                        icon={Wallet}
                    />
                    <StatCard
                        title="Outstanding"
                        value={formatCurrency(summary.outstanding)}
                        icon={AlertTriangle}
                    />
                    <StatCard
                        title="Overdue"
                        value={formatCurrency(summary.overdue)}
                        icon={Clock}
                    />
                    <StatCard
                        title="This Month"
                        value={formatCurrency(summary.this_month)}
                        icon={TrendingUp}
                    />
                </div>

                <div className="grid gap-4 lg:grid-cols-3">
                    <Section
                        title="Fee Trend"
                        description="Collected vs invoiced (6 months)"
                        className="lg:col-span-2"
                    >
                        <DualBarTrend data={feeTrend} />
                    </Section>
                    <Section title="Payment Methods">
                        {byMethod.length === 0 ? (
                            <p className="text-sm text-muted-foreground">
                                No payment data.
                            </p>
                        ) : (
                            <ul className="space-y-3">
                                {byMethod.map((m) => (
                                    <li
                                        key={m.method}
                                        className="flex items-center justify-between text-sm"
                                    >
                                        <div>
                                            <p className="font-medium">
                                                {methodLabels[m.method] ??
                                                    m.method}
                                            </p>
                                            <p className="text-xs text-muted-foreground">
                                                {m.count} transaction(s)
                                            </p>
                                        </div>
                                        <span className="font-medium tabular-nums">
                                            {formatCurrency(m.total)}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </Section>
                </div>

                <Section
                    title="Recent Invoices"
                    action={
                        <Link
                            href="/finance/invoices"
                            className="text-xs text-primary hover:underline"
                        >
                            View all
                        </Link>
                    }
                >
                    {recentInvoices.length === 0 ? (
                        <p className="text-sm text-muted-foreground">
                            No invoices yet.
                        </p>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                                <thead className="text-left text-xs uppercase text-muted-foreground">
                                    <tr>
                                        <th className="pb-2">Invoice</th>
                                        <th className="pb-2">Student</th>
                                        <th className="pb-2 text-right">
                                            Total
                                        </th>
                                        <th className="pb-2 text-right">
                                            Balance
                                        </th>
                                        <th className="pb-2">Due</th>
                                        <th className="pb-2">Status</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-border">
                                    {recentInvoices.map((i) => (
                                        <tr key={i.id}>
                                            <td className="py-2 font-medium">
                                                {i.invoice_number}
                                            </td>
                                            <td className="py-2">
                                                {i.student || "—"}
                                            </td>
                                            <td className="py-2 text-right tabular-nums">
                                                {formatCurrency(i.total)}
                                            </td>
                                            <td className="py-2 text-right tabular-nums">
                                                {formatCurrency(i.balance)}
                                            </td>
                                            <td className="py-2 text-xs text-muted-foreground">
                                                {formatDate(i.due_date)}
                                            </td>
                                            <td className="py-2">
                                                <span className="rounded-full bg-muted px-2 py-0.5 text-xs capitalize">
                                                    {i.status}
                                                </span>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </Section>
            </div>
        </>
    );
}

FinanceDashboard.layout = {
    breadcrumbs: [{ title: "Finance", href: "/dashboard" }],
};
