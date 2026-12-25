// resources/js/Pages/tenant/finance/vendors/index.tsx
import { Head, Link, router, usePage } from "@inertiajs/react";
import {
    useCallback,
    useEffect,
    useMemo,
    useState,
    type ComponentType,
} from "react";
import {
    CheckCircle2,
    Eye,
    Loader2,
    Mail,
    Pencil,
    Phone,
    Plus,
    Trash2,
    Truck,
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
    index as vendorsIndex,
    show as vendorsShow,
    destroy as vendorsDestroy,
} from "@/routes/vendors";

import type { FinanceVendor } from "@/types/finance";
import type { PaginatedData } from "@/types";

import FinanceVendorDialog from "@/components/modals/tenant/finance/finance-vendor-dialog";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

interface VendorLocalFilters extends DataTableFilters {
    is_active: "" | boolean;
}

interface RowAbilities {
    update: boolean;
    delete: boolean;
}

interface Props {
    vendors: PaginatedData<FinanceVendor>;
    filters?: Partial<VendorLocalFilters>;
    can: { create: boolean };
    abilities?: Record<number, RowAbilities>;
}

interface StatusConfig {
    label: string;
    className: string;
    icon: ComponentType<{ className?: string }>;
}

type QueryParams = Record<string, string | number | boolean>;

/* -------------------------------------------------------------------------- */
/* Constants                                                                  */
/* -------------------------------------------------------------------------- */

const DEFAULT_FILTERS: VendorLocalFilters = {
    search: "",
    is_active: "",
    sort: "name",
    dir: "asc",
    per_page: 25,
};

