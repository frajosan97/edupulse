// resources/js/Pages/tenant/finance/reports/index.tsx
import { Head, Link, router, usePage } from "@inertiajs/react";
import { useEffect, useMemo, useRef, useState } from "react";
import {
    ArrowUpRight,
    BarChart3,
    CircleDollarSign,
    FileText,
    Landmark,
    LayoutGrid,
    PieChart,
    PiggyBank,
    ReceiptText,
    RotateCcw,
    Scale,
    TrendingDown,
    TrendingUp,
    Undo2,
    Wallet,
} from "lucide-react";
import { toast } from "sonner";

import { PageHeader } from "@/components/page-header";
import { StatsCards } from "@/components/stats-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

import { index as reportsIndex } from "@/routes/finance-reports";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

interface Summary {
    period: { from: string; to: string };
    invoiced: number | string;
    collected: number | string;
    refunded: number | string;
    expenses: number | string;
    outstanding: number | string;
    credits: number | string;
    net_collected: number | string;
}

interface FlashToast {
    type?: "success" | "error" | "warning" | "info";
    message?: string;
}

interface FlashPayload {
    toast?: FlashToast | null;
    success?: string | null;
    error?: string | null;
    warning?: string | null;
    info?: string | null;
}

interface Props {
    summary: Summary;
    filters: { from?: string; to?: string };
    can: { export: boolean };
}

type ReportTab = "overview" | "breakdown" | "drilldown";

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function toNumber(value: number | string | null | undefined): number {
    if (value === null || value === undefined) return 0;
    const n = typeof value === "string" ? Number(value) : value;
    return Number.isFinite(n) ? n : 0;
}

function formatMoney(value: number | string | null | undefined): string {
    return toNumber(value).toLocaleString(undefined, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });
}

function formatPercent(value: number): string {
    return `${value.toLocaleString(undefined, {
        minimumFractionDigits: 1,
        maximumFractionDigits: 1,
    })}%`;
}

function formatDateLabel(value: string | null | undefined): string {
    if (!value) return "—";
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return value;
    return d.toLocaleDateString(undefined, {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });
}

function toIsoDate(date: Date): string {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
}

function getPresetRange(preset: "month" | "quarter" | "year"): {
    from: string;
    to: string;
} {
    const now = new Date();
    const y = now.getFullYear();
    const m = now.getMonth();

    if (preset === "month") {
        return {
            from: toIsoDate(new Date(y, m, 1)),
            to: toIsoDate(new Date(y, m + 1, 0)),
        };
    }
    if (preset === "quarter") {
        const qStart = Math.floor(m / 3) * 3;
        return {
            from: toIsoDate(new Date(y, qStart, 1)),
            to: toIsoDate(new Date(y, qStart + 3, 0)),
        };
    }
    return {
        from: toIsoDate(new Date(y, 0, 1)),
        to: toIsoDate(new Date(y, 11, 31)),
    };
}

function resolveFlashToast(
    pageFlash?: FlashPayload | null,
    propsFlash?: FlashPayload | null,
): FlashToast | null {
    const sources = [pageFlash, propsFlash];
    for (const src of sources) {
        if (!src) continue;
        if (src.toast?.message) return src.toast;
        if (src.success) return { type: "success", message: src.success };
        if (src.error) return { type: "error", message: src.error };
        if (src.warning) return { type: "warning", message: src.warning };
        if (src.info) return { type: "info", message: src.info };
    }
    return null;
}

/* -------------------------------------------------------------------------- */
/* Theme-token SVG Billing Donut                                              */
/* -------------------------------------------------------------------------- */

