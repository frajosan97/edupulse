// resources/js/Pages/tenant/finance/payment-methods/index.tsx
import { Head, Link, router, usePage } from "@inertiajs/react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { CreditCard, Edit, Plus, RotateCcw, Trash2, Power } from "lucide-react";
import { toast } from "sonner";

import { DataTable } from "@/components/data-table";
import type {
    DataTableColumn,
    DataTableFilters,
    LengthAwarePaginator,
    RouteAction,
} from "@/types/data-table";
import { PageHeader } from "@/components/page-header";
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
    index as paymentMethodsIndex,
    create as paymentMethodsCreate,
    edit as paymentMethodsEdit,
    destroy as paymentMethodsDestroy,
    toggle as paymentMethodsToggle,
} from "@/routes/payment-methods";

import type { PaymentMethod } from "@/types/finance";

interface PaymentMethodFilters extends DataTableFilters {
    type?: string;
    is_active?: string;
}

interface Props {
    methods: LengthAwarePaginator<PaymentMethod>;
    filters?: PaymentMethodFilters;
    options?: { types: Array<{ value: string; label: string }> };
    can?: { create?: boolean };
    abilities?: Record<number, { update: boolean; delete: boolean }>;
}

function methodTypeLabel(type: string, options: Props["options"]): string {
    return options?.types.find((t) => t.value === type)?.label ?? type;
}

function StatusDot({ active }: { active: boolean }) {
    return (
        <span
            className={cn(
                "inline-flex items-center gap-1.5 text-xs font-medium",
                active
                    ? "text-emerald-700 dark:text-emerald-400"
                    : "text-muted-foreground",
            )}
        >
            <span
                className={cn(
                    "h-1.5 w-1.5 rounded-full",
                    active ? "bg-emerald-600" : "bg-muted-foreground/60",
                )}
            />
            {active ? "Active" : "Inactive"}
        </span>
    );
}

