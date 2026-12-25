// resources/js/Pages/tenant/finance/chart-of-accounts/index.tsx
import { Head, router, usePage } from "@inertiajs/react";
import {
    useCallback,
    useEffect,
    useMemo,
    useState,
    type ComponentType,
} from "react";
import {
    BookOpen,
    CheckCircle2,
    CircleDollarSign,
    Loader2,
    Pencil,
    Plus,
    Scale,
    Trash2,
    Wallet,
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
} from "@/routes/chart-of-accounts";

import type {
    AccountType,
    ChartOfAccount,
    ChartOfAccountFormOptions,
} from "@/types/finance";
import type { PaginatedData } from "@/types";

import ChartOfAccountDialog from "@/components/modals/tenant/finance/chart-of-account-dialog";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

interface ChartOfAccountFilters extends DataTableFilters {
    account_type: "" | AccountType;
    is_active: "" | boolean;
}

interface RowAbilities {
    update: boolean;
    delete: boolean;
}

interface Props {
    accounts: PaginatedData<ChartOfAccount>;
    filters?: Partial<ChartOfAccountFilters>;
    options?: ChartOfAccountFormOptions;
    can: {
        create: boolean;
        update?: boolean;
        delete?: boolean;
    };
    abilities?: Record<number, RowAbilities>;
}

interface TypeConfig {
    label: string;
    className: string;
    icon: ComponentType<{ className?: string }>;
}

type QueryParams = Record<string, string | number | boolean>;

/* -------------------------------------------------------------------------- */
/* Constants                                                                  */
/* -------------------------------------------------------------------------- */

const ACCOUNT_TYPES: AccountType[] = [
    "asset",
    "liability",
    "equity",
    "income",
    "expense",
];

const DEFAULT_FILTERS: ChartOfAccountFilters = {
    search: "",
    account_type: "",
    is_active: "",
    sort: "account_code",
    dir: "asc",
    per_page: 10,
};

/** Sentinel for shadcn Select's "empty" option. */
const NONE = "__none__";

const TYPE_CONFIG: Record<AccountType, TypeConfig> = {
    asset: {
        label: "Asset",
        className:
            "border-blue-500/20 bg-blue-500/10 text-blue-600 dark:text-blue-400",
        icon: Wallet,
    },
    liability: {
        label: "Liability",
        className:
            "border-rose-500/20 bg-rose-500/10 text-rose-600 dark:text-rose-400",
        icon: Scale,
    },
    equity: {
        label: "Equity",
        className:
            "border-violet-500/20 bg-violet-500/10 text-violet-600 dark:text-violet-400",
        icon: CircleDollarSign,
    },
    income: {
        label: "Income",
        className:
            "border-emerald-500/20 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
        icon: CheckCircle2,
    },
    expense: {
        label: "Expense",
        className:
            "border-amber-500/20 bg-amber-500/10 text-amber-700 dark:text-amber-400",
        icon: CircleDollarSign,
    },
};

/* -------------------------------------------------------------------------- */
/* Filters                                                                    */
/* -------------------------------------------------------------------------- */

