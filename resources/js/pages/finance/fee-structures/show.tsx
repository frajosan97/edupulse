// resources/js/Pages/tenant/finance/fee-structures/show.tsx
import { Head, Link, router, usePage } from "@inertiajs/react";
import { useEffect, useMemo, useState } from "react";
import {
    ArrowLeft,
    CalendarDays,
    CheckCircle2,
    CircleDollarSign,
    GraduationCap,
    Layers,
    Pencil,
    PieChart,
    ShieldCheck,
    Trash2,
    XCircle,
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
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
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

import { cn } from "@/lib/utils";

import {
    index as structuresIndex,
    edit as structuresEdit,
    destroy as structuresDestroy,
} from "@/routes/fee-structures";

import type {
    BillingBasis,
    FeeStructure,
    FeeStructureItem,
} from "@/types/finance";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

interface Props {
    structure: FeeStructure;
    total_amount: number;
    can: {
        update: boolean;
        delete: boolean;
        editItems: boolean;
    };
}

type ItemFilters = DataTableFilters & {
    category?: string;
    requirement?: string;
};

/* -------------------------------------------------------------------------- */
/* Constants & Helpers                                                        */
/* -------------------------------------------------------------------------- */

const STATUS_META: Record<
    string,
    { label: string; dot: string; text: string }
> = {
    active: {
        label: "Active",
        dot: "bg-emerald-600",
        text: "text-emerald-700 dark:text-emerald-400",
    },
    draft: {
        label: "Draft",
        dot: "bg-amber-500",
        text: "text-amber-700 dark:text-amber-400",
    },
    inactive: {
        label: "Inactive",
        dot: "bg-muted-foreground/60",
        text: "text-muted-foreground",
    },
};

const BASIS_LABELS: Record<BillingBasis, string> = {
    fixed: "Fixed",
    per_student: "Per student",
    per_unit: "Per unit",
    per_credit_hour: "Per credit hour",
};

const CATEGORY_COLORS = [
    "#0F5C4D",
    "#2563EB",
    "#D97706",
    "#475569",
    "#0D9488",
    "#7C3AED",
];

function formatMoney(value: number | string | null | undefined): string {
    if (value === null || value === undefined) return "0.00";
    const n = typeof value === "string" ? Number(value) : value;
    if (!Number.isFinite(n)) return "0.00";
    return n.toLocaleString(undefined, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });
}

function toNumber(value: number | string | null | undefined): number {
    if (value === null || value === undefined) return 0;
    const n = typeof value === "string" ? Number(value) : value;
    return Number.isFinite(n) ? n : 0;
}

function formatDate(value: string | null | undefined): string {
    if (!value) return "—";
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return "—";
    return d.toLocaleDateString(undefined, {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });
}

/** Unboxed status indicator (zero-pill hairline convention) */
function StatusIndicator({ status }: { status: string }) {
    const key = String(status ?? "").toLowerCase();
    const meta = STATUS_META[key] ?? {
        label: key ? key.charAt(0).toUpperCase() + key.slice(1) : "Unknown",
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
                className={cn("h-1.5 w-1.5 rounded-full shrink-0", meta.dot)}
                aria-hidden="true"
            />
            {meta.label}
        </span>
    );
}

/**
 * Self-contained horizontal bar breakdown of fee items by category.
 * Aggregated strictly from real structure.items (zero mock data).
 */
