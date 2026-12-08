import { Head, Link, router, usePage } from "@inertiajs/react";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
    Building2,
    CalendarClock,
    Eye,
    Layers,
    Loader2,
    Mail,
    Pencil,
    Phone,
    Plus,
    Trash2,
    User,
} from "lucide-react";
import { toast } from "sonner";

import { DataTable } from "@/components/data-table";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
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
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";

import type {
    DataTableColumn,
    DataTableFilters,
    RouteAction,
} from "@/types/data-table";

import type {
    InstitutionType,
    PaginatedData,
    Tenant,
    TenantModuleAssignment,
    TenantStatus,
} from "@/types";

import { cn, formatNumber } from "@/lib/utils";

import {
    index as tenantsIndex,
    create as tenantsCreate,
    show as tenantsShow,
    edit as tenantsEdit,
    destroy as tenantsDestroy,
} from "@/routes/tenants";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

interface TenantFiltersFull extends DataTableFilters {
    status: "" | TenantStatus;
    institution_type: "" | InstitutionType;
    per_page: number;
}

interface Props {
    tenants: PaginatedData<Tenant>;
    filters?: Partial<TenantFiltersFull>;
}

const DEFAULT_FILTERS: TenantFiltersFull = {
    search: "",
    status: "",
    institution_type: "",
    sort: "name",
    dir: "desc",
    per_page: 10,
};

const INSTITUTION_LABELS: Record<InstitutionType, string> = {
    primary: "Primary School",
    secondary: "Secondary School",
    college: "College",
    university: "University",
};

/* -------------------------------------------------------------------------- */
/* Avatar                                                                     */
/* -------------------------------------------------------------------------- */

function TenantAvatar({ name }: { name: string }) {
    const initial = name.trim().charAt(0).toUpperCase() || "?";

    return (
        <div
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-muted font-semibold text-foreground"
            aria-hidden="true"
        >
            {initial}
        </div>
    );
}

/* -------------------------------------------------------------------------- */
/* Status                                                                     */
/* -------------------------------------------------------------------------- */

const STATUS_CONFIG: Record<
    TenantStatus,
    {
        label: string;
        className: string;
        dot: string;
    }
> = {
    pending: {
        label: "Pending",
        className: "bg-slate-500 text-white hover:bg-slate-500/90",
        dot: "bg-white",
    },
    active: {
        label: "Active",
        className: "bg-[#16a34a] text-white hover:bg-[#16a34a]/90",
        dot: "bg-white",
    },
    suspended: {
        label: "Suspended",
        className: "bg-[#eab308] text-white hover:bg-[#eab308]/90",
        dot: "bg-white",
    },
    cancelled: {
        label: "Cancelled",
        className: "bg-destructive text-destructive-foreground",
        dot: "bg-destructive-foreground",
    },
};

function TenantStatusBadge({ status }: { status: TenantStatus }) {
    const config = STATUS_CONFIG[status] ?? STATUS_CONFIG.pending;

    return (
        <Badge
            className={cn(
                "gap-1.5 rounded-full border-none px-2.5 py-0.5 font-medium",
                config.className,
            )}
        >
            <span
                className={cn("h-1.5 w-1.5 rounded-full", config.dot)}
                aria-hidden="true"
            />
            {config.label}
        </Badge>
    );
}

/* -------------------------------------------------------------------------- */
/* Modules                                                                     */
/* -------------------------------------------------------------------------- */

function assignmentLabel(assignment: TenantModuleAssignment): string {
    return (
        assignment.module?.code ??
        assignment.module?.name ??
        String(assignment.module_id)
    );
}

function ModulesCell({ modules }: { modules?: TenantModuleAssignment[] }) {
    const assignments = modules ?? [];

    if (assignments.length === 0) {
        return (
            <span className="text-xs text-muted-foreground">No modules</span>
        );
    }

    const visible = assignments.slice(0, 2);
    const remaining = assignments.length - visible.length;

    return (
        <div className="flex flex-wrap items-center gap-1">
            {visible.map((assignment) => (
                <Badge
                    key={assignment.id}
                    variant="secondary"
                    className="font-mono text-[10px]"
                >
                    {assignmentLabel(assignment)}
                </Badge>
            ))}

            {remaining > 0 && (
                <span className="text-xs text-muted-foreground">
                    +{remaining}
                </span>
            )}
        </div>
    );
}

/* -------------------------------------------------------------------------- */
/* Trial                                                                       */
/* -------------------------------------------------------------------------- */

