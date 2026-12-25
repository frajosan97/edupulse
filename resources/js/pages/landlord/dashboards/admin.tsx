import { Head, router } from "@inertiajs/react";
import { useMemo, useState } from "react";
import {
    Area,
    AreaChart,
    Bar,
    BarChart,
    CartesianGrid,
    Cell,
    Legend,
    Pie,
    PieChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from "recharts";
import {
    Boxes,
    Building2,
    CreditCard,
    ReceiptText,
    RefreshCw,
    UserCheck,
} from "lucide-react";

import { StatsCards, type StatCardData } from "@/components/stats-card";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import {
    SalutationCard,
    SalutationFooterItem,
} from "@/components/dashboard/salutation-card";
import { EmptyState } from "@/components/ui/empty-state";
import * as MiniCalendarModule from "@/components/widgets/mini-calendar";
import type { CalendarEventItem } from "@/types/dashboard";
import { cn, formatCurrency } from "@/lib/utils";

/* ------------------------------------------------------------------ */
/* Types                                                              */
/* ------------------------------------------------------------------ */

type Stats = {
    tenants: {
        total: number;
        active: number;
        new_this_month: number;
        trend_pct: number;
    };
    modules: { total: number; active: number };
    invoices: {
        billed_this_month: number;
        billed_last_month: number;
        trend_pct: number;
        outstanding: number;
        overdue: number;
    };
    payments: {
        collected_this_month: number;
        collected_last_month: number;
        trend_pct: number;
    };
    users: { total: number; new_this_month: number };
};

type RevenuePoint = { label: string; billed: number; collected: number };
type GrowthPoint = { label: string; tenants: number };
type InvoiceBreakdown = Record<
    "draft" | "issued" | "partially_paid" | "paid" | "cancelled",
    number
>;
type ModuleSlice = { name: string; code: string; tenants: number };
type PaymentMethod = { name: string; value: number };
type UserRole = { role: string; count: number };
type TopTenant = { id: string; name: string; revenue: number };
type Activity = {
    type: "invoice" | "payment" | "tenant";
    title: string;
    description: string;
    amount: number | null;
    at: string | null;
};

type Props = {
    stats?: Stats;
    revenueTrend?: RevenuePoint[];
    tenantGrowth?: GrowthPoint[];
    invoiceBreakdown?: InvoiceBreakdown;
    moduleDistribution?: ModuleSlice[];
    paymentMethods?: PaymentMethod[];
    userRoles?: UserRole[];
    topTenants?: TopTenant[];
    recentActivity?: Activity[];
    events?: CalendarEventItem[];
    todayIso?: string;
};

type ResolvedProps = Required<Omit<Props, "todayIso">> & {
    todayIso?: string;
};

/* ------------------------------------------------------------------ */
/* Formatting                                                         */
/* ------------------------------------------------------------------ */

const numberFmt = new Intl.NumberFormat("en-US");

const relative = (iso: string | null): string => {
    if (!iso) return "—";
    const diff = (Date.now() - new Date(iso).getTime()) / 1000;
    if (diff < 60) return "just now";
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    return `${Math.floor(diff / 86400)}d ago`;
};

const currencyFormatter = (value: unknown, name: unknown): [string, string] => {
    const n = typeof value === "number" ? value : Number(value ?? 0);
    return [formatCurrency(Number.isFinite(n) ? n : 0), String(name ?? "")];
};

/* ------------------------------------------------------------------ */
/* Theme-aware chart tokens                                           */
/* ------------------------------------------------------------------ */

const CHART = {
    primary: "var(--primary)",
    chart1: "var(--chart-1)",
    chart2: "var(--chart-2)",
    chart3: "var(--chart-3)",
    chart4: "var(--chart-4)",
    chart5: "var(--chart-5)",
    muted: "var(--muted-foreground)",
    border: "var(--border)",
    grid: "var(--border)",
} as const;

const tooltipContentStyle: React.CSSProperties = {
    background: "var(--popover)",
    color: "var(--popover-foreground)",
    border: "1px solid var(--border)",
    borderRadius: 8,
    fontSize: 12,
};

const INVOICE_COLORS: Record<keyof InvoiceBreakdown, string> = {
    draft: CHART.muted,
    issued: CHART.chart1,
    partially_paid: CHART.chart3,
    paid: CHART.chart2,
    cancelled: "var(--destructive)",
};

const METHOD_COLORS = [
    CHART.chart1,
    CHART.chart2,
    CHART.chart3,
    CHART.chart4,
    CHART.chart5,
    CHART.muted,
] as const;

/* ------------------------------------------------------------------ */
/* Dynamic component resolver (matches admin.tsx pattern)             */
/* ------------------------------------------------------------------ */

function resolveComponent<T extends React.ComponentType<any>>(
    mod: Record<string, unknown>,
    name: string,
): T {
    const isRenderable = (c: unknown): c is T =>
        typeof c === "function" ||
        (typeof c === "object" && c !== null && "$$typeof" in c);

    if (isRenderable(mod[name])) return mod[name] as T;
    if (isRenderable(mod.default)) return mod.default as T;

    const def = mod.default;
    if (def && typeof def === "object" && isRenderable((def as any)[name])) {
        return (def as any)[name] as T;
    }

    const lower = name.toLowerCase();
    for (const key of Object.keys(mod)) {
        if (key.toLowerCase() === lower && isRenderable(mod[key])) {
            return mod[key] as T;
        }
    }

    throw new Error(
        `[LandlordAdminDashboard] Could not resolve component "${name}" from module. ` +
            `Available exports: ${Object.keys(mod).join(", ") || "(none)"}. ` +
            `Fix the export/import shape in that module.`,
    );
}

const MiniCalendar = resolveComponent<
    React.ComponentType<{ events: CalendarEventItem[]; todayIso?: string }>
>(MiniCalendarModule, "MiniCalendar");

/* ------------------------------------------------------------------ */
/* Section wrapper                                                    */
/* ------------------------------------------------------------------ */

type SectionCardProps = {
    title: string;
    description?: string;
    action?: React.ReactNode;
    children: React.ReactNode;
    className?: string;
};

function SectionCard({
    title,
    description,
    action,
    children,
    className,
}: SectionCardProps) {
    return (
        <section
            className={cn(
                "border border-border rounded-xl bg-card flex flex-col",
                className,
            )}
        >
            <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-border">
                <div>
                    <h2 className="text-sm font-semibold text-foreground">
                        {title}
                    </h2>
                    {description && (
                        <p className="mt-0.5 text-xs text-muted-foreground">
                            {description}
                        </p>
                    )}
                </div>
                {action}
            </div>
            <div className="flex-1 p-6">{children}</div>
        </section>
    );
}

/* ------------------------------------------------------------------ */
/* Chart components                                                   */
/* ------------------------------------------------------------------ */

function RevenueTrendChart({ data }: { data: RevenuePoint[] }) {
    return (
        <ResponsiveContainer width="100%" height={280}>
            <AreaChart
                data={data}
                margin={{ top: 10, right: 10, left: -10, bottom: 0 }}
            >
                <defs>
                    <linearGradient id="billedFill" x1="0" y1="0" x2="0" y2="1">
                        <stop
                            offset="5%"
                            stopColor={CHART.chart1}
                            stopOpacity={0.35}
                        />
                        <stop
                            offset="95%"
                            stopColor={CHART.chart1}
                            stopOpacity={0}
                        />
                    </linearGradient>
                    <linearGradient
                        id="collectedFill"
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="1"
                    >
                        <stop
                            offset="5%"
                            stopColor={CHART.chart2}
                            stopOpacity={0.3}
                        />
                        <stop
                            offset="95%"
                            stopColor={CHART.chart2}
                            stopOpacity={0}
                        />
                    </linearGradient>
                </defs>
                <CartesianGrid
                    strokeDasharray="3 3"
                    stroke={CHART.grid}
                    vertical={false}
                />
                <XAxis
                    dataKey="label"
                    tickLine={false}
                    axisLine={false}
                    fontSize={12}
                    stroke={CHART.muted}
                />
                <YAxis
                    tickLine={false}
                    axisLine={false}
                    fontSize={12}
                    stroke={CHART.muted}
                    tickFormatter={(v: number) =>
                        v >= 1000 ? `${(v / 1000).toFixed(0)}k` : String(v)
                    }
                />
                <Tooltip
                    formatter={currencyFormatter}
                    contentStyle={tooltipContentStyle}
                />
                <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
                <Area
                    type="monotone"
                    dataKey="billed"
                    name="Billed"
                    stroke={CHART.chart1}
                    fill="url(#billedFill)"
                    strokeWidth={2}
                />
                <Area
                    type="monotone"
                    dataKey="collected"
                    name="Collected"
                    stroke={CHART.chart2}
                    fill="url(#collectedFill)"
                    strokeWidth={2}
                />
            </AreaChart>
        </ResponsiveContainer>
    );
}

function TenantGrowthChart({ data }: { data: GrowthPoint[] }) {
    return (
        <ResponsiveContainer width="100%" height={280}>
            <BarChart
                data={data}
                margin={{ top: 10, right: 10, left: -10, bottom: 0 }}
            >
                <CartesianGrid
                    strokeDasharray="3 3"
                    stroke={CHART.grid}
                    vertical={false}
                />
                <XAxis
                    dataKey="label"
                    tickLine={false}
                    axisLine={false}
                    fontSize={12}
                    stroke={CHART.muted}
                />
                <YAxis
                    tickLine={false}
                    axisLine={false}
                    fontSize={12}
                    stroke={CHART.muted}
                    allowDecimals={false}
                />
                <Tooltip contentStyle={tooltipContentStyle} />
                <Bar
                    dataKey="tenants"
                    name="Tenants"
                    fill={CHART.primary}
                    radius={[6, 6, 0, 0]}
                />
            </BarChart>
        </ResponsiveContainer>
    );
}

function ModuleDistributionChart({ data }: { data: ModuleSlice[] }) {
    return (
        <ResponsiveContainer width="100%" height={260}>
            <BarChart
                data={data}
                layout="vertical"
                margin={{ top: 0, right: 16, left: 0, bottom: 0 }}
            >
                <CartesianGrid
                    strokeDasharray="3 3"
                    stroke={CHART.grid}
                    horizontal={false}
                />
                <XAxis
                    type="number"
                    tickLine={false}
                    axisLine={false}
                    fontSize={12}
                    stroke={CHART.muted}
                    allowDecimals={false}
                />
                <YAxis
                    type="category"
                    dataKey="name"
                    tickLine={false}
                    axisLine={false}
                    fontSize={12}
                    stroke={CHART.muted}
                    width={110}
                />
                <Tooltip contentStyle={tooltipContentStyle} />
                <Bar
                    dataKey="tenants"
                    fill={CHART.chart4}
                    radius={[0, 6, 6, 0]}
                />
            </BarChart>
        </ResponsiveContainer>
    );
}

function InvoiceBreakdownChart({
    data,
    total,
}: {
    data: { name: string; key: keyof InvoiceBreakdown; value: number }[];
    total: number;
}) {
    if (total === 0) {
        return <EmptyState title="No invoices yet" />;
    }

    return (
        <div className="flex flex-col items-center gap-2">
            <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                    <Pie
                        data={data}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={50}
                        outerRadius={80}
                        paddingAngle={2}
                    >
                        {data.map((entry) => (
                            <Cell
                                key={entry.key}
                                fill={INVOICE_COLORS[entry.key]}
                            />
                        ))}
                    </Pie>
                    <Tooltip contentStyle={tooltipContentStyle} />
                </PieChart>
            </ResponsiveContainer>
            <div className="flex flex-wrap justify-center gap-2 text-xs">
                {data.map((entry) => (
                    <span
                        key={entry.key}
                        className="inline-flex items-center gap-1.5"
                    >
                        <span
                            className="h-2 w-2 rounded-full"
                            style={{ background: INVOICE_COLORS[entry.key] }}
                        />
                        <span className="capitalize text-muted-foreground">
                            {entry.name}
                        </span>
                        <span className="font-medium text-foreground">
                            {entry.value}
                        </span>
                    </span>
                ))}
            </div>
        </div>
    );
}

function PaymentMethodChart({ data }: { data: PaymentMethod[] }) {
    if (data.length === 0) {
        return <EmptyState title="No payments yet" />;
    }

    return (
        <div className="flex flex-col items-center gap-2">
            <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                    <Pie
                        data={data}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={50}
                        outerRadius={80}
                        paddingAngle={2}
                    >
                        {data.map((entry, i) => (
                            <Cell
                                key={entry.name}
                                fill={METHOD_COLORS[i % METHOD_COLORS.length]}
                            />
                        ))}
                    </Pie>
                    <Tooltip
                        formatter={currencyFormatter}
                        contentStyle={tooltipContentStyle}
                    />
                </PieChart>
            </ResponsiveContainer>
            <div className="flex flex-wrap justify-center gap-2 text-xs">
                {data.map((entry, i) => (
                    <span
                        key={entry.name}
                        className="inline-flex items-center gap-1.5"
                    >
                        <span
                            className="h-2 w-2 rounded-full"
                            style={{
                                background:
                                    METHOD_COLORS[i % METHOD_COLORS.length],
                            }}
                        />
                        <span className="capitalize text-muted-foreground">
                            {entry.name}
                        </span>
                        <span className="font-medium text-foreground">
                            {formatCurrency(entry.value)}
                        </span>
                    </span>
                ))}
            </div>
        </div>
    );
}

/* ------------------------------------------------------------------ */
/* Dashboard content                                                  */
/* ------------------------------------------------------------------ */

function DashboardContent(props: ResolvedProps) {
    const { stats } = props;
    const [isRefreshing, setIsRefreshing] = useState(false);

    const handleRefresh = () => {
        if (isRefreshing) return;
        router.reload({
            onStart: () => setIsRefreshing(true),
            onFinish: () => setIsRefreshing(false),
        });
    };

    const cards = useMemo<StatCardData[]>(
        () => [
            {
                id: "tenants",
                title: "Tenants",
                value: numberFmt.format(stats.tenants.total),
                icon: Building2,
                description: `${stats.tenants.active} active · ${stats.tenants.new_this_month} new this month`,
                accent: true,
                tone: stats.tenants.trend_pct < 0 ? "danger" : undefined,
            },
            {
                id: "modules",
                title: "Modules",
                value: numberFmt.format(stats.modules.total),
                icon: Boxes,
                description: `${stats.modules.active} active`,
            },
            {
                id: "invoices",
                title: "Billed this month",
                value: formatCurrency(stats.invoices.billed_this_month),
                icon: ReceiptText,
                accent: true,
                description: `${stats.invoices.trend_pct >= 0 ? "+" : ""}${stats.invoices.trend_pct.toFixed(1)}% vs last month · ${stats.invoices.overdue} overdue`,
                tone: stats.invoices.overdue > 0 ? "danger" : "success",
            },
            {
                id: "payments",
                title: "Collected this month",
                value: formatCurrency(stats.payments.collected_this_month),
                icon: CreditCard,
                description: `vs ${formatCurrency(stats.payments.collected_last_month)} last month · ${stats.payments.trend_pct >= 0 ? "+" : ""}${stats.payments.trend_pct.toFixed(1)}%`,
                tone: stats.payments.trend_pct < 0 ? "danger" : "success",
            },
            {
                id: "users",
                title: "Users",
                value: numberFmt.format(stats.users.total),
                icon: UserCheck,
                description: `${stats.users.new_this_month} new this month`,
            },
        ],
        [stats],
    );

    const invoicePie = useMemo(() => {
        const entries = Object.entries(props.invoiceBreakdown) as [
            keyof InvoiceBreakdown,
            number,
        ][];
        return entries
            .filter(([, v]) => v > 0)
            .map(([k, v]) => ({
                name: k.replace("_", " "),
                key: k,
                value: v,
            }));
    }, [props.invoiceBreakdown]);

    const totalInvoices = useMemo(
        () => invoicePie.reduce((sum, item) => sum + item.value, 0),
        [invoicePie],
    );

    const totalCollected = useMemo(
        () => props.paymentMethods.reduce((sum, item) => sum + item.value, 0),
        [props.paymentMethods],
    );

    /* ---- Salutation ------------------------------------------------ */

    const salutationSummary = (
        <>
            {numberFmt.format(stats.tenants.total)} tenants (
            {stats.tenants.active} active) ·{" "}
            {formatCurrency(stats.payments.collected_this_month)} collected this
            month across {totalInvoices} invoices
            {stats.invoices.overdue > 0
                ? ` with ${stats.invoices.overdue} overdue`
                : ""}
            .
        </>
    );

    const salutationFooter = (
        <>
            <SalutationFooterItem>
                {numberFmt.format(stats.tenants.total)} tenants
            </SalutationFooterItem>
            <SalutationFooterItem separator>
                {formatCurrency(stats.payments.collected_this_month)} collected
            </SalutationFooterItem>
            <SalutationFooterItem separator>
                {stats.invoices.overdue} overdue
            </SalutationFooterItem>
        </>
    );

    /* ---- Shell / user ---------------------------------------------- */

    const shellInstitution = {
        name: "Landlord Console",
        type: "landlord",
        logo_url: null,
        banner_url: null,
    };

    const shellUser = {
        name: "Landlord",
        email: "",
        avatar_url: null,
        role_label: "Landlord",
    };

    return (
        <>
            <Head title="Landlord Dashboard" />

            <DashboardShell
                institution={shellInstitution}
                user={shellUser}
                institution_folder=""
                role="landlord"
                title="Landlord dashboard"
                subtitle="Portfolio overview"
                actions={
                    <button
                        type="button"
                        onClick={handleRefresh}
                        disabled={isRefreshing}
                        className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-medium text-card-foreground hover:border-primary hover:text-primary transition-colors disabled:opacity-60"
                    >
                        <RefreshCw
                            className={cn(
                                "w-3.5 h-3.5",
                                isRefreshing && "animate-spin",
                            )}
                        />
                        Refresh
                    </button>
                }
            >
                {/* Salutation + Refresh action (left) | MiniCalendar (right) */}
                <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                    <div className="lg:col-span-8 flex flex-col gap-4">
                        <SalutationCard
                            userName={shellUser.name}
                            institutionName={shellInstitution.name}
                            meta={[
                                "Portfolio",
                                `${stats.tenants.total} tenants`,
                            ]}
                            summary={salutationSummary}
                            footer={salutationFooter}
                        />
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                            <button
                                type="button"
                                onClick={handleRefresh}
                                disabled={isRefreshing}
                                className="flex items-center justify-center gap-2 rounded-xl border border-border bg-card px-3.5 py-3 text-xs font-medium text-card-foreground hover:border-primary hover:text-primary transition-colors whitespace-nowrap disabled:opacity-60"
                            >
                                <RefreshCw
                                    className={cn(
                                        "w-3.5 h-3.5 shrink-0",
                                        isRefreshing && "animate-spin",
                                    )}
                                />
                                Refresh data
                            </button>
                        </div>
                    </div>

                    <div className="lg:col-span-4">
                        <MiniCalendar
                            events={props.events}
                            todayIso={props.todayIso}
                        />
                    </div>
                </section>

                <StatsCards data={cards} cols={5} staggerDelay={0.06} />

                <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
                    <SectionCard
                        title="Revenue Trend"
                        description="Billed vs. collected"
                        className="xl:col-span-2"
                    >
                        <RevenueTrendChart data={props.revenueTrend} />
                    </SectionCard>

                    <SectionCard title="New Tenants" description="Per period">
                        <TenantGrowthChart data={props.tenantGrowth} />
                    </SectionCard>
                </div>

                <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
                    <SectionCard
                        title="Module Adoption"
                        description="Active tenants per module"
                    >
                        {props.moduleDistribution.length === 0 ? (
                            <EmptyState title="No data" />
                        ) : (
                            <ModuleDistributionChart
                                data={props.moduleDistribution}
                            />
                        )}
                    </SectionCard>

                    <SectionCard
                        title="Invoices This Period"
                        description={`${numberFmt.format(totalInvoices)} total`}
                    >
                        <InvoiceBreakdownChart
                            data={invoicePie}
                            total={totalInvoices}
                        />
                    </SectionCard>

                    <SectionCard
                        title="Payment Methods"
                        description={`${formatCurrency(totalCollected)} collected`}
                    >
                        <PaymentMethodChart data={props.paymentMethods} />
                    </SectionCard>
                </div>

                <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
                    <SectionCard
                        title="Top Tenants"
                        description="By revenue"
                        className="xl:col-span-2"
                    >
                        {props.topTenants.length === 0 ? (
                            <EmptyState title="No revenue yet" />
                        ) : (
                            <ul className="divide-y divide-border">
                                {props.topTenants.map((t, i) => (
                                    <li
                                        key={t.id}
                                        className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0"
                                    >
                                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-medium text-foreground">
                                            {i + 1}
                                        </span>
                                        <div className="min-w-0 flex-1">
                                            <p className="truncate text-sm font-medium text-foreground">
                                                {t.name}
                                            </p>
                                        </div>
                                        <span className="shrink-0 text-sm font-medium text-foreground">
                                            {formatCurrency(t.revenue)}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </SectionCard>

                    <SectionCard
                        title="Users by Role"
                        description={`${numberFmt.format(stats.users.total)} total users`}
                    >
                        {props.userRoles.length === 0 ? (
                            <EmptyState title="No users yet" />
                        ) : (
                            <ul className="divide-y divide-border">
                                {props.userRoles.map((r) => (
                                    <li
                                        key={r.role}
                                        className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                                    >
                                        <span className="text-sm font-medium capitalize text-foreground">
                                            {r.role}
                                        </span>
                                        <span className="text-sm text-muted-foreground">
                                            {numberFmt.format(r.count)}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </SectionCard>
                </div>

                <SectionCard
                    title="Recent Activity"
                    description="Latest invoices, payments, and new tenants"
                >
                    {props.recentActivity.length === 0 ? (
                        <EmptyState title="Nothing yet" />
                    ) : (
                        <ul className="divide-y divide-border">
                            {props.recentActivity.map((a, i) => {
                                const tone =
                                    a.type === "invoice"
                                        ? "bg-primary/10 text-primary"
                                        : a.type === "payment"
                                          ? "bg-secondary/10 text-secondary"
                                          : "bg-accent/10 text-accent-foreground";

                                const Icon =
                                    a.type === "invoice"
                                        ? ReceiptText
                                        : a.type === "payment"
                                          ? CreditCard
                                          : Building2;

                                return (
                                    <li
                                        key={`${a.type}-${i}`}
                                        className="flex items-center gap-3 py-3 first:pt-0 last:pb-0"
                                    >
                                        <div
                                            className={cn(
                                                "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg",
                                                tone,
                                            )}
                                        >
                                            <Icon className="h-4 w-4" />
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <p className="truncate text-sm font-medium text-foreground">
                                                {a.title}
                                            </p>
                                            <p className="truncate text-xs text-muted-foreground">
                                                {a.description}
                                            </p>
                                        </div>
                                        <div className="shrink-0 text-right">
                                            {a.amount !== null && (
                                                <p className="text-sm font-medium text-foreground">
                                                    {formatCurrency(a.amount)}
                                                </p>
                                            )}
                                            <p className="text-xs text-muted-foreground">
                                                {relative(a.at)}
                                            </p>
                                        </div>
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                </SectionCard>
            </DashboardShell>
        </>
    );
}

/* ------------------------------------------------------------------ */
/* Page (guard + layout)                                              */
/* ------------------------------------------------------------------ */

const EMPTY_INVOICE_BREAKDOWN: InvoiceBreakdown = {
    draft: 0,
    issued: 0,
    partially_paid: 0,
    paid: 0,
    cancelled: 0,
};

const EMPTY_STATS: Stats = {
    tenants: { total: 0, active: 0, new_this_month: 0, trend_pct: 0 },
    modules: { total: 0, active: 0 },
    invoices: {
        billed_this_month: 0,
        billed_last_month: 0,
        trend_pct: 0,
        outstanding: 0,
        overdue: 0,
    },
    payments: {
        collected_this_month: 0,
        collected_last_month: 0,
        trend_pct: 0,
    },
    users: { total: 0, new_this_month: 0 },
};

export default function LandlordAdminDashboard(props: Props) {
    const resolved: ResolvedProps = {
        stats: props.stats ?? EMPTY_STATS,
        revenueTrend: props.revenueTrend ?? [],
        tenantGrowth: props.tenantGrowth ?? [],
        invoiceBreakdown: props.invoiceBreakdown ?? EMPTY_INVOICE_BREAKDOWN,
        moduleDistribution: props.moduleDistribution ?? [],
        paymentMethods: props.paymentMethods ?? [],
        userRoles: props.userRoles ?? [],
        topTenants: props.topTenants ?? [],
        recentActivity: props.recentActivity ?? [],
        events: props.events ?? [],
        todayIso: props.todayIso,
    };

    return <DashboardContent {...resolved} />;
}

LandlordAdminDashboard.layout = {
    breadcrumbs: [{ title: "Dashboard", href: "/" }],
};