function CategoryBreakdownChart({
    items,
    currency,
    totalAmount,
}: {
    items: FeeStructureItem[];
    currency: string;
    totalAmount: number;
}) {
    const [hoveredKey, setHoveredKey] = useState<string | null>(null);

    const buckets = useMemo(() => {
        const map = new Map<
            string,
            { label: string; amount: number; count: number }
        >();
        for (const item of items) {
            const label = item.category?.name?.trim() || "Uncategorized";
            const existing = map.get(label);
            const amt = Math.max(0, toNumber(item.amount));
            if (existing) {
                existing.amount += amt;
                existing.count += 1;
            } else {
                map.set(label, { label, amount: amt, count: 1 });
            }
        }
        return Array.from(map.values()).sort(
            (a, b) => b.amount - a.amount || a.label.localeCompare(b.label),
        );
    }, [items]);

    const computedTotal = useMemo(
        () =>
            Math.max(
                totalAmount,
                buckets.reduce((sum, b) => sum + b.amount, 0),
            ),
        [totalAmount, buckets],
    );
    const maxAmount = useMemo(
        () => buckets.reduce((max, b) => Math.max(max, b.amount), 0),
        [buckets],
    );

    if (buckets.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center py-8 text-center">
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
                    <Layers className="h-5 w-5" />
                </div>
                <p className="mt-3 text-xs text-muted-foreground">
                    Add fee items to see the category composition.
                </p>
            </div>
        );
    }

    return (
        <div className="space-y-3">
            {buckets.map((bucket, idx) => {
                const barPct =
                    maxAmount > 0
                        ? Math.max(4, (bucket.amount / maxAmount) * 100)
                        : 0;
                const share =
                    computedTotal > 0
                        ? ((bucket.amount / computedTotal) * 100).toFixed(1)
                        : "0.0";
                const isActive = hoveredKey === bucket.label;
                const isDimmed = hoveredKey !== null && !isActive;

                return (
                    <div
                        key={bucket.label}
                        onMouseEnter={() => setHoveredKey(bucket.label)}
                        onMouseLeave={() => setHoveredKey(null)}
                        className={cn(
                            "space-y-1.5 rounded-lg px-2 py-1.5 transition-colors",
                            isActive && "bg-muted/50",
                            isDimmed && "opacity-50",
                        )}
                    >
                        <div className="flex items-center justify-between gap-3 text-xs">
                            <div className="flex items-center gap-2 min-w-0">
                                <span
                                    className="h-2.5 w-2.5 rounded-sm shrink-0"
                                    style={{
                                        backgroundColor:
                                            CATEGORY_COLORS[
                                                idx % CATEGORY_COLORS.length
                                            ],
                                    }}
                                />
                                <span className="truncate font-medium text-foreground">
                                    {bucket.label}
                                </span>
                                <span className="text-[11px] text-muted-foreground shrink-0 tabular-nums">
                                    ({bucket.count})
                                </span>
                            </div>
                            <div className="flex items-center gap-2.5 shrink-0 tabular-nums">
                                <span className="font-mono font-semibold text-foreground">
                                    {currency} {formatMoney(bucket.amount)}
                                </span>
                                <span className="w-11 text-right font-mono text-[11px] text-muted-foreground">
                                    {share}%
                                </span>
                            </div>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                            <div
                                className="h-full rounded-full transition-all duration-300"
                                style={{
                                    width: `${barPct}%`,
                                    backgroundColor:
                                        CATEGORY_COLORS[
                                            idx % CATEGORY_COLORS.length
                                        ],
                                }}
                            />
                        </div>
                    </div>
                );
            })}
        </div>
    );
}

/**
 * Self-contained interactive SVG donut showing Mandatory vs Optional fee split.
 */