function BillingDistributionDonut({
    invoiced,
    collected,
    outstanding,
    refunded,
}: {
    invoiced: number;
    collected: number;
    outstanding: number;
    refunded: number;
}) {
    const [hovered, setHovered] = useState<
        "net_collected" | "outstanding" | "refunded" | null
    >(null);

    const safeCollected = Math.max(0, collected - refunded);
    const safeOutstanding = Math.max(0, outstanding);
    const safeRefunded = Math.max(0, refunded);
    const base = Math.max(
        invoiced,
        safeCollected + safeOutstanding + safeRefunded,
    );

    if (base <= 0) {
        return (
            <div className="flex flex-col items-center justify-center py-8 text-center">
                <div className="flex h-24 w-24 items-center justify-center rounded-full border-4 border-dashed border-border font-mono text-xs text-muted-foreground">
                    0%
                </div>
                <p className="mt-3 text-xs text-muted-foreground">
                    No billing activity recorded for this period yet.
                </p>
            </div>
        );
    }

    const segments = [
        {
            key: "net_collected" as const,
            label: "Net collected",
            value: safeCollected,
            pct: Math.round((safeCollected / base) * 100),
            strokeClass: "text-primary",
            swatch: "bg-primary",
            valueClass: "text-primary",
        },
        {
            key: "outstanding" as const,
            label: "Outstanding",
            value: safeOutstanding,
            pct: Math.round((safeOutstanding / base) * 100),
            strokeClass: "text-muted-foreground/60",
            swatch: "bg-muted-foreground/60",
            valueClass: "text-foreground",
        },
        {
            key: "refunded" as const,
            label: "Refunded",
            value: safeRefunded,
            pct: Math.round((safeRefunded / base) * 100),
            strokeClass: "text-destructive",
            swatch: "bg-destructive",
            valueClass: "text-destructive",
        },
    ];

    const radius = 56;
    const strokeWidth = 17;
    const circumference = 2 * Math.PI * radius;

    let offset = 0;
    const arcs = segments.map((seg) => {
        const dash = (seg.value / base) * circumference;
        const arc = { ...seg, dash, offset };
        offset += dash;
        return arc;
    });

    const activeSeg = hovered
        ? (segments.find((s) => s.key === hovered) ?? null)
        : null;
    const collectedPct = Math.min(
        100,
        Math.round((safeCollected / base) * 100),
    );

    return (
        <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative h-36 w-36 shrink-0">
                <svg
                    viewBox="0 0 152 152"
                    className="h-full w-full -rotate-90"
                    role="img"
                    aria-label="Billing distribution breakdown"
                >
                    <circle
                        cx="76"
                        cy="76"
                        r={radius}
                        fill="none"
                        stroke="currentColor"
                        className="text-muted"
                        strokeWidth={strokeWidth}
                    />
                    {arcs.map((arc) =>
                        arc.value > 0 ? (
                            <circle
                                key={arc.key}
                                cx="76"
                                cy="76"
                                r={radius}
                                fill="none"
                                stroke="currentColor"
                                strokeWidth={
                                    hovered === arc.key
                                        ? strokeWidth + 3
                                        : strokeWidth
                                }
                                strokeDasharray={`${Math.max(0, arc.dash - 1.5)} ${circumference}`}
                                strokeDashoffset={-arc.offset}
                                className={cn(
                                    "cursor-pointer transition-all duration-200",
                                    arc.strokeClass,
                                )}
                                opacity={
                                    hovered && hovered !== arc.key ? 0.35 : 1
                                }
                                onMouseEnter={() => setHovered(arc.key)}
                                onMouseLeave={() => setHovered(null)}
                            />
                        ) : null,
                    )}
                </svg>

                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-3 text-center">
                    <span className="font-mono text-xl font-semibold tabular-nums text-foreground">
                        {activeSeg ? `${activeSeg.pct}%` : `${collectedPct}%`}
                    </span>
                    <span className="text-[11px] font-medium text-muted-foreground">
                        {activeSeg ? activeSeg.label : "Collected"}
                    </span>
                </div>
            </div>

            <ul className="w-full space-y-2 text-xs">
                {segments.map((seg) => (
                    <li
                        key={seg.key}
                        onMouseEnter={() => setHovered(seg.key)}
                        onMouseLeave={() => setHovered(null)}
                        className="flex cursor-pointer items-center justify-between gap-3 rounded-lg px-2.5 py-2 transition-colors hover:bg-muted/50"
                    >
                        <div className="flex min-w-0 items-center gap-2">
                            <span
                                className={cn(
                                    "h-2.5 w-2.5 shrink-0 rounded-sm",
                                    seg.swatch,
                                )}
                                aria-hidden="true"
                            />
                            <span className="truncate font-medium text-foreground">
                                {seg.label}
                            </span>
                        </div>
                        <span
                            className={cn(
                                "shrink-0 font-mono font-semibold tabular-nums",
                                seg.valueClass,
                            )}
                        >
                            KES {formatMoney(seg.value)}
                        </span>
                    </li>
                ))}
            </ul>
        </div>
    );
}

/* -------------------------------------------------------------------------- */
/* Page Component                                                             */
/* -------------------------------------------------------------------------- */

