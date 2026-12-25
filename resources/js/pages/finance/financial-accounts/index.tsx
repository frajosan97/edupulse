// resources/js/Pages/tenant/finance/financial-accounts/index.tsx
import { Head, router, usePage } from "@inertiajs/react";
import {
    useCallback,
    useEffect,
    useMemo,
    useState,
    type ComponentType,
} from "react";
import {
    Banknote,
    Building2,
    CheckCircle2,
    Landmark,
    Loader2,
    Pencil,
    Plus,
    Smartphone,
    Star,
    Trash2,
    XCircle,
} from "lucide-react";
import { toast } from "sonner";

import { DataTable } from "@/components/data-table";
import type {
    DataTableColumn,
    DataTableFilters,
    RouteAction,
} from "@/types/data-table";

import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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
    index as accountsIndex,
    destroy as accountsDestroy,
    setDefault as accountsSetDefault,
} from "@/routes/financial-accounts";

import type {
    FinancialAccount,
    FinancialAccountFormOptions,
    StringOption,
} from "@/types/finance";
import type { PaginatedData } from "@/types";

import FinancialAccountDialog from "@/components/modals/tenant/finance/financial-account-dialog";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

interface FinancialAccountFilters extends DataTableFilters {
    account_type: string;
    is_active: "" | boolean;
}

interface RowAbilities {
    update: boolean;
    delete: boolean;
    setDefault: boolean;
}

interface Props {
    accounts: PaginatedData<FinancialAccount>;
    filters?: Partial<FinancialAccountFilters>;
    options?: FinancialAccountFormOptions;
    can: { create: boolean };
    abilities?: Record<number, RowAbilities>;
}

interface TypeStyleConfig {
    className: string;
    icon: ComponentType<{ className?: string }>;
}

type QueryParams = Record<string, string | number | boolean>;

/* -------------------------------------------------------------------------- */
/* Constants                                                                  */
/* -------------------------------------------------------------------------- */

const DEFAULT_FILTERS: FinancialAccountFilters = {
    search: "",
    account_type: "",
    is_active: "",
    sort: "name",
    dir: "asc",
    per_page: 10,
};

const NONE = "__none__";

/**
 * Pure-presentation metadata for known account types.
 * Labels and the set of valid types come from the backend — this only
 * controls icon + colour. Unknown types fall back to a neutral style.
 */
const TYPE_STYLE: Record<string, TypeStyleConfig> = {
    cash: {
        className:
            "border-emerald-500/20 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
        icon: Banknote,
    },
    bank: {
        className:
            "border-blue-500/20 bg-blue-500/10 text-blue-600 dark:text-blue-400",
        icon: Landmark,
    },
    mobile_money: {
        className:
            "border-violet-500/20 bg-violet-500/10 text-violet-600 dark:text-violet-400",
        icon: Smartphone,
    },
};

/* -------------------------------------------------------------------------- */
/* Filters                                                                    */
/* -------------------------------------------------------------------------- */

function resolveFilters(
    filters: Partial<FinancialAccountFilters> | undefined,
    validTypes: string[],
): FinancialAccountFilters {
    const type = filters?.account_type ?? "";

    return {
        search: filters?.search ?? "",
        account_type: validTypes.includes(type) ? type : "",
        is_active:
            filters?.is_active === true || filters?.is_active === false
                ? filters.is_active
                : "",
        sort: filters?.sort || DEFAULT_FILTERS.sort,
        dir:
            filters?.dir === "asc" || filters?.dir === "desc"
                ? filters.dir
                : DEFAULT_FILTERS.dir,
        per_page: filters?.per_page ?? DEFAULT_FILTERS.per_page,
    };
}

function compactParams(
    obj: Record<string, unknown>,
): Record<string, string | number | boolean> {
    const out: Record<string, string | number | boolean> = {};
    for (const [k, v] of Object.entries(obj)) {
        if (v === undefined || v === null || v === "") continue;
        out[k] = v as string | number | boolean;
    }
    return out;
}