const NONE = "__none__";

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function resolveFilters(
    filters?: Partial<VendorLocalFilters>,
): VendorLocalFilters {
    return {
        search: filters?.search ?? "",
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

/* -------------------------------------------------------------------------- */
/* Filter bar                                                                 */
/* -------------------------------------------------------------------------- */

interface FilterBarProps {
    filters: VendorLocalFilters;
    routeAction: RouteAction;
}

function VendorFilterBar({ filters, routeAction }: FilterBarProps) {
    const apply = useCallback(
        (patch: Partial<VendorLocalFilters>) => {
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

export default function FinanceVendorIndex({
    vendors,
    filters,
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

    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState<FinanceVendor | null>(null);

    const [deleteTarget, setDeleteTarget] = useState<FinanceVendor | null>(
        null,
    );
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
    }, [flash?.toast?.message, flash?.toast?.type]);

    const routeAction: RouteAction = useMemo(
        () => ({
            url: (params) =>
                vendorsIndex({
                    query: (params ?? {}) as QueryParams,
                }).url,
        }),
        [],
    );

    const openCreate = useCallback(() => {
        setEditing(null);
        setModalOpen(true);
    }, []);

    const openEdit = useCallback((vendor: FinanceVendor) => {
        setEditing(vendor);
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

    const openDelete = useCallback((vendor: FinanceVendor) => {
        setDeleteTarget(vendor);
    }, []);

    const closeDelete = useCallback(() => {
        if (!deleting) setDeleteTarget(null);
    }, [deleting]);

    const confirmDelete = useCallback(() => {
        if (!deleteTarget || deleting) return;
        setDeleting(true);
        router.delete(vendorsDestroy.url(deleteTarget.id), {
            preserveScroll: true,
            onSuccess: () => setDeleteTarget(null),
            onError: () => toast.error("Failed to delete supplier."),
            onFinish: () => setDeleting(false),
        });
    }, [deleteTarget, deleting]);

    const columns: DataTableColumn<FinanceVendor>[] = useMemo(
        () => [
            {
                key: "name",
                label: "Supplier",
                sortable: true,
                icon: Truck,
                headerClassName: "w-[30%]",
                cell: (v) => (
                    <div>
                        <Link
                            href={vendorsShow(v.id).url}
                            className="font-medium hover:underline"
                        >
                            {v.name}
                        </Link>
                        <div className="text-xs text-muted-foreground">
                            {v.code}
                        </div>
                    </div>
                ),
            },
            {
                key: "contact_person",
                label: "Contact",
                sortable: false,
                headerClassName: "hidden w-[18%] md:table-cell",
                className: "hidden md:table-cell",
                cell: (v) => (
                    <span className="text-sm text-muted-foreground">
                        {v.contact_person ?? "—"}
                    </span>
                ),
            },
            {
                key: "email",
                label: "Email",
                sortable: false,
                icon: Mail,
                headerClassName: "hidden w-[20%] lg:table-cell",
                className: "hidden lg:table-cell",
                cell: (v) =>
                    v.email ? (
                        <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                            <Mail className="h-3 w-3" />
                            {v.email}
                        </span>
                    ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                    ),
            },
            {
                key: "phone",
                label: "Phone",
                sortable: false,
                icon: Phone,
                headerClassName: "hidden w-[14%] xl:table-cell",
                className: "hidden xl:table-cell",
                cell: (v) =>
                    v.phone ? (
                        <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                            <Phone className="h-3 w-3" />
                            {v.phone}
                        </span>
                    ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                    ),
            },
            {
                key: "is_active",
                label: "Status",
                sortable: true,
                headerClassName: "w-[14%]",
                cell: (v) => <ActiveBadge isActive={v.is_active} />,
            },
        ],
        [],
    );

    const hasActiveFilters = Boolean(
        resolvedFilters.search || resolvedFilters.is_active !== "",
    );

    return (
        <>
            <Head title="Suppliers" />
            <div className="mx-auto w-full max-w-7xl space-y-5 p-4 md:p-6">
                <PageHeader
                    title="Suppliers"
                    icon={
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground ring-1 ring-primary/20">
                            <Truck className="h-6 w-6" />
                        </div>
                    }
                    meta={
                        <p className="text-sm text-muted-foreground">
                            Suppliers and vendors that the institution buys
                            from.
                        </p>
                    }
                    actions={
                        can.create && (
                            <Button onClick={openCreate}>
                                <Plus className="mr-2 h-4 w-4" />
                                New supplier
                            </Button>
                        )
                    }
                />

                <DataTable<FinanceVendor, VendorLocalFilters>
                    paginator={vendors}
                    filters={resolvedFilters}
                    columns={columns}
                    routeAction={routeAction}
                    rowKey={(v) => v.id}
                    searchPlaceholder="Search suppliers by name, code, email or phone…"
                    emptyIcon={Truck}
                    emptyTitle="No suppliers found"
                    emptyDescription={
                        hasActiveFilters
                            ? "No suppliers match your current filters."
                            : "Add suppliers to track who you buy from."
                    }
                    emptyAction={
                        can.create && (
                            <Button size="sm" onClick={openCreate}>
                                <Plus className="mr-2 h-4 w-4" />
                                New supplier
                            </Button>
                        )
                    }
                    toolbar={
                        <VendorFilterBar
                            filters={resolvedFilters}
                            routeAction={routeAction}
                        />
                    }
                    actions={(vendor) => {
                        const ability = abilities[vendor.id];
                        if (!ability) return null;

                        return (
                            <>
                                <Button
                                    asChild
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8"
                                >
                                    <Link
                                        href={vendorsShow(vendor.id).url}
                                        aria-label={`View ${vendor.name}`}
                                    >
                                        <Eye className="h-4 w-4" />
                                    </Link>
                                </Button>

                                {ability.update && (
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-8 w-8"
                                        onClick={() => openEdit(vendor)}
                                        aria-label={`Edit ${vendor.name}`}
                                    >
                                        <Pencil className="h-4 w-4" />
                                    </Button>
                                )}

                                {ability.delete && (
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-8 w-8 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                                        onClick={() => openDelete(vendor)}
                                        aria-label={`Delete ${vendor.name}`}
                                    >
                                        <Trash2 className="h-4 w-4" />
                                    </Button>
                                )}
                            </>
                        );
                    }}
                />
            </div>

            <FinanceVendorDialog
                open={modalOpen}
                onOpenChange={handleModalChange}
                vendor={editing}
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
                        <AlertDialogTitle>Delete supplier?</AlertDialogTitle>
                        <AlertDialogDescription>
                            You are about to delete{" "}
                            <strong>{deleteTarget?.name}</strong>. Suppliers
                            with existing expenses cannot be deleted.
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
                            {deleting ? (
                                <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    Deleting...
                                </>
                            ) : (
                                <>
                                    <Trash2 className="mr-2 h-4 w-4" />
                                    Delete Supplier
                                </>
                            )}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
}

FinanceVendorIndex.layout = {
    breadcrumbs: [{ title: "Suppliers", href: "/vendors" }],
};