function RequirementSplitDonut({
    mandatoryAmount,
    optionalAmount,
    mandatoryCount,
    optionalCount,
    currency,
}: {
    mandatoryAmount: number;
    optionalAmount: number;
    mandatoryCount: number;
    optionalCount: number;
    currency: string;
}) {
    const [hovered, setHovered] = useState<"mandatory" | "optional" | null>(
        null,
    );

    const safeMandatory = Math.max(0, mandatoryAmount);
    const safeOptional = Math.max(0, optionalAmount);
    const total = safeMandatory + safeOptional;
    const mandatoryPct =
        total > 0 ? Math.round((safeMandatory / total) * 100) : 0;

    if (total <= 0) {
        return (
            <div className="flex flex-col items-center justify-center py-8 text-center">
                <div className="flex h-20 w-20 items-center justify-center rounded-full border-4 border-dashed border-border font-mono text-xs text-muted-foreground">
                    0%
                </div>
                <p className="mt-3 text-xs text-muted-foreground">
                    No fee amounts configured yet.
                </p>
            </div>
        );
    }

    const radius = 54;
    const strokeWidth = 16;
    const circumference = 2 * Math.PI * radius;
    const mandatoryDash = (safeMandatory / total) * circumference;
    const optionalDash = (safeOptional / total) * circumference;

    return (
        <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative h-36 w-36 shrink-0">
                <svg
                    viewBox="0 0 148 148"
                    className="h-full w-full -rotate-90"
                    role="img"
                    aria-label="Mandatory versus optional fee breakdown"
                >
                    <circle
                        cx="74"
                        cy="74"
                        r={radius}
                        fill="none"
                        stroke="hsl(var(--muted))"
                        strokeWidth={strokeWidth}
                    />
                    {safeMandatory > 0 && (
                        <circle
                            cx="74"
                            cy="74"
                            r={radius}
                            fill="none"
                            stroke="#0F5C4D"
                            strokeWidth={
                                hovered === "mandatory"
                                    ? strokeWidth + 3
                                    : strokeWidth
                            }
                            strokeDasharray={`${Math.max(0, mandatoryDash - 1.5)} ${circumference}`}
                            strokeDashoffset={0}
                            className="cursor-pointer transition-all duration-200"
                            opacity={hovered === "optional" ? 0.35 : 1}
                            onMouseEnter={() => setHovered("mandatory")}
                            onMouseLeave={() => setHovered(null)}
                        />
                    )}
                    {safeOptional > 0 && (
                        <circle
                            cx="74"
                            cy="74"
                            r={radius}
                            fill="none"
                            stroke="#D97706"
                            strokeWidth={
                                hovered === "optional"
                                    ? strokeWidth + 3
                                    : strokeWidth
                            }
                            strokeDasharray={`${Math.max(0, optionalDash - 1.5)} ${circumference}`}
                            strokeDashoffset={-mandatoryDash}
                            className="cursor-pointer transition-all duration-200"
                            opacity={hovered === "mandatory" ? 0.35 : 1}
                            onMouseEnter={() => setHovered("optional")}
                            onMouseLeave={() => setHovered(null)}
                        />
                    )}
                </svg>

                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-3 text-center">
                    <span className="font-mono text-xl font-semibold tabular-nums text-foreground">
                        {hovered === "optional"
                            ? `${100 - mandatoryPct}%`
                            : `${mandatoryPct}%`}
                    </span>
                    <span className="text-[11px] font-medium text-muted-foreground">
                        {hovered === "optional" ? "Optional" : "Mandatory"}
                    </span>
                </div>
            </div>

            <ul className="w-full space-y-2 text-xs">
                <li className="flex items-center justify-between gap-3 rounded-lg bg-muted/50 px-2.5 py-2">
                    <span className="font-medium text-muted-foreground">
                        Structure total
                    </span>
                    <span className="font-mono font-semibold tabular-nums text-foreground">
                        {currency} {formatMoney(total)}
                    </span>
                </li>
                <li
                    onMouseEnter={() => setHovered("mandatory")}
                    onMouseLeave={() => setHovered(null)}
                    className="flex items-center justify-between gap-3 rounded-lg px-2.5 py-1.5 hover:bg-muted/40 cursor-pointer"
                >
                    <div className="flex items-center gap-2 min-w-0">
                        <span className="h-2.5 w-2.5 rounded-sm bg-[#0F5C4D] shrink-0" />
                        <span className="font-medium text-foreground">
                            Mandatory
                        </span>
                        <span className="text-[11px] text-muted-foreground tabular-nums">
                            ({mandatoryCount})
                        </span>
                    </div>
                    <span className="font-mono font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                        {currency} {formatMoney(safeMandatory)}
                    </span>
                </li>
                <li
                    onMouseEnter={() => setHovered("optional")}
                    onMouseLeave={() => setHovered(null)}
                    className="flex items-center justify-between gap-3 rounded-lg px-2.5 py-1.5 hover:bg-muted/40 cursor-pointer"
                >
                    <div className="flex items-center gap-2 min-w-0">
                        <span className="h-2.5 w-2.5 rounded-sm bg-[#D97706] shrink-0" />
                        <span className="font-medium text-foreground">
                            Optional
                        </span>
                        <span className="text-[11px] text-muted-foreground tabular-nums">
                            ({optionalCount})
                        </span>
                    </div>
                    <span className="font-mono font-semibold tabular-nums text-amber-700 dark:text-amber-400">
                        {currency} {formatMoney(safeOptional)}
                    </span>
                </li>
            </ul>
        </div>
    );
}