/* -------------------------------------------------------------------------- */
/* Badges                                                                     */
/* -------------------------------------------------------------------------- */

function TypeBadge({
    type,
    options,
}: {
    type: string;
    options: StringOption[];
}) {
    const label = options.find((o) => o.value === type)?.label ?? type;
    const style = TYPE_STYLE[type] ?? {
        className: "border-border bg-muted text-muted-foreground",
        icon: XCircle,
    };
    const Icon = style.icon;

    return (
        <Badge
            variant="outline"
            className={cn("gap-1.5 font-medium", style.className)}
        >
            <Icon className="h-3 w-3" />
            {label}
        </Badge>
    );
}

function ActiveBadge({ isActive }: { isActive: boolean }) {
    return (
        <Badge
            variant="outline"
            className={cn(
                "gap-1.5 font-medium",
                isActive
                    ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                    : "border-border bg-muted text-muted-foreground",
            )}
        >
            {isActive ? (
                <CheckCircle2 className="h-3 w-3" />
            ) : (
                <XCircle className="h-3 w-3" />
            )}
            {isActive ? "Active" : "Inactive"}
        </Badge>
    );
}

function DefaultBadge() {
    return (
        <Badge
            variant="outline"
            className="gap-1 border-amber-500/20 bg-amber-500/10 text-amber-700 dark:text-amber-400"
        >
            <Star className="h-3 w-3" />
            Default
        </Badge>
    );
}

/* -------------------------------------------------------------------------- */
/* Toolbar filters                                                            */
/* -------------------------------------------------------------------------- */

interface FilterBarProps {
    filters: FinancialAccountFilters;
    routeAction: RouteAction;
    accountTypes: StringOption[];
}