function resolveFilters(
    filters?: Partial<ChartOfAccountFilters>,
): ChartOfAccountFilters {
    const type = filters?.account_type ?? "";

    return {
        search: filters?.search ?? "",

        account_type: ACCOUNT_TYPES.includes(type as AccountType)
            ? (type as AccountType)
            : "",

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
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function TypeBadge({ type }: { type: AccountType }) {
    const config = TYPE_CONFIG[type] ?? {
        label: type,
        className: "border-border bg-muted text-muted-foreground",
        icon: XCircle,
    };

    const Icon = config.icon;

    return (
        <Badge
            variant="outline"
            className={cn("gap-1.5 font-medium capitalize", config.className)}
        >
            <Icon className="h-3 w-3" />
            {config.label}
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

function SystemBadge() {
    return (
        <Badge
            variant="outline"
            className="border-primary/20 bg-primary/10 text-[10px] uppercase text-primary"
        >
            System
        </Badge>
    );
}

/* -------------------------------------------------------------------------- */
/* Toolbar filters — rendered inside DataTable via `toolbar` prop            */
/* -------------------------------------------------------------------------- */

interface AccountFilterBarProps {
    filters: ChartOfAccountFilters;
    routeAction: RouteAction;
}

function AccountFilterBar({ filters, routeAction }: AccountFilterBarProps) {
    const apply = useCallback(
        (patch: Partial<ChartOfAccountFilters>) => {
            const next = compactParams({
                ...filters,
                ...patch,
                page: "",
            });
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
            <Select
                value={filters.account_type || NONE}
                onValueChange={(value) =>
                    apply({
                        account_type:
                            value === NONE ? "" : (value as AccountType),
                    })
                }
            >
                <SelectTrigger className="h-9 w-full border-border bg-muted/50 sm:w-44">
                    <SelectValue placeholder="All types" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value={NONE}>All types</SelectItem>
                    {ACCOUNT_TYPES.map((type) => (
                        <SelectItem key={type} value={type}>
                            {TYPE_CONFIG[type].label}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>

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

export default function ChartOfAccountIndex({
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

    const resolvedFilters = useMemo(() => resolveFilters(filters), [filters]);

    /* ------------------------------- Modals ------------------------------- */

    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState<ChartOfAccount | null>(null);

    const [deleteTarget, setDeleteTarget] = useState<ChartOfAccount | null>(
        null,
    );
    const [deleting, setDeleting] = useState(false);

    /* ---------------------------------------------------------------------- */
    /* Notifications                                                          */
    /* ---------------------------------------------------------------------- */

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

    /* ---------------------------------------------------------------------- */
    /* Routes                                                                 */
    /* ---------------------------------------------------------------------- */

    const routeAction: RouteAction = useMemo(
        () => ({
            url: (params) =>
                accountsIndex({
                    query: (params ?? {}) as QueryParams,
                }).url,
        }),
        [],
    );

    /* ---------------------------------------------------------------------- */
    /* Account modal                                                          */
    /* ---------------------------------------------------------------------- */

    const openCreate = useCallback(() => {
        setEditing(null);
        setModalOpen(true);
    }, []);

    const openEdit = useCallback((account: ChartOfAccount) => {
        setEditing(account);
        setModalOpen(true);
    }, []);

    const handleModalChange = useCallback((open: boolean) => {
        setModalOpen(open);

        if (!open) {
            setEditing(null);
        }
    }, []);

    const handleModalSuccess = useCallback(() => {
        setModalOpen(false);
        setEditing(null);
    }, []);

    /* ---------------------------------------------------------------------- */
    /* Delete                                                                 */
    /* ---------------------------------------------------------------------- */

    const openDelete = useCallback((account: ChartOfAccount) => {
        setDeleteTarget(account);
    }, []);

    const closeDelete = useCallback(() => {
        if (!deleting) {
            setDeleteTarget(null);
        }
    }, [deleting]);

    const confirmDelete = useCallback(() => {
        if (!deleteTarget || deleting) return;

        setDeleting(true);

        router.delete(accountsDestroy.url(deleteTarget.id), {
            preserveScroll: true,

            onSuccess: () => {
                setDeleteTarget(null);
            },

            onError: () => {
                toast.error("Failed to delete account.");
            },

            onFinish: () => {
                setDeleting(false);
            },
        });
    }, [deleteTarget, deleting]);

    /* ---------------------------------------------------------------------- */
    /* Row ability resolver                                                   */
    /* ---------------------------------------------------------------------- */

    const getAbility = useCallback(
        (account: ChartOfAccount): RowAbilities => {
            const row = abilities[account.id];

            // Per-row abilities from the controller take precedence; fall back
            // to page-level `can` flags if the controller didn't send them.
            if (row) return row;

            return {
                update: !account.is_system_account && Boolean(can.update),
                delete: !account.is_system_account && Boolean(can.delete),
            };
        },
        [abilities, can.update, can.delete],
    );

    /* ---------------------------------------------------------------------- */
    /* Columns                                                                */
    /* ---------------------------------------------------------------------- */

    const columns: DataTableColumn<ChartOfAccount>[] = useMemo(
        () => [
            {
                key: "account_code",
                label: "Code",
                sortable: true,
                headerClassName: "w-[16%]",

                cell: (account) => (
                    <span className="font-mono text-xs text-muted-foreground">
                        {account.account_code}
                    </span>
                ),
            },
            {
                key: "name",
                label: "Account",
                sortable: true,
                icon: BookOpen,
                headerClassName: "w-[36%]",

                cell: (account) => (
                    <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                            <BookOpen className="h-4 w-4" />
                        </div>

                        <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                                <span className="truncate font-medium text-foreground">
                                    {account.name}
                                </span>

                                {account.is_system_account && <SystemBadge />}
                            </div>

                            {account.description && (
                                <p className="truncate text-xs text-muted-foreground">
                                    {account.description}
                                </p>
                            )}
                        </div>
                    </div>
                ),
            },
            {
                key: "account_type",
                label: "Type",
                sortable: true,
                headerClassName: "w-[14%]",

                cell: (account) => <TypeBadge type={account.account_type} />,
            },
            {
                key: "is_active",
                label: "Status",
                sortable: true,
                headerClassName: "w-[14%]",

                cell: (account) => <ActiveBadge isActive={account.is_active} />,
            },
        ],
        [],
    );

    /* ---------------------------------------------------------------------- */
    /* Active filters                                                          */
    /* ---------------------------------------------------------------------- */

    const hasActiveFilters = Boolean(
        resolvedFilters.search ||
        resolvedFilters.account_type ||
        resolvedFilters.is_active !== "",
    );

    /* ---------------------------------------------------------------------- */
    /* Render                                                                  */
    /* ---------------------------------------------------------------------- */

    return (
        <>
            <Head title="Chart of Accounts" />

            <div className="mx-auto w-full max-w-7xl space-y-5 p-4 md:p-6">
                <PageHeader
                    title="Chart of Accounts"
                    icon={
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground ring-1 ring-primary/20">
                            <BookOpen className="h-6 w-6" />
                        </div>
                    }
                    meta={
                        <p className="text-sm text-muted-foreground">
                            Manage the accounts used to classify financial
                            transactions.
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

                <DataTable<ChartOfAccount, ChartOfAccountFilters>
                    paginator={accounts}
                    filters={resolvedFilters}
                    columns={columns}
                    routeAction={routeAction}
                    rowKey={(account) => account.id}
                    searchPlaceholder="Search by account code or name..."
                    emptyIcon={BookOpen}
                    emptyTitle="No accounts found"
                    emptyDescription={
                        hasActiveFilters
                            ? "No accounts match your current filters. Try adjusting your search."
                            : "There are no accounts yet. Create your first account to get started."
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
                        <AccountFilterBar
                            filters={resolvedFilters}
                            routeAction={routeAction}
                        />
                    }
                    actions={(account) => {
                        const ability = getAbility(account);

                        if (!ability.update && !ability.delete) return null;

                        return (
                            <>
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

            {/* --------------------------- Account dialog ------------------------ */}
            <ChartOfAccountDialog
                open={modalOpen}
                onOpenChange={handleModalChange}
                account={editing}
                parentAccounts={options?.parent_accounts ?? []}
                onSuccess={handleModalSuccess}
            />

            {/* ------------------------------ Delete ----------------------------- */}
            <AlertDialog
                open={!!deleteTarget}
                onOpenChange={(open) => {
                    if (!open) closeDelete();
                }}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Delete account?</AlertDialogTitle>

                        <AlertDialogDescription>
                            You are about to delete{" "}
                            <strong>
                                {deleteTarget
                                    ? `${deleteTarget.account_code} — ${deleteTarget.name}`
                                    : ""}
                            </strong>
                            . This account will be moved to the trash and can be
                            restored later.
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

/* -------------------------------------------------------------------------- */
/* Layout                                                                     */
/* -------------------------------------------------------------------------- */

ChartOfAccountIndex.layout = {
    breadcrumbs: [
        {
            title: "Chart of Accounts",
            href: "/chart-of-accounts",
        },
    ],
};
