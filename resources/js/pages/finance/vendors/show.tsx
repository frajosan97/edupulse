// resources/js/Pages/tenant/finance/vendors/show.tsx
import { Head, Link, router, usePage } from "@inertiajs/react";
import { useEffect, useMemo, useRef, useState } from "react";
import {
    ArrowLeft,
    ArrowUpRight,
    Building2,
    Check,
    Copy,
    FileText,
    Info,
    Pencil,
    ShieldAlert,
    Trash2,
    Truck,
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

import FinanceVendorDialog from "@/components/modals/tenant/finance/finance-vendor-dialog";

import {
    index as vendorsIndex,
    destroy as vendorsDestroy,
} from "@/routes/vendors";

import type { FinanceVendor } from "@/types/finance";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

interface VendorExpenseItem {
    id: number | string;
    expense_number?: string | null;
    reference?: string | null;
    description?: string | null;
    expense_date?: string | null;
    status?: string | null;
    currency?: string | null;
    amount?: number | string | null;
    total_amount?: number | string | null;
}

interface Props {
    vendor: FinanceVendor & {
        expenses_count?: number;
        expenses?: VendorExpenseItem[];
        updated_at?: string | null;
    };
    can: {
        update: boolean;
        delete: boolean;
    };
}

type VendorTab = "expenses" | "details";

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

/* -------------------------------------------------------------------------- */
/* Constants & Helpers                                                        */
/* -------------------------------------------------------------------------- */

const STATUS_META: Record<
    string,
    { label: string; dot: string; text: string }
> = {
    active: {
        label: "Active",
        dot: "bg-primary",
        text: "text-primary",
    },
    inactive: {
        label: "Inactive",
        dot: "bg-muted-foreground/60",
        text: "text-muted-foreground",
    },
    draft: {
        label: "Draft",
        dot: "bg-muted-foreground/70",
        text: "text-muted-foreground",
    },
    pending: {
        label: "Pending",
        dot: "bg-accent",
        text: "text-foreground/85",
    },
    approved: {
        label: "Approved",
        dot: "bg-primary",
        text: "text-primary",
    },
    paid: {
        label: "Paid",
        dot: "bg-primary",
        text: "text-primary",
    },
    posted: {
        label: "Posted",
        dot: "bg-primary",
        text: "text-primary",
    },
    rejected: {
        label: "Rejected",
        dot: "bg-destructive",
        text: "text-destructive",
    },
    cancelled: {
        label: "Cancelled",
        dot: "bg-destructive",
        text: "text-destructive",
    },
};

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

function formatStatusLabel(raw: string): string {
    const key = String(raw ?? "").toLowerCase();
    return (
        STATUS_META[key]?.label ??
        (key
            ? key
                  .replace(/[_-]+/g, " ")
                  .replace(/\b\w/g, (c) => c.toUpperCase())
            : "Unknown")
    );
}

function sanitizePhoneHref(raw: string): string {
    return raw.replace(/[^+\d]/g, "");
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

/** Unboxed square status indicator */
function StatusIndicator({ status }: { status: string }) {
    const key = String(status ?? "").toLowerCase();
    const meta = STATUS_META[key] ?? {
        label: formatStatusLabel(key),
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

/** Build a client-side LengthAwarePaginator matching DataTable's contract */
function buildClientPaginator<T>(
    rows: T[],
    page: number,
    perPage: number,
): LengthAwarePaginator<T> {
    const safePerPage = Math.max(1, perPage);
    const total = rows.length;
    const lastPage = Math.max(1, Math.ceil(total / safePerPage));
    const currentPage = Math.min(Math.max(1, page), lastPage);
    const start = (currentPage - 1) * safePerPage;
    const slice = rows.slice(start, start + safePerPage);

    return {
        data: slice,
        current_page: currentPage,
        last_page: lastPage,
        per_page: safePerPage,
        total,
        from: total === 0 ? null : start + 1,
        to: total === 0 ? null : Math.min(total, start + slice.length),
        first_page_url: "",
        last_page_url: "",
        next_page_url: null,
        prev_page_url: null,
        path: "",
        links: [],
    };
}

/* -------------------------------------------------------------------------- */
/* Page Component                                                             */
/* -------------------------------------------------------------------------- */

export default function FinanceVendorShow({ vendor, can }: Props) {
    const page = usePage<{ flash?: FlashPayload | null }>();

    const [activeTab, setActiveTab] = useState<VendorTab>("details");
    const [editOpen, setEditOpen] = useState(false);
    const [deleteOpen, setDeleteOpen] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [copiedKey, setCopiedKey] = useState<string | null>(null);
    const copyTimerRef = useRef<number | null>(null);
    const lastFlashRef = useRef<string | null>(null);

    const [expenseFilters, setExpenseFilters] = useState<DataTableFilters>({
        search: "",
        sort: "expense_date",
        dir: "desc",
        page: 1,
        per_page: 10,
    });

    // Support both Inertia v2.3+ page.flash and session page.props.flash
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

    useEffect(() => {
        return () => {
            if (copyTimerRef.current !== null) {
                window.clearTimeout(copyTimerRef.current);
            }
        };
    }, []);

    const expenses: VendorExpenseItem[] = useMemo(
        () => vendor.expenses ?? [],
        [vendor.expenses],
    );
    const expensesCount = vendor.expenses_count ?? expenses.length;
    const hasExpenses = expensesCount > 0;
    const canRemove = can.delete && !hasExpenses;

    const totalExpensesAmount = useMemo(
        () =>
            expenses.reduce(
                (sum, item) => sum + toNumber(item.total_amount ?? item.amount),
                0,
            ),
        [expenses],
    );

    const defaultCurrency = expenses[0]?.currency?.trim() || "KES";

    /* ---------- Sorted client-side list + O(1) index map ---------- */

    const sortedExpenses = useMemo(() => {
        const list = [...expenses];
        const mul = expenseFilters.dir === "desc" ? -1 : 1;
        if (!expenseFilters.sort) return list;

        return list.sort((a, b) => {
            switch (expenseFilters.sort) {
                case "reference": {
                    const refA = String(
                        a.expense_number ?? a.reference ?? `#${a.id}`,
                    );
                    const refB = String(
                        b.expense_number ?? b.reference ?? `#${b.id}`,
                    );
                    return refA.localeCompare(refB) * mul;
                }
                case "expense_date": {
                    const tA = a.expense_date
                        ? new Date(a.expense_date).getTime()
                        : 0;
                    const tB = b.expense_date
                        ? new Date(b.expense_date).getTime()
                        : 0;
                    return (tA - tB) * mul;
                }
                case "status":
                    return (
                        String(a.status ?? "").localeCompare(
                            String(b.status ?? ""),
                        ) * mul
                    );
                case "amount":
                    return (
                        (toNumber(a.total_amount ?? a.amount) -
                            toNumber(b.total_amount ?? b.amount)) *
                        mul
                    );
                default:
                    return 0;
            }
        });
    }, [expenses, expenseFilters.sort, expenseFilters.dir]);

    const expenseIndexMap = useMemo(() => {
        const m = new Map<string | number, number>();
        sortedExpenses.forEach((item, idx) => m.set(item.id, idx + 1));
        return m;
    }, [sortedExpenses]);

    const expensesPaginator = useMemo(
        () =>
            buildClientPaginator(
                sortedExpenses,
                expenseFilters.page ?? 1,
                expenseFilters.per_page ?? 10,
            ),
        [sortedExpenses, expenseFilters.page, expenseFilters.per_page],
    );

    const routeAction: RouteAction = useMemo(
        () => ({
            url: () =>
                typeof window !== "undefined" ? window.location.pathname : "",
            method: "get",
        }),
        [],
    );

    /* ---------- DataTable Columns ---------- */

    const expenseColumns: DataTableColumn<VendorExpenseItem>[] = useMemo(
        () => [
            {
                key: "index",
                label: "#",
                align: "left",
                className: "w-12",
                cell: (e) => (
                    <span className="font-mono text-xs text-muted-foreground tabular-nums">
                        {expenseIndexMap.get(e.id) ?? "—"}
                    </span>
                ),
            },
            {
                key: "reference",
                label: "Expense",
                sortable: true,
                cell: (e) => (
                    <div className="min-w-0">
                        <Link
                            href={`/expenses/${e.id}`}
                            className="font-mono text-xs font-medium text-primary hover:underline"
                        >
                            {e.expense_number ?? e.reference ?? `#${e.id}`}
                        </Link>
                        {e.description && (
                            <p className="truncate text-xs text-muted-foreground">
                                {e.description}
                            </p>
                        )}
                    </div>
                ),
            },
            {
                key: "expense_date",
                label: "Date",
                sortable: true,
                cell: (e) => (
                    <span className="text-xs text-muted-foreground tabular-nums">
                        {formatDate(e.expense_date)}
                    </span>
                ),
            },
            {
                key: "status",
                label: "Status",
                sortable: true,
                cell: (e) => <StatusIndicator status={e.status ?? "unknown"} />,
            },
            {
                key: "amount",
                label: `Amount (${defaultCurrency})`,
                align: "right",
                sortable: true,
                cell: (e) => (
                    <span className="font-mono text-xs font-semibold tabular-nums text-foreground">
                        {formatMoney(e.total_amount ?? e.amount)}
                    </span>
                ),
            },
        ],
        [expenseIndexMap, defaultCurrency],
    );

    /* ---------- KPI Cards ---------- */

    const stats = useMemo(
        () => [
            {
                id: "expenses",
                title: "Expenses",
                icon: FileText,
                value: String(expensesCount),
                hint:
                    expensesCount === 1
                        ? "expense recorded"
                        : "expenses recorded",
                accent: true,
            },
            {
                id: "status",
                title: "Status",
                icon: Truck,
                value: vendor.is_active ? "Active" : "Inactive",
                hint: vendor.is_active
                    ? "Available for new expenses"
                    : "Hidden from expense picker",
                tone: vendor.is_active ? ("success" as const) : undefined,
            },
            {
                id: "contact",
                title: "Contact person",
                icon: Building2,
                value: vendor.contact_person?.trim() || "—",
                hint: vendor.email || undefined,
            },
            {
                id: "created",
                title: "Created",
                icon: Info,
                value: formatDate(vendor.created_at),
                hint:
                    vendor.updated_at &&
                    formatDate(vendor.updated_at) !==
                        formatDate(vendor.created_at)
                        ? `Updated ${formatDate(vendor.updated_at)}`
                        : undefined,
            },
        ],
        [vendor, expensesCount],
    );

    const tabs: {
        id: VendorTab;
        label: string;
        icon: React.ComponentType<{ className?: string }>;
        count?: number;
    }[] = [
        {
            id: "details",
            label: "Details",
            icon: Info,
        },
        {
            id: "expenses",
            label: "Expenses",
            icon: FileText,
            count: expensesCount,
        },
    ];

    /* ---------- Actions ---------- */

    const handleCopy = async (key: string, value: string, label: string) => {
        try {
            await navigator.clipboard.writeText(value);
            setCopiedKey(key);
            toast.success(`${label} copied`);
            if (copyTimerRef.current !== null) {
                window.clearTimeout(copyTimerRef.current);
            }
            copyTimerRef.current = window.setTimeout(() => {
                setCopiedKey(null);
            }, 1600);
        } catch {
            toast.error("Unable to copy to clipboard");
        }
    };

    const confirmDelete = () => {
        if (deleting || hasExpenses) return;
        setDeleting(true);
        router.delete(vendorsDestroy.url(vendor.id), {
            preserveScroll: true,
            onSuccess: () => setDeleteOpen(false),
            onFinish: () => setDeleting(false),
        });
    };

    const CopyButton = ({
        fieldKey,
        value,
        label,
    }: {
        fieldKey: string;
        value: string;
        label: string;
    }) => {
        const isCopied = copiedKey === fieldKey;
        return (
            <button
                type="button"
                onClick={() => handleCopy(fieldKey, value, label)}
                aria-label={`Copy ${label.toLowerCase()}`}
                title={isCopied ? "Copied" : `Copy ${label.toLowerCase()}`}
                className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
                {isCopied ? (
                    <Check
                        className="h-3.5 w-3.5 text-primary"
                        aria-hidden="true"
                    />
                ) : (
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                )}
            </button>
        );
    };

    const phoneHref = vendor.phone ? sanitizePhoneHref(vendor.phone) : "";

    return (
        <>
            <Head title={vendor.name} />

            <div className="mx-auto w-full max-w-5xl space-y-5 p-4 md:p-6">
                <PageHeader
                    title={vendor.name}
                    icon={
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                            <Truck className="h-5 w-5" aria-hidden="true" />
                        </div>
                    }
                    meta={
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted-foreground">
                            <span className="font-mono font-medium text-foreground">
                                {vendor.code}
                            </span>
                            <span aria-hidden="true">·</span>
                            <StatusIndicator
                                status={
                                    vendor.is_active ? "active" : "inactive"
                                }
                            />
                            {vendor.contact_person && (
                                <>
                                    <span aria-hidden="true">·</span>
                                    <span>{vendor.contact_person}</span>
                                </>
                            )}
                        </div>
                    }
                    actions={
                        <div className="flex flex-wrap items-center gap-2">
                            <Button variant="outline" size="sm" asChild>
                                <Link href={vendorsIndex().url}>
                                    <ArrowLeft className="mr-1.5 h-3.5 w-3.5" />
                                    Back
                                </Link>
                            </Button>

                            {can.update && (
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setEditOpen(true)}
                                >
                                    <Pencil className="mr-1.5 h-3.5 w-3.5" />
                                    Edit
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

                {/* Row 1: 4 KPI Cards */}
                <StatsCards data={stats} cols={4} />

                {/* Row 2: Tab Bar + Panels */}
                <div className="space-y-4">
                    <div
                        className="flex flex-wrap items-center gap-1 rounded-xl border border-border bg-muted/40 p-1"
                        role="tablist"
                        aria-label="Supplier sections"
                    >
                        {tabs.map((tab) => {
                            const Icon = tab.icon;
                            const isActive = activeTab === tab.id;
                            return (
                                <button
                                    key={tab.id}
                                    type="button"
                                    role="tab"
                                    id={`vendor-tab-${tab.id}`}
                                    aria-selected={isActive}
                                    aria-controls={`vendor-panel-${tab.id}`}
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

                    {/* Tab: Details */}
                    {activeTab === "details" && (
                        <section
                            id="vendor-panel-details"
                            role="tabpanel"
                            aria-labelledby="vendor-tab-details"
                            className="space-y-5"
                        >
                            <div className="overflow-hidden rounded-xl border border-border bg-card">
                                <div className="flex items-center justify-between gap-3 border-b border-border px-6 py-4">
                                    <div>
                                        <h2 className="text-sm font-semibold text-foreground">
                                            Supplier details
                                        </h2>
                                        <p className="mt-0.5 text-xs text-muted-foreground">
                                            Identity, tax registration, and
                                            contact information
                                        </p>
                                    </div>
                                    {can.update && (
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            className="text-xs text-primary hover:text-primary"
                                            onClick={() => setEditOpen(true)}
                                        >
                                            <Pencil className="mr-1.5 h-3.5 w-3.5" />
                                            Edit
                                        </Button>
                                    )}
                                </div>

                                <dl className="grid grid-cols-1 divide-y divide-border sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-3">
                                    <div className="border-b border-border px-6 py-4 sm:border-r">
                                        <dt className="text-xs text-muted-foreground">
                                            Supplier code
                                        </dt>
                                        <dd className="mt-1 flex items-center justify-between gap-2">
                                            <span className="font-mono text-sm font-medium text-foreground">
                                                {vendor.code}
                                            </span>
                                            <CopyButton
                                                fieldKey="code"
                                                value={vendor.code}
                                                label="Supplier code"
                                            />
                                        </dd>
                                    </div>

                                    <div className="border-b border-border px-6 py-4 lg:border-r">
                                        <dt className="text-xs text-muted-foreground">
                                            Contact person
                                        </dt>
                                        <dd className="mt-1 text-sm font-medium text-foreground">
                                            {vendor.contact_person?.trim() ||
                                                "—"}
                                        </dd>
                                    </div>

                                    <div className="border-b border-border px-6 py-4 sm:border-r lg:border-r-0">
                                        <dt className="text-xs text-muted-foreground">
                                            Status
                                        </dt>
                                        <dd className="mt-1.5">
                                            <StatusIndicator
                                                status={
                                                    vendor.is_active
                                                        ? "active"
                                                        : "inactive"
                                                }
                                            />
                                        </dd>
                                    </div>

                                    <div className="border-b border-border px-6 py-4 sm:border-r lg:border-b-0">
                                        <dt className="text-xs text-muted-foreground">
                                            Tax number
                                        </dt>
                                        <dd className="mt-1 flex items-center justify-between gap-2">
                                            {vendor.tax_number?.trim() ? (
                                                <>
                                                    <span className="font-mono text-sm font-medium text-foreground">
                                                        {vendor.tax_number}
                                                    </span>
                                                    <CopyButton
                                                        fieldKey="tax"
                                                        value={
                                                            vendor.tax_number
                                                        }
                                                        label="Tax number"
                                                    />
                                                </>
                                            ) : (
                                                <span className="text-sm text-muted-foreground">
                                                    —
                                                </span>
                                            )}
                                        </dd>
                                    </div>

                                    <div className="border-b border-border px-6 py-4 sm:border-b-0 lg:border-r">
                                        <dt className="text-xs text-muted-foreground">
                                            Email
                                        </dt>
                                        <dd className="mt-1 flex min-w-0 items-center justify-between gap-2">
                                            {vendor.email?.trim() ? (
                                                <>
                                                    <a
                                                        href={`mailto:${vendor.email}`}
                                                        className="truncate text-sm font-medium text-primary hover:underline"
                                                    >
                                                        {vendor.email}
                                                    </a>
                                                    <CopyButton
                                                        fieldKey="email"
                                                        value={vendor.email}
                                                        label="Email"
                                                    />
                                                </>
                                            ) : (
                                                <span className="text-sm text-muted-foreground">
                                                    —
                                                </span>
                                            )}
                                        </dd>
                                    </div>

                                    <div className="px-6 py-4">
                                        <dt className="text-xs text-muted-foreground">
                                            Phone
                                        </dt>
                                        <dd className="mt-1 flex min-w-0 items-center justify-between gap-2">
                                            {vendor.phone?.trim() ? (
                                                <>
                                                    {phoneHref ? (
                                                        <a
                                                            href={`tel:${phoneHref}`}
                                                            className="font-mono text-sm font-medium tabular-nums text-primary hover:underline"
                                                        >
                                                            {vendor.phone}
                                                        </a>
                                                    ) : (
                                                        <span className="font-mono text-sm font-medium tabular-nums text-foreground">
                                                            {vendor.phone}
                                                        </span>
                                                    )}
                                                    <CopyButton
                                                        fieldKey="phone"
                                                        value={vendor.phone}
                                                        label="Phone number"
                                                    />
                                                </>
                                            ) : (
                                                <span className="text-sm text-muted-foreground">
                                                    —
                                                </span>
                                            )}
                                        </dd>
                                    </div>
                                </dl>
                            </div>

                            <div className="rounded-xl border border-border bg-card p-6">
                                <div className="flex items-start justify-between gap-3">
                                    <h2 className="text-sm font-semibold text-foreground">
                                        Address
                                    </h2>
                                    {vendor.address?.trim() && (
                                        <CopyButton
                                            fieldKey="address"
                                            value={vendor.address}
                                            label="Address"
                                        />
                                    )}
                                </div>
                                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
                                    {vendor.address?.trim()
                                        ? vendor.address
                                        : "No physical or postal address was recorded for this supplier."}
                                </p>
                            </div>

                            {can.delete && hasExpenses && (
                                <div className="flex items-start gap-2.5 rounded-xl border border-border border-l-2 border-l-primary bg-muted/40 px-4 py-3 text-xs text-muted-foreground">
                                    <ShieldAlert
                                        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary"
                                        aria-hidden="true"
                                    />
                                    <p className="leading-relaxed">
                                        This supplier has{" "}
                                        <strong className="text-foreground tabular-nums">
                                            {expensesCount}
                                        </strong>{" "}
                                        linked{" "}
                                        {expensesCount === 1
                                            ? "expense"
                                            : "expenses"}{" "}
                                        and cannot be deleted while referenced.
                                        Mark it inactive to hide it from new
                                        expenses.
                                    </p>
                                </div>
                            )}
                        </section>
                    )}

                    {/* Tab: Expenses */}
                    {activeTab === "expenses" && (
                        <section
                            id="vendor-panel-expenses"
                            role="tabpanel"
                            aria-labelledby="vendor-tab-expenses"
                            className="overflow-hidden rounded-xl border border-border bg-card"
                        >
                            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-6 py-4">
                                <div>
                                    <h2 className="text-sm font-semibold text-foreground">
                                        Supplier expenses
                                    </h2>
                                    <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                                        {expensesCount}{" "}
                                        {expensesCount === 1
                                            ? "expense"
                                            : "expenses"}{" "}
                                        recorded for {vendor.name}
                                    </p>
                                </div>
                                {hasExpenses && (
                                    <Button variant="outline" size="sm" asChild>
                                        <Link
                                            href={`/expenses?vendor_id=${vendor.id}`}
                                        >
                                            View in Expenses
                                            <ArrowUpRight className="ml-1.5 h-3.5 w-3.5" />
                                        </Link>
                                    </Button>
                                )}
                            </div>

                            <DataTable<VendorExpenseItem, DataTableFilters>
                                className="rounded-none border-0"
                                paginator={expensesPaginator}
                                filters={expenseFilters}
                                columns={expenseColumns}
                                routeAction={routeAction}
                                rowKey={(e) => e.id}
                                density="compact"
                                verticalAlign="middle"
                                defaultSort="expense_date"
                                defaultDir="desc"
                                pageSizeOptions={[10, 25]}
                                showSearch={false}
                                showFilters={false}
                                showDensityToggle={false}
                                emptyIcon={FileText}
                                emptyTitle={
                                    hasExpenses
                                        ? "Open expenses list to inspect records"
                                        : "No expenses recorded yet"
                                }
                                emptyDescription={
                                    hasExpenses
                                        ? "Expense line items are not loaded on this view. Use the button above to browse all linked expenses."
                                        : "Expenses billed to this supplier will appear here."
                                }
                                onChange={(patch) =>
                                    setExpenseFilters((prev) => ({
                                        ...prev,
                                        ...patch,
                                        page: Number(patch.page) || 1,
                                    }))
                                }
                                onPageChange={(page) =>
                                    setExpenseFilters((prev) => ({
                                        ...prev,
                                        page,
                                    }))
                                }
                            />

                            {expenses.length > 0 && (
                                <div className="flex items-center justify-between border-t border-border bg-muted/40 px-6 py-3.5 text-xs">
                                    <span className="font-medium text-muted-foreground">
                                        Total recorded
                                    </span>
                                    <span className="font-mono text-sm font-semibold tabular-nums text-foreground">
                                        {defaultCurrency}{" "}
                                        {formatMoney(totalExpensesAmount)}
                                    </span>
                                </div>
                            )}
                        </section>
                    )}
                </div>
            </div>

            <FinanceVendorDialog
                open={editOpen}
                onOpenChange={setEditOpen}
                vendor={editOpen ? vendor : null}
                onSuccess={() => setEditOpen(false)}
            />

            {/* Delete confirm */}
            <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>
                            {hasExpenses
                                ? "Cannot delete supplier"
                                : "Delete supplier?"}
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                            {hasExpenses ? (
                                <>
                                    <strong>{vendor.name}</strong> has{" "}
                                    <strong className="tabular-nums">
                                        {expensesCount}
                                    </strong>{" "}
                                    recorded{" "}
                                    {expensesCount === 1
                                        ? "expense"
                                        : "expenses"}
                                    . Suppliers with linked expenses cannot be
                                    deleted — edit the supplier and set it to
                                    inactive instead.
                                </>
                            ) : (
                                <>
                                    You are about to delete{" "}
                                    <strong>{vendor.name}</strong> (
                                    <span className="font-mono">
                                        {vendor.code}
                                    </span>
                                    ). Only suppliers with no linked expenses
                                    can be deleted.
                                </>
                            )}
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={deleting}>
                            {hasExpenses ? "Close" : "Cancel"}
                        </AlertDialogCancel>
                        {!hasExpenses && canRemove && (
                            <AlertDialogAction
                                onClick={(e) => {
                                    e.preventDefault();
                                    confirmDelete();
                                }}
                                disabled={deleting}
                                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                            >
                                {deleting ? "Deleting..." : "Delete Supplier"}
                            </AlertDialogAction>
                        )}
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
}

FinanceVendorShow.layout = {
    breadcrumbs: [
        { title: "Suppliers", href: "/vendors" },
        { title: "Details", href: "#" },
    ],
};