function TrialIndicator({
    trialEndsAt,
    status,
}: {
    trialEndsAt?: string | null;
    status: TenantStatus;
}) {
    if (!trialEndsAt) {
        return <span className="text-xs text-muted-foreground">—</span>;
    }

    const ends = new Date(trialEndsAt);

    if (Number.isNaN(ends.getTime())) {
        return <span className="text-xs text-muted-foreground">—</span>;
    }

    const daysLeft = Math.ceil(
        (ends.getTime() - Date.now()) / (1000 * 60 * 60 * 24),
    );

    if (daysLeft < 0) {
        return (
            <Badge variant="destructive" className="gap-1.5 font-medium">
                <CalendarClock className="h-3 w-3" />
                Expired
            </Badge>
        );
    }

    if (daysLeft <= 7) {
        return (
            <Badge variant="destructive" className="gap-1.5 font-medium">
                <CalendarClock className="h-3 w-3" />
                {daysLeft}d left
            </Badge>
        );
    }

    return (
        <div className="flex flex-col items-start gap-1">
            <Badge variant="outline" className="gap-1.5 font-medium">
                <CalendarClock className="h-3 w-3" />
                {daysLeft}d left
            </Badge>

            <span className="text-xs text-muted-foreground">
                Ends {ends.toLocaleDateString()}
            </span>
        </div>
    );
}

/* -------------------------------------------------------------------------- */
/* Page                                                                        */
/* -------------------------------------------------------------------------- */