/* -------------------------------------------------------------------------- */
/* Page                                                                       */
/* -------------------------------------------------------------------------- */

export default function FeeStructureShow({
    structure,
    total_amount,
    can,
}: Props) {
    const { flash } = usePage<{
        flash?: {
            toast?: {
                type?: "success" | "error" | "warning" | "info";
                message?: string;
            } | null;
        } | null;
    }>().props;

    const [deleteOpen, setDeleteOpen] = useState(false);
    const [deleting, setDeleting] = useState(false);

    useEffect(() => {
        const n = flash?.toast;
        if (!n?.message) return;
        switch (n.type) {
            case "success":
                toast.success(n.message);
                break;
            case "warning":
                toast.warning(n.message);
                break;
            case "info":
                toast.info(n.message);
                break;
            default:
                toast.error(n.message);
        }
    }, [flash?.toast]);

    const items: FeeStructureItem[] = useMemo(
        () => structure.items ?? [],
        [structure.items],
    );
    const isActive = structure.status === "active";

    /* ---------- Financial rollups (real items only) ---------- */

    const summary = useMemo(() => {
        let mandatoryAmount = 0;
        let optionalAmount = 0;
        let mandatoryCount = 0;
        let optionalCount = 0;

        for (const item of items) {
            const amt = Math.max(0, toNumber(item.amount));
            if (item.is_mandatory) {
                mandatoryAmount += amt;
                mandatoryCount += 1;
            } else {
                optionalAmount += amt;
                optionalCount += 1;
            }
        }

        const itemsTotal = mandatoryAmount + optionalAmount;
        return {
            mandatoryAmount,
            optionalAmount,
            mandatoryCount,
            optionalCount,
            total: Math.max(toNumber(total_amount), itemsTotal),
        };
    }, [items, total_amount]);

    const availableCategories = useMemo(() => {
        const names = new Set<string>();
        for (const item of items) {
            if (item.category?.name) names.add(item.category.name);
        }
        return Array.from(names).sort((a, b) => a.localeCompare(b));
    }, [items]);

    const hasBothRequirements =
        summary.mandatoryCount > 0 && summary.optionalCount > 0;

    /* ---------- Client-side sort/filter state (no search box) ---------- */

    const [filters, setFilters] = useState<ItemFilters>({
        search: "",
        sort: "",
        dir: "asc",
        per_page: 25,
        page: 1,
        category: "",
        requirement: "",
    });

    const filteredItems = useMemo(() => {
        const cat = filters.category || "";
        const req = filters.requirement || "";

        const list = items.filter((item) => {
            if (cat && (item.category?.name ?? "Uncategorized") !== cat) {
                return false;
            }
            if (req === "mandatory" && !item.is_mandatory) return false;
            if (req === "optional" && item.is_mandatory) return false;
            return true;
        });

        const dir = filters.dir === "desc" ? -1 : 1;
        const field = filters.sort || "";
        if (!field) return list;

        return [...list].sort((a, b) => {
            if (field === "amount") {
                return (toNumber(a.amount) - toNumber(b.amount)) * dir;
            }
            if (field === "category") {
                return (
                    (a.category?.name ?? "").localeCompare(
                        b.category?.name ?? "",
                    ) * dir
                );
            }
            if (field === "billing_basis") {
                const labelA =
                    BASIS_LABELS[a.billing_basis as BillingBasis] ??
                    a.billing_basis;
                const labelB =
                    BASIS_LABELS[b.billing_basis as BillingBasis] ??
                    b.billing_basis;
                return String(labelA).localeCompare(String(labelB)) * dir;
            }
            if (field === "is_mandatory") {
                return (
                    (Number(Boolean(a.is_mandatory)) -
                        Number(Boolean(b.is_mandatory))) *
                    dir
                );
            }
            return (
                (a.description ?? "").localeCompare(b.description ?? "") * dir
            );
        });
    }, [items, filters]);

    const perPage = Math.max(Number(filters.per_page) || 25, 1);
    const totalFiltered = filteredItems.length;
    const lastPage = Math.max(1, Math.ceil(totalFiltered / perPage));
    const safePage = Math.min(Math.max(1, Number(filters.page) || 1), lastPage);
    const startIdx = (safePage - 1) * perPage;
    const visibleItems = filteredItems.slice(startIdx, startIdx + perPage);

    /* O(1) sequential row index map matching the current sort/page */
    const rowIndexMap = useMemo(() => {
        const map = new Map<number, number>();
        visibleItems.forEach((item, idx) => {
            map.set(item.id, startIdx + idx + 1);
        });
        return map;
    }, [visibleItems, startIdx]);

    const itemsPaginator: LengthAwarePaginator<FeeStructureItem> = useMemo(
        () => ({
            data: visibleItems,
            current_page: safePage,
            last_page: lastPage,
            per_page: perPage,
            total: totalFiltered,
            from: totalFiltered === 0 ? null : startIdx + 1,
            to: totalFiltered === 0 ? null : startIdx + visibleItems.length,
            links: [],
        }),
        [visibleItems, safePage, lastPage, perPage, totalFiltered, startIdx],
    );

    const routeAction: RouteAction = useMemo(
        () => ({
            url: () =>
                typeof window !== "undefined"
                    ? `${window.location.pathname}${window.location.search}`
                    : "",
        }),
        [],
    );

    const confirmDelete = () => {
        if (deleting) return;
        setDeleting(true);
        router.delete(structuresDestroy.url(structure.id), {
            preserveScroll: true,
            onSuccess: () => setDeleteOpen(false),
            onFinish: () => setDeleting(false),
        });
    };

    /* ---------- KPI cards (no redundant Currency card) ---------- */

    const stats = useMemo(
        () => [
            {
                id: "total-amount",
                title: "Total Amount",
                icon: CircleDollarSign,
                value: `${structure.currency} ${formatMoney(summary.total)}`,
                hint: `${items.length} line item${items.length === 1 ? "" : "s"}`,
                accent: true,
            },
            {
                id: "mandatory-amount",
                title: "Mandatory Total",
                icon: ShieldCheck,
                value: `${structure.currency} ${formatMoney(summary.mandatoryAmount)}`,
                hint: `${summary.mandatoryCount} required · ${summary.optionalCount} optional`,
            },
            {
                id: "academic-year",
                title: "Academic Year",
                icon: CalendarDays,
                value: structure.academic_year?.name ?? "—",
                hint: structure.academic_period?.name ?? "All periods",
            },
            {
                id: "applies-to",
                title: "Applies To",
                icon: GraduationCap,
                value:
                    structure.class?.name ??
                    structure.programme?.name ??
                    "All students",
                hint: structure.class
                    ? "School level"
                    : structure.programme
                      ? "Tertiary level"
                      : "Unrestricted",
            },
        ],
        [structure, summary, items.length],
    );

    /* ---------- Columns (proper align + O(1) index + zero pills) ---------- */

    const columns: DataTableColumn<FeeStructureItem>[] = useMemo(
        () => [
            {
                key: "index",
                label: "#",
                sortable: false,
                align: "center",
                width: "48px",
                className:
                    "text-muted-foreground font-mono text-xs tabular-nums",
                cell: (item) => rowIndexMap.get(item.id) ?? "—",
            },
            {
                key: "description",
                label: "Description",
                sortable: true,
                sortKey: "description",
                minWidth: "220px",
                className: "font-medium text-foreground",
                cell: (item) => item.description,
            },
            {
                key: "category",
                label: "Category",
                sortable: true,
                sortKey: "category",
                className: "text-xs text-muted-foreground whitespace-nowrap",
                cell: (item) => item.category?.name ?? "—",
            },
            {
                key: "billing_basis",
                label: "Billing",
                sortable: true,
                sortKey: "billing_basis",
                className: "text-xs text-muted-foreground whitespace-nowrap",
                cell: (item) =>
                    BASIS_LABELS[item.billing_basis as BillingBasis] ??
                    item.billing_basis,
            },
            {
                key: "is_mandatory",
                label: "Required",
                sortable: true,
                sortKey: "is_mandatory",
                align: "center",
                className: "whitespace-nowrap",
                cell: (item) =>
                    item.is_mandatory ? (
                        <span
                            className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400"
                            title="Mandatory fee item"
                        >
                            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                            Yes
                        </span>
                    ) : (
                        <span
                            className="inline-flex items-center gap-1 text-xs text-muted-foreground"
                            title="Optional fee item"
                        >
                            <XCircle className="h-3.5 w-3.5 shrink-0" />
                            Optional
                        </span>
                    ),
            },
            {
                key: "amount",
                label: `Amount (${structure.currency})`,
                sortable: true,
                sortKey: "amount",
                align: "right",
                className:
                    "font-mono text-xs font-semibold tabular-nums text-foreground whitespace-nowrap",
                cell: (item) => formatMoney(item.amount),
            },
        ],
        [rowIndexMap, structure.currency],
    );

    const showTableFilters =
        items.length > 0 &&
        (availableCategories.length > 1 || hasBothRequirements);

    return (
        <>
            <Head title={structure.name} />

            <div className="mx-auto w-full max-w-6xl space-y-5 p-4 md:p-6">
                <PageHeader
                    title={structure.name}
                    icon={
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                            <Layers className="h-5 w-5" />
                        </div>
                    }
                    meta={
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted-foreground">
                            <span className="font-mono">{structure.code}</span>
                            <span aria-hidden="true">·</span>
                            <StatusIndicator status={structure.status} />
                            <span aria-hidden="true">·</span>
                            <span>
                                Created {formatDate(structure.created_at)}
                            </span>
                        </div>
                    }
                    actions={
                        <div className="flex flex-wrap items-center gap-2">
                            <Button variant="outline" size="sm" asChild>
                                <Link href={structuresIndex().url}>
                                    <ArrowLeft className="mr-1.5 h-4 w-4" />
                                    Back
                                </Link>
                            </Button>

                            {can.update && (
                                <Button variant="outline" size="sm" asChild>
                                    <Link
                                        href={structuresEdit(structure.id).url}
                                    >
                                        <Pencil className="mr-1.5 h-3.5 w-3.5" />
                                        Edit
                                    </Link>
                                </Button>
                            )}

                            {can.delete && (
                                <Button
                                    variant="outline"
                                    size="sm"
                                    className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                                    onClick={() => setDeleteOpen(true)}
                                >
                                    <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                                    Delete
                                </Button>
                            )}
                        </div>
                    }
                />

                <StatsCards data={stats} cols={4} />

                {structure.description && (
                    <section className="rounded-xl border border-border bg-card px-6 py-4">
                        <h2 className="text-xs font-semibold text-foreground">
                            Description
                        </h2>
                        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                            {structure.description}
                        </p>
                    </section>
                )}

                {/* Graphical Fee Breakdown Row (real items only) */}
                {items.length > 0 && (
                    <section className="grid grid-cols-1 gap-5 lg:grid-cols-12 items-stretch">
                        <div className="rounded-xl border border-border bg-card p-6 lg:col-span-7 flex flex-col justify-between gap-4">
                            <div className="flex items-start justify-between gap-3">
                                <div>
                                    <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                                        <Layers className="h-4 w-4 text-primary" />
                                        Composition by category
                                    </h2>
                                    <p className="mt-0.5 text-xs text-muted-foreground">
                                        Share of total fees grouped by category
                                    </p>
                                </div>
                                <span className="shrink-0 font-mono text-xs text-muted-foreground tabular-nums">
                                    {availableCategories.length || 1}{" "}
                                    {(availableCategories.length || 1) === 1
                                        ? "group"
                                        : "groups"}
                                </span>
                            </div>
                            <CategoryBreakdownChart
                                items={items}
                                currency={structure.currency}
                                totalAmount={summary.total}
                            />
                        </div>

                        <div className="rounded-xl border border-border bg-card p-6 lg:col-span-5 flex flex-col justify-between gap-4">
                            <div>
                                <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                                    <PieChart className="h-4 w-4 text-primary" />
                                    Mandatory vs optional
                                </h2>
                                <p className="mt-0.5 text-xs text-muted-foreground">
                                    Required baseline compared with optional
                                    add-ons
                                </p>
                            </div>
                            <RequirementSplitDonut
                                mandatoryAmount={summary.mandatoryAmount}
                                optionalAmount={summary.optionalAmount}
                                mandatoryCount={summary.mandatoryCount}
                                optionalCount={summary.optionalCount}
                                currency={structure.currency}
                            />
                        </div>
                    </section>
                )}

                {/* Unified Single-Surface Items Table (zero double border) */}
                <section className="overflow-hidden rounded-xl border border-border bg-card">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-6 py-4">
                        <div>
                            <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                                <Layers className="h-4 w-4 text-primary" />
                                Fee line items
                            </h2>
                            <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                                {totalFiltered === items.length
                                    ? `${items.length} item${items.length === 1 ? "" : "s"} in this structure`
                                    : `Showing ${totalFiltered} of ${items.length} items`}
                            </p>
                        </div>

                        {can.editItems && (
                            <Button variant="outline" size="sm" asChild>
                                <Link href={structuresEdit(structure.id).url}>
                                    <Pencil className="mr-1.5 h-3.5 w-3.5" />
                                    Edit items
                                </Link>
                            </Button>
                        )}
                    </div>

                    <DataTable<FeeStructureItem, ItemFilters>
                        className="rounded-none border-0"
                        paginator={itemsPaginator}
                        filters={filters}
                        columns={columns}
                        routeAction={routeAction}
                        rowKey={(item) => item.id}
                        density="compact"
                        verticalAlign="middle"
                        defaultSort=""
                        defaultDir="asc"
                        pageSizeOptions={[10, 25, 50]}
                        showSearch={false}
                        showFilters={showTableFilters}
                        showDensityToggle={false}
                        emptyIcon={Layers}
                        emptyTitle="No items yet"
                        emptyDescription={
                            can.editItems
                                ? "Edit the fee structure to add items."
                                : isActive
                                  ? "Set the structure to inactive to edit items."
                                  : "This fee structure has no items."
                        }
                        emptyAction={
                            can.editItems ? (
                                <Button size="sm" asChild>
                                    <Link
                                        href={structuresEdit(structure.id).url}
                                    >
                                        <Pencil className="mr-1.5 h-3.5 w-3.5" />
                                        Edit items
                                    </Link>
                                </Button>
                            ) : undefined
                        }
                        toolbar={
                            showTableFilters ? (
                                <div className="flex flex-wrap items-center gap-2">
                                    {availableCategories.length > 1 && (
                                        <Select
                                            value={filters.category || "all"}
                                            onValueChange={(value) =>
                                                setFilters((prev) => ({
                                                    ...prev,
                                                    category:
                                                        value === "all"
                                                            ? ""
                                                            : value,
                                                    page: 1,
                                                }))
                                            }
                                        >
                                            <SelectTrigger className="h-9 w-[170px] border-border bg-background text-xs">
                                                <SelectValue placeholder="All categories" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem
                                                    value="all"
                                                    className="text-xs"
                                                >
                                                    All categories
                                                </SelectItem>
                                                {availableCategories.map(
                                                    (cat) => (
                                                        <SelectItem
                                                            key={cat}
                                                            value={cat}
                                                            className="text-xs"
                                                        >
                                                            {cat}
                                                        </SelectItem>
                                                    ),
                                                )}
                                            </SelectContent>
                                        </Select>
                                    )}

                                    {hasBothRequirements && (
                                        <Select
                                            value={filters.requirement || "all"}
                                            onValueChange={(value) =>
                                                setFilters((prev) => ({
                                                    ...prev,
                                                    requirement:
                                                        value === "all"
                                                            ? ""
                                                            : value,
                                                    page: 1,
                                                }))
                                            }
                                        >
                                            <SelectTrigger className="h-9 w-[145px] border-border bg-background text-xs">
                                                <SelectValue placeholder="All items" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem
                                                    value="all"
                                                    className="text-xs"
                                                >
                                                    All items
                                                </SelectItem>
                                                <SelectItem
                                                    value="mandatory"
                                                    className="text-xs"
                                                >
                                                    Mandatory only
                                                </SelectItem>
                                                <SelectItem
                                                    value="optional"
                                                    className="text-xs"
                                                >
                                                    Optional only
                                                </SelectItem>
                                            </SelectContent>
                                        </Select>
                                    )}
                                </div>
                            ) : undefined
                        }
                        onChange={(patch) =>
                            setFilters((prev) => ({
                                ...prev,
                                ...patch,
                                category:
                                    "category" in patch
                                        ? String(patch.category ?? "")
                                        : patch.sort === "" &&
                                            patch.dir === "asc"
                                          ? ""
                                          : prev.category,
                                requirement:
                                    "requirement" in patch
                                        ? String(patch.requirement ?? "")
                                        : patch.sort === "" &&
                                            patch.dir === "asc"
                                          ? ""
                                          : prev.requirement,
                                page: Number(patch.page) || 1,
                            }))
                        }
                        onPageChange={(page) =>
                            setFilters((prev) => ({ ...prev, page }))
                        }
                    />

                    {/* Aligned totals summary footer */}
                    {items.length > 0 && (
                        <div className="flex flex-col gap-2 border-t border-border bg-muted/40 px-6 py-3.5 text-xs sm:flex-row sm:items-center sm:justify-between">
                            <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-muted-foreground tabular-nums">
                                <span>
                                    Mandatory:{" "}
                                    <span className="font-mono font-medium text-foreground">
                                        {structure.currency}{" "}
                                        {formatMoney(summary.mandatoryAmount)}
                                    </span>
                                </span>
                                <span>
                                    Optional:{" "}
                                    <span className="font-mono font-medium text-foreground">
                                        {structure.currency}{" "}
                                        {formatMoney(summary.optionalAmount)}
                                    </span>
                                </span>
                            </div>
                            <div className="flex items-baseline gap-2 sm:text-right">
                                <span className="font-medium text-muted-foreground">
                                    Total
                                </span>
                                <span className="font-mono text-sm font-semibold tabular-nums text-foreground">
                                    {structure.currency}{" "}
                                    {formatMoney(summary.total)}
                                </span>
                            </div>
                        </div>
                    )}
                </section>
            </div>

            <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>
                            Delete fee structure?
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                            You are about to delete{" "}
                            <strong>{structure.name}</strong>. Only
                            draft/inactive structures that have not been
                            assigned to students can be deleted.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={deleting}>
                            Cancel
                        </AlertDialogCancel>
                        <AlertDialogAction
                            onClick={(e) => {
                                e.preventDefault();
                                confirmDelete();
                            }}
                            disabled={deleting}
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                        >
                            {deleting ? "Deleting..." : "Delete Structure"}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
}

FeeStructureShow.layout = {
    breadcrumbs: [
        { title: "Fee Structures", href: "/fee-structures" },
        { title: "Details", href: "#" },
    ],
};
