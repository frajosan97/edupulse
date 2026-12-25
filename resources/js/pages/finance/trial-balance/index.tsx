// resources/js/Pages/tenant/finance/trial-balance/index.tsx
import { Head, Link, router, usePage } from "@inertiajs/react";
import { useEffect, useMemo, useRef, useState } from "react";
import {
    AlertTriangle,
    ArrowUpRight,
    Calendar,
    CheckCircle2,
    Layers,
    PieChart,
    RotateCcw,
    Scale,
    Search,
    TrendingDown,
    TrendingUp,
    X,
} from "lucide-react";
import { toast } from "sonner";

import { DataTable } from "@/components/data-table";
import type {
    DataTableColumn,
    DataTableFilters,
    LengthAwarePaginator,
    RouteAction,
} from "@/types/data-table";
import { PageHeader } from "@/components/page-header";
import { StatsCards } from "@/components/stats-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

import { index as trialBalanceIndex } from "@/routes/trial-balance";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

interface Row {
    account_code: string;
    account_name: string;
    account_type: string;
    debit: number | string;
    credit: number | string;
    balance: number | string;
    balance_side: "debit" | "credit";
    balance_absolute: number | string;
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
    result: {
        rows: Row[];
        totals: {
            debit: number | string;
            credit: number | string;
            balanced: boolean;
        };
        as_of: string;
    };
    filters: { as_of?: string };
    can: { export: boolean };
}

type TrialBalanceTab = "schedule" | "summary";

/* -------------------------------------------------------------------------- */
/* Constants & Helpers                                                        */
/* -------------------------------------------------------------------------- */

const ACCOUNT_TYPE_ORDER = [
    "asset",
    "liability",
    "equity",
    "income",
    "expense",
] as const;

const ACCOUNT_TYPE_META: Record<
    string,
    { label: string; dot: string; text: string; bar: string }
> = {
    asset: {
        label: "Asset",
        dot: "bg-primary",
        text: "text-primary",
        bar: "bg-primary",
    },
    liability: {
        label: "Liability",
        dot: "bg-destructive",
        text: "text-destructive",
        bar: "bg-destructive",
    },
    equity: {
        label: "Equity",
        dot: "bg-foreground/60",
        text: "text-muted-foreground",
        bar: "bg-foreground/60",
    },
    income: {
        label: "Income",
        dot: "bg-primary/70",
        text: "text-foreground",
        bar: "bg-primary/65",
    },
    expense: {
        label: "Expense",
        dot: "bg-accent",
        text: "text-foreground/85",
        bar: "bg-accent",
    },
};

const BALANCE_TOLERANCE = 0.005;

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