export default function ReportsIndex({ summary, filters }: Props) {
    const page = usePage<{ flash?: FlashPayload | null }>();
    const [activeTab, setActiveTab] = useState<ReportTab>("overview");
    const lastFlashRef = useRef<string | null>(null);

    const flashToast = resolveFlashToast(
        (page as unknown as { flash?: FlashPayload | null }).flash,
        page.props.flash,
    );

    useEffect(() => {
        if (!flashToast?.message) return;
        const signature = `${flashToast.type ?? "error"}:${flashToast.message}`;
        if (lastFlashRef.current === signature) return;
        lastFlashRef.current = signature;

        switch (flashToast.type) {
            case "success":
                toast.success(flashToast.message);
                break;
            case "warning":
                toast.warning(flashToast.message);
                break;
            case "info":
                toast.info(flashToast.message);
                break;
            default:
                toast.error(flashToast.message);
        }
    }, [flashToast?.type, flashToast?.message]);

    const metrics = useMemo(() => {
        const invoiced = toNumber(summary.invoiced);
        const collected = toNumber(summary.collected);
        const refunded = toNumber(summary.refunded);
        const expenses = toNumber(summary.expenses);
        const outstanding = toNumber(summary.outstanding);
        const credits = toNumber(summary.credits);
        const netCollected = toNumber(summary.net_collected);
        const operatingPosition = netCollected - expenses;
        const collectionRate = invoiced > 0 ? (collected / invoiced) * 100 : 0;
        const refundRate = collected > 0 ? (refunded / collected) * 100 : 0;
        const expenseRatio =
            netCollected > 0 ? (expenses / netCollected) * 100 : 0;
        const maxBarValue = Math.max(
            invoiced,
            collected,
            outstanding,
            expenses,
            refunded,
            credits,
            1,
        );

        return {
            invoiced,
            collected,
            refunded,
            expenses,
            outstanding,
            credits,
            netCollected,
            operatingPosition,
            collectionRate,
            refundRate,
            expenseRatio,
            maxBarValue,
        };
    }, [summary]);

    const activeFrom = filters.from ?? summary.period.from;
    const activeTo = filters.to ?? summary.period.to;
    const hasCustomPeriod = Boolean(filters.from?.trim() || filters.to?.trim());
    const periodLabel = `${formatDateLabel(activeFrom)} – ${formatDateLabel(activeTo)}`;

    const presets = useMemo(
        () => [
            {
                id: "month" as const,
                label: "This month",
                ...getPresetRange("month"),
            },
            {
                id: "quarter" as const,
                label: "This quarter",
                ...getPresetRange("quarter"),
            },
            {
                id: "year" as const,
                label: "This year",
                ...getPresetRange("year"),
            },
        ],
        [],
    );

    const apply = (patch: Record<string, unknown>) => {
        const next = { ...filters, ...patch };
        const clean: Record<string, string | number | boolean> = {};
        for (const [k, v] of Object.entries(next)) {
            if (v !== undefined && v !== null && v !== "") {
                clean[k] = v as string | number | boolean;
            }
        }
        router.get(
            reportsIndex({ query: clean }).url,
            {},
            {
                preserveState: true,
                preserveScroll: true,
                replace: true,
            },
        );
    };

    const resetPeriod = () => {
        router.get(
            reportsIndex().url,
            {},
            {
                preserveState: true,
                preserveScroll: true,
                replace: true,
            },
        );
    };

    const buildPeriodHref = (basePath: string) => {
        const params = new URLSearchParams();
        if (activeFrom) params.set("from", activeFrom);
        if (activeTo) params.set("to", activeTo);
        const qs = params.toString();
        return qs ? `${basePath}?${qs}` : basePath;
    };

    const primaryStats = useMemo(
        () => [
            {
                id: "invoiced",
                title: "Invoiced",
                icon: ReceiptText,
                value: `KES ${formatMoney(metrics.invoiced)}`,
                hint: "Total raised in period",
            },
            {
                id: "collected",
                title: "Collected",
                icon: TrendingUp,
                value: `KES ${formatMoney(metrics.collected)}`,
                hint:
                    metrics.invoiced > 0
                        ? `${formatPercent(metrics.collectionRate)} of invoiced`
                        : "Payments received",
                accent: true,
            },
            {
                id: "net",
                title: "Net collected",
                icon: CircleDollarSign,
                value: `KES ${formatMoney(metrics.netCollected)}`,
                hint:
                    metrics.refunded > 0
                        ? `After KES ${formatMoney(metrics.refunded)} refunded`
                        : "Collected − Refunded",
                tone:
                    metrics.netCollected >= 0
                        ? ("success" as const)
                        : ("danger" as const),
            },
            {
                id: "position",
                title: "Operating position",
                icon: Scale,
                value: `KES ${formatMoney(metrics.operatingPosition)}`,
                hint: "Net collected − Expenses",
                tone:
                    metrics.operatingPosition >= 0
                        ? ("success" as const)
                        : ("danger" as const),
            },
        ],
        [metrics],
    );

    const barSeries = useMemo(
        () => [
            {
                id: "invoiced",
                label: "Invoiced",
                value: metrics.invoiced,
                meta: "Raised in period",
                barClass: "bg-foreground/75",
            },
            {
                id: "collected",
                label: "Collected",
                value: metrics.collected,
                meta:
                    metrics.invoiced > 0
                        ? `${formatPercent(metrics.collectionRate)} of invoiced`
                        : "Gross receipts",
                barClass: "bg-primary",
            },
            {
                id: "outstanding",
                label: "Outstanding",
                value: metrics.outstanding,
                meta: "Unpaid invoice balances",
                barClass: "bg-muted-foreground/60",
            },
            {
                id: "expenses",
                label: "Expenses",
                value: metrics.expenses,
                meta: "Approved and paid",
                barClass: "bg-accent",
            },
            {
                id: "refunded",
                label: "Refunded",
                value: metrics.refunded,
                meta:
                    metrics.collected > 0
                        ? `${formatPercent(metrics.refundRate)} of collected`
                        : "Processed refunds",
                barClass: "bg-destructive",
            },
            {
                id: "credits",
                label: "Student credits",
                value: metrics.credits,
                meta: "Available credit balances",
                barClass: "bg-primary/50",
            },
        ],
        [metrics],
    );

    const drilldowns = useMemo(
        () => [
            {
                title: "General Ledger",
                href: buildPeriodHref("/ledger"),
                icon: Landmark,
                description:
                    "Account-by-account debit and credit activity for the selected period.",
                metric: "Period scoped",
            },
            {
                title: "Trial Balance",
                href: buildPeriodHref("/trial-balance"),
                icon: Scale,
                description:
                    "Verify total debits equal total credits across all active accounts.",
                metric: "Period scoped",
            },
            {
                title: "Invoices",
                href: "/fee-invoices",
                icon: ReceiptText,
                description:
                    "Inspect raised invoices, payment progress, and unpaid student balances.",
                metric: `KES ${formatMoney(metrics.outstanding)} outstanding`,
            },
            {
                title: "Payments",
                href: "/payments",
                icon: Wallet,
                description:
                    "Review received receipts, payment channels, and invoice allocations.",
                metric: `KES ${formatMoney(metrics.collected)} collected`,
            },
            {
                title: "Expenses",
                href: "/expenses",
                icon: TrendingDown,
                description:
                    "Browse approved and paid supplier bills and operating expenditure.",
                metric: `KES ${formatMoney(metrics.expenses)} recorded`,
            },
            {
                title: "Student Credits",
                href: "/student-credits",
                icon: PiggyBank,
                description:
                    "Manage available overpayments ready to apply or refund.",
                metric: `KES ${formatMoney(metrics.credits)} available`,
            },
        ],
        [metrics, activeFrom, activeTo],
    );

    const tabs: {
        id: ReportTab;
        label: string;
        icon: React.ComponentType<{ className?: string }>;
        count?: number;
    }[] = [
        {
            id: "overview",
            label: "Overview",
            icon: LayoutGrid,
        },
        {
            id: "breakdown",
            label: "Breakdown",
            icon: PieChart,
        },
        {
            id: "drilldown",
            label: "Drill-down",
            icon: ArrowUpRight,
            count: drilldowns.length,
        },
    ];

    const isPositivePosition = metrics.operatingPosition >= 0;

    return (
        <>
            <Head title="Finance Reports" />

            <div className="mx-auto w-full max-w-6xl space-y-5 p-4 md:p-6">
                <PageHeader
                    title="Finance Reports"
                    icon={
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                            <BarChart3 className="h-5 w-5" aria-hidden="true" />
                        </div>
                    }
                    meta={
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted-foreground">
                            <span className="tabular-nums">{periodLabel}</span>
                            <span aria-hidden="true">·</span>
                            <span
                                className={cn(
                                    "inline-flex items-center gap-1.5 font-medium",
                                    isPositivePosition
                                        ? "text-primary"
                                        : "text-destructive",
                                )}
                            >
                                <span
                                    className={cn(
                                        "h-1.5 w-1.5 shrink-0 rounded-full",
                                        isPositivePosition
                                            ? "bg-primary"
                                            : "bg-destructive",
                                    )}
                                    aria-hidden="true"
                                />
                                {isPositivePosition
                                    ? "Positive cash position"
                                    : "Net deficit"}
                            </span>
                            {metrics.invoiced > 0 && (
                                <>
                                    <span aria-hidden="true">·</span>
                                    <span className="font-mono tabular-nums">
                                        {formatPercent(metrics.collectionRate)}{" "}
                                        collected
                                    </span>
                                </>
                            )}
                        </div>
                    }
                    actions={
                        hasCustomPeriod ? (
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={resetPeriod}
                            >
                                <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
                                Reset period
                            </Button>
                        ) : undefined
                    }
                />

                {/* Period Filter Strip */}
                <div className="flex flex-col gap-3 rounded-xl border border-border bg-card px-5 py-3.5 lg:flex-row lg:items-end lg:justify-between">
                    <div className="flex flex-wrap items-end gap-3">
                        <div className="space-y-1">
                            <Label
                                htmlFor="reports-from"
                                className="text-xs text-muted-foreground"
                            >
                                From
                            </Label>
                            <Input
                                id="reports-from"
                                type="date"
                                value={activeFrom}
                                max={activeTo || undefined}
                                onChange={(e) =>
                                    apply({ from: e.target.value })
                                }
                                className="h-9 w-40 rounded-lg text-xs"
                            />
                        </div>
                        <div className="space-y-1">
                            <Label
                                htmlFor="reports-to"
                                className="text-xs text-muted-foreground"
                            >
                                To
                            </Label>
                            <Input
                                id="reports-to"
                                type="date"
                                value={activeTo}
                                min={activeFrom || undefined}
                                onChange={(e) => apply({ to: e.target.value })}
                                className="h-9 w-40 rounded-lg text-xs"
                            />
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                        {presets.map((preset) => {
                            const isActive =
                                activeFrom === preset.from &&
                                activeTo === preset.to;
                            return (
                                <Button
                                    key={preset.id}
                                    type="button"
                                    variant={isActive ? "default" : "outline"}
                                    size="sm"
                                    onClick={() =>
                                        apply({
                                            from: preset.from,
                                            to: preset.to,
                                        })
                                    }
                                    className="rounded-lg text-xs"
                                >
                                    {preset.label}
                                </Button>
                            );
                        })}
                    </div>
                </div>

                {/* Row 1: 4 Primary KPI Cards */}
                <StatsCards data={primaryStats} cols={4} />

                {/* Row 2: Tab Bar + Panels */}
                <div className="space-y-4">
                    <div
                        className="flex flex-wrap items-center gap-1 rounded-xl border border-border bg-muted/40 p-1"
                        role="tablist"
                        aria-label="Report sections"
                    >
                        {tabs.map((tab) => {
                            const Icon = tab.icon;
                            const isActive = activeTab === tab.id;
                            return (
                                <button
                                    key={tab.id}
                                    type="button"
                                    role="tab"
                                    id={`reports-tab-${tab.id}`}
                                    aria-selected={isActive}
                                    aria-controls={`reports-panel-${tab.id}`}
                                    onClick={() => setActiveTab(tab.id)}
                                    className={cn(
                                        "inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-medium whitespace-nowrap transition-colors",
                                        isActive
                                            ? "border border-border/80 bg-card text-foreground shadow-xs"
                                            : "text-muted-foreground hover:text-foreground",
                                    )}
                                >
                                    <Icon
                                        className="h-3.5 w-3.5 shrink-0"
                                        aria-hidden="true"
                                    />
                                    <span>{tab.label}</span>
                                    {tab.count !== undefined && (
                                        <span
                                            className={cn(
                                                "font-mono text-[11px] tabular-nums",
                                                isActive
                                                    ? "font-semibold text-primary"
                                                    : "text-muted-foreground/80",
                                            )}
                                        >
                                            {tab.count}
                                        </span>
                                    )}
                                </button>
                            );
                        })}
                    </div>

                    {/* Tab: Overview */}
                    {activeTab === "overview" && (
                        <section
                            id="reports-panel-overview"
                            role="tabpanel"
                            aria-labelledby="reports-tab-overview"
                            className="space-y-5"
                        >
                            <div className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-12">
                                <div className="flex flex-col justify-between gap-5 rounded-xl border border-border bg-card p-6 lg:col-span-7">
                                    <div>
                                        <h2 className="text-sm font-semibold text-foreground">
                                            Financial volume comparison
                                        </h2>
                                        <p className="mt-0.5 text-xs text-muted-foreground">
                                            Relative scale of billing, cash
                                            collection, obligations, and spend
                                        </p>
                                    </div>

                                    <ul className="space-y-3.5">
                                        {barSeries.map((item) => {
                                            const widthPct =
                                                item.value > 0
                                                    ? Math.max(
                                                          2,
                                                          Math.min(
                                                              100,
                                                              (item.value /
                                                                  metrics.maxBarValue) *
                                                                  100,
                                                          ),
                                                      )
                                                    : 0;
                                            return (
                                                <li
                                                    key={item.id}
                                                    className="space-y-1.5"
                                                >
                                                    <div className="flex items-baseline justify-between gap-3 text-xs">
                                                        <div className="min-w-0 truncate">
                                                            <span className="font-medium text-foreground">
                                                                {item.label}
                                                            </span>
                                                            <span className="ml-2 text-muted-foreground">
                                                                {item.meta}
                                                            </span>
                                                        </div>
                                                        <span className="shrink-0 font-mono font-semibold tabular-nums text-foreground">
                                                            KES{" "}
                                                            {formatMoney(
                                                                item.value,
                                                            )}
                                                        </span>
                                                    </div>
                                                    <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                                                        <div
                                                            className={cn(
                                                                "h-full rounded-full transition-all duration-300",
                                                                item.barClass,
                                                            )}
                                                            style={{
                                                                width: `${widthPct}%`,
                                                            }}
                                                        />
                                                    </div>
                                                </li>
                                            );
                                        })}
                                    </ul>
                                </div>

                                <div className="flex flex-col justify-between gap-5 rounded-xl border border-border bg-card p-6 lg:col-span-5">
                                    <div>
                                        <h2 className="text-sm font-semibold text-foreground">
                                            Period reconciliation
                                        </h2>
                                        <p className="mt-0.5 text-xs text-muted-foreground">
                                            From gross collections to operating
                                            cash position
                                        </p>
                                    </div>

                                    <div className="space-y-2.5 text-sm">
                                        <div className="flex items-center justify-between">
                                            <span className="text-muted-foreground">
                                                Gross collected
                                            </span>
                                            <span className="font-mono text-xs font-medium tabular-nums text-foreground">
                                                KES{" "}
                                                {formatMoney(metrics.collected)}
                                            </span>
                                        </div>
                                        <div className="flex items-center justify-between">
                                            <span className="text-muted-foreground">
                                                Less refunds
                                            </span>
                                            <span className="font-mono text-xs tabular-nums text-destructive">
                                                − KES{" "}
                                                {formatMoney(metrics.refunded)}
                                            </span>
                                        </div>
                                        <div className="flex items-center justify-between border-t border-border pt-2.5">
                                            <span className="font-medium text-foreground">
                                                Net collected
                                            </span>
                                            <span className="font-mono text-xs font-semibold tabular-nums text-foreground">
                                                KES{" "}
                                                {formatMoney(
                                                    metrics.netCollected,
                                                )}
                                            </span>
                                        </div>
                                        <div className="flex items-center justify-between">
                                            <span className="text-muted-foreground">
                                                Less expenses
                                            </span>
                                            <span className="font-mono text-xs tabular-nums text-muted-foreground">
                                                − KES{" "}
                                                {formatMoney(metrics.expenses)}
                                            </span>
                                        </div>
                                        <div className="flex items-center justify-between border-t border-border pt-2.5 text-base font-semibold">
                                            <span>Operating position</span>
                                            <span
                                                className={cn(
                                                    "font-mono tabular-nums",
                                                    isPositivePosition
                                                        ? "text-primary"
                                                        : "text-destructive",
                                                )}
                                            >
                                                KES{" "}
                                                {formatMoney(
                                                    metrics.operatingPosition,
                                                )}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="space-y-2 border-t border-border pt-4 text-xs">
                                        <div className="flex items-center justify-between">
                                            <span className="text-muted-foreground">
                                                Outstanding receivables
                                            </span>
                                            <span className="font-mono font-medium tabular-nums text-foreground">
                                                KES{" "}
                                                {formatMoney(
                                                    metrics.outstanding,
                                                )}
                                            </span>
                                        </div>
                                        <div className="flex items-center justify-between">
                                            <span className="text-muted-foreground">
                                                Available student credits
                                            </span>
                                            <span className="font-mono font-medium tabular-nums text-foreground">
                                                KES{" "}
                                                {formatMoney(metrics.credits)}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* 3x2 Supporting Metrics Grid (matching student-credits/show.tsx details card) */}
                            <div className="overflow-hidden rounded-xl border border-border bg-card">
                                <div className="border-b border-border px-6 py-4">
                                    <h2 className="text-sm font-semibold text-foreground">
                                        Supporting balances & ratios
                                    </h2>
                                    <p className="mt-0.5 text-xs text-muted-foreground">
                                        Key period indicators derived directly
                                        from posted transactions
                                    </p>
                                </div>

                                <dl className="grid grid-cols-1 divide-y divide-border sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-3">
                                    <div className="border-b border-border px-6 py-4 sm:border-r">
                                        <dt className="flex items-center gap-1.5 text-xs text-muted-foreground">
                                            <Undo2
                                                className="h-3.5 w-3.5"
                                                aria-hidden="true"
                                            />
                                            Refunded
                                        </dt>
                                        <dd className="mt-1 font-mono text-sm font-semibold tabular-nums text-foreground">
                                            KES {formatMoney(metrics.refunded)}
                                        </dd>
                                        <p className="mt-0.5 text-xs text-muted-foreground">
                                            {metrics.collected > 0
                                                ? `${formatPercent(metrics.refundRate)} of gross receipts`
                                                : "Processed refunds"}
                                        </p>
                                    </div>

                                    <div className="border-b border-border px-6 py-4 lg:border-r">
                                        <dt className="flex items-center gap-1.5 text-xs text-muted-foreground">
                                            <FileText
                                                className="h-3.5 w-3.5"
                                                aria-hidden="true"
                                            />
                                            Outstanding
                                        </dt>
                                        <dd className="mt-1 font-mono text-sm font-semibold tabular-nums text-foreground">
                                            KES{" "}
                                            {formatMoney(metrics.outstanding)}
                                        </dd>
                                        <p className="mt-0.5 text-xs text-muted-foreground">
                                            Unpaid invoice balances
                                        </p>
                                    </div>

                                    <div className="border-b border-border px-6 py-4 sm:border-r lg:border-r-0">
                                        <dt className="flex items-center gap-1.5 text-xs text-muted-foreground">
                                            <TrendingDown
                                                className="h-3.5 w-3.5"
                                                aria-hidden="true"
                                            />
                                            Expenses
                                        </dt>
                                        <dd className="mt-1 font-mono text-sm font-semibold tabular-nums text-foreground">
                                            KES {formatMoney(metrics.expenses)}
                                        </dd>
                                        <p className="mt-0.5 text-xs text-muted-foreground">
                                            Approved and paid
                                        </p>
                                    </div>

                                    <div className="border-b border-border px-6 py-4 sm:border-r lg:border-b-0">
                                        <dt className="flex items-center gap-1.5 text-xs text-muted-foreground">
                                            <PiggyBank
                                                className="h-3.5 w-3.5"
                                                aria-hidden="true"
                                            />
                                            Student credits
                                        </dt>
                                        <dd className="mt-1 font-mono text-sm font-semibold tabular-nums text-foreground">
                                            KES {formatMoney(metrics.credits)}
                                        </dd>
                                        <p className="mt-0.5 text-xs text-muted-foreground">
                                            Available credit balances
                                        </p>
                                    </div>

                                    <div className="border-b border-border px-6 py-4 sm:border-b-0 lg:border-r">
                                        <dt className="text-xs text-muted-foreground">
                                            Collection rate
                                        </dt>
                                        <dd className="mt-1 font-mono text-sm font-semibold tabular-nums text-primary">
                                            {metrics.invoiced > 0
                                                ? formatPercent(
                                                      metrics.collectionRate,
                                                  )
                                                : "—"}
                                        </dd>
                                        <p className="mt-0.5 text-xs text-muted-foreground">
                                            Collected vs raised invoices
                                        </p>
                                    </div>

                                    <div className="px-6 py-4">
                                        <dt className="text-xs text-muted-foreground">
                                            Expense ratio
                                        </dt>
                                        <dd className="mt-1 font-mono text-sm font-semibold tabular-nums text-foreground">
                                            {metrics.netCollected > 0
                                                ? formatPercent(
                                                      metrics.expenseRatio,
                                                  )
                                                : "—"}
                                        </dd>
                                        <p className="mt-0.5 text-xs text-muted-foreground">
                                            Expenses vs net collected
                                        </p>
                                    </div>
                                </dl>
                            </div>
                        </section>
                    )}

                    {/* Tab: Breakdown */}
                    {activeTab === "breakdown" && (
                        <section
                            id="reports-panel-breakdown"
                            role="tabpanel"
                            aria-labelledby="reports-tab-breakdown"
                            className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-12"
                        >
                            <div className="flex flex-col justify-between gap-5 rounded-xl border border-border bg-card p-6 lg:col-span-6">
                                <div>
                                    <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                                        <PieChart className="h-4 w-4 text-primary" />
                                        Billing distribution
                                    </h2>
                                    <p className="mt-0.5 text-xs text-muted-foreground">
                                        Share net collected, still outstanding,
                                        and refunded in {periodLabel}
                                    </p>
                                </div>

                                <BillingDistributionDonut
                                    invoiced={metrics.invoiced}
                                    collected={metrics.collected}
                                    outstanding={metrics.outstanding}
                                    refunded={metrics.refunded}
                                />
                            </div>

                            <div className="flex flex-col justify-between gap-4 rounded-xl border border-border bg-card p-6 lg:col-span-6">
                                <div>
                                    <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                                        <Scale className="h-4 w-4 text-primary" />
                                        Efficiency ratios
                                    </h2>
                                    <p className="mt-0.5 text-xs text-muted-foreground">
                                        Computed performance percentages for the
                                        selected window
                                    </p>
                                </div>

                                <div className="space-y-4">
                                    {[
                                        {
                                            label: "Collection efficiency",
                                            hint: "Gross collected ÷ Invoiced",
                                            pct:
                                                metrics.invoiced > 0
                                                    ? metrics.collectionRate
                                                    : null,
                                            barClass: "bg-primary",
                                        },
                                        {
                                            label: "Refund share",
                                            hint: "Refunded ÷ Gross collected",
                                            pct:
                                                metrics.collected > 0
                                                    ? metrics.refundRate
                                                    : null,
                                            barClass: "bg-destructive",
                                        },
                                        {
                                            label: "Expense load",
                                            hint: "Expenses ÷ Net collected",
                                            pct:
                                                metrics.netCollected > 0
                                                    ? metrics.expenseRatio
                                                    : null,
                                            barClass: "bg-foreground/70",
                                        },
                                    ].map((row) => (
                                        <div
                                            key={row.label}
                                            className="space-y-1.5"
                                        >
                                            <div className="flex items-baseline justify-between gap-2 text-xs">
                                                <div>
                                                    <span className="font-medium text-foreground">
                                                        {row.label}
                                                    </span>
                                                    <span className="ml-2 text-muted-foreground">
                                                        {row.hint}
                                                    </span>
                                                </div>
                                                <span className="font-mono font-semibold tabular-nums text-foreground">
                                                    {row.pct !== null
                                                        ? formatPercent(row.pct)
                                                        : "—"}
                                                </span>
                                            </div>
                                            <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                                                <div
                                                    className={cn(
                                                        "h-full rounded-full transition-all duration-300",
                                                        row.barClass,
                                                    )}
                                                    style={{
                                                        width: `${
                                                            row.pct !== null
                                                                ? Math.min(
                                                                      100,
                                                                      Math.max(
                                                                          0,
                                                                          row.pct,
                                                                      ),
                                                                  )
                                                                : 0
                                                        }%`,
                                                    }}
                                                />
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </section>
                    )}

                    {/* Tab: Drill-down */}
                    {activeTab === "drilldown" && (
                        <section
                            id="reports-panel-drilldown"
                            role="tabpanel"
                            aria-labelledby="reports-tab-drilldown"
                            className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
                        >
                            {drilldowns.map((item) => {
                                const Icon = item.icon;
                                return (
                                    <Link
                                        key={item.href}
                                        href={item.href}
                                        className="group flex flex-col justify-between gap-4 rounded-xl border border-border bg-card p-5 transition-colors hover:border-primary/40 hover:bg-muted/30"
                                    >
                                        <div className="space-y-3">
                                            <div className="flex items-start justify-between gap-3">
                                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-muted text-foreground transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                                                    <Icon
                                                        className="h-4 w-4"
                                                        aria-hidden="true"
                                                    />
                                                </div>
                                                <ArrowUpRight
                                                    className="h-4 w-4 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary"
                                                    aria-hidden="true"
                                                />
                                            </div>
                                            <div>
                                                <h3 className="text-sm font-semibold text-foreground">
                                                    {item.title}
                                                </h3>
                                                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                                                    {item.description}
                                                </p>
                                            </div>
                                        </div>

                                        <div className="border-t border-border pt-3 font-mono text-xs font-medium tabular-nums text-primary">
                                            {item.metric}
                                        </div>
                                    </Link>
                                );
                            })}
                        </section>
                    )}
                </div>
            </div>
        </>
    );
}

ReportsIndex.layout = {
    breadcrumbs: [{ title: "Reports", href: "/reports" }],
};