export default function TenantIndex({ tenants, filters }: Props) {
    const { flash } = usePage<{
        flash?: {
            success?: string | null;
            error?: string | null;
        } | null;
    }>().props;

    const resolvedFilters = useMemo<TenantFiltersFull>(() => {
        const direction =
            filters?.dir === "asc" || filters?.dir === "desc"
                ? filters.dir
                : DEFAULT_FILTERS.dir;

        return {
            search: filters?.search ?? DEFAULT_FILTERS.search,
            status: filters?.status ?? DEFAULT_FILTERS.status,
            institution_type:
                filters?.institution_type ?? DEFAULT_FILTERS.institution_type,
            sort: filters?.sort ?? DEFAULT_FILTERS.sort,
            dir: direction,
            per_page: filters?.per_page ?? DEFAULT_FILTERS.per_page,
        };
    }, [filters]);

    const [deleteTarget, setDeleteTarget] = useState<Tenant | null>(null);
    const [deleting, setDeleting] = useState(false);

    /* ---------------------------------------------------------------------- */
    /* Flash messages                                                         */
    /* ---------------------------------------------------------------------- */

    useEffect(() => {
        if (flash?.success) {
            toast.success(flash.success);
        }

        if (flash?.error) {
            toast.error(flash.error);
        }
    }, [flash?.success, flash?.error]);

    /* ---------------------------------------------------------------------- */
    /* Delete                                                                  */
    /* ---------------------------------------------------------------------- */

    const confirmDelete = useCallback(() => {
        if (!deleteTarget || deleting) {
            return;
        }

        router.delete(tenantsDestroy(deleteTarget.id).url, {
            preserveScroll: true,

            onSuccess: () => {
                setDeleteTarget(null);
            },

            onError: () => {
                toast.error("Failed to delete tenant.");
            },

            onFinish: () => {
                setDeleting(false);
            },

            onStart: () => {
                setDeleting(true);
            },
        });
    }, [deleteTarget, deleting]);

    /* ---------------------------------------------------------------------- */
    /* Filters                                                                 */
    /* ---------------------------------------------------------------------- */

    const setFilter = useCallback(
        (
            patch: Partial<
                Pick<TenantFiltersFull, "status" | "institution_type">
            >,
        ) => {
            const params: Record<string, string | number | boolean> = {
                per_page: resolvedFilters.per_page,
            };

            if (resolvedFilters.search) {
                params.search = resolvedFilters.search;
            }

            if (resolvedFilters.sort) {
                params.sort = resolvedFilters.sort;
            }

            if (resolvedFilters.dir) {
                params.dir = resolvedFilters.dir;
            }

            const status =
                patch.status !== undefined
                    ? patch.status
                    : resolvedFilters.status;

            const institutionType =
                patch.institution_type !== undefined
                    ? patch.institution_type
                    : resolvedFilters.institution_type;

            if (status) {
                params.status = status;
            }

            if (institutionType) {
                params.institution_type = institutionType;
            }

            router.get(
                tenantsIndex({ query: params }).url,
                {},
                {
                    preserveScroll: true,
                    preserveState: true,
                    replace: true,
                },
            );
        },
        [resolvedFilters],
    );

    /* ---------------------------------------------------------------------- */
    /* DataTable route                                                         */
    /* ---------------------------------------------------------------------- */

    const routeAction: RouteAction = useMemo(
        () => ({
            url: (params) =>
                tenantsIndex({
                    query: (params ?? {}) as Record<
                        string,
                        string | number | boolean
                    >,
                }).url,
        }),
        [],
    );

    /* ---------------------------------------------------------------------- */
    /* Columns                                                                 */
    /* ---------------------------------------------------------------------- */

    const columns = useMemo<DataTableColumn<Tenant>[]>(
        () => [
            {
                key: "name",
                label: "Tenant",
                sortable: true,
                icon: Building2,
                headerClassName: "w-[30%]",

                cell: (tenant) => (
                    <div className="flex min-w-0 items-center gap-3">
                        <TenantAvatar name={tenant.name} />

                        <div className="min-w-0">
                            <div className="truncate font-medium text-foreground">
                                {tenant.name}
                            </div>

                            <div className="text-xs text-muted-foreground">
                                {INSTITUTION_LABELS[tenant.institution_type] ??
                                    tenant.institution_type}
                            </div>

                            {tenant.email && (
                                <div className="flex max-w-xs items-center gap-1 truncate text-xs text-muted-foreground">
                                    <Mail className="h-3 w-3 shrink-0" />
                                    <span className="truncate">
                                        {tenant.email}
                                    </span>
                                </div>
                            )}
                        </div>
                    </div>
                ),
            },

            {
                key: "phone",
                label: "Contact",
                sortable: false,
                icon: Phone,
                headerClassName: "hidden w-[14%] xl:table-cell",
                className: "hidden xl:table-cell",

                cell: (tenant) => (
                    <div className="space-y-0.5">
                        {tenant.contact_name && (
                            <div className="flex max-w-xs items-center gap-1 truncate text-xs text-muted-foreground">
                                <User className="h-3 w-3 shrink-0" />
                                <span className="truncate">
                                    {tenant.contact_name}
                                </span>
                            </div>
                        )}

                        {tenant.phone && (
                            <div className="flex max-w-xs items-center gap-1 truncate text-xs text-muted-foreground">
                                <Phone className="h-3 w-3 shrink-0" />
                                <span className="truncate">{tenant.phone}</span>
                            </div>
                        )}

                        {!tenant.contact_name && !tenant.phone && (
                            <span className="text-xs text-muted-foreground">
                                —
                            </span>
                        )}
                    </div>
                ),
            },

            {
                key: "modules",
                label: "Modules",
                sortable: false,
                icon: Layers,
                headerClassName: "hidden w-[18%] md:table-cell",
                className: "hidden md:table-cell",

                cell: (tenant) => <ModulesCell modules={tenant.modules} />,
            },

            {
                key: "trial_ends_at",
                label: "Trial",
                sortable: false,
                icon: CalendarClock,
                headerClassName: "hidden w-[12%] xl:table-cell",
                className: "hidden xl:table-cell",

                cell: (tenant) => (
                    <TrialIndicator
                        trialEndsAt={tenant.trial_ends_at}
                        status={tenant.status}
                    />
                ),
            },

            {
                key: "status",
                label: "Status",
                sortable: true,
                icon: Building2,
                headerClassName: "w-[12%]",

                cell: (tenant) => <TenantStatusBadge status={tenant.status} />,
            },
        ],
        [],
    );

    /* ---------------------------------------------------------------------- */
    /* Render                                                                  */
    /* ---------------------------------------------------------------------- */

    return (
        <>
            <Head title="Tenants" />

            <div className="mx-auto w-full max-w-7xl space-y-5 p-4 md:p-6">
                <PageHeader
                    title="Tenants"
                    icon={
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground ring-1 ring-primary/20">
                            <Building2 className="h-6 w-6" />
                        </div>
                    }
                    meta={
                        <p className="text-sm text-muted-foreground">
                            Schools and organisations subscribed to your
                            modules.
                        </p>
                    }
                    actions={
                        <Button asChild>
                            <Link href={tenantsCreate().url}>
                                <Plus className="mr-2 h-4 w-4" />
                                Create Tenant
                            </Link>
                        </Button>
                    }
                />

                <DataTable<Tenant, TenantFiltersFull>
                    paginator={tenants}
                    filters={resolvedFilters}
                    columns={columns}
                    routeAction={routeAction}
                    rowKey={(tenant) => tenant.id}
                    searchPlaceholder="Search by name, email, phone…"
                    emptyIcon={Building2}
                    emptyTitle="No tenants found"
                    emptyDescription={
                        resolvedFilters.search ||
                        resolvedFilters.status ||
                        resolvedFilters.institution_type
                            ? "Try adjusting your filters."
                            : "Get started by creating your first tenant."
                    }
                    emptyAction={
                        <Button asChild size="sm">
                            <Link href={tenantsCreate().url}>
                                <Plus className="mr-2 h-4 w-4" />
                                Create Tenant
                            </Link>
                        </Button>
                    }
                    toolbar={
                        <>
                            <Select
                                value={resolvedFilters.status || "all"}
                                onValueChange={(value) =>
                                    setFilter({
                                        status:
                                            value === "all"
                                                ? ""
                                                : (value as TenantStatus),
                                    })
                                }
                            >
                                <SelectTrigger className="h-9 w-[150px] border-border bg-muted/50">
                                    <SelectValue placeholder="Status" />
                                </SelectTrigger>

                                <SelectContent>
                                    <SelectItem value="all">
                                        All statuses
                                    </SelectItem>
                                    <SelectItem value="pending">
                                        Pending
                                    </SelectItem>
                                    <SelectItem value="active">
                                        Active
                                    </SelectItem>
                                    <SelectItem value="suspended">
                                        Suspended
                                    </SelectItem>
                                    <SelectItem value="cancelled">
                                        Cancelled
                                    </SelectItem>
                                </SelectContent>
                            </Select>

                            <Select
                                value={
                                    resolvedFilters.institution_type || "all"
                                }
                                onValueChange={(value) =>
                                    setFilter({
                                        institution_type:
                                            value === "all"
                                                ? ""
                                                : (value as InstitutionType),
                                    })
                                }
                            >
                                <SelectTrigger className="h-9 w-[170px] border-border bg-muted/50">
                                    <SelectValue placeholder="Institution type" />
                                </SelectTrigger>

                                <SelectContent>
                                    <SelectItem value="all">
                                        All types
                                    </SelectItem>
                                    <SelectItem value="primary">
                                        Primary
                                    </SelectItem>
                                    <SelectItem value="secondary">
                                        Secondary
                                    </SelectItem>
                                    <SelectItem value="college">
                                        College
                                    </SelectItem>
                                    <SelectItem value="university">
                                        University
                                    </SelectItem>
                                </SelectContent>
                            </Select>
                        </>
                    }
                    actions={(tenant) => (
                        <>
                            <Button
                                asChild
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8"
                            >
                                <Link
                                    href={tenantsShow(tenant.id).url}
                                    aria-label={`View ${tenant.name}`}
                                >
                                    <Eye className="h-4 w-4" />
                                </Link>
                            </Button>

                            <Button
                                asChild
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8"
                            >
                                <Link
                                    href={tenantsEdit(tenant.id).url}
                                    aria-label={`Edit ${tenant.name}`}
                                >
                                    <Pencil className="h-4 w-4" />
                                </Link>
                            </Button>

                            <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                                onClick={() => setDeleteTarget(tenant)}
                                disabled={deleting}
                                aria-label={`Delete ${tenant.name}`}
                            >
                                <Trash2 className="h-4 w-4" />
                            </Button>
                        </>
                    )}
                />

                <AlertDialog
                    open={!!deleteTarget}
                    onOpenChange={(open) => {
                        if (!open && !deleting) {
                            setDeleteTarget(null);
                        }
                    }}
                >
                    <AlertDialogContent>
                        <AlertDialogHeader>
                            <AlertDialogTitle>Delete tenant?</AlertDialogTitle>

                            <AlertDialogDescription>
                                This will soft-delete{" "}
                                <strong>{deleteTarget?.name}</strong> from the
                                platform. Billing records remain available for
                                historical reference.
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
                                        Deleting…
                                    </>
                                ) : (
                                    "Delete"
                                )}
                            </AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            </div>
        </>
    );
}

TenantIndex.layout = {
    breadcrumbs: [
        {
            title: "Tenants",
            href: "/tenants",
        },
    ],
};