function formatTypeLabel(raw: string): string {
    const key = String(raw ?? "").toLowerCase();
    return (
        ACCOUNT_TYPE_META[key]?.label ??
        (key
            ? key
                  .replace(/[_-]+/g, " ")
                  .replace(/\b\w/g, (c) => c.toUpperCase())
            : "Unknown")
    );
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

/** Unboxed status dot indicator matching student-credits/show.tsx */
function AccountTypeIndicator({ type }: { type: string }) {
    const key = String(type ?? "").toLowerCase();
    const meta = ACCOUNT_TYPE_META[key] ?? {
        label: formatTypeLabel(key),
        dot: "bg-muted-foreground/60",
        text: "text-muted-foreground",
        bar: "bg-muted-foreground/60",
    };

    return (
        <span
            className={cn(
                "inline-flex items-center gap-1.5 text-xs font-medium",
                meta.text,
            )}
        >
            <span
                className={cn("h-1.5 w-1.5 shrink-0 rounded-full", meta.dot)}
                aria-hidden="true"
            />
            {meta.label}
        </span>
    );
}

/* -------------------------------------------------------------------------- */
/* Page Component                                                             */
/* -------------------------------------------------------------------------- */

export default function TrialBalanceIndex({ result, filters }: Props) {
    const page = usePage<{ flash?: FlashPayload | null }>();
    const { rows, totals, as_of } = result;

    const [activeTab, setActiveTab] = useState<TrialBalanceTab>("schedule");
    const [typeFilter, setTypeFilter] = useState<string>("");
    const [searchQuery, setSearchQuery] = useState<string>("");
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

    const totalDebit = toNumber(totals.debit);
    const totalCredit = toNumber(totals.credit);
    const signedDiff = totalDebit - totalCredit;
    const absDiff = Math.abs(signedDiff);
    const isBalanced = totals.balanced;
    const activeAsOf = filters.as_of ?? as_of;
    const asOfLabel = formatDateLabel(activeAsOf);
    const hasCustomDate = Boolean(filters.as_of?.trim());
    const hasClientFilters = Boolean(typeFilter || searchQuery.trim());

    const apply = (patch: Record<string, unknown>) => {
        const next = { ...filters, ...patch };
        const clean: Record<string, string | number | boolean> = {};
        for (const [k, v] of Object.entries(next)) {
            if (v !== undefined && v !== null && v !== "") {
                clean[k] = v as string | number | boolean;
            }
        }
        router.get(
            trialBalanceIndex({ query: clean }).url,
            {},
            {
                preserveState: true,
                preserveScroll: true,
                replace: true,
            },
        );
    };

    const resetDate = () => {
        router.get(
            trialBalanceIndex().url,
            {},
            {
                preserveState: true,
                preserveScroll: true,
                replace: true,
            },
        );
    };

    const availableTypes = useMemo(() => {
        const seen = new Set(
            rows.map((r) => String(r.account_type ?? "").toLowerCase()),
        );
        const ordered: string[] = [];
        for (const t of ACCOUNT_TYPE_ORDER) {
            if (seen.has(t)) ordered.push(t);
        }
        for (const t of seen) {
            if (t && !ordered.includes(t)) ordered.push(t);
        }
        return ordered;
    }, [rows]);

    const sideCounts = useMemo(() => {
        let debitAccounts = 0;
        let creditAccounts = 0;
        for (const row of rows) {
            if (row.balance_side === "debit") debitAccounts += 1;
            else creditAccounts += 1;
        }
        return { debitAccounts, creditAccounts };
    }, [rows]);

    const filteredRows = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return rows.filter((row) => {
            if (
                typeFilter &&
                String(row.account_type ?? "").toLowerCase() !== typeFilter
            ) {
                return false;
            }
            if (!q) return true;
            return (
                row.account_code.toLowerCase().includes(q) ||
                row.account_name.toLowerCase().includes(q) ||
                row.account_type.toLowerCase().includes(q)
            );
        });
    }, [rows, typeFilter, searchQuery]);

    const filteredTotals = useMemo(() => {
        let debit = 0;
        let credit = 0;
        for (const r of filteredRows) {
            debit += toNumber(r.debit);
            credit += toNumber(r.credit);
        }
        return { debit, credit, diff: Math.abs(debit - credit) };
    }, [filteredRows]);

    const rowIndexMap = useMemo(() => {
        const m = new Map<string, number>();
        filteredRows.forEach((r, idx) => m.set(r.account_code, idx + 1));
        return m;
    }, [filteredRows]);

    const typeBreakdown = useMemo(() => {
        const map = new Map<
            string,
            {
                type: string;
                count: number;
                debit: number;
                credit: number;
                volume: number;
            }
        >();
        for (const row of rows) {
            const key = String(row.account_type ?? "other").toLowerCase();
            const existing = map.get(key) ?? {
                type: key,
                count: 0,
                debit: 0,
                credit: 0,
                volume: 0,
            };
            const d = toNumber(row.debit);
            const c = toNumber(row.credit);
            existing.count += 1;
            existing.debit += d;
            existing.credit += c;
            existing.volume += d + c;
            map.set(key, existing);
        }
        const list = availableTypes
            .map((type) => map.get(type))
            .filter((item): item is NonNullable<typeof item> => Boolean(item));
        const maxVolume = Math.max(...list.map((i) => i.volume), 1);
        return { list, maxVolume };
    }, [rows, availableTypes]);

    const ledgerHref = useMemo(() => {
        const params = new URLSearchParams();
        if (activeAsOf) params.set("to", activeAsOf);
        const qs = params.toString();
        return qs ? `/ledger?${qs}` : "/ledger";
    }, [activeAsOf]);

    const stats = useMemo(
        () => [
            {
                id: "debit",
                title: "Total debits",
                icon: TrendingUp,
                value: `KES ${formatMoney(totalDebit)}`,
                hint: `${sideCounts.debitAccounts} debit-balance ${sideCounts.debitAccounts === 1 ? "account" : "accounts"}`,
            },
            {
                id: "credit",
                title: "Total credits",
                icon: TrendingDown,
                value: `KES ${formatMoney(totalCredit)}`,
                hint: `${sideCounts.creditAccounts} credit-balance ${sideCounts.creditAccounts === 1 ? "account" : "accounts"}`,
            },
            {
                id: "balance",
                title: "Status",
                icon: isBalanced ? CheckCircle2 : AlertTriangle,
                value: isBalanced ? "Balanced" : "Out of balance",
                hint: isBalanced
                    ? "Debits equal credits"
                    : `Difference: KES ${formatMoney(absDiff)}`,
                tone: isBalanced ? ("success" as const) : ("danger" as const),
                accent: true,
            },
            {
                id: "as_of",
                title: "As of",
                icon: Calendar,
                value: asOfLabel,
                hint: `${rows.length} active ${rows.length === 1 ? "account" : "accounts"}`,
            },
        ],
        [
            totalDebit,
            totalCredit,
            sideCounts,
            isBalanced,
            absDiff,
            asOfLabel,
            rows.length,
        ],
    );

    const tabs: {
        id: TrialBalanceTab;
        label: string;
        icon: React.ComponentType<{ className?: string }>;
        count?: number;
    }[] = [
        {
            id: "schedule",
            label: "Schedule",
            icon: Layers,
            count: filteredRows.length,
        },
        {
            id: "summary",
            label: "Summary",
            icon: PieChart,
        },
    ];

    const columns: DataTableColumn<Row>[] = useMemo(
        () => [
            {
                key: "index",
                label: "#",
                className: "w-12",
                cell: (r) => (
                    <span className="font-mono text-xs text-muted-foreground tabular-nums">
                        {rowIndexMap.get(r.account_code) ?? "—"}
                    </span>
                ),
            },
            {
                key: "account_code",
                label: "Code",
                className: "w-28",
                cell: (r) => (
                    <span className="font-mono text-xs text-muted-foreground tabular-nums">
                        {r.account_code}
                    </span>
                ),
            },
            {
                key: "account_name",
                label: "Account",
                cell: (r) => (
                    <span className="text-sm font-medium text-foreground">
                        {r.account_name}
                    </span>
                ),
            },
            {
                key: "account_type",
                label: "Type",
                cell: (r) => <AccountTypeIndicator type={r.account_type} />,
            },
            {
                key: "debit",
                label: "Debit (KES)",
                align: "right",
                headerClassName: "text-right",
                className: "text-right",
                cell: (r) => {
                    const amount = toNumber(r.debit);
                    return (
                        <span
                            className={cn(
                                "font-mono text-xs tabular-nums",
                                amount > 0
                                    ? "text-foreground"
                                    : "text-muted-foreground/70",
                            )}
                        >
                            {amount > 0 ? formatMoney(amount) : "—"}
                        </span>
                    );
                },
            },
            {
                key: "credit",
                label: "Credit (KES)",
                align: "right",
                headerClassName: "text-right",
                className: "text-right",
                cell: (r) => {
                    const amount = toNumber(r.credit);
                    return (
                        <span
                            className={cn(
                                "font-mono text-xs tabular-nums",
                                amount > 0
                                    ? "text-foreground"
                                    : "text-muted-foreground/70",
                            )}
                        >
                            {amount > 0 ? formatMoney(amount) : "—"}
                        </span>
                    );
                },
            },
            {
                key: "balance",
                label: "Balance (KES)",
                align: "right",
                headerClassName: "text-right",
                className: "text-right",
                cell: (r) => {
                    const absVal = toNumber(r.balance_absolute);
                    const isDebit = r.balance_side === "debit";
                    return (
                        <span
                            className={cn(
                                "font-mono text-xs font-semibold tabular-nums",
                                absVal >= BALANCE_TOLERANCE
                                    ? "text-foreground"
                                    : "text-muted-foreground",
                            )}
                        >
                            {formatMoney(absVal)}
                            <span
                                className={cn(
                                    "ml-1 font-sans text-[11px] font-medium",
                                    isDebit
                                        ? "text-primary"
                                        : "text-muted-foreground",
                                )}
                            >
                                {isDebit ? "Dr" : "Cr"}
                            </span>
                        </span>
                    );
                },
            },
        ],
        [rowIndexMap],
    );

    const paginator: LengthAwarePaginator<Row> = useMemo(
        () => ({
            data: filteredRows,
            current_page: 1,
            last_page: 1,
            per_page: filteredRows.length || 1,
            total: filteredRows.length,
            from: filteredRows.length > 0 ? 1 : null,
            to: filteredRows.length > 0 ? filteredRows.length : null,
            links: [],
        }),
        [filteredRows],
    );

    const routeAction: RouteAction = useMemo(
        () => ({
            url: () =>
                typeof window !== "undefined" ? window.location.pathname : "",
        }),
        [],
    );

    const tableFilters: DataTableFilters = useMemo(
        () => ({
            search: "",
            sort: "",
            dir: "asc",
            per_page: 100,
        }),
        [],
    );

    return (
        <>
            <Head title="Trial Balance" />

            <div className="mx-auto w-full max-w-6xl space-y-5 p-4 md:p-6">
                <PageHeader
                    title="Trial Balance"
                    icon={
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                            <Scale className="h-5 w-5" aria-hidden="true" />
                        </div>
                    }
                    meta={
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted-foreground">
                            <span className="tabular-nums">
                                As of {asOfLabel}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">
                                {rows.length}{" "}
                                {rows.length === 1 ? "account" : "accounts"}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span
                                className={cn(
                                    "inline-flex items-center gap-1.5 font-medium",
                                    isBalanced
                                        ? "text-primary"
                                        : "text-destructive",
                                )}
                            >
                                <span
                                    className={cn(
                                        "h-1.5 w-1.5 shrink-0 rounded-full",
                                        isBalanced
                                            ? "bg-primary"
                                            : "bg-destructive",
                                    )}
                                    aria-hidden="true"
                                />
                                {isBalanced ? "Balanced" : "Out of balance"}
                            </span>
                        </div>
                    }
                    actions={
                        <div className="flex flex-wrap items-center gap-2">
                            <Button variant="outline" size="sm" asChild>
                                <Link href={ledgerHref}>
                                    General Ledger
                                    <ArrowUpRight className="ml-1.5 h-3.5 w-3.5" />
                                </Link>
                            </Button>
                            {hasCustomDate && (
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={resetDate}
                                >
                                    <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
                                    Reset date
                                </Button>
                            )}
                        </div>
                    }
                />

                {/* Row 1: 4 KPI Cards */}
                <StatsCards data={stats} cols={4} />

                {/* Discrepancy Notice (only shown when out of balance) */}
                {!isBalanced && (
                    <div className="flex items-start gap-2.5 rounded-xl border border-border border-l-2 border-l-destructive bg-muted/40 px-4 py-3 text-xs text-muted-foreground">
                        <AlertTriangle
                            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-destructive"
                            aria-hidden="true"
                        />
                        <p className="leading-relaxed">
                            Total debits and credits differ by{" "}
                            <strong className="font-mono text-foreground tabular-nums">
                                KES {formatMoney(absDiff)}
                            </strong>{" "}
                            as of {asOfLabel}. Review posted entries in the{" "}
                            <Link
                                href={ledgerHref}
                                className="font-medium text-primary hover:underline"
                            >
                                General Ledger
                            </Link>{" "}
                            to locate the imbalance.
                        </p>
                    </div>
                )}

                {/* Row 2: Tab Bar + Panels */}
                <div className="space-y-4">
                    <div
                        className="flex flex-wrap items-center gap-1 rounded-xl border border-border bg-muted/40 p-1"
                        role="tablist"
                        aria-label="Trial balance sections"
                    >
                        {tabs.map((tab) => {
                            const Icon = tab.icon;
                            const isActive = activeTab === tab.id;
                            return (
                                <button
                                    key={tab.id}
                                    type="button"
                                    role="tab"
                                    id={`trial-balance-tab-${tab.id}`}
                                    aria-selected={isActive}
                                    aria-controls={`trial-balance-panel-${tab.id}`}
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

                    {/* Tab: Schedule */}
                    {activeTab === "schedule" && (
                        <section
                            id="trial-balance-panel-schedule"
                            role="tabpanel"
                            aria-labelledby="trial-balance-tab-schedule"
                            className="overflow-hidden rounded-xl border border-border bg-card"
                        >
                            <div className="flex flex-col gap-3 border-b border-border px-6 py-4 lg:flex-row lg:items-end lg:justify-between">
                                <div>
                                    <h2 className="text-sm font-semibold text-foreground">
                                        Trial balance schedule
                                    </h2>
                                    <p className="mt-0.5 text-xs text-muted-foreground">
                                        Posted debit and credit balances through{" "}
                                        {asOfLabel}
                                    </p>
                                </div>

                                <div className="flex flex-wrap items-end gap-3">
                                    <div className="space-y-1">
                                        <Label
                                            htmlFor="trial-balance-search"
                                            className="text-xs text-muted-foreground"
                                        >
                                            Filter accounts
                                        </Label>
                                        <div className="relative">
                                            <Search
                                                className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
                                                aria-hidden="true"
                                            />
                                            <Input
                                                id="trial-balance-search"
                                                type="text"
                                                value={searchQuery}
                                                onChange={(e) =>
                                                    setSearchQuery(
                                                        e.target.value,
                                                    )
                                                }
                                                placeholder="Code or name…"
                                                className="h-9 w-48 rounded-lg pl-8 pr-7 text-xs"
                                            />
                                            {searchQuery && (
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setSearchQuery("")
                                                    }
                                                    aria-label="Clear account filter"
                                                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                                                >
                                                    <X className="h-3 w-3" />
                                                </button>
                                            )}
                                        </div>
                                    </div>

                                    <div className="space-y-1">
                                        <Label
                                            htmlFor="trial-balance-as-of"
                                            className="text-xs text-muted-foreground"
                                        >
                                            As of
                                        </Label>
                                        <Input
                                            id="trial-balance-as-of"
                                            type="date"
                                            value={activeAsOf}
                                            onChange={(e) =>
                                                apply({ as_of: e.target.value })
                                            }
                                            className="h-9 w-40 rounded-lg text-xs"
                                        />
                                    </div>
                                </div>
                            </div>

                            {availableTypes.length > 1 && (
                                <div className="flex flex-wrap items-center gap-1.5 border-b border-border bg-muted/20 px-6 py-2.5">
                                    {[
                                        { id: "", label: "All types" },
                                        ...availableTypes.map((type) => ({
                                            id: type,
                                            label: formatTypeLabel(type),
                                        })),
                                    ].map((item) => {
                                        const active = typeFilter === item.id;
                                        return (
                                            <button
                                                key={item.id || "__all__"}
                                                type="button"
                                                onClick={() =>
                                                    setTypeFilter(item.id)
                                                }
                                                className={cn(
                                                    "rounded-lg px-2.5 py-1 text-xs font-medium transition-colors",
                                                    active
                                                        ? "bg-primary text-primary-foreground"
                                                        : "text-muted-foreground hover:bg-muted hover:text-foreground",
                                                )}
                                            >
                                                {item.label}
                                            </button>
                                        );
                                    })}
                                    {hasClientFilters && (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setTypeFilter("");
                                                setSearchQuery("");
                                            }}
                                            className="ml-auto text-xs font-medium text-muted-foreground hover:text-foreground hover:underline"
                                        >
                                            Clear filters
                                        </button>
                                    )}
                                </div>
                            )}

                            <DataTable<Row, DataTableFilters>
                                className="rounded-none border-0"
                                paginator={paginator}
                                showFilters={false}
                                filters={tableFilters}
                                columns={columns}
                                routeAction={routeAction}
                                rowKey={(r) => r.account_code}
                                density="compact"
                                verticalAlign="middle"
                                showSearch={false}
                                showDensityToggle={false}
                                emptyIcon={Scale}
                                emptyTitle={
                                    hasClientFilters
                                        ? "No matching accounts"
                                        : "No posted activity"
                                }
                                emptyDescription={
                                    hasClientFilters
                                        ? "Try clearing the account type or search filter."
                                        : "No posted journal entries were found up to the selected date."
                                }
                            />

                            {rows.length > 0 && (
                                <div className="space-y-2 border-t border-border bg-muted/40 px-6 py-3.5 text-xs">
                                    {hasClientFilters && (
                                        <div className="flex flex-wrap items-center justify-between gap-2 text-muted-foreground tabular-nums">
                                            <span>
                                                Filtered subtotal (
                                                {filteredRows.length}{" "}
                                                {filteredRows.length === 1
                                                    ? "account"
                                                    : "accounts"}
                                                )
                                            </span>
                                            <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
                                                <span>
                                                    Dr:{" "}
                                                    <span className="font-mono font-medium text-foreground">
                                                        KES{" "}
                                                        {formatMoney(
                                                            filteredTotals.debit,
                                                        )}
                                                    </span>
                                                </span>
                                                <span>
                                                    Cr:{" "}
                                                    <span className="font-mono font-medium text-foreground">
                                                        KES{" "}
                                                        {formatMoney(
                                                            filteredTotals.credit,
                                                        )}
                                                    </span>
                                                </span>
                                            </div>
                                        </div>
                                    )}
                                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                                        <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-muted-foreground tabular-nums">
                                            <span>
                                                Total debits:{" "}
                                                <span className="font-mono font-medium text-foreground">
                                                    KES{" "}
                                                    {formatMoney(totalDebit)}
                                                </span>
                                            </span>
                                            <span>
                                                Total credits:{" "}
                                                <span className="font-mono font-medium text-foreground">
                                                    KES{" "}
                                                    {formatMoney(totalCredit)}
                                                </span>
                                            </span>
                                        </div>
                                        <div className="flex items-baseline gap-2 sm:text-right">
                                            <span className="font-medium text-muted-foreground">
                                                Difference
                                            </span>
                                            <span
                                                className={cn(
                                                    "font-mono text-sm font-semibold tabular-nums",
                                                    isBalanced
                                                        ? "text-primary"
                                                        : "text-destructive",
                                                )}
                                            >
                                                KES {formatMoney(absDiff)}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </section>
                    )}

                    {/* Tab: Summary */}
                    {activeTab === "summary" && (
                        <section
                            id="trial-balance-panel-summary"
                            role="tabpanel"
                            aria-labelledby="trial-balance-tab-summary"
                            className="space-y-5"
                        >
                            <div className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-12">
                                <div className="flex flex-col justify-between gap-5 rounded-xl border border-border bg-card p-6 lg:col-span-7">
                                    <div>
                                        <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                                            <PieChart className="h-4 w-4 text-primary" />
                                            Volume by account type
                                        </h2>
                                        <p className="mt-0.5 text-xs text-muted-foreground">
                                            Combined debit and credit activity
                                            grouped by account class
                                        </p>
                                    </div>

                                    {typeBreakdown.list.length === 0 ? (
                                        <p className="py-6 text-center text-xs text-muted-foreground">
                                            No posted account activity as of{" "}
                                            {asOfLabel}.
                                        </p>
                                    ) : (
                                        <ul className="space-y-3.5">
                                            {typeBreakdown.list.map((group) => {
                                                const meta = ACCOUNT_TYPE_META[
                                                    group.type
                                                ] ?? {
                                                    label: formatTypeLabel(
                                                        group.type,
                                                    ),
                                                    dot: "bg-muted-foreground/60",
                                                    text: "text-muted-foreground",
                                                    bar: "bg-muted-foreground/60",
                                                };
                                                const pct = Math.max(
                                                    2,
                                                    Math.min(
                                                        100,
                                                        (group.volume /
                                                            typeBreakdown.maxVolume) *
                                                            100,
                                                    ),
                                                );
                                                return (
                                                    <li
                                                        key={group.type}
                                                        className="space-y-1.5"
                                                    >
                                                        <div className="flex items-baseline justify-between gap-3 text-xs">
                                                            <div className="flex items-center gap-2">
                                                                <span className="font-medium text-foreground">
                                                                    {meta.label}
                                                                </span>
                                                                <span className="text-muted-foreground tabular-nums">
                                                                    {
                                                                        group.count
                                                                    }{" "}
                                                                    {group.count ===
                                                                    1
                                                                        ? "account"
                                                                        : "accounts"}
                                                                </span>
                                                            </div>
                                                            <span className="font-mono font-semibold tabular-nums text-foreground">
                                                                KES{" "}
                                                                {formatMoney(
                                                                    group.volume,
                                                                )}
                                                            </span>
                                                        </div>
                                                        <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                                                            <div
                                                                className={cn(
                                                                    "h-full rounded-full transition-all duration-300",
                                                                    meta.bar,
                                                                )}
                                                                style={{
                                                                    width: `${pct}%`,
                                                                }}
                                                            />
                                                        </div>
                                                    </li>
                                                );
                                            })}
                                        </ul>
                                    )}
                                </div>

                                <div className="flex flex-col justify-between gap-5 rounded-xl border border-border bg-card p-6 lg:col-span-5">
                                    <div>
                                        <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                                            <Scale className="h-4 w-4 text-primary" />
                                            Verification check
                                        </h2>
                                        <p className="mt-0.5 text-xs text-muted-foreground">
                                            Double-entry equality proof as of{" "}
                                            {asOfLabel}
                                        </p>
                                    </div>

                                    <div className="space-y-2.5 text-sm">
                                        <div className="flex items-center justify-between">
                                            <span className="text-muted-foreground">
                                                Total debits
                                            </span>
                                            <span className="font-mono text-xs font-medium tabular-nums text-foreground">
                                                KES {formatMoney(totalDebit)}
                                            </span>
                                        </div>
                                        <div className="flex items-center justify-between">
                                            <span className="text-muted-foreground">
                                                Total credits
                                            </span>
                                            <span className="font-mono text-xs font-medium tabular-nums text-foreground">
                                                KES {formatMoney(totalCredit)}
                                            </span>
                                        </div>
                                        <div className="flex items-center justify-between border-t border-border pt-2.5 text-base font-semibold">
                                            <span>Difference</span>
                                            <span
                                                className={cn(
                                                    "font-mono tabular-nums",
                                                    isBalanced
                                                        ? "text-primary"
                                                        : "text-destructive",
                                                )}
                                            >
                                                KES {formatMoney(absDiff)}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="flex items-center justify-between border-t border-border pt-4 text-xs">
                                        <span className="text-muted-foreground">
                                            Trial balance status
                                        </span>
                                        <span
                                            className={cn(
                                                "inline-flex items-center gap-1.5 font-medium",
                                                isBalanced
                                                    ? "text-primary"
                                                    : "text-destructive",
                                            )}
                                        >
                                            <span
                                                className={cn(
                                                    "h-1.5 w-1.5 shrink-0 rounded-full",
                                                    isBalanced
                                                        ? "bg-primary"
                                                        : "bg-destructive",
                                                )}
                                                aria-hidden="true"
                                            />
                                            {isBalanced
                                                ? "Balanced"
                                                : "Out of balance"}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            {typeBreakdown.list.length > 0 && (
                                <div className="overflow-hidden rounded-xl border border-border bg-card">
                                    <div className="border-b border-border px-6 py-4">
                                        <h2 className="text-sm font-semibold text-foreground">
                                            Class subtotals
                                        </h2>
                                        <p className="mt-0.5 text-xs text-muted-foreground">
                                            Debit and credit sums grouped by
                                            account type
                                        </p>
                                    </div>

                                    <dl className="grid grid-cols-1 divide-y divide-border sm:grid-cols-2 lg:grid-cols-3">
                                        {typeBreakdown.list.map((group) => (
                                            <div
                                                key={group.type}
                                                className="border-border px-6 py-4 sm:border-r sm:last:border-r-0"
                                            >
                                                <dt className="flex items-center justify-between gap-2">
                                                    <AccountTypeIndicator
                                                        type={group.type}
                                                    />
                                                    <span className="text-xs text-muted-foreground tabular-nums">
                                                        {group.count}{" "}
                                                        {group.count === 1
                                                            ? "acct"
                                                            : "accts"}
                                                    </span>
                                                </dt>
                                                <dd className="mt-2 space-y-1 text-xs tabular-nums">
                                                    <div className="flex items-center justify-between">
                                                        <span className="text-muted-foreground">
                                                            Debits
                                                        </span>
                                                        <span className="font-mono font-medium text-foreground">
                                                            KES{" "}
                                                            {formatMoney(
                                                                group.debit,
                                                            )}
                                                        </span>
                                                    </div>
                                                    <div className="flex items-center justify-between">
                                                        <span className="text-muted-foreground">
                                                            Credits
                                                        </span>
                                                        <span className="font-mono font-medium text-foreground">
                                                            KES{" "}
                                                            {formatMoney(
                                                                group.credit,
                                                            )}
                                                        </span>
                                                    </div>
                                                </dd>
                                            </div>
                                        ))}
                                    </dl>
                                </div>
                            )}
                        </section>
                    )}
                </div>
            </div>
        </>
    );
}

TrialBalanceIndex.layout = {
    breadcrumbs: [{ title: "Trial Balance", href: "/trial-balance" }],
};