export default function PaymentMethodsIndex({
    methods,
    filters = {},
    options = { types: [] },
    can = { create: true },
    abilities = {},
}: Props) {
    const { flash } = usePage<{
        flash?: {
            toast?: {
                type?: "success" | "error" | "warning" | "info";
                message?: string;
            } | null;
        } | null;
    }>().props;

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

    const rows = useMemo(() => methods.data ?? [], [methods.data]);

    const [deleting, setDeleting] = useState<PaymentMethod | null>(null);
    const [deleteBusy, setDeleteBusy] = useState(false);

    const applyFilter = useCallback(
        (patch: Partial<PaymentMethodFilters>) => {
            const merged: Record<string, string | number> = {};
            const next = { ...filters, ...patch, page: 1 };
            Object.entries(next).forEach(([k, v]) => {
                if (v !== undefined && v !== null && v !== "" && v !== "all") {
                    merged[k] = typeof v === "number" ? v : String(v);
                }
            });
            router.get(paymentMethodsIndex().url, merged, {
                preserveState: true,
                preserveScroll: true,
                replace: true,
            });
        },
        [filters],
    );

    const hasExtraFilters = Boolean(filters.type || filters.is_active);

    const routeAction: RouteAction = useMemo(
        () => ({ url: () => paymentMethodsIndex().url, method: "get" }),
        [],
    );

    const columns: DataTableColumn<PaymentMethod>[] = useMemo(
        () => [
            {
                key: "name",
                label: "Method",
                cell: (m) => (
                    <div className="min-w-0">
                        <div className="flex items-center gap-2 text-sm font-medium text-foreground">
                            {m.name}
                            {m.is_default && (
                                <span className="rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-primary">
                                    Default
                                </span>
                            )}
                        </div>
                        <div className="text-xs text-muted-foreground">
                            {methodTypeLabel(m.type, options)}
                        </div>
                    </div>
                ),
            },
            {
                key: "credentials",
                label: "Credentials",
                cell: (m) => (
                    <span className="font-mono text-xs tabular-nums text-muted-foreground">
                        {m.credentials?.length ?? 0} configured
                    </span>
                ),
            },
            {
                key: "is_active",
                label: "Status",
                cell: (m) => <StatusDot active={m.is_active} />,
            },
            {
                key: "sort_order",
                label: "Order",
                align: "right",
                cell: (m) => (
                    <span className="font-mono text-xs tabular-nums text-muted-foreground">
                        {m.sort_order}
                    </span>
                ),
            },
        ],
        [options],
    );

    const handleToggle = (m: PaymentMethod) => {
        router.post(
            paymentMethodsToggle.url(m.id),
            {},
            { preserveScroll: true },
        );
    };

    const handleDelete = () => {
        if (!deleting || deleteBusy) return;
        setDeleteBusy(true);
        router.delete(paymentMethodsDestroy.url(deleting.id), {
            preserveScroll: true,
            onSuccess: () => setDeleting(null),
            onFinish: () => setDeleteBusy(false),
        });
    };

    return (
        <>
            <Head title="Payment Methods" />

            <div className="mx-auto w-full max-w-6xl space-y-5 p-4 md:p-6">
                <PageHeader
                    title="Payment Methods"
                    icon={
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                            <CreditCard className="h-5 w-5" />
                        </div>
                    }
                    meta={
                        <p className="text-xs text-muted-foreground">
                            Configure the payment channels your school accepts.
                            Credentials are stored encrypted.
                        </p>
                    }
                    actions={
                        can.create !== false ? (
                            <Button size="sm" asChild>
                                <Link href={paymentMethodsCreate().url}>
                                    <Plus className="mr-1.5 h-3.5 w-3.5" />
                                    Add Method
                                </Link>
                            </Button>
                        ) : undefined
                    }
                />

                <DataTable<PaymentMethod, PaymentMethodFilters>
                    paginator={methods}
                    filters={filters}
                    columns={columns}
                    routeAction={routeAction}
                    rowKey={(m) => m.id}
                    showSearch
                    searchPlaceholder="Search by name or type…"
                    density="compact"
                    verticalAlign="middle"
                    emptyIcon={CreditCard}
                    emptyTitle="No payment methods configured"
                    emptyDescription="Add your first payment method to start accepting online payments."
                    toolbar={
                        <div className="flex flex-wrap items-center gap-2">
                            <Select
                                value={filters.type || "all"}
                                onValueChange={(v) =>
                                    applyFilter({ type: v === "all" ? "" : v })
                                }
                            >
                                <SelectTrigger className="h-9 w-[180px] text-xs">
                                    <SelectValue placeholder="All types" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">
                                        All types
                                    </SelectItem>
                                    {options.types.map((t) => (
                                        <SelectItem
                                            key={t.value}
                                            value={t.value}
                                        >
                                            {t.label}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>

                            <Select
                                value={filters.is_active || "all"}
                                onValueChange={(v) =>
                                    applyFilter({
                                        is_active: v === "all" ? "" : v,
                                    })
                                }
                            >
                                <SelectTrigger className="h-9 w-[140px] text-xs">
                                    <SelectValue placeholder="Any status" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">
                                        Any status
                                    </SelectItem>
                                    <SelectItem value="1">Active</SelectItem>
                                    <SelectItem value="0">Inactive</SelectItem>
                                </SelectContent>
                            </Select>

                            {hasExtraFilters && (
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={() =>
                                        applyFilter({ type: "", is_active: "" })
                                    }
                                >
                                    <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
                                    Reset
                                </Button>
                            )}
                        </div>
                    }
                    actions={(m) => {
                        const ability = abilities[m.id];
                        return (
                            <div className="inline-flex items-center justify-end gap-0.5">
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8 text-muted-foreground hover:text-foreground"
                                    title={
                                        m.is_active ? "Deactivate" : "Activate"
                                    }
                                    aria-label={
                                        m.is_active ? "Deactivate" : "Activate"
                                    }
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        handleToggle(m);
                                    }}
                                >
                                    <Power className="h-4 w-4" />
                                </Button>

                                {ability?.update !== false && (
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-8 w-8 text-muted-foreground hover:text-foreground"
                                        asChild
                                    >
                                        <Link
                                            href={paymentMethodsEdit(m.id).url}
                                            title="Edit"
                                            aria-label={`Edit ${m.name}`}
                                            onClick={(e) => e.stopPropagation()}
                                        >
                                            <Edit className="h-4 w-4" />
                                        </Link>
                                    </Button>
                                )}

                                {ability?.delete !== false && (
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon"
                                        className="h-8 w-8 text-muted-foreground hover:text-destructive"
                                        title="Delete"
                                        aria-label={`Delete ${m.name}`}
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            setDeleting(m);
                                        }}
                                    >
                                        <Trash2 className="h-4 w-4" />
                                    </Button>
                                )}
                            </div>
                        );
                    }}
                />
            </div>

            <AlertDialog
                open={Boolean(deleting)}
                onOpenChange={(open) => !open && setDeleting(null)}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>
                            Delete payment method?
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                            You are about to delete{" "}
                            <strong>{deleting?.name}</strong>. Its credentials
                            will also be removed. This cannot be undone.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={deleteBusy}>
                            Cancel
                        </AlertDialogCancel>
                        <AlertDialogAction
                            onClick={(e) => {
                                e.preventDefault();
                                handleDelete();
                            }}
                            disabled={deleteBusy}
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                        >
                            {deleteBusy ? "Deleting…" : "Delete"}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
}

PaymentMethodsIndex.layout = {
    breadcrumbs: [
        { title: "Finance", href: "/finance" },
        { title: "Payment Methods", href: "#" },
    ],
};