function FinancialAccountFilterBar({
    filters,
    routeAction,
    accountTypes,
}: FilterBarProps) {
    const apply = useCallback(
        (patch: Partial<FinancialAccountFilters>) => {
            const next = compactParams({ ...filters, ...patch, page: "" });
            router.get(routeAction.url({} as never), next, {
                preserveState: true,
                preserveScroll: true,
                replace: true,
            });
        },
        [filters, routeAction],
    );

    return (
        <div className="flex flex-wrap items-center gap-2">
            {accountTypes.length > 0 && (
                <Select
                    value={filters.account_type || NONE}
                    onValueChange={(value) =>
                        apply({
                            account_type: value === NONE ? "" : value,
                        })
                    }
                >
                    <SelectTrigger className="h-9 w-full border-border bg-muted/50 sm:w-44">
                        <SelectValue placeholder="All types" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value={NONE}>All types</SelectItem>
                        {accountTypes.map((type) => (
                            <SelectItem key={type.value} value={type.value}>
                                {type.label}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            )}

            <Select
                value={
                    filters.is_active === ""
                        ? NONE
                        : filters.is_active
                          ? "true"
                          : "false"
                }
                onValueChange={(value) =>
                    apply({
                        is_active: value === NONE ? "" : value === "true",
                    })
                }
            >
                <SelectTrigger className="h-9 w-full border-border bg-muted/50 sm:w-40">
                    <SelectValue placeholder="All statuses" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value={NONE}>All statuses</SelectItem>
                    <SelectItem value="true">Active</SelectItem>
                    <SelectItem value="false">Inactive</SelectItem>
                </SelectContent>
            </Select>
        </div>
    );
}

/* -------------------------------------------------------------------------- */
/* Page                                                                       */
/* -------------------------------------------------------------------------- */

export default function FinancialAccountIndex({
    accounts,
    filters,
    options,
    can,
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

    const accountTypes = options?.account_types ?? [];
    const accountTypeValues = useMemo(
        () => accountTypes.map((t) => t.value),
        [accountTypes],
    );

    const resolvedFilters = useMemo(
        () => resolveFilters(filters, accountTypeValues),
        [filters, accountTypeValues],
    );

    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState<FinancialAccount | null>(null);

    const [deleteTarget, setDeleteTarget] = useState<FinancialAccount | null>(
        null,
    );
    const [deleting, setDeleting] = useState(false);

    useEffect(() => {
        const notification = flash?.toast;
        if (!notification?.message) return;

        switch (notification.type) {
            case "success":
                toast.success(notification.message);
                break;
            case "warning":
                toast.warning(notification.message);
                break;
            case "info":
                toast.info(notification.message);
                break;
            default:
                toast.error(notification.message);
        }
    }, [flash?.toast?.message, flash?.toast?.type]);

    const routeAction: RouteAction = useMemo(
        () => ({
            url: (params) =>
                accountsIndex({
                    query: (params ?? {}) as QueryParams,
                }).url,
        }),
        [],
    );

    const openCreate = useCallback(() => {
        setEditing(null);
        setModalOpen(true);
    }, []);

    const openEdit = useCallback((account: FinancialAccount) => {
        setEditing(account);
        setModalOpen(true);
    }, []);

    const handleModalChange = useCallback((open: boolean) => {
        setModalOpen(open);
        if (!open) setEditing(null);
    }, []);

    const handleModalSuccess = useCallback(() => {
        setModalOpen(false);
        setEditing(null);
    }, []);

    const openDelete = useCallback((account: FinancialAccount) => {
        setDeleteTarget(account);
    }, []);

    const closeDelete = useCallback(() => {
        if (!deleting) setDeleteTarget(null);
    }, [deleting]);

    const confirmDelete = useCallback(() => {
        if (!deleteTarget || deleting) return;

        setDeleting(true);

        router.delete(accountsDestroy.url(deleteTarget.id), {
            preserveScroll: true,
            onSuccess: () => setDeleteTarget(null),
            onError: () => toast.error("Failed to delete financial account."),
            onFinish: () => setDeleting(false),
        });
    }, [deleteTarget, deleting]);

    const handleSetDefault = useCallback((account: FinancialAccount) => {
        router.post(
            accountsSetDefault.url(account.id),
            {},
            {
                preserveScroll: true,
            },
        );
    }, []);

    const columns: DataTableColumn<FinancialAccount>[] = useMemo(
        () => [
            {
                key: "name",
                label: "Account",
                sortable: true,
                icon: Banknote,
                headerClassName: "w-[34%]",

                cell: (account) => (
                    <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                            <Building2 className="h-4 w-4" />
                        </div>

                        <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                                <span className="truncate font-medium text-foreground">
                                    {account.name}
                                </span>
                                {account.is_default && <DefaultBadge />}
                            </div>

                            <p className="truncate text-xs text-muted-foreground">
                                {account.account_number ?? "—"}
                                {account.provider
                                    ? ` · ${account.provider}`
                                    : ""}
                            </p>
                        </div>
                    </div>
                ),
            },
            {
                key: "account_type",
                label: "Type",
                sortable: true,
                headerClassName: "w-[14%]",

                cell: (account) => (
                    <TypeBadge
                        type={account.account_type}
                        options={accountTypes}
                    />
                ),
            },
            {
                key: "currency",
                label: "Currency",
                sortable: false,
                headerClassName: "hidden w-[10%] md:table-cell",
                className: "hidden md:table-cell",

                cell: (account) => (
                    <span className="font-mono text-xs text-muted-foreground">
                        {account.currency}
                    </span>
                ),
            },
            {
                key: "is_active",
                label: "Status",
                sortable: true,
                headerClassName: "w-[14%]",

                cell: (account) => <ActiveBadge isActive={account.is_active} />,
            },
        ],
        [accountTypes],
    );

    const hasActiveFilters = Boolean(
        resolvedFilters.search ||
        resolvedFilters.account_type ||
        resolvedFilters.is_active !== "",
    );

    return (
        <>
            <Head title="Financial Accounts" />

            <div className="mx-auto w-full max-w-7xl space-y-5 p-4 md:p-6">
                <PageHeader
                    title="Financial Accounts"
                    icon={
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground ring-1 ring-primary/20">
                            <Banknote className="h-6 w-6" />
                        </div>
                    }
                    meta={
                        <p className="text-sm text-muted-foreground">
                            Manage cash, bank and mobile money accounts used for
                            payments, expenses and refunds.
                        </p>
                    }
                    actions={
                        can.create && (
                            <Button onClick={openCreate}>
                                <Plus className="mr-2 h-4 w-4" />
                                Add Account
                            </Button>
                        )
                    }
                />

                <DataTable<FinancialAccount, FinancialAccountFilters>
                    paginator={accounts}
                    filters={resolvedFilters}
                    columns={columns}
                    routeAction={routeAction}
                    rowKey={(account) => account.id}
                    searchPlaceholder="Search by name, number or provider..."
                    emptyIcon={Banknote}
                    emptyTitle="No financial accounts found"
                    emptyDescription={
                        hasActiveFilters
                            ? "No accounts match your current filters. Try adjusting your search."
                            : "There are no financial accounts yet. Create your first account to get started."
                    }
                    emptyAction={
                        can.create && (
                            <Button size="sm" onClick={openCreate}>
                                <Plus className="mr-2 h-4 w-4" />
                                Add Account
                            </Button>
                        )
                    }
                    toolbar={
                        <FinancialAccountFilterBar
                            filters={resolvedFilters}
                            routeAction={routeAction}
                            accountTypes={accountTypes}
                        />
                    }
                    actions={(account) => {
                        const ability = abilities[account.id];
                        if (!ability) return null;

                        return (
                            <>
                                {ability.setDefault && (
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-8 w-8 text-muted-foreground hover:bg-amber-500/10 hover:text-amber-600"
                                        onClick={() =>
                                            handleSetDefault(account)
                                        }
                                        aria-label={`Set ${account.name} as default`}
                                    >
                                        <Star className="h-4 w-4" />
                                    </Button>
                                )}

                                {ability.update && (
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-8 w-8"
                                        onClick={() => openEdit(account)}
                                        aria-label={`Edit ${account.name}`}
                                    >
                                        <Pencil className="h-4 w-4" />
                                    </Button>
                                )}

                                {ability.delete && (
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-8 w-8 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                                        onClick={() => openDelete(account)}
                                        aria-label={`Delete ${account.name}`}
                                    >
                                        <Trash2 className="h-4 w-4" />
                                    </Button>
                                )}
                            </>
                        );
                    }}
                />
            </div>

            <FinancialAccountDialog
                open={modalOpen}
                onOpenChange={handleModalChange}
                account={editing}
                options={
                    options ?? {
                        chart_accounts: [],
                        currencies: [],
                        account_types: [],
                    }
                }
                onSuccess={handleModalSuccess}
            />

            <AlertDialog
                open={!!deleteTarget}
                onOpenChange={(open) => {
                    if (!open) closeDelete();
                }}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>
                            Delete financial account?
                        </AlertDialogTitle>

                        <AlertDialogDescription>
                            You are about to delete{" "}
                            <strong>{deleteTarget?.name}</strong>. Accounts with
                            existing payments, expense payments or refunds
                            cannot be deleted.
                        </AlertDialogDescription>
                    </AlertDialogHeader>

                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={deleting}>
                            Cancel
                        </AlertDialogCancel>

                        <AlertDialogAction
                            onClick={(event) => {
                                event.preventDefault();
                                confirmDelete();
                            }}
                            disabled={deleting}
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                        >
                            {deleting ? (
                                <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    Deleting...
                                </>
                            ) : (
                                <>
                                    <Trash2 className="mr-2 h-4 w-4" />
                                    Delete Account
                                </>
                            )}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
}

FinancialAccountIndex.layout = {
    breadcrumbs: [{ title: "Financial Accounts", href: "/financial-accounts" }],
};
