// resources/js/Pages/tenant/finance/ledger/index.tsx
import { Head, Link, router, usePage } from "@inertiajs/react";
import { useEffect, useMemo, useRef } from "react";
import {
    BookOpen,
    Eye,
    Landmark,
    RotateCcw,
    Scale,
    TrendingDown,
    TrendingUp,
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

import { index as ledgerIndex, show as ledgerShow } from "@/routes/ledger";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

interface Summary {
    id: number;
    account_code: string;
    name: string;
    account_type: string;
    debit: number | string;
    credit: number | string;
    balance: number | string;
}

interface LedgerFilters extends DataTableFilters {
    search?: string;
    account_type?: string;
    from?: string;
    to?: string;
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
    summaries: Summary[];
    filters: {
        search?: string;
        account_type?: string;
        from?: string;
        to?: string;
    };
    account_types?: string[];
}

/* -------------------------------------------------------------------------- */
/* Constants & Helpers                                                        */
/* -------------------------------------------------------------------------- */

const DEFAULT_ACCOUNT_TYPES = [
    "asset",
    "liability",
    "equity",
    "income",
    "expense",
] as const;

const ACCOUNT_TYPE_META: Record<
    string,
    { label: string; dot: string; text: string }
> = {
    asset: {
        label: "Asset",
        dot: "bg-primary",
        text: "text-primary",
    },
    liability: {
        label: "Liability",
        dot: "bg-destructive",
        text: "text-destructive",
    },
    equity: {
        label: "Equity",
        dot: "bg-foreground/60",
        text: "text-muted-foreground",
    },
    income: {
        label: "Income",
        dot: "bg-primary/70",
        text: "text-foreground",
    },
    expense: {
        label: "Expense",
        dot: "bg-accent",
        text: "text-foreground/85",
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
    if (!value) return "";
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

export default function LedgerIndex({
    summaries,
    filters,
    account_types,
}: Props) {
    const page = usePage<{ flash?: FlashPayload | null }>();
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

    const availableTypes = useMemo(() => {
        const list =
            account_types && account_types.length > 0
                ? account_types
                : [...DEFAULT_ACCOUNT_TYPES];
        return Array.from(new Set(list.map((t) => String(t).toLowerCase())));
    }, [account_types]);

    const activeType = (filters.account_type ?? "").toLowerCase();
    const hasFilters = Boolean(
        filters.search?.trim() ||
        activeType ||
        filters.from?.trim() ||
        filters.to?.trim(),
    );

    const periodLabel = useMemo(() => {
        const fromLabel = formatDateLabel(filters.from);
        const toLabel = formatDateLabel(filters.to);
        if (fromLabel && toLabel) return `${fromLabel} – ${toLabel}`;
        if (fromLabel) return `From ${fromLabel}`;
        if (toLabel) return `Through ${toLabel}`;
        return "All posted dates";
    }, [filters.from, filters.to]);

    const totals = useMemo(() => {
        let debit = 0;
        let credit = 0;
        for (const s of summaries) {
            debit += toNumber(s.debit);
            credit += toNumber(s.credit);
        }
        const diff = debit - credit;
        return {
            debit,
            credit,
            diff,
            absDiff: Math.abs(diff),
            isBalanced: Math.abs(diff) < BALANCE_TOLERANCE,
        };
    }, [summaries]);

    const isFilteredByType = Boolean(activeType);

    const stats = useMemo(
        () => [
            {
                id: "accounts",
                title: "Accounts",
                icon: BookOpen,
                value: String(summaries.length),
                hint: activeType
                    ? `${formatTypeLabel(activeType)} accounts`
                    : "With posted activity",
            },
            {
                id: "debits",
                title: "Total debits",
                icon: TrendingUp,
                value: `KES ${formatMoney(totals.debit)}`,
                hint: periodLabel,
            },
            {
                id: "credits",
                title: "Total credits",
                icon: TrendingDown,
                value: `KES ${formatMoney(totals.credit)}`,
                hint: periodLabel,
            },
            {
                id: "difference",
                title: "Trial difference",
                icon: Scale,
                value: `KES ${formatMoney(totals.absDiff)}`,
                hint: isFilteredByType
                    ? "Filtered view (partial ledger)"
                    : totals.isBalanced
                      ? "Debits equal credits"
                      : totals.diff > 0
                        ? "Debit excess"
                        : "Credit excess",
                tone: isFilteredByType
                    ? undefined
                    : totals.isBalanced
                      ? ("success" as const)
                      : ("danger" as const),
                accent: true,
            },
        ],
        [summaries.length, activeType, totals, periodLabel, isFilteredByType],
    );

    const buildShowUrl = (id: number) => {
        const base = ledgerShow(id).url;
        const params = new URLSearchParams();
        if (filters.from) params.set("from", filters.from);
        if (filters.to) params.set("to", filters.to);
        const qs = params.toString();
        return qs ? `${base}?${qs}` : base;
    };

    const routeAction: RouteAction = useMemo(
        () => ({
            url: (params) =>
                ledgerIndex({
                    query: (params ?? {}) as Record<
                        string,
                        string | number | boolean
                    >,
                }).url,
        }),
        [],
    );

    const apply = (patch: Record<string, unknown>) => {
        const next = {
            ...filters,
            ...patch,
        };
        const clean: Record<string, string | number | boolean> = {};
        for (const [k, v] of Object.entries(next)) {
            if (v !== undefined && v !== null && v !== "") {
                clean[k] = v as string | number | boolean;
            }
        }
        router.get(
            ledgerIndex({ query: clean }).url,
            {},
            {
                preserveState: true,
                preserveScroll: true,
                replace: true,
            },
        );
    };

    const resetFilters = () => {
        router.get(
            ledgerIndex().url,
            {},
            {
                preserveState: true,
                preserveScroll: true,
                replace: true,
            },
        );
    };

    const columns: DataTableColumn<Summary>[] = useMemo(
        () => [
            {
                key: "account_code",
                label: "Code",
                sortable: false,
                className: "w-28",
                cell: (s) => (
                    <span className="font-mono text-xs text-muted-foreground tabular-nums">
                        {s.account_code}
                    </span>
                ),
            },
            {
                key: "name",
                label: "Account",
                sortable: false,
                icon: BookOpen,
                cell: (s) => (
                    <Link
                        href={buildShowUrl(s.id)}
                        className="text-sm font-medium text-foreground transition-colors hover:text-primary hover:underline"
                    >
                        {s.name}
                    </Link>
                ),
            },
            {
                key: "account_type",
                label: "Type",
                sortable: false,
                cell: (s) => <AccountTypeIndicator type={s.account_type} />,
            },
            {
                key: "debit",
                label: "Debits (KES)",
                sortable: false,
                align: "right",
                headerClassName: "text-right",
                className: "text-right",
                cell: (s) => {
                    const amount = toNumber(s.debit);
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
                label: "Credits (KES)",
                sortable: false,
                align: "right",
                headerClassName: "text-right",
                className: "text-right",
                cell: (s) => {
                    const amount = toNumber(s.credit);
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
                sortable: false,
                align: "right",
                headerClassName: "text-right",
                className: "text-right",
                cell: (s) => {
                    const bal = toNumber(s.balance);
                    return (
                        <span
                            className={cn(
                                "font-mono text-xs font-semibold tabular-nums",
                                Math.abs(bal) >= BALANCE_TOLERANCE
                                    ? "text-foreground"
                                    : "text-muted-foreground",
                            )}
                        >
                            {formatMoney(Math.abs(bal))}
                            {bal < -BALANCE_TOLERANCE ? (
                                <span className="ml-1 font-sans text-[11px] font-medium text-muted-foreground">
                                    Cr
                                </span>
                            ) : bal > BALANCE_TOLERANCE ? (
                                <span className="ml-1 font-sans text-[11px] font-medium text-primary">
                                    Dr
                                </span>
                            ) : null}
                        </span>
                    );
                },
            },
        ],
        [filters.from, filters.to],
    );

    const paginator: LengthAwarePaginator<Summary> = useMemo(
        () => ({
            data: summaries,
            current_page: 1,
            last_page: 1,
            per_page: summaries.length || 1,
            total: summaries.length,
            from: summaries.length > 0 ? 1 : null,
            to: summaries.length > 0 ? summaries.length : null,
            links: [],
        }),
        [summaries],
    );

    const tableFilters: LedgerFilters = useMemo(
        () => ({
            search: filters.search ?? "",
            account_type: filters.account_type ?? "",
            from: filters.from ?? "",
            to: filters.to ?? "",
        }),
        [filters.search, filters.account_type, filters.from, filters.to],
    );

    return (
        <>
            <Head title="General Ledger" />

            <div className="mx-auto w-full max-w-6xl space-y-5 p-4 md:p-6">
                <PageHeader
                    title="General Ledger"
                    icon={
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                            <Landmark className="h-5 w-5" aria-hidden="true" />
                        </div>
                    }
                    meta={
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted-foreground">
                            <span className="tabular-nums">
                                {summaries.length}{" "}
                                {summaries.length === 1
                                    ? "account"
                                    : "accounts"}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{periodLabel}</span>
                            {!isFilteredByType && summaries.length > 0 && (
                                <>
                                    <span aria-hidden="true">·</span>
                                    <span
                                        className={cn(
                                            "inline-flex items-center gap-1.5 font-medium",
                                            totals.isBalanced
                                                ? "text-primary"
                                                : "text-destructive",
                                        )}
                                    >
                                        <span
                                            className={cn(
                                                "h-1.5 w-1.5 shrink-0 rounded-full",
                                                totals.isBalanced
                                                    ? "bg-primary"
                                                    : "bg-destructive",
                                            )}
                                            aria-hidden="true"
                                        />
                                        {totals.isBalanced
                                            ? "Balanced"
                                            : "Out of balance"}
                                    </span>
                                </>
                            )}
                        </div>
                    }
                    actions={
                        hasFilters ? (
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={resetFilters}
                            >
                                <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
                                Reset filters
                            </Button>
                        ) : undefined
                    }
                />

                {/* Row 1: 4 KPI Cards */}
                <StatsCards data={stats} cols={4} />

                {/* Row 2: Account Type Tabs + Unified Ledger Table Card */}
                <div className="space-y-4">
                    <div
                        className="flex flex-wrap items-center gap-1 rounded-xl border border-border bg-muted/40 p-1"
                        role="tablist"
                        aria-label="Filter by account type"
                    >
                        {[
                            { id: "", label: "All accounts" },
                            ...availableTypes.map((type) => ({
                                id: type,
                                label: formatTypeLabel(type),
                            })),
                        ].map((tab) => {
                            const isActive = activeType === tab.id;
                            return (
                                <button
                                    key={tab.id || "__all__"}
                                    type="button"
                                    role="tab"
                                    aria-selected={isActive}
                                    onClick={() =>
                                        apply({ account_type: tab.id })
                                    }
                                    className={cn(
                                        "inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-medium whitespace-nowrap transition-colors",
                                        isActive
                                            ? "border border-border/80 bg-card text-foreground shadow-xs"
                                            : "text-muted-foreground hover:text-foreground",
                                    )}
                                >
                                    <span>{tab.label}</span>
                                    {isActive && (
                                        <span className="font-mono text-[11px] font-semibold tabular-nums text-primary">
                                            {summaries.length}
                                        </span>
                                    )}
                                </button>
                            );
                        })}
                    </div>

                    <section className="overflow-hidden rounded-xl border border-border bg-card">
                        <div className="flex flex-col gap-3 border-b border-border px-6 py-4 lg:flex-row lg:items-end lg:justify-between">
                            <div>
                                <h2 className="text-sm font-semibold text-foreground">
                                    Account summary
                                </h2>
                                <p className="mt-0.5 text-xs text-muted-foreground">
                                    Posted debit and credit totals per account
                                    for the selected period
                                </p>
                            </div>

                            <div className="flex flex-wrap items-end gap-3">
                                <div className="space-y-1">
                                    <Label
                                        htmlFor="ledger-from"
                                        className="text-xs text-muted-foreground"
                                    >
                                        From
                                    </Label>
                                    <Input
                                        id="ledger-from"
                                        type="date"
                                        value={filters.from ?? ""}
                                        max={filters.to || undefined}
                                        onChange={(e) =>
                                            apply({ from: e.target.value })
                                        }
                                        className="h-9 w-40 rounded-lg text-xs"
                                    />
                                </div>
                                <div className="space-y-1">
                                    <Label
                                        htmlFor="ledger-to"
                                        className="text-xs text-muted-foreground"
                                    >
                                        To
                                    </Label>
                                    <Input
                                        id="ledger-to"
                                        type="date"
                                        value={filters.to ?? ""}
                                        min={filters.from || undefined}
                                        onChange={(e) =>
                                            apply({ to: e.target.value })
                                        }
                                        className="h-9 w-40 rounded-lg text-xs"
                                    />
                                </div>
                            </div>
                        </div>

                        <DataTable<Summary, LedgerFilters>
                            className="rounded-none border-0"
                            paginator={paginator}
                            showFilters={false}
                            filters={tableFilters}
                            columns={columns}
                            routeAction={routeAction}
                            rowKey={(s) => s.id}
                            density="compact"
                            verticalAlign="middle"
                            searchPlaceholder="Search by code or account name…"
                            showDensityToggle={false}
                            emptyIcon={BookOpen}
                            emptyTitle="No account activity"
                            emptyDescription="No posted journal lines matched the selected date range or account type."
                            actions={(s) => (
                                <Button
                                    asChild
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8 rounded-md text-muted-foreground hover:text-foreground"
                                >
                                    <Link
                                        href={buildShowUrl(s.id)}
                                        aria-label={`View ledger ${s.name}`}
                                        title={`View ${s.name}`}
                                    >
                                        <Eye className="h-4 w-4" />
                                    </Link>
                                </Button>
                            )}
                        />

                        {summaries.length > 0 && (
                            <div className="flex flex-col gap-2 border-t border-border bg-muted/40 px-6 py-3.5 text-xs sm:flex-row sm:items-center sm:justify-between">
                                <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-muted-foreground tabular-nums">
                                    <span>
                                        Debits:{" "}
                                        <span className="font-mono font-medium text-foreground">
                                            KES {formatMoney(totals.debit)}
                                        </span>
                                    </span>
                                    <span>
                                        Credits:{" "}
                                        <span className="font-mono font-medium text-foreground">
                                            KES {formatMoney(totals.credit)}
                                        </span>
                                    </span>
                                </div>
                                <div className="flex items-baseline gap-2 sm:text-right">
                                    <span className="font-medium text-muted-foreground">
                                        {isFilteredByType
                                            ? "Net movement"
                                            : "Difference"}
                                    </span>
                                    <span
                                        className={cn(
                                            "font-mono text-sm font-semibold tabular-nums",
                                            isFilteredByType
                                                ? "text-foreground"
                                                : totals.isBalanced
                                                  ? "text-primary"
                                                  : "text-destructive",
                                        )}
                                    >
                                        KES {formatMoney(totals.absDiff)}
                                    </span>
                                </div>
                            </div>
                        )}
                    </section>
                </div>
            </div>
        </>
    );
}

LedgerIndex.layout = {
    breadcrumbs: [{ title: "General Ledger", href: "/ledger" }],
};
